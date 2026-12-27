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
  ROULETTE_MISSIONS,
  STANDARD_9HOLE_PARS,
  buildInviteMessage,
  buildSettlementShareText,
  calculateFinancialSummary,
  calculateSkinsGame,
  calculateTeamScramble,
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
  type FontScaleMode,
  type RoundScorecard,
} from '@parkgolf-one/shared';

type MainTab = 'home' | 'play' | 'ranking' | 'matches' | 'manage';
type PlaySubTab = 'score' | 'history' | 'fun';
type RankingSubTab = 'overall' | 'byDate';
type ManageSubTab = 'members' | 'reserve' | 'settle' | 'store';

export default function App() {
  return (
    <SafeAreaProvider>
      <ParkGolfOneMobileApp />
    </SafeAreaProvider>
  );
}

function ParkGolfOneMobileApp() {
  const [state, setState] = useState<AppState>(initialAppState);
  const [tab, setTab] = useState<MainTab>('home');
  const [playSub, setPlaySub] = useState<PlaySubTab>('score');
  const [rankingSub, setRankingSub] = useState<RankingSubTab>('overall');
  const [manageSub, setManageSub] = useState<ManageSubTab>('members');
  const [selectedHole, setSelectedHole] = useState(0);
  const [missionIdx, setMissionIdx] = useState(0);
  const [splitTotal, setSplitTotal] = useState('125000');
  const [splitCount, setSplitCount] = useState('6');

  const scale = fontScaleMultiplier[state.fontScale];
  const fs = (base: number) => Math.round(base * scale);

  const activeScorecard: RoundScorecard = useMemo(() => {
    return (
      state.scorecards.find((sc) => sc.id === state.activeScorecardId) ??
      state.scorecards[0] ??
      initialAppState.scorecards[0]
    );
  }, [state.activeScorecardId, state.scorecards]);

  const summary = useMemo(
    () =>
      calculateFinancialSummary(
        state.club,
        state.members,
        state.ledger,
        state.orders
      ),
    [state]
  );

  const skins = useMemo(
    () => calculateSkinsGame(activeScorecard),
    [activeScorecard]
  );
  const teamGame = useMemo(
    () => calculateTeamScramble(activeScorecard),
    [activeScorecard]
  );
  const dateGroups = useMemo(
    () => groupScorecardsByDate(state.scorecards),
    [state.scorecards]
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

  const toggleAttendance = (resId: string) => {
    setState((prev) => ({
      ...prev,
      reservations: prev.reservations.map((r) => {
        if (r.id !== resId) return r;
        const exists = r.attendeeIds.includes('m1');
        return {
          ...r,
          attendeeIds: exists
            ? r.attendeeIds.filter((id) => id !== 'm1')
            : [...r.attendeeIds, 'm1'],
        };
      }),
    }));
  };

  const toggleDues = (memberId: string) => {
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === memberId ? { ...m, monthlyDuesPaid: !m.monthlyDuesPaid } : m
      ),
    }));
  };

  const approveMember = (memberId: string) => {
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === memberId ? { ...m, status: '활동' } : m
      ),
    }));
  };

  const startNewGame = () => {
    const today = new Date().toISOString().slice(0, 10);
    const participants = state.members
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
      courseName: state.club.homeCourse,
      date: today,
      status: '진행중',
      pars: [...STANDARD_9HOLE_PARS],
      players: participants,
    };

    setState((prev) => ({
      ...prev,
      scorecards: [newCard, ...prev.scorecards],
      activeScorecardId: newCard.id,
    }));
    setSelectedHole(0);
    setPlaySub('score');
    Alert.alert('새 게임 시작', `${newCard.title}이 시작되었습니다.`);
  };

  const adjustScore = (playerIndex: number, delta: number) => {
    setState((prev) => ({
      ...prev,
      scorecards: prev.scorecards.map((sc) => {
        if (sc.id !== prev.activeScorecardId) return sc;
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
    const product = state.products.find((p) => p.id === productId);
    if (!product || product.stock <= 0) return;
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === productId ? { ...p, stock: p.stock - 1 } : p
      ),
      orders: [
        {
          id: `o-${Date.now()}`,
          productId,
          memberId: 'm1',
          qty: 1,
          totalAmount: product.price,
          status: '주문접수',
          createdAt: new Date().toISOString().slice(0, 10),
        },
        ...prev.orders,
      ],
    }));
    Alert.alert('주문 접수 완료', `${product.name} 1개가 접수되었습니다.`);
  };

  const requestInterclubMatch = (clubId: string) => {
    const club = state.partnerClubs.find((c) => c.id === clubId);
    if (!club) return;
    setState((prev) => ({
      ...prev,
      matches: [
        {
          id: `mt-${Date.now()}`,
          title: `${prev.club.name} vs ${club.name}`,
          hostClubName: prev.club.name,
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
        ...prev.matches,
      ],
    }));
    Alert.alert(
      '교류전 신청 완료',
      `${club.name}에 친선전 신청을 보냈습니다.`
    );
  };

  const nextRound = state.reservations.find((r) => r.status === '모집중');
  const parTotal = getParTotal(activeScorecard.pars);
  const currentPar = activeScorecard.pars[selectedHole];

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />

      {/* 헤더 + 글씨 크기 조절 */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.brand, { fontSize: fs(20) }]}>
            ⛳ PARKGOLF ONE
          </Text>
          <Text style={[styles.brandSub, { fontSize: fs(12) }]}>
            {state.club.name}
          </Text>
        </View>
        <View style={styles.fontToggleGroup}>
          {(['normal', 'large', 'xlarge'] as FontScaleMode[]).map((mode) => {
            const active = state.fontScale === mode;
            return (
              <Pressable
                key={mode}
                onPress={() =>
                  setState((prev) => ({ ...prev, fontScale: mode }))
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
        {tab === 'home' && (
          <View style={styles.sectionGap}>
            <View style={styles.hero}>
              <Text style={[styles.heroSub, { fontSize: fs(13) }]}>
                {state.club.region} · {state.club.homeCourse}
              </Text>
              <Text style={[styles.heroTitle, { fontSize: fs(22) }]}>
                {state.club.name}
              </Text>
              <Text style={[styles.heroBody, { fontSize: fs(14) }]}>
                오늘도 건강하고 즐거운 라운딩 되세요!
              </Text>
              <Pressable
                style={styles.kakaoBtn}
                onPress={() => shareText(buildInviteMessage(state.club))}
              >
                <Text style={[styles.kakaoBtnText, { fontSize: fs(15) }]}>
                  카카오톡으로 회원 초대하기
                </Text>
              </Pressable>
            </View>

            <View style={[styles.card, styles.noticeCard]}>
              <Text style={[styles.noticeLabel, { fontSize: fs(14) }]}>
                📢 동호회 공지 ({state.club.announcementDate})
              </Text>
              <Text style={[styles.bodyText, { fontSize: fs(15) }]}>
                {state.club.announcement}
              </Text>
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
                <Text style={[styles.bodyText, { fontSize: fs(14) }]}>
                  참가비 {formatWon(nextRound.feePerPerson)} · 신청{' '}
                  {nextRound.attendeeIds.length}/{nextRound.capacity}명
                </Text>
                <Pressable
                  style={[
                    styles.bigBtn,
                    nextRound.attendeeIds.includes('m1') && styles.bigBtnSoft,
                  ]}
                  onPress={() => toggleAttendance(nextRound.id)}
                >
                  <Text
                    style={[
                      styles.bigBtnText,
                      { fontSize: fs(15) },
                      nextRound.attendeeIds.includes('m1') &&
                        styles.bigBtnTextSoft,
                    ]}
                  >
                    {nextRound.attendeeIds.includes('m1')
                      ? '참석 완료 (누르면 취소)'
                      : '버튼 한 번으로 참석하기'}
                  </Text>
                </Pressable>
              </View>
            )}

            <View style={styles.card}>
              <Text style={[styles.cardTitle, { fontSize: fs(17) }]}>
                이번 달 회비 잔액
              </Text>
              <Text style={[styles.balanceText, { fontSize: fs(26) }]}>
                {formatWon(summary.balance)}
              </Text>
              <Text style={[styles.mutedText, { fontSize: fs(14) }]}>
                납부 {summary.paidMemberCount}명 · 미납{' '}
                {summary.unpaidMembers.length}명
              </Text>
            </View>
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

            <View style={styles.subTabBar}>
              {(
                [
                  ['score', '점수판'],
                  ['history', '날짜별'],
                  ['fun', '재미게임'],
                ] as const
              ).map(([id, label]) => (
                <Pressable
                  key={id}
                  style={[
                    styles.subTabBtn,
                    playSub === id && styles.subTabBtnActive,
                  ]}
                  onPress={() => setPlaySub(id)}
                >
                  <Text
                    style={[
                      styles.subTabText,
                      { fontSize: fs(14) },
                      playSub === id && styles.subTabTextActive,
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {playSub === 'score' && (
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
                          누적 {total}타 ({formatRelativeToPar(total - parTotal)}
                          )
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
            )}

            {playSub === 'history' && (
              <View style={styles.sectionGap}>
                {dateGroups.map((group) => (
                  <View key={group.date} style={styles.card}>
                    <Text style={[styles.cardTitle, { fontSize: fs(16) }]}>
                      📅 {formatDateKorean(group.date)} ({group.rounds.length}
                      게임)
                    </Text>
                    {group.rounds.map((sc) => {
                      const standings = getRoundStandings(sc);
                      const winner = standings[0];
                      return (
                        <View key={sc.id} style={styles.itemBox}>
                          <Text style={[styles.rowTitle, { fontSize: fs(15) }]}>
                            [{sc.status}] {sc.title}
                          </Text>
                          <Text style={[styles.mutedText, { fontSize: fs(13) }]}>
                            {sc.courseName}
                          </Text>
                          {winner && (
                            <Text
                              style={[styles.accentValue, { fontSize: fs(14) }]}
                            >
                              🥇 1위 {winner.name} ({winner.total}타)
                            </Text>
                          )}
                          <Pressable
                            style={styles.bigBtnSoft}
                            onPress={() => {
                              setState((prev) => ({
                                ...prev,
                                activeScorecardId: sc.id,
                              }));
                              setSelectedHole(0);
                              setPlaySub('score');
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
            )}

            {playSub === 'fun' && (
              <View style={styles.sectionGap}>
                <View style={styles.card}>
                  <Text style={[styles.cardTitle, { fontSize: fs(17) }]}>
                    스킨스 포인트 게임
                  </Text>
                  {Object.entries(skins.totals).map(([name, pts]) => (
                    <View key={name} style={styles.listRow}>
                      <Text style={[styles.rowTitle, { fontSize: fs(15) }]}>
                        {name}
                      </Text>
                      <Text style={[styles.accentValue, { fontSize: fs(17) }]}>
                        {pts}점
                      </Text>
                    </View>
                  ))}
                </View>

                <View style={styles.card}>
                  <Text style={[styles.cardTitle, { fontSize: fs(17) }]}>
                    청팀 vs 홍팀 베스트볼
                  </Text>
                  <Text style={[styles.bodyText, { fontSize: fs(15) }]}>
                    청팀 {teamGame.teamATotal}타 vs 홍팀 {teamGame.teamBTotal}타
                  </Text>
                  <Text style={[styles.accentValue, { fontSize: fs(16) }]}>
                    {teamGame.winnerLabel}
                  </Text>
                </View>

                <View style={[styles.card, styles.noticeCard]}>
                  <Text style={[styles.cardTitle, { fontSize: fs(17) }]}>
                    🎲 행운의 웃음 미션
                  </Text>
                  <Text style={[styles.bodyText, { fontSize: fs(16) }]}>
                    {ROULETTE_MISSIONS[missionIdx]}
                  </Text>
                  <Pressable
                    style={[styles.bigBtn, { backgroundColor: palette.accent }]}
                    onPress={() =>
                      setMissionIdx(
                        Math.floor(Math.random() * ROULETTE_MISSIONS.length)
                      )
                    }
                  >
                    <Text style={[styles.bigBtnText, { fontSize: fs(15) }]}>
                      다른 미션 뽑기
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        )}

        {tab === 'ranking' && (
          <View style={styles.sectionGap}>
            <View style={styles.subTabBar}>
              {(
                [
                  ['overall', '전체 회원 랭킹'],
                  ['byDate', '날짜별 우승 기록'],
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

            {rankingSub === 'overall' ? (
              <View style={styles.card}>
                <Text style={[styles.cardTitle, { fontSize: fs(17) }]}>
                  🏆 전체 회원 랭킹
                </Text>
                {[...state.members]
                  .filter((m) => m.status === '활동')
                  .sort((a, b) => a.avgScore - b.avgScore)
                  .map((m, i) => (
                    <View key={m.id} style={styles.listRow}>
                      <Text style={[styles.rowTitle, { fontSize: fs(15) }]}>
                        {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}위`}{' '}
                        {m.name} ({m.nickname})
                      </Text>
                      <Text style={[styles.accentValue, { fontSize: fs(16) }]}>
                        {m.avgScore}타
                      </Text>
                    </View>
                  ))}
              </View>
            ) : (
              <View style={styles.sectionGap}>
                {dateGroups.map((group) => (
                  <View key={group.date} style={styles.card}>
                    <Text style={[styles.cardTitle, { fontSize: fs(16) }]}>
                      📅 {formatDateKorean(group.date)}
                    </Text>
                    {group.rounds.map((sc) => {
                      const standings = getRoundStandings(sc);
                      return (
                        <View key={sc.id} style={styles.itemBox}>
                          <Text style={[styles.rowTitle, { fontSize: fs(15) }]}>
                            {sc.title}
                          </Text>
                          {standings.map((s, idx) => (
                            <Text
                              key={s.memberId}
                              style={[styles.bodyText, { fontSize: fs(14) }]}
                            >
                              {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}.`}{' '}
                              {s.name} · {s.total}타 (
                              {formatRelativeToPar(s.relative)})
                            </Text>
                          ))}
                        </View>
                      );
                    })}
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
                우리 동호회 교류전 ({state.matches.length}건)
              </Text>
              {state.matches.map((m) => (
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
              {state.partnerClubs.map((club) => (
                <View key={club.id} style={styles.itemBox}>
                  <Text style={[styles.rowTitle, { fontSize: fs(16) }]}>
                    {club.name}
                  </Text>
                  <Text style={[styles.mutedText, { fontSize: fs(13) }]}>
                    {club.region} · {club.memberCount}명 · 평균 {club.avgScore}
                    타
                  </Text>
                  <Text style={[styles.bodyText, { fontSize: fs(14) }]}>
                    {club.intro}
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
                  회원 관리 ({state.members.length}명)
                </Text>
                {state.members.map((m) => (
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
                {state.reservations.map((r) => (
                  <View key={r.id} style={styles.itemBox}>
                    <Text style={[styles.rowTitle, { fontSize: fs(16) }]}>
                      [{r.status}] {r.title}
                    </Text>
                    <Text style={[styles.mutedText, { fontSize: fs(13) }]}>
                      {formatDateKorean(r.date)} · {r.time} · {r.courseName}
                    </Text>
                    <Text style={[styles.bodyText, { fontSize: fs(14) }]}>
                      참가비 {formatWon(r.feePerPerson)} · 신청{' '}
                      {r.attendeeIds.length}/{r.capacity}명
                    </Text>
                    {r.status === '모집중' && (
                      <Pressable
                        style={[
                          styles.bigBtn,
                          r.attendeeIds.includes('m1') && styles.bigBtnSoft,
                        ]}
                        onPress={() => toggleAttendance(r.id)}
                      >
                        <Text
                          style={[
                            styles.bigBtnText,
                            { fontSize: fs(14) },
                            r.attendeeIds.includes('m1') &&
                              styles.bigBtnTextSoft,
                          ]}
                        >
                          {r.attendeeIds.includes('m1')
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
                  <Text style={[styles.mutedText, { fontSize: fs(13) }]}>
                    수입 {formatWon(summary.totalIncome)} · 지출{' '}
                    {formatWon(summary.totalExpense)}
                  </Text>
                  <Pressable
                    style={styles.bigBtnSoft}
                    onPress={() =>
                      shareText(buildSettlementShareText(state.club, summary))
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
                  <Text style={[styles.mutedText, { fontSize: fs(13) }]}>
                    총 금액 / 인원수 입력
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
                {state.products.map((p) => (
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

      {/* 하단 탭바 (5개 최상위 메뉴) */}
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
  heroBody: { color: palette.primaryLight, marginBottom: 8 },
  kakaoBtn: {
    backgroundColor: '#FEE500',
    minHeight: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kakaoBtnText: { color: '#191919', fontWeight: '800' },
  card: {
    backgroundColor: palette.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: palette.border,
    gap: 10,
  },
  noticeCard: {
    backgroundColor: '#FFFDF5',
    borderColor: '#E8CFA2',
  },
  noticeLabel: { fontWeight: '800', color: '#B34F15' },
  cardTitle: { fontWeight: '800', color: palette.text },
  bodyText: { color: palette.text, lineHeight: 22 },
  mutedText: { color: palette.textMuted },
  balanceText: { fontWeight: '800', color: palette.primary },
  accentValue: { fontWeight: '800', color: palette.primary, marginTop: 4 },
  bigBtn: {
    backgroundColor: palette.primary,
    minHeight: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  bigBtnText: { color: '#FFFFFF', fontWeight: '800' },
  bigBtnSoft: {
    backgroundColor: palette.primaryLight,
    minHeight: 48,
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
    minHeight: 48,
    borderWidth: 2,
    borderColor: palette.borderStrong,
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: palette.surface,
    fontSize: 16,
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
