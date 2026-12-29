'use client';

import React, { useMemo, useState } from 'react';
import {
  CalendarCheck,
  CalendarDays,
  ChevronRight,
  Flag,
  Flame,
  Handshake,
  Heart,
  KeyRound,
  MapPin,
  Megaphone,
  Pencil,
  Plus,
  Search,
  Share2,
  ShoppingBag,
  Trophy,
  Users,
  Wallet,
} from 'lucide-react';
import {
  REGION_OPTIONS,
  buildInviteMessage,
  calculateFinancialSummary,
  findClubByInviteCode,
  formatDateKorean,
  formatRelativeToPar,
  formatWon,
  getRoundStandings,
  type ClubInfo,
} from '@parkgolf-one/shared';
import {
  useAppStore,
  type MainTab,
  type ManageSubTab,
} from './AppStore';
import { Badge, BigButton, Card, FieldLabel, Modal, inputClassName } from './ui';

export function HomeView({
  mode = 'club',
  onNavigate,
  onOpenInvite,
}: {
  mode?: 'hub' | 'club';
  onNavigate: (tab: MainTab, sub?: ManageSubTab) => void;
  onOpenInvite: () => void;
}) {
  const {
    rawState,
    state,
    switchClub,
    joinClub,
    toggleLikeClub,
    setUserRegion,
    createClub,
    clearActiveClub,
    toggleAttendance,
    updateAnnouncement,
    selectScorecard,
    copyText,
  } = useAppStore();

  const [editingNotice, setEditingNotice] = useState(false);
  const [noticeDraft, setNoticeDraft] = useState(state.club.announcement);

  // 새 동호회 개설 모달
  const [openCreateClub, setOpenCreateClub] = useState(false);
  const [clubName, setClubName] = useState('');
  const [clubRegion, setClubRegion] = useState<string>(rawState.userRegion);
  const [clubCourse, setClubCourse] = useState('');
  const [clubDues, setClubDues] = useState(20000);
  const [clubOwner, setClubOwner] = useState(
    rawState.currentUser?.name || '김성호'
  );
  const [clubIntro, setClubIntro] = useState('');
  const [clubBank, setClubBank] = useState('');

  // 초대 코드 참여 모달
  const [openInviteCode, setOpenInviteCode] = useState(false);
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const matchedClubByCode = useMemo(
    () => findClubByInviteCode(rawState.clubs, inviteCodeInput),
    [inviteCodeInput, rawState.clubs]
  );

  const myClubs = useMemo(
    () =>
      rawState.myClubIds
        .map((id) => rawState.clubs.find((c) => c.id === id))
        .filter((c): c is ClubInfo => Boolean(c)),
    [rawState.clubs, rawState.myClubIds]
  );

  // 허브 화면용: 우리동네 / 전국 인기 동호회
  const localPopularClubs = useMemo(() => {
    const matched = rawState.clubs.filter(
      (c) =>
        c.areaGroup === rawState.userRegion ||
        c.region.includes(rawState.userRegion.split(' ')[0])
    );
    const list = matched.length > 0 ? matched : rawState.clubs;
    return [...list].sort((a, b) => b.likes - a.likes).slice(0, 4);
  }, [rawState.clubs, rawState.userRegion]);

  const nationalPopularClubs = useMemo(
    () =>
      [...rawState.clubs]
        .sort((a, b) => b.likes - a.likes || b.memberCount - a.memberCount)
        .slice(0, 4),
    [rawState.clubs]
  );

  // 우리 동호회 전용 데이터
  const summary = calculateFinancialSummary(
    state.club,
    state.members,
    state.ledger,
    state.orders
  );
  const activeMembersCount = state.members.filter(
    (m) => m.status === '활동'
  ).length;
  const pendingMembersCount = state.members.filter(
    (m) => m.status === '가입대기'
  ).length;
  const pendingOrdersCount = state.orders.filter(
    (o) => o.status === '주문접수'
  ).length;
  const nextRound = state.reservations.find((r) => r.status === '모집중');
  const nextMatch = state.matches.find(
    (m) => m.status === '확정' || m.status === '모집중' || m.status === '수락대기'
  );
  const recentRounds = useMemo(
    () =>
      [...state.scorecards]
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 3),
    [state.scorecards]
  );
  const myId = state.members[0]?.id ?? 'm1';
  const isAttendingNext = nextRound?.attendeeIds.includes(myId) ?? false;

  const renderClubCard = (club: ClubInfo, rank?: number) => {
    const isJoined = rawState.myClubIds.includes(club.id);

    return (
      <div
        key={club.id}
        className="flex flex-col justify-between rounded-2xl border-2 border-[#D6DDD4] bg-white p-4 transition hover:border-[#9EB5A5]"
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                {rank !== undefined && (
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#FAF3DC] text-[0.78rem] font-extrabold text-[#8A6500]">
                    {rank}
                  </span>
                )}
                <h3 className="truncate text-[1.03rem] font-extrabold text-[#14211A]">
                  {club.name}
                </h3>
                {club.badge && <Badge tone="gold">{club.badge}</Badge>}
              </div>
              <p className="mt-1 flex items-center gap-1 text-[0.84rem] text-[#4A5B52]">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#1B5E3A]" />
                {club.region} · {club.homeCourse}
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleLikeClub(club.id)}
              aria-label={`${club.name} 좋아요`}
              className="flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[#FCE8E6] px-2.5 py-1 text-[0.8rem] font-bold text-[#B42318] transition hover:bg-[#F9D5D2]"
            >
              <Heart className="h-3.5 w-3.5 fill-current" />
              <span className="tabular-nums">{club.likes}</span>
            </button>
          </div>

          <p className="mt-2 line-clamp-2 text-[0.88rem] leading-relaxed text-[#2D3B33]">
            {club.intro}
          </p>

          <div className="tabular-nums mt-2.5 flex flex-wrap gap-1.5 text-[0.8rem] font-bold text-[#4A5B52]">
            <span className="rounded-lg bg-[#F6F7F2] px-2 py-1">
              회원 {club.memberCount}명
            </span>
            <span className="rounded-lg bg-[#F6F7F2] px-2 py-1">
              평균 {club.avgScore}타
            </span>
            <span className="rounded-lg bg-[#F6F7F2] px-2 py-1">
              월회비 {formatWon(club.monthlyDues)}
            </span>
          </div>
        </div>

        <div className="mt-3 flex gap-2">
          {isJoined ? (
            <BigButton
              className="flex-1"
              variant="secondary"
              onClick={() => {
                switchClub(club.id);
                onNavigate('home');
              }}
            >
              이 동호회 열기
            </BigButton>
          ) : (
            <BigButton
              className="flex-1"
              onClick={() => {
                joinClub(club.id);
                onNavigate('home');
              }}
            >
              가입하고 시작하기
            </BigButton>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {mode === 'hub' ? (
        /* ───────── 로그인 후 · 동호회 선택 전 플랫폼 허브 ───────── */
        <>
          <section className="rounded-3xl bg-gradient-to-br from-[#1B5E3A] to-[#124229] p-5 text-white shadow-md sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[0.86rem] font-bold text-[#CFE6D8]">
                  {rawState.currentUser?.name}님, 반갑습니다!
                </p>
                <h1 className="mt-1 text-[1.45rem] font-extrabold tracking-tight sm:text-[1.65rem]">
                  {myClubs.length === 0
                    ? '어떻게 시작할까요?'
                    : '어느 동호회로 들어갈까요?'}
                </h1>
                <p className="mt-1 text-[0.92rem] text-[#E6F2EB]">
                  {myClubs.length === 0
                    ? '초대 코드로 바로 참여하거나, 우리동네 동호회 가입·개설을 선택하세요.'
                    : '내 동호회를 선택하거나 새 동호회를 개설하면 전용 메뉴가 열립니다.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setInviteCodeInput('');
                    setOpenInviteCode(true);
                  }}
                  className="inline-flex min-h-[2.95rem] cursor-pointer items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-[0.9rem] font-extrabold text-white transition hover:bg-white/25"
                >
                  <KeyRound className="h-4 w-4" />
                  초대 코드 입력
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setClubOwner(rawState.currentUser?.name || '김성호');
                    setOpenCreateClub(true);
                  }}
                  className="inline-flex min-h-[2.95rem] cursor-pointer items-center gap-1.5 rounded-xl bg-[#D96B27] px-4 py-2 text-[0.92rem] font-extrabold text-white shadow-sm transition hover:bg-[#C25C1D]"
                >
                  <Plus className="h-5 w-5" />
                  동호회 개설
                </button>
              </div>
            </div>

            {myClubs.length === 0 ? (
              <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
                <button
                  type="button"
                  onClick={() => {
                    setInviteCodeInput('');
                    setOpenInviteCode(true);
                  }}
                  className="flex cursor-pointer flex-col items-start rounded-2xl bg-white p-4 text-left text-[#14211A] shadow-sm transition hover:bg-[#F2F8F4]"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F1FD] text-[#174EA6]">
                    <KeyRound className="h-5 w-5" />
                  </span>
                  <p className="mt-3 text-[1.05rem] font-extrabold">
                    ① 초대 코드로 참여
                  </p>
                  <p className="mt-1 text-[0.84rem] text-[#4A5B52]">
                    카톡으로 받은 6자리 코드(예: SOL2026)로 바로 가입
                  </p>
                </button>
                <a
                  href="#local-clubs-section"
                  className="flex cursor-pointer flex-col items-start rounded-2xl bg-white p-4 text-left text-[#14211A] shadow-sm transition hover:bg-[#F2F8F4]"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E6F2EB] text-[#155E34]">
                    <Search className="h-5 w-5" />
                  </span>
                  <p className="mt-3 text-[1.05rem] font-extrabold">
                    ② 우리동네 동호회 가입
                  </p>
                  <p className="mt-1 text-[0.84rem] text-[#4A5B52]">
                    {rawState.userRegion} 근처 인기 동호회 둘러보고 가입
                  </p>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setClubOwner(rawState.currentUser?.name || '김성호');
                    setOpenCreateClub(true);
                  }}
                  className="flex cursor-pointer flex-col items-start rounded-2xl bg-white p-4 text-left text-[#14211A] shadow-sm transition hover:bg-[#FFF5EE]"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FDEEE4] text-[#B34F15]">
                    <Plus className="h-5 w-5" />
                  </span>
                  <p className="mt-3 text-[1.05rem] font-extrabold">
                    ③ 새 동호회 직접 개설
                  </p>
                  <p className="mt-1 text-[0.84rem] text-[#4A5B52]">
                    30초 만에 동호회를 만들고 카톡 초대 링크 발급
                  </p>
                </button>
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {myClubs.map((club) => (
                  <button
                    key={club.id}
                    type="button"
                    onClick={() => {
                      switchClub(club.id);
                      onNavigate('home');
                    }}
                    className="cursor-pointer rounded-2xl bg-white p-4 text-left text-[#14211A] shadow-sm transition hover:bg-[#F2F8F4]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[1.06rem] font-extrabold">
                        {club.name}
                      </span>
                      <ChevronRight className="h-5 w-5 shrink-0 text-[#1B5E3A]" />
                    </div>
                    <p className="mt-1 text-[0.84rem] text-[#4A5B52]">
                      {club.region} · {club.homeCourse} · {club.memberCount}명
                    </p>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* 우리동네 인기 동호회 */}
          <div id="local-clubs-section" className="scroll-mt-24">
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div>
                  <h2 className="flex items-center gap-2 text-[1.15rem] font-extrabold text-[#14211A]">
                    <MapPin className="h-5 w-5 text-[#1B5E3A]" />
                    우리동네 인기 동호회
                  </h2>
                  <p className="mt-0.5 text-[0.86rem] text-[#4A5B52]">
                    지역을 선택하면 가까운 인기 동호회를 바로 볼 수 있어요.
                  </p>
                </div>
                <select
                  aria-label="우리동네 지역 선택"
                  value={rawState.userRegion}
                  onChange={(e) => setUserRegion(e.target.value)}
                  className="min-h-[2.7rem] cursor-pointer rounded-xl border-2 border-[#C8D2C5] bg-[#F6F7F2] px-3 text-[0.9rem] font-extrabold text-[#14211A]"
                >
                  {REGION_OPTIONS.map((region) => (
                    <option key={region} value={region}>
                      {region}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                {localPopularClubs.map((club) => renderClubCard(club))}
              </div>
            </Card>
          </div>

          {/* 전국 인기 동호회 TOP */}
          <Card>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-[1.15rem] font-extrabold text-[#14211A]">
                  <Flame className="h-5 w-5 text-[#D96B27]" />
                  전국 인기 동호회
                </h2>
                <p className="mt-0.5 text-[0.86rem] text-[#4A5B52]">
                  전국에서 활발하게 운영 중인 추천 동호회입니다.
                </p>
              </div>
              <Badge tone="orange">전체 {rawState.clubs.length}개 동호회</Badge>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {nationalPopularClubs.map((club, idx) =>
                renderClubCard(club, idx + 1)
              )}
            </div>
          </Card>
        </>
      ) : (
        /* ───────── 우리 동호회 전용 홈 (우리 동호회 소식 중심!) ───────── */
        <>
          <section className="rounded-3xl bg-gradient-to-br from-[#1B5E3A] to-[#124229] p-5 text-white shadow-md sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[0.86rem] font-bold text-[#CFE6D8]">
                  {state.club.region} · {state.club.homeCourse}
                </p>
                <h1 className="mt-1 text-[1.45rem] font-extrabold tracking-tight sm:text-[1.65rem]">
                  {state.club.name}
                </h1>
                <p className="mt-1 text-[0.92rem] text-[#E6F2EB]">
                  {state.club.intro}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={clearActiveClub}
                  className="inline-flex min-h-[2.95rem] cursor-pointer items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-[0.88rem] font-extrabold text-white transition hover:bg-white/25"
                >
                  동호회 변경
                </button>
                <button
                  type="button"
                  onClick={onOpenInvite}
                  className="inline-flex min-h-[2.95rem] cursor-pointer items-center gap-1.5 rounded-xl bg-[#FEE500] px-4 py-2 text-[0.9rem] font-extrabold text-[#191919] shadow-sm transition hover:bg-[#F5DC00]"
                >
                  <Share2 className="h-4 w-4" />
                  카톡 초대
                </button>
              </div>
            </div>

            {/* 우리 동호회 핵심 지표 4칸 */}
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => onNavigate('manage', 'members')}
                className="cursor-pointer rounded-2xl bg-white/12 p-3 text-left transition hover:bg-white/20"
              >
                <p className="text-[0.76rem] text-[#CFE6D8]">활동 회원</p>
                <p className="tabular-nums mt-0.5 text-[1.2rem] font-extrabold">
                  {activeMembersCount}명
                </p>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('ranking')}
                className="cursor-pointer rounded-2xl bg-white/12 p-3 text-left transition hover:bg-white/20"
              >
                <p className="text-[0.76rem] text-[#CFE6D8]">누적 라운드</p>
                <p className="tabular-nums mt-0.5 text-[1.2rem] font-extrabold">
                  {state.scorecards.length}게임
                </p>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('manage', 'settlement')}
                className="cursor-pointer rounded-2xl bg-white/12 p-3 text-left transition hover:bg-white/20"
              >
                <p className="text-[0.76rem] text-[#CFE6D8]">회비 잔액</p>
                <p className="tabular-nums mt-0.5 text-[1.15rem] font-extrabold">
                  {Math.round(summary.balance / 10000)}만원
                </p>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('manage', 'store')}
                className="cursor-pointer rounded-2xl bg-white/12 p-3 text-left transition hover:bg-white/20"
              >
                <p className="text-[0.76rem] text-[#CFE6D8]">접수 주문</p>
                <p className="tabular-nums mt-0.5 text-[1.2rem] font-extrabold">
                  {pendingOrdersCount}건
                </p>
              </button>
            </div>
          </section>

          {/* 우리 동호회 공지사항 */}
          <Card className="border-[#E8CFA2] bg-[#FFFDF5]">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-[#B34F15]">
                <Megaphone className="h-5 w-5 shrink-0" />
                <h2 className="text-[1.06rem] font-extrabold">
                  우리 동호회 공지
                </h2>
                <Badge tone="orange">{state.club.announcementDate}</Badge>
              </div>
              <button
                type="button"
                onClick={() => {
                  setNoticeDraft(state.club.announcement);
                  setEditingNotice(true);
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[0.82rem] font-bold text-[#4A5B52] hover:bg-[#F5EEDB]"
              >
                <Pencil className="h-3.5 w-3.5" />
                수정
              </button>
            </div>
            <p className="mt-2 text-[0.98rem] font-medium leading-relaxed text-[#243129]">
              {state.club.announcement}
            </p>
          </Card>

          {/* 빠른 실행 4버튼 */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              {
                label: '라운딩',
                sub: '점수판·새 게임',
                icon: Flag,
                color: 'bg-[#E6F2EB] text-[#155E34]',
                action: () => onNavigate('play'),
              },
              {
                label: '랭킹',
                sub: '날짜별 우승·순위',
                icon: Trophy,
                color: 'bg-[#FAF3DC] text-[#8A6500]',
                action: () => onNavigate('ranking'),
              },
              {
                label: '예약·출석',
                sub: '참석 체크',
                icon: CalendarCheck,
                color: 'bg-[#FDEEE4] text-[#B34F15]',
                action: () => onNavigate('manage', 'reservations'),
              },
              {
                label: '회비·정산',
                sub: '1/N 자동 계산',
                icon: Wallet,
                color: 'bg-[#E8F1FD] text-[#174EA6]',
                action: () => onNavigate('manage', 'settlement'),
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.action}
                  className="flex min-h-[6rem] cursor-pointer flex-col items-start justify-between rounded-2xl border border-[#D6DDD4] bg-white p-4 text-left shadow-[0_2px_8px_rgba(20,33,26,0.03)] transition hover:border-[#1B5E3A] hover:shadow-md active:scale-[0.99]"
                >
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="mt-2">
                    <p className="text-[0.98rem] font-extrabold text-[#14211A]">
                      {item.label}
                    </p>
                    <p className="text-[0.78rem] text-[#4A5B52]">{item.sub}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* 다가오는 우리 동호회 라운딩 */}
          {nextRound && (
            <Card>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge tone="green">다가오는 라운딩</Badge>
                  <h2 className="text-[1.08rem] font-extrabold">
                    {nextRound.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('manage', 'reservations')}
                  className="inline-flex cursor-pointer items-center text-[0.85rem] font-bold text-[#1B5E3A]"
                >
                  전체보기 <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 rounded-xl bg-[#F6F7F2] p-3.5 text-[0.95rem] text-[#243129]">
                <p className="font-bold">
                  {formatDateKorean(nextRound.date)} · {nextRound.time}
                </p>
                <p className="mt-1 text-[#4A5B52]">{nextRound.courseName}</p>
                <p className="tabular-nums mt-1 text-[#4A5B52]">
                  참가비 {formatWon(nextRound.feePerPerson)} · 현재{' '}
                  <strong className="text-[#1B5E3A]">
                    {nextRound.attendeeIds.length} / {nextRound.capacity}명
                  </strong>{' '}
                  신청
                </p>
                {nextRound.note && (
                  <p className="mt-1 text-[0.86rem] text-[#687A70]">
                    안내: {nextRound.note}
                  </p>
                )}
              </div>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <BigButton
                  className="flex-1"
                  variant={isAttendingNext ? 'secondary' : 'primary'}
                  onClick={() => toggleAttendance(nextRound.id, myId)}
                >
                  {isAttendingNext
                    ? '참석 완료 (누르면 취소)'
                    : '버튼 한 번으로 참석하기'}
                </BigButton>
                <BigButton
                  variant="outline"
                  onClick={() =>
                    copyText(buildInviteMessage(state.club), '카톡 초대 안내문')
                  }
                >
                  <Share2 className="h-4 w-4" />
                  카톡 공유
                </BigButton>
              </div>
            </Card>
          )}

          {/* 우리 동호회 최근 라운딩 소식 */}
          <Card>
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-[#B8860B]" />
                <h2 className="text-[1.1rem] font-extrabold">
                  우리 동호회 최근 라운딩 소식
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('ranking')}
                className="inline-flex cursor-pointer items-center text-[0.85rem] font-bold text-[#1B5E3A]"
              >
                날짜별 우승 <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2.5">
              {recentRounds.map((sc) => {
                const standings = getRoundStandings(sc);
                const winner = standings[0];
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      selectScorecard(sc.id);
                      onNavigate('play');
                    }}
                    className="flex w-full cursor-pointer flex-col justify-between gap-2 rounded-2xl border border-[#E2E7DF] bg-[#FAFBF8] p-3.5 text-left transition hover:border-[#1B5E3A] sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="flex items-center gap-1 text-[0.82rem] font-bold text-[#1B5E3A]">
                          <CalendarDays className="h-3.5 w-3.5" />
                          {formatDateKorean(sc.date)}
                        </span>
                        <Badge
                          tone={sc.status === '완료' ? 'green' : 'orange'}
                        >
                          {sc.status}
                        </Badge>
                      </div>
                      <p className="mt-1 text-[1rem] font-extrabold text-[#14211A]">
                        {sc.title}
                      </p>
                      <p className="text-[0.84rem] text-[#4A5B52]">
                        {sc.courseName} · 참가 {sc.players.length}명
                      </p>
                    </div>
                    {winner && (
                      <div className="shrink-0 rounded-xl bg-[#FAF3DC] px-3 py-2 text-left sm:text-right">
                        <p className="text-[0.76rem] font-bold text-[#8A6500]">
                          🥇 우승
                        </p>
                        <p className="tabular-nums text-[0.94rem] font-extrabold text-[#8A6500]">
                          {winner.name} ({winner.total}타,{' '}
                          {formatRelativeToPar(winner.relative)})
                        </p>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </Card>

          {/* 우리 동호회 운영 알림 & 교류전 */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card>
              <div className="flex items-center justify-between">
                <h2 className="text-[1.05rem] font-extrabold">
                  우리 동호회 운영 알림
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('manage', 'settlement')}
                  className="inline-flex cursor-pointer items-center text-[0.85rem] font-bold text-[#1B5E3A]"
                >
                  관리 가기 <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 space-y-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('manage', 'settlement')}
                  className="flex w-full cursor-pointer items-center justify-between rounded-xl bg-[#F6F7F2] px-3.5 py-3 text-left text-[0.9rem] font-bold"
                >
                  <span className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-[#1B5E3A]" />
                    회비 납부 {summary.paidMemberCount}명 / 미납{' '}
                    <span className="text-[#B42318]">
                      {summary.unpaidMembers.length}명
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-[#4A5B52]" />
                </button>
                {pendingMembersCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigate('manage', 'members')}
                    className="flex w-full cursor-pointer items-center justify-between rounded-xl bg-[#E8F1FD] px-3.5 py-3 text-left text-[0.9rem] font-bold text-[#174EA6]"
                  >
                    <span className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      가입 승인 대기 {pendingMembersCount}명
                    </span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('manage', 'store')}
                  className="flex w-full cursor-pointer items-center justify-between rounded-xl bg-[#FDEEE4] px-3.5 py-3 text-left text-[0.9rem] font-bold text-[#B34F15]"
                >
                  <span className="flex items-center gap-2">
                    <ShoppingBag className="h-4 w-4" />
                    스토어 접수 주문 {pendingOrdersCount}건
                  </span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 text-[1.05rem] font-extrabold">
                  <Handshake className="h-5 w-5 text-[#1B5E3A]" />
                  우리 동호회 교류전 소식
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('matches')}
                  className="inline-flex cursor-pointer items-center text-[0.85rem] font-bold text-[#1B5E3A]"
                >
                  전체보기 <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              {nextMatch ? (
                <div className="mt-3 rounded-2xl bg-[#F6F7F2] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-[#14211A]">
                      {nextMatch.title}
                    </span>
                    <Badge
                      tone={nextMatch.status === '확정' ? 'green' : 'orange'}
                    >
                      {nextMatch.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[0.86rem] text-[#4A5B52]">
                    {formatDateKorean(nextMatch.date)} · {nextMatch.time}
                  </p>
                  <p className="text-[0.86rem] text-[#4A5B52]">
                    상대: {nextMatch.opponentClubName} ({nextMatch.format})
                  </p>
                </div>
              ) : (
                <p className="mt-3 rounded-2xl bg-[#F6F7F2] p-4 text-[0.9rem] text-[#4A5B52]">
                  예정된 교류전이 없습니다. 교류전 메뉴에서 신청해보세요!
                </p>
              )}
              <BigButton
                variant="secondary"
                className="mt-3 w-full"
                onClick={() => onNavigate('matches')}
              >
                교류전 일정 보기
              </BigButton>
            </Card>
          </div>
        </>
      )}

      {/* 초대 코드로 동호회 참여 모달 */}
      <Modal
        open={openInviteCode}
        title="초대 코드로 동호회 참여"
        onClose={() => setOpenInviteCode(false)}
      >
        <div className="space-y-4">
          <p className="text-[0.9rem] text-[#4A5B52]">
            총무님이나 지인에게 카카오톡으로 받은 초대 코드를 입력하세요.
            <br />
            <span className="text-[0.82rem] text-[#687A70]">
              체험용 코드: <strong>SOL2026</strong>, <strong>SUN2026</strong>,{' '}
              <strong>MOK2026</strong>
            </span>
          </p>
          <div>
            <FieldLabel htmlFor="invite-code-input">초대 코드</FieldLabel>
            <input
              id="invite-code-input"
              className={`${inputClassName} uppercase tracking-widest`}
              value={inviteCodeInput}
              onChange={(e) => setInviteCodeInput(e.target.value)}
              placeholder="예: SOL2026"
            />
          </div>

          {inviteCodeInput.trim().length > 0 &&
            (matchedClubByCode ? (
              <div className="rounded-2xl border-2 border-[#CFE6D8] bg-[#F2F8F4] p-4">
                <p className="text-[0.82rem] font-bold text-[#155E34]">
                  초대 코드와 일치하는 동호회를 찾았어요!
                </p>
                <p className="mt-1 text-[1.1rem] font-extrabold text-[#124229]">
                  {matchedClubByCode.name}
                </p>
                <p className="mt-0.5 text-[0.86rem] text-[#4A5B52]">
                  {matchedClubByCode.region} · {matchedClubByCode.homeCourse} ·
                  회원 {matchedClubByCode.memberCount}명
                </p>
                <BigButton
                  className="mt-3 w-full"
                  onClick={() => {
                    joinClub(matchedClubByCode.id);
                    setOpenInviteCode(false);
                    onNavigate('home');
                  }}
                >
                  이 동호회에 참여하고 시작하기
                </BigButton>
              </div>
            ) : (
              <p className="rounded-xl bg-[#FCE8E6] p-3 text-[0.88rem] font-bold text-[#A42218]">
                일치하는 초대 코드가 없습니다. 철자를 다시 확인해 주세요.
              </p>
            ))}
        </div>
      </Modal>

      {/* 새 동호회 개설 모달 */}
      <Modal
        open={openCreateClub}
        title="새 파크골프 동호회 개설"
        onClose={() => setOpenCreateClub(false)}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!clubName.trim() || !clubCourse.trim()) return;
            createClub({
              name: clubName,
              region: clubRegion,
              homeCourse: clubCourse,
              monthlyDues: clubDues,
              ownerName: clubOwner,
              intro: clubIntro,
              bankAccount: clubBank,
            });
            setClubName('');
            setClubCourse('');
            setClubIntro('');
            setClubBank('');
            setOpenCreateClub(false);
            onNavigate('home');
          }}
        >
          <div>
            <FieldLabel htmlFor="c-name">동호회 이름</FieldLabel>
            <input
              id="c-name"
              className={inputClassName}
              value={clubName}
              onChange={(e) => setClubName(e.target.value)}
              placeholder="예: 상암 노을 파크골프회"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="c-region">활동 지역</FieldLabel>
              <select
                id="c-region"
                className={inputClassName}
                value={clubRegion}
                onChange={(e) => setClubRegion(e.target.value)}
              >
                {REGION_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="c-dues">월 회비 (원)</FieldLabel>
              <input
                id="c-dues"
                type="number"
                className={inputClassName}
                value={clubDues}
                onChange={(e) => setClubDues(Number(e.target.value) || 0)}
              />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="c-course">주 활동 구장</FieldLabel>
            <input
              id="c-course"
              className={inputClassName}
              value={clubCourse}
              onChange={(e) => setClubCourse(e.target.value)}
              placeholder="예: 난지 한강 파크골프장"
              required
            />
          </div>
          <div>
            <FieldLabel htmlFor="c-owner">개설자(회장) 이름</FieldLabel>
            <input
              id="c-owner"
              className={inputClassName}
              value={clubOwner}
              onChange={(e) => setClubOwner(e.target.value)}
              required
            />
          </div>
          <div>
            <FieldLabel htmlFor="c-intro">동호회 소개</FieldLabel>
            <textarea
              id="c-intro"
              rows={2}
              className={inputClassName}
              value={clubIntro}
              onChange={(e) => setClubIntro(e.target.value)}
              placeholder="예: 누구나 편하게 웃으며 운동하는 동네 모임입니다."
            />
          </div>
          <div>
            <FieldLabel htmlFor="c-bank">회비 계좌 (선택)</FieldLabel>
            <input
              id="c-bank"
              className={inputClassName}
              value={clubBank}
              onChange={(e) => setClubBank(e.target.value)}
              placeholder="예: 농협 302-xxxx-xxxx (총무)"
            />
          </div>
          <div className="flex gap-2">
            <BigButton
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setOpenCreateClub(false)}
            >
              취소
            </BigButton>
            <BigButton type="submit" className="flex-1">
              동호회 개설하기
            </BigButton>
          </div>
        </form>
      </Modal>

      {/* 공지 수정 모달 */}
      <Modal
        open={editingNotice}
        title={`${state.club.name} 공지 수정`}
        onClose={() => setEditingNotice(false)}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!noticeDraft.trim()) return;
            updateAnnouncement(noticeDraft.trim());
            setEditingNotice(false);
          }}
        >
          <div>
            <FieldLabel htmlFor="notice-text">공지 내용</FieldLabel>
            <textarea
              id="notice-text"
              rows={4}
              value={noticeDraft}
              onChange={(e) => setNoticeDraft(e.target.value)}
              className={inputClassName}
            />
          </div>
          <div className="flex gap-2">
            <BigButton
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setEditingNotice(false)}
            >
              취소
            </BigButton>
            <BigButton type="submit" className="flex-1">
              저장하기
            </BigButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
