import React, { useMemo, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';
import {
  STANDARD_9HOLE_PARS,
  buildInviteMessage,
  buildSettlementShareText,
  calculateFinancialSummary,
  createClubWorkspace,
  fontScaleLabels,
  fontScaleMultiplier,
  formatDateKorean,
  formatRelativeToPar,
  formatWon,
  getHoleScoreBadge,
  getParTotal,
  getPlayerTotal,
  getRoundStandings,
  groupScorecardsByDate,
  initialAppState,
  palette,
  splitCostPerPerson,
  type AppState,
  type ClubInfo,
  type ClubWorkspace,
  type FontScaleMode,
  type RoundScorecard,
} from '@parkgolf-one/shared';

type MainTab = 'home' | 'play' | 'ranking' | 'matches' | 'manage';
type RankingSubTab = 'byDate' | 'overall';
type ManageSubTab = 'members' | 'reserve' | 'settle' | 'store';

export default function App() {
  return (
    <SafeAreaProvider>
      <ParkGolfOneMobileApp />
    </SafeAreaProvider>
  );
}

function ParkGolfOneMobileApp() {
  const [rawState, setRawState] = useState<AppState>(initialAppState);
  const [tab, setTab] = useState<MainTab>('home');
  const [rankingSub, setRankingSub] = useState<RankingSubTab>('byDate');
  const [manageSub, setManageSub] = useState<ManageSubTab>('members');
  const [selectedHole, setSelectedHole] = useState(0);
  const [splitTotal, setSplitTotal] = useState('125000');
  const [splitCount, setSplitCount] = useState('6');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newClubName, setNewClubName] = useState('');
  const [newClubCourse, setNewClubCourse] = useState('');

  const scale = fontScaleMultiplier[rawState.fontScale];
  const fs = (base: number) => Math.round(base * scale);

  const activeClub: ClubInfo = useMemo(() => {
    return (
      rawState.clubs.find((c) => c.id === rawState.activeClubId) ??
      rawState.clubs[0]
    );
  }, [rawState.activeClubId, rawState.clubs]);

  const ws: ClubWorkspace = useMemo(() => {
    if (rawState.activeClubId && rawState.clubWorkspaces[rawState.activeClubId]) {
      return rawState.clubWorkspaces[rawState.activeClubId];
    }
    const fallbackId = rawState.clubs[0]?.id;
    return rawState.clubWorkspaces[fallbackId];
  }, [rawState.activeClubId, rawState.clubWorkspaces, rawState.clubs]);

  const updateWs = (updater: (cur: ClubWorkspace) => ClubWorkspace) => {
    setRawState((prev) => {
      if (!prev.activeClubId) return prev;
      const cur = prev.clubWorkspaces[prev.activeClubId];
      if (!cur) return prev;
      return {
        ...prev,
        clubWorkspaces: {
          ...prev.clubWorkspaces,
          [prev.activeClubId]: updater(cur),
        },
      };
    });
  };

  const activeScorecard: RoundScorecard = useMemo(() => {
    return (
      ws.scorecards.find((sc) => sc.id === ws.activeScorecardId) ??
      ws.scorecards[0]
    );
  }, [ws.activeScorecardId, ws.scorecards]);

  const myClubs = useMemo(
    () =>
      rawState.myClubIds
        .map((id) => rawState.clubs.find((c) => c.id === id))
        .filter((c): c is ClubInfo => Boolean(c)),
    [rawState.clubs, rawState.myClubIds]
  );

  const localPopularClubs = useMemo(() => {
    const matched = rawState.clubs.filter(
      (c) =>
        c.areaGroup === rawState.userRegion ||
        c.region.includes(rawState.userRegion.split(' ')[0])
    );
    return [...(matched.length > 0 ? matched : rawState.clubs)]
      .sort((a, b) => b.likes - a.likes)
      .slice(0, 3);
  }, [rawState.clubs, rawState.userRegion]);

  const nationalPopularClubs = useMemo(
    () =>
      [...rawState.clubs].sort((a, b) => b.likes - a.likes).slice(0, 4),
    [rawState.clubs]
  );

  const summary = useMemo(
    () =>
      calculateFinancialSummary(
        activeClub,
        ws.members,
        ws.ledger,
        ws.orders
      ),
    [activeClub, ws.ledger, ws.members, ws.orders]
  );

  const dateGroups = useMemo(
    () => groupScorecardsByDate(ws.scorecards),
    [ws.scorecards]
  );

  const split = useMemo(
    () =>
      splitCostPerPerson(
        Number(splitTotal) || 0,
        Math.max(1, Number(splitCount) || 1),
        100
      ),
    [splitTotal, splitCount]
  );

  const shareText = async (message: string) => {
    try {
      await Share.share({ message });
    } catch {
      Alert.alert('안내', '공유 창을 열지 못했습니다.');
    }
  };

  const handleCreateClub = () => {
    if (!newClubName.trim() || !newClubCourse.trim()) {
      Alert.alert('안내', '동호회 이름과 주 구장을 입력해주세요.');
      return;
    }
    const id = `club-${Date.now()}`;
    const club: ClubInfo = {
      id,
      name: newClubName.trim(),
      region: rawState.userRegion,
      areaGroup: rawState.userRegion,
      homeCourse: newClubCourse.trim(),
      foundedYear: new Date().getFullYear(),
      monthlyDues: 20000,
      bankAccount: '개설 후 총무 계좌를 등록하세요',
      inviteCode: `PG${Math.floor(100 + Math.random() * 900)}`,
      announcement: `${newClubName.trim()} 개설을 축하합니다!`,
      announcementDate: new Date().toISOString().slice(0, 10),
      intro: '함께 웃고 건강하게 운동하는 새 파크골프 동호회입니다.',
      badge: '신규',
      avgScore: 33,
      memberCount: 1,
      likes: 1,
      ownerName: '김성호',
    };
    const newWs = createClubWorkspace(club, '김성호');
    setRawState((prev) => ({
      ...prev,
      clubs: [club, ...prev.clubs],
      myClubIds: [id, ...prev.myClubIds],
      activeClubId: id,
      clubWorkspaces: {
        ...prev.clubWorkspaces,
        [id]: newWs,
      },
    }));
    setNewClubName('');
    setNewClubCourse('');
    setShowCreateForm(false);
    Alert.alert('개설 완료', `"${club.name}" 동호회가 개설되었습니다.`);
  };

  const joinOrSwitchClub = (clubId: string) => {
    const club = rawState.clubs.find((c) => c.id === clubId);
    if (!club) return;
    setRawState((prev) => {
      const already = prev.myClubIds.includes(clubId);
      return {
        ...prev,
        activeClubId: clubId,
        myClubIds: already ? prev.myClubIds : [...prev.myClubIds, clubId],
        clubs: already
          ? prev.clubs
          : prev.clubs.map((c) =>
              c.id === clubId ? { ...c, memberCount: c.memberCount + 1 } : c
            ),
        clubWorkspaces: {
          ...prev.clubWorkspaces,
          [clubId]:
            prev.clubWorkspaces[clubId] ??
            createClubWorkspace(club, club.ownerName),
        },
      };
    });
    Alert.alert('동호회 전환', `"${club.name}" 화면으로 이동했습니다.`);
  };

  const toggleAttendance = (resId: string) => {
    const myId = ws.members[0]?.id ?? 'm1';
    updateWs((cur) => ({
      ...cur,
      reservations: cur.reservations.map((r) => {
        if (r.id !== resId) return r;
        const exists = r.attendeeIds.includes(myId);
        return {
          ...r,
          attendeeIds: exists
            ? r.attendeeIds.filter((id) => id !== myId)
            : [...r.attendeeIds, myId],
        };
      }),
    }));
  };

  const toggleDues = (memberId: string) => {
    updateWs((cur) => ({
      ...cur,
      members: cur.members.map((m) =>
        m.id === memberId ? { ...m, monthlyDuesPaid: !m.monthlyDuesPaid } : m
      ),
    }));
  };

  const approveMember = (memberId: string) => {
    updateWs((cur) => ({
      ...cur,
      members: cur.members.map((m) =>
        m.id === memberId ? { ...m, status: '활동' } : m
      ),
    }));
  };

  const startNewGame = () => {
    const today = new Date().toISOString().slice(0, 10);
    const participants = ws.members
      .filter((m) => m.status === '활동')
      .slice(0, 4)
      .map((m) => ({
        memberId: m.id,
        name: m.name,
        scores: [...STANDARD_9HOLE_PARS],
      }));

    const newCard: RoundScorecard = {
      id: `sc-${Date.now()}`,
      title: `${Number(today.slice(5, 7))}월 ${Number(today.slice(8, 10))}일 새 라운딩`,
      courseName: activeClub.homeCourse,
      date: today,
      status: '진행중',
      pars: [...STANDARD_9HOLE_PARS],
      players: participants,
    };

    updateWs((cur) => ({
      ...cur,
      scorecards: [newCard, ...cur.scorecards],
      activeScorecardId: newCard.id,
    }));
    setSelectedHole(0);
    Alert.alert('새 게임 시작', `${newCard.title}이 시작되었습니다.`);
  };

  const adjustScore = (playerIndex: number, delta: number) => {
    updateWs((cur) => ({
      ...cur,
      scorecards: cur.scorecards.map((sc) => {
        if (sc.id !== cur.activeScorecardId) return sc;
        return {
          ...sc,
          players: sc.players.map((p, idx) => {
            if (idx !== playerIndex) return p;
            const scores = p.scores.map((s, hIdx) =>
              hIdx === selectedHole ? Math.min(12, Math.max(1, s + delta)) : s
            );
            return { ...p, scores };
          }),
        };
      }),
    }));
  };

  const orderProduct = (productId: string) => {
    const product = ws.products.find((p) => p.id === productId);
    if (!product || product.stock <= 0) return;
    updateWs((cur) => ({
      ...cur,
      products: cur.products.map((p) =>
        p.id === productId ? { ...p, stock: p.stock - 1 } : p
      ),
      orders: [
        {
          id: `o-${Date.now()}`,
          productId,
          memberId: cur.members[0]?.id ?? 'm1',
          qty: 1,
          totalAmount: product.price,
          status: '주문접수',
          createdAt: new Date().toISOString().slice(0, 10),
        },
        ...cur.orders,
      ],
    }));
    Alert.alert('주문 접수 완료', `${product.name} 1개가 접수되었습니다.`);
  };

  const requestInterclubMatch = (clubId: string) => {
    const club = rawState.partnerClubs.find((c) => c.id === clubId);
    if (!club) return;
    updateWs((cur) => ({
      ...cur,
      matches: [
        {
          id: `mt-${Date.now()}`,
          title: `${activeClub.name} vs ${club.name}`,
          hostClubName: activeClub.name,
          opponentClubId: club.id,
          opponentClubName: club.name,
          region: club.region,
          courseName: club.homeCourse,
          date: '2027-02-07',
          time: '09:00',
          playersPerTeam: 4,
          format: '친선 4인 1조',
          status: '수락대기',
          message: '즐겁고 매너 있는 친선 교류전 함께해요!',
        },
        ...cur.matches,
      ],
    }));
    Alert.alert(
      '교류전 신청 완료',
      `${club.name}에 친선전 신청을 보냈습니다.`
    );
  };

  const isLoggedIn = rawState.currentUser !== null;
  const hasSelectedClub = isLoggedIn && rawState.activeClubId !== null;
  const nextRound = ws.reservations.find((r) => r.status === '모집중');
  const myId = ws.members[0]?.id ?? 'm1';
  const parTotal = getParTotal(activeScorecard.pars);
  const currentPar = activeScorecard.pars[selectedHole];

  const handleQuickLogin = () => {
    setRawState((prev) => ({
      ...prev,
      currentUser: {
        id: `u-${Date.now()}`,
        name: '김성호',
        phone: '010-2345-6789',
        region: prev.userRegion,
        provider: 'kakao',
      },
      activeClubId: null,
    }));
    setTab('home');
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />

      {/* 헤더 + 글씨 크기 조절 */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.brand, { fontSize: fs(19) }]}>
            ⛳ PARKGOLF ONE
          </Text>
          <Text style={[styles.brandSub, { fontSize: fs(12) }]} numberOfLines={1}>
            {hasSelectedClub
              ? activeClub.name
              : isLoggedIn
                ? `${rawState.currentUser?.name}님 · 동호회 선택`
                : '우리동네 파크골프 플랫폼'}
          </Text>
        </View>
        <View style={styles.fontToggleGroup}>
          {(['normal', 'large', 'xlarge'] as FontScaleMode[]).map((mode) => {
            const active = rawState.fontScale === mode;
            return (
              <Pressable
                key={mode}
                onPress={() =>
                  setRawState((prev) => ({ ...prev, fontScale: mode }))
                }
                style={[
                  styles.fontToggleBtn,
                  active && styles.fontToggleBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.fontToggleText,
                    { fontSize: 12 },
                    active && styles.fontToggleTextActive,
                  ]}
                >
                  {fontScaleLabels[mode]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        {!isLoggedIn && (
          <View style={styles.sectionGap}>
            <View style={styles.hero}>
              <Text style={[styles.heroSub, { fontSize: fs(13) }]}>
                쉽고 글씨가 큰 파크골프 동호회 플랫폼
              </Text>
              <Text style={[styles.heroTitle, { fontSize: fs(21) }]}>
                우리동네 파크골프 소식 한눈에!
              </Text>
              <Text style={[styles.heroBody, { fontSize: fs(13) }]}>
                로그인하면 동호회를 선택해 라운딩·랭킹·교류전·모임관리를 바로 사용할 수 있습니다.
              </Text>
              <Pressable style={styles.kakaoBtn} onPress={handleQuickLogin}>
                <Text style={[styles.kakaoBtnText, { fontSize: fs(15) }]}>
                  카카오로 3초 간편 로그인 (체험)
                </Text>
              </Pressable>
            </View>

            <View style={styles.card}>
              <Text style={[styles.cardTitle, { fontSize: fs(17) }]}>
                📍 우리동네 인기 동호회 ({rawState.userRegion})
              </Text>
              {localPopularClubs.map((club) => (
                <View key={club.id} style={styles.itemBox}>
                  <Text style={[styles.rowTitle, { fontSize: fs(15) }]}>
                    {club.name} · ♥ {club.likes}
                  </Text>
                  <Text style={[styles.mutedText, { fontSize: fs(13) }]}>
                    {club.region} · {club.homeCourse} · {club.memberCount}명
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {isLoggedIn && tab === 'home' && (
          <View style={styles.sectionGap}>
            {/* 현재 동호회 & 개설/전환 배너 */}
            <View style={styles.hero}>
              <Text style={[styles.heroSub, { fontSize: fs(13) }]}>
                현재 선택 · {activeClub.region}
              </Text>
              <Text style={[styles.heroTitle, { fontSize: fs(21) }]}>
                {activeClub.name}
              </Text>
              <Text style={[styles.heroBody, { fontSize: fs(13) }]}>
                내 동호회 {myClubs.length}곳 관리 중
              </Text>
              <View style={styles.rowGap}>
                <Pressable
                  style={[
                    styles.kakaoBtn,
                    { flex: 1, backgroundColor: palette.accent },
                  ]}
                  onPress={() => setShowCreateForm((v) => !v)}
                >
                  <Text
                    style={[
                      styles.kakaoBtnText,
                      { fontSize: fs(14), color: '#FFFFFF' },
                    ]}
                  >
                    + 동호회 개설
                  </Text>
                </Pressable>
                <Pressable
                  style={[styles.kakaoBtn, { flex: 1 }]}
                  onPress={() => shareText(buildInviteMessage(activeClub))}
                >
                  <Text style={[styles.kakaoBtnText, { fontSize: fs(14) }]}>
                    카톡 초대
                  </Text>
                </Pressable>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginTop: 8 }}
              >
                {myClubs.map((club) => {
                  const active = club.id === rawState.activeClubId;
                  return (
                    <Pressable
                      key={club.id}
                      onPress={() => joinOrSwitchClub(club.id)}
                      style={[
                        styles.clubChip,
                        active && styles.clubChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.clubChipTitle,
                          active && styles.clubChipTextActive,
                        ]}
                      >
                        {club.name}
                      </Text>
                      <Text
                        style={[
                          styles.clubChipSub,
                          active && { color: palette.textMuted },
                        ]}
                      >
                        {club.region} · {club.memberCount}명
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {showCreateForm && (
              <View style={styles.card}>
                <Text style={[styles.cardTitle, { fontSize: fs(16) }]}>
                  새 동호회 개설하기
                </Text>
                <TextInput
                  style={styles.input}
                  value={newClubName}
                  onChangeText={setNewClubName}
                  placeholder="동호회 이름 (예: 상암 노을 파크골프회)"
                />
                <TextInput
                  style={styles.input}
                  value={newClubCourse}
                  onChangeText={setNewClubCourse}
                  placeholder="주 구장 (예: 난지 한강 파크골프장)"
                />
                <Pressable style={styles.bigBtn} onPress={handleCreateClub}>
                  <Text style={[styles.bigBtnText, { fontSize: fs(15) }]}>
                    개설 완료
                  </Text>
                </Pressable>
              </View>
            )}

            {/* 우리동네 인기 동호회 */}
            <View style={styles.card}>
              <Text style={[styles.cardTitle, { fontSize: fs(17) }]}>
                📍 우리동네 인기 동호회 ({rawState.userRegion})
              </Text>
              {localPopularClubs.map((club) => {
                const joined = rawState.myClubIds.includes(club.id);
                return (
                  <View key={club.id} style={styles.itemBox}>
                    <Text style={[styles.rowTitle, { fontSize: fs(15) }]}>
                      {club.name} · ♥ {club.likes}
                    </Text>
                    <Text style={[styles.mutedText, { fontSize: fs(13) }]}>
                      {club.region} · {club.homeCourse} · {club.memberCount}명
                    </Text>
                    <Pressable
                      style={joined ? styles.bigBtnSoft : styles.bigBtn}
                      onPress={() => joinOrSwitchClub(club.id)}
                    >
                      <Text
                        style={[
                          joined ? styles.bigBtnTextSoft : styles.bigBtnText,
                          { fontSize: fs(14) },
                        ]}
                      >
                        {joined ? '이 동호회 열기' : '가입하고 관리하기'}
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>

            {/* 전국 인기 동호회 */}
            <View style={styles.card}>
              <Text style={[styles.cardTitle, { fontSize: fs(17) }]}>
                🔥 전국 인기 동호회
              </Text>
              {nationalPopularClubs.map((club, idx) => {
                const joined = rawState.myClubIds.includes(club.id);
                return (
                  <View key={club.id} style={styles.itemBox}>
                    <Text style={[styles.rowTitle, { fontSize: fs(15) }]}>
                      {idx + 1}. {club.name} · ♥ {club.likes}
                    </Text>
                    <Text style={[styles.mutedText, { fontSize: fs(13) }]}>
                      {club.region} · 평균 {club.avgScore}타 · {club.memberCount}명
                    </Text>
                    <Pressable
                      style={joined ? styles.bigBtnSoft : styles.bigBtn}
                      onPress={() => joinOrSwitchClub(club.id)}
                    >
                      <Text
                        style={[
                          joined ? styles.bigBtnTextSoft : styles.bigBtnText,
                          { fontSize: fs(14) },
                        ]}
                      >
                        {joined ? '이 동호회 열기' : '가입하고 관리하기'}
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>

            {nextRound && (
              <View style={styles.card}>
                <Text style={[styles.cardTitle, { fontSize: fs(17) }]}>
                  다음 라운딩: {nextRound.title}
                </Text>
                <Text style={[styles.mutedText, { fontSize: fs(14) }]}>
                  {formatDateKorean(nextRound.date)} · {nextRound.time} ·{' '}
                  {nextRound.courseName}
                </Text>
                <Pressable
                  style={[
                    styles.bigBtn,
                    nextRound.attendeeIds.includes(myId) && styles.bigBtnSoft,
                  ]}
                  onPress={() => toggleAttendance(nextRound.id)}
                >
                  <Text
                    style={[
                      styles.bigBtnText,
                      { fontSize: fs(15) },
                      nextRound.attendeeIds.includes(myId) &&
                        styles.bigBtnTextSoft,
                    ]}
                  >
                    {nextRound.attendeeIds.includes(myId)
                      ? '참석 완료 (누르면 취소)'
                      : '버튼 한 번으로 참석하기'}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        )}

        {tab === 'play' && (
          <View style={styles.sectionGap}>
            <Pressable
              style={[styles.bigBtn, { backgroundColor: palette.accent }]}
              onPress={startNewGame}
            >
              <Text style={[styles.bigBtnText, { fontSize: fs(15) }]}>
                + 새 게임(라운딩) 시작하기
              </Text>
            </Pressable>

            <View style={styles.card}>
              <Text style={[styles.mutedText, { fontSize: fs(13) }]}>
                {formatDateKorean(activeScorecard.date)} ·{' '}
                {activeScorecard.status}
              </Text>
              <Text style={[styles.cardTitle, { fontSize: fs(17) }]}>
                {activeScorecard.title} (Par {parTotal})
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginVertical: 10 }}
              >
                {activeScorecard.pars.map((par, idx) => {
                  const active = idx === selectedHole;
                  return (
                    <Pressable
                      key={idx}
                      onPress={() => setSelectedHole(idx)}
                      style={[
                        styles.holeChip,
                        active && styles.holeChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.holeChipTitle,
                          { fontSize: fs(14) },
                          active && styles.holeChipTextActive,
                        ]}
                      >
                        {idx + 1}홀
                      </Text>
                      <Text
                        style={[
                          styles.holeChipSub,
                          active && styles.holeChipTextActive,
                        ]}
                      >
                        P{par}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={[styles.mutedText, { fontSize: fs(14) }]}>
                {selectedHole + 1}번 홀 · 기준 Par {currentPar}
              </Text>

              {activeScorecard.players.map((p, idx) => {
                const score = p.scores[selectedHole];
                const badge = getHoleScoreBadge(score, currentPar);
                const total = getPlayerTotal(p);
                return (
                  <View key={p.memberId} style={styles.scoreRow}>
                    <View>
                      <Text style={[styles.rowTitle, { fontSize: fs(16) }]}>
                        {p.name} · {badge.shortLabel}
                      </Text>
                      <Text style={[styles.mutedText, { fontSize: fs(13) }]}>
                        누적 {total}타 ({formatRelativeToPar(total - parTotal)})
                      </Text>
                    </View>
                    <View style={styles.stepper}>
                      <Pressable
                        style={styles.stepBtnMinus}
                        onPress={() => adjustScore(idx, -1)}
                      >
                        <Text style={styles.stepBtnMinusText}>−</Text>
                      </Pressable>
                      <Text style={[styles.scoreNum, { fontSize: fs(22) }]}>
                        {score}
                      </Text>
                      <Pressable
                        style={styles.stepBtnPlus}
                        onPress={() => adjustScore(idx, 1)}
                      >
                        <Text style={styles.stepBtnPlusText}>+</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {tab === 'ranking' && (
          <View style={styles.sectionGap}>
            <View style={styles.subTabBar}>
              {(
                [
                  ['byDate', '날짜별 우승'],
                  ['overall', '전체 회원 순위'],
                ] as const
              ).map(([id, label]) => (
                <Pressable
                  key={id}
                  style={[
                    styles.subTabBtn,
                    rankingSub === id && styles.subTabBtnActive,
                  ]}
                  onPress={() => setRankingSub(id)}
                >
                  <Text
                    style={[
                      styles.subTabText,
                      { fontSize: fs(14) },
                      rankingSub === id && styles.subTabTextActive,
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {rankingSub === 'byDate' ? (
              <View style={styles.sectionGap}>
                {dateGroups.map((group) => (
                  <View key={group.date} style={styles.card}>
                    <Text style={[styles.cardTitle, { fontSize: fs(16) }]}>
                      📅 {formatDateKorean(group.date)}
                    </Text>
                    {group.rounds.map((sc) => {
                      const standings = getRoundStandings(sc);
                      const winner = standings[0];
                      return (
                        <View key={sc.id} style={styles.itemBox}>
                          <Text style={[styles.rowTitle, { fontSize: fs(15) }]}>
                            [{sc.status}] {sc.title}
                          </Text>
                          {winner && (
                            <Text
                              style={[styles.accentValue, { fontSize: fs(14) }]}
                            >
                              🥇 우승: {winner.name} ({winner.total}타,{' '}
                              {formatRelativeToPar(winner.relative)})
                            </Text>
                          )}
                          <Pressable
                            style={styles.bigBtnSoft}
                            onPress={() => {
                              updateWs((cur) => ({
                                ...cur,
                                activeScorecardId: sc.id,
                              }));
                              setSelectedHole(0);
                              setTab('play');
                            }}
                          >
                            <Text
                              style={[
                                styles.bigBtnTextSoft,
                                { fontSize: fs(14) },
                              ]}
                            >
                              점수판 열기
                            </Text>
                          </Pressable>
                        </View>
                      );
                    })}
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.card}>
                <Text style={[styles.cardTitle, { fontSize: fs(17) }]}>
                  🏆 전체 회원 순위
                </Text>
                {[...ws.members]
                  .filter((m) => m.status === '활동')
                  .sort((a, b) => a.avgScore - b.avgScore)
                  .map((m, i) => (
                    <View key={m.id} style={styles.listRow}>
                      <Text style={[styles.rowTitle, { fontSize: fs(15) }]}>
                        {i === 0
                          ? '🥇'
                          : i === 1
                            ? '🥈'
                            : i === 2
                              ? '🥉'
                              : `${i + 1}위`}{' '}
                        {m.name} ({m.nickname})
                      </Text>
                      <Text style={[styles.accentValue, { fontSize: fs(16) }]}>
                        {m.avgScore}타
                      </Text>
                    </View>
                  ))}
              </View>
            )}
          </View>
        )}

        {tab === 'matches' && (
          <View style={styles.sectionGap}>
            <View style={styles.card}>
              <Text style={[styles.cardTitle, { fontSize: fs(17) }]}>
                {activeClub.name} 교류전 ({ws.matches.length}건)
              </Text>
              {ws.matches.map((m) => (
                <View key={m.id} style={styles.itemBox}>
                  <Text style={[styles.rowTitle, { fontSize: fs(16) }]}>
                    [{m.status}] {m.title}
                  </Text>
                  <Text style={[styles.mutedText, { fontSize: fs(13) }]}>
                    {formatDateKorean(m.date)} · {m.courseName}
                  </Text>
                  <Text style={[styles.bodyText, { fontSize: fs(14) }]}>
                    상대: {m.opponentClubName} ({m.format})
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.card}>
              <Text style={[styles.cardTitle, { fontSize: fs(17) }]}>
                다른 동호회 찾기
              </Text>
              {rawState.partnerClubs.map((club) => (
                <View key={club.id} style={styles.itemBox}>
                  <Text style={[styles.rowTitle, { fontSize: fs(16) }]}>
                    {club.name}
                  </Text>
                  <Text style={[styles.mutedText, { fontSize: fs(13) }]}>
                    {club.region} · {club.memberCount}명 · 평균 {club.avgScore}
                    타
                  </Text>
                  <Pressable
                    style={styles.bigBtnSoft}
                    onPress={() => requestInterclubMatch(club.id)}
                  >
                    <Text style={[styles.bigBtnTextSoft, { fontSize: fs(14) }]}>
                      친선 교류전 신청하기
                    </Text>
                  </Pressable>
                </View>
              ))}
            </View>
          </View>
        )}

        {tab === 'manage' && (
          <View style={styles.sectionGap}>
            <View style={styles.subTabBar}>
              {(
                [
                  ['members', '인원'],
                  ['reserve', '예약'],
                  ['settle', '정산'],
                  ['store', '스토어'],
                ] as const
              ).map(([id, label]) => (
                <Pressable
                  key={id}
                  style={[
                    styles.subTabBtn,
                    manageSub === id && styles.subTabBtnActive,
                  ]}
                  onPress={() => setManageSub(id)}
                >
                  <Text
                    style={[
                      styles.subTabText,
                      { fontSize: fs(14) },
                      manageSub === id && styles.subTabTextActive,
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {manageSub === 'members' && (
              <View style={styles.card}>
                <Text style={[styles.cardTitle, { fontSize: fs(17) }]}>
                  회원 관리 ({ws.members.length}명)
                </Text>
                {ws.members.map((m) => (
                  <View key={m.id} style={styles.itemBox}>
                    <Text style={[styles.rowTitle, { fontSize: fs(16) }]}>
                      {m.name} ({m.role}) · {m.status}
                    </Text>
                    <Text style={[styles.mutedText, { fontSize: fs(13) }]}>
                      {m.phone} · 평균 {m.avgScore}타
                    </Text>
                    {m.status === '가입대기' ? (
                      <Pressable
                        style={styles.bigBtn}
                        onPress={() => approveMember(m.id)}
                      >
                        <Text style={[styles.bigBtnText, { fontSize: fs(14) }]}>
                          가입 승인하기
                        </Text>
                      </Pressable>
                    ) : (
                      <Pressable
                        style={[
                          styles.bigBtnSoft,
                          !m.monthlyDuesPaid && styles.dangerBtn,
                        ]}
                        onPress={() => toggleDues(m.id)}
                      >
                        <Text
                          style={[
                            styles.bigBtnTextSoft,
                            { fontSize: fs(14) },
                            !m.monthlyDuesPaid && styles.dangerBtnText,
                          ]}
                        >
                          {m.monthlyDuesPaid
                            ? '회비 완납 ✓'
                            : '미납 (누르면 완납)'}
                        </Text>
                      </Pressable>
                    )}
                  </View>
                ))}
              </View>
            )}

            {manageSub === 'reserve' && (
              <View style={styles.card}>
                <Text style={[styles.cardTitle, { fontSize: fs(17) }]}>
                  라운딩 예약 · 출석
                </Text>
                {ws.reservations.map((r) => (
                  <View key={r.id} style={styles.itemBox}>
                    <Text style={[styles.rowTitle, { fontSize: fs(16) }]}>
                      [{r.status}] {r.title}
                    </Text>
                    <Text style={[styles.mutedText, { fontSize: fs(13) }]}>
                      {formatDateKorean(r.date)} · {r.time} · {r.courseName}
                    </Text>
                    {r.status === '모집중' && (
                      <Pressable
                        style={[
                          styles.bigBtn,
                          r.attendeeIds.includes(myId) && styles.bigBtnSoft,
                        ]}
                        onPress={() => toggleAttendance(r.id)}
                      >
                        <Text
                          style={[
                            styles.bigBtnText,
                            { fontSize: fs(14) },
                            r.attendeeIds.includes(myId) &&
                              styles.bigBtnTextSoft,
                          ]}
                        >
                          {r.attendeeIds.includes(myId)
                            ? '참석 완료 (취소)'
                            : '참석 신청하기'}
                        </Text>
                      </Pressable>
                    )}
                  </View>
                ))}
              </View>
            )}

            {manageSub === 'settle' && (
              <View style={styles.sectionGap}>
                <View style={styles.card}>
                  <Text style={[styles.cardTitle, { fontSize: fs(17) }]}>
                    회비 통장 잔액
                  </Text>
                  <Text style={[styles.balanceText, { fontSize: fs(26) }]}>
                    {formatWon(summary.balance)}
                  </Text>
                  <Pressable
                    style={styles.bigBtnSoft}
                    onPress={() =>
                      shareText(buildSettlementShareText(activeClub, summary))
                    }
                  >
                    <Text style={[styles.bigBtnTextSoft, { fontSize: fs(14) }]}>
                      정산 안내문 카톡 공유
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.card}>
                  <Text style={[styles.cardTitle, { fontSize: fs(17) }]}>
                    1/N 간편 정산 계산기
                  </Text>
                  <View style={styles.rowGap}>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={splitTotal}
                      onChangeText={setSplitTotal}
                      placeholder="총 금액"
                    />
                    <TextInput
                      style={[styles.input, { maxWidth: 90 }]}
                      keyboardType="numeric"
                      value={splitCount}
                      onChangeText={setSplitCount}
                      placeholder="인원"
                    />
                  </View>
                  <Text style={[styles.accentValue, { fontSize: fs(20) }]}>
                    1인당 {formatWon(split.perPerson)}
                  </Text>
                </View>
              </View>
            )}

            {manageSub === 'store' && (
              <View style={styles.card}>
                <Text style={[styles.cardTitle, { fontSize: fs(17) }]}>
                  동호회 스토어
                </Text>
                {ws.products.map((p) => (
                  <View key={p.id} style={styles.itemBox}>
                    <Text style={[styles.rowTitle, { fontSize: fs(16) }]}>
                      {p.emoji} {p.name}
                    </Text>
                    <Text style={[styles.mutedText, { fontSize: fs(13) }]}>
                      {formatWon(p.price)} · 재고 {p.stock}개
                    </Text>
                    <Pressable
                      style={styles.bigBtnSoft}
                      disabled={p.stock <= 0}
                      onPress={() => orderProduct(p.id)}
                    >
                      <Text style={[styles.bigBtnTextSoft, { fontSize: fs(14) }]}>
                        {p.stock > 0 ? '1개 주문 접수하기' : '품절'}
                      </Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* 하단 탭바 — 로그인 후 동호회를 선택한 뒤에만 표시 */}
      {hasSelectedClub && (
      <View style={styles.tabBar}>
        {(
          [
            ['home', '🏠', '홈'],
            ['play', '⛳', '라운딩'],
            ['ranking', '🏆', '랭킹'],
            ['matches', '🤝', '교류전'],
            ['manage', '📋', '관리'],
          ] as const
        ).map(([id, icon, label]) => {
          const active = tab === id;
          return (
            <Pressable
              key={id}
              onPress={() => setTab(id)}
              style={[styles.tabItem, active && styles.tabItemActive]}
            >
              <Text style={styles.tabIcon}>{icon}</Text>
              <Text
                style={[
                  styles.tabLabel,
                  { fontSize: Math.min(fs(12), 14) },
                  active && styles.tabLabelActive,
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: palette.surface,
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
    gap: 8,
  },
  brand: { fontWeight: '800', color: palette.primaryDark },
  brandSub: { color: palette.textSubtle, fontWeight: '600' },
  fontToggleGroup: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: palette.bg,
    padding: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.border,
  },
  fontToggleBtn: { paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8 },
  fontToggleBtnActive: { backgroundColor: palette.primary },
  fontToggleText: { fontWeight: '700', color: palette.textMuted },
  fontToggleTextActive: { color: '#FFFFFF' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  sectionGap: { gap: 14 },
  hero: {
    backgroundColor: palette.primary,
    borderRadius: 22,
    padding: 18,
    gap: 6,
  },
  heroSub: { color: palette.primarySoft, fontWeight: '600' },
  heroTitle: { color: '#FFFFFF', fontWeight: '800' },
  heroBody: { color: palette.primaryLight, marginBottom: 4 },
  kakaoBtn: {
    backgroundColor: '#FEE500',
    minHeight: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  kakaoBtnText: { color: '#191919', fontWeight: '800' },
  clubChip: {
    marginRight: 8,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.28)',
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  clubChipActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  clubChipTitle: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  clubChipSub: { color: palette.primarySoft, fontSize: 12, fontWeight: '600' },
  clubChipTextActive: { color: palette.primaryDark },
  card: {
    backgroundColor: palette.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: palette.border,
    gap: 10,
  },
  cardTitle: { fontWeight: '800', color: palette.text },
  bodyText: { color: palette.text, lineHeight: 22 },
  mutedText: { color: palette.textMuted },
  balanceText: { fontWeight: '800', color: palette.primary },
  accentValue: { fontWeight: '800', color: palette.primary, marginTop: 4 },
  bigBtn: {
    backgroundColor: palette.primary,
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  bigBtnText: { color: '#FFFFFF', fontWeight: '800' },
  bigBtnSoft: {
    backgroundColor: palette.primaryLight,
    minHeight: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  bigBtnTextSoft: { color: palette.primaryDark, fontWeight: '800' },
  dangerBtn: { backgroundColor: palette.dangerBg },
  dangerBtnText: { color: palette.danger },
  subTabBar: {
    flexDirection: 'row',
    backgroundColor: palette.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 4,
    gap: 4,
  },
  subTabBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subTabBtnActive: { backgroundColor: palette.primary },
  subTabText: { fontWeight: '800', color: palette.textMuted },
  subTabTextActive: { color: '#FFFFFF' },
  holeChip: {
    width: 60,
    height: 60,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: palette.border,
    backgroundColor: palette.bg,
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  holeChipActive: {
    backgroundColor: palette.primary,
    borderColor: palette.primary,
  },
  holeChipTitle: { fontWeight: '800', color: palette.text },
  holeChipSub: { fontSize: 12, color: palette.textSubtle, fontWeight: '600' },
  holeChipTextActive: { color: '#FFFFFF' },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: palette.bg,
    borderRadius: 14,
    padding: 12,
    marginTop: 4,
  },
  rowTitle: { fontWeight: '800', color: palette.text },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBtnMinus: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: palette.borderStrong,
    backgroundColor: palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnMinusText: { fontSize: 22, fontWeight: '800', color: palette.text },
  stepBtnPlus: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnPlusText: { fontSize: 22, fontWeight: '800', color: '#FFFFFF' },
  scoreNum: { width: 32, textAlign: 'center', fontWeight: '800' },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: palette.surfaceAlt,
  },
  itemBox: {
    backgroundColor: palette.bg,
    borderRadius: 14,
    padding: 12,
    gap: 6,
  },
  rowGap: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    minHeight: 46,
    borderWidth: 2,
    borderColor: palette.borderStrong,
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: palette.surface,
    fontSize: 15,
    fontWeight: '700',
    color: palette.text,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: palette.surface,
    borderTopWidth: 1,
    borderTopColor: palette.border,
    paddingHorizontal: 6,
    paddingVertical: 6,
    gap: 3,
  },
  tabItem: {
    flex: 1,
    minHeight: 58,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabItemActive: { backgroundColor: palette.primaryLight },
  tabIcon: { fontSize: 19 },
  tabLabel: { fontWeight: '800', color: palette.textMuted },
  tabLabelActive: { color: palette.primaryDark },
});
