'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  STANDARD_9HOLE_PARS,
  createClubWorkspace,
  initialAppState,
  type AppState,
  type ClubInfo,
  type ClubWorkspace,
  type FontScaleMode,
  type InterclubMatch,
  type LedgerEntry,
  type MatchFormat,
  type MatchStatus,
  type Member,
  type MemberRole,
  type OrderStatus,
  type PartnerClub,
  type Reservation,
  type RoundScorecard,
  type StoreCategory,
  type StoreProduct,
  type UserProfile,
} from '@parkgolf-one/shared';

const STORAGE_KEY = 'parkgolf_one_state_v3';

export type MainTab = 'home' | 'play' | 'ranking' | 'matches' | 'manage';
export type ManageSubTab = 'members' | 'reservations' | 'settlement' | 'store';

/**
 * 현재 선택된 동호회 컨텍스트가 평탄화된 뷰 상태
 * (라운딩·랭킹·교류전·모임관리 화면이 별도 수정 없이 선택된 동호회 데이터를 다루도록 지원)
 */
export interface ActiveClubViewState extends ClubWorkspace {
  club: ClubInfo;
  partnerClubs: PartnerClub[];
  fontScale: FontScaleMode;
}

interface AppContextValue {
  rawState: AppState;
  state: ActiveClubViewState;
  activeScorecard: RoundScorecard;
  hydrated: boolean;
  toast: string | null;
  showToast: (msg: string) => void;
  copyText: (text: string, label?: string) => Promise<void>;
  setFontScale: (mode: FontScaleMode) => void;
  setUserRegion: (region: string) => void;
  login: (input: {
    name: string;
    phone: string;
    region: string;
    provider: UserProfile['provider'];
    isNewUser?: boolean;
  }) => void;
  logout: () => void;
  clearActiveClub: () => void;
  switchClub: (clubId: string) => void;
  joinClub: (clubId: string) => void;
  toggleLikeClub: (clubId: string) => void;
  createClub: (input: {
    name: string;
    region: string;
    homeCourse: string;
    monthlyDues: number;
    intro: string;
    ownerName: string;
    bankAccount?: string;
  }) => string;
  updateAnnouncement: (text: string) => void;
  addMember: (input: {
    name: string;
    nickname: string;
    phone: string;
    role: MemberRole;
    handicap: number;
    note?: string;
  }) => void;
  toggleMemberDues: (memberId: string) => void;
  approveMember: (memberId: string) => void;
  updateMemberStatus: (memberId: string, status: Member['status']) => void;
  addReservation: (input: {
    title: string;
    courseName: string;
    region: string;
    date: string;
    time: string;
    feePerPerson: number;
    capacity: number;
    note: string;
  }) => void;
  toggleAttendance: (reservationId: string, memberId: string) => void;
  addLedgerEntry: (input: Omit<LedgerEntry, 'id'>) => void;
  toggleLedgerSettled: (entryId: string) => void;
  addProduct: (input: Omit<StoreProduct, 'id'>) => void;
  createOrder: (productId: string, memberId: string, qty: number) => boolean;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  selectScorecard: (scorecardId: string) => void;
  createScorecard: (input: {
    title: string;
    courseName: string;
    date: string;
    playerIds: string[];
    memo?: string;
  }) => string | null;
  toggleScorecardStatus: (scorecardId: string) => void;
  deleteScorecard: (scorecardId: string) => void;
  adjustScore: (playerIndex: number, holeIndex: number, delta: number) => void;
  resetScorecard: () => void;
  createMatchRequest: (input: {
    title: string;
    opponentClubId: string;
    date: string;
    time: string;
    courseName: string;
    region: string;
    playersPerTeam: number;
    format: MatchFormat;
    message: string;
  }) => void;
  updateMatchStatus: (
    matchId: string,
    status: MatchStatus,
    resultText?: string
  ) => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function getActiveWorkspaceFromState(raw: AppState): ClubWorkspace {
  if (raw.activeClubId && raw.clubWorkspaces[raw.activeClubId]) {
    return raw.clubWorkspaces[raw.activeClubId];
  }
  const fallbackId = raw.clubs[0]?.id;
  if (fallbackId && raw.clubWorkspaces[fallbackId]) {
    return raw.clubWorkspaces[fallbackId];
  }
  return Object.values(raw.clubWorkspaces)[0];
}

function generateInviteCode(name: string): string {
  const letters = name
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 3);
  const rand = Math.floor(100 + Math.random() * 900);
  return `${letters || 'PG'}${rand}`;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [rawState, setRawState] = useState<AppState>(initialAppState);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<AppState>;
        if (
          parsed &&
          Array.isArray(parsed.clubs) &&
          parsed.clubs.length > 0 &&
          parsed.clubWorkspaces
        ) {
          setRawState({
            ...initialAppState,
            ...parsed,
            currentUser: parsed.currentUser ?? null,
            activeClubId:
              parsed.activeClubId &&
              parsed.clubs.some((c) => c.id === parsed.activeClubId)
                ? parsed.activeClubId
                : null,
            myClubIds: Array.isArray(parsed.myClubIds)
              ? parsed.myClubIds
              : initialAppState.myClubIds,
          });
        }
      }
    } catch {
      // ignore corrupted local storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-font-scale', rawState.fontScale);
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rawState));
    } catch {
      // ignore storage quota errors
    }
  }, [rawState, hydrated]);

  const activeClub = useMemo(() => {
    return (
      rawState.clubs.find((c) => c.id === rawState.activeClubId) ??
      rawState.clubs[0] ??
      initialAppState.clubs[0]
    );
  }, [rawState.activeClubId, rawState.clubs]);

  const activeWorkspace = useMemo(
    () => getActiveWorkspaceFromState(rawState),
    [rawState]
  );

  const state: ActiveClubViewState = useMemo(
    () => ({
      club: activeClub,
      ...activeWorkspace,
      partnerClubs: rawState.partnerClubs,
      fontScale: rawState.fontScale,
    }),
    [activeClub, activeWorkspace, rawState.fontScale, rawState.partnerClubs]
  );

  const activeScorecard = useMemo(() => {
    return (
      activeWorkspace.scorecards.find(
        (sc) => sc.id === activeWorkspace.activeScorecardId
      ) ?? activeWorkspace.scorecards[0]
    );
  }, [activeWorkspace.activeScorecardId, activeWorkspace.scorecards]);

  const updateActiveWorkspace = useCallback(
    (updater: (ws: ClubWorkspace) => ClubWorkspace) => {
      setRawState((prev) => {
        const targetId = prev.activeClubId;
        if (!targetId) return prev;
        const cur = getActiveWorkspaceFromState(prev);
        return {
          ...prev,
          clubWorkspaces: {
            ...prev.clubWorkspaces,
            [targetId]: updater(cur),
          },
        };
      });
    },
    []
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const copyText = useCallback(
    async (text: string, label = '문구') => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(`${label}가 복사되었습니다. 카카오톡에 붙여넣으세요!`);
      } catch {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showToast(`${label}가 복사되었습니다. 카카오톡에 붙여넣으세요!`);
      }
    },
    [showToast]
  );

  const setFontScale = useCallback(
    (mode: FontScaleMode) => {
      setRawState((prev) => ({ ...prev, fontScale: mode }));
      const label =
        mode === 'normal'
          ? '보통 글씨'
          : mode === 'large'
            ? '큰 글씨'
            : '아주 큰 글씨';
      showToast(`${label} 모드로 변경되었습니다.`);
    },
    [showToast]
  );

  const setUserRegion = useCallback((region: string) => {
    setRawState((prev) => ({ ...prev, userRegion: region }));
  }, []);

  const login = useCallback(
    (input: {
      name: string;
      phone: string;
      region: string;
      provider: UserProfile['provider'];
      isNewUser?: boolean;
    }) => {
      const user: UserProfile = {
        id: makeId('u'),
        name: input.name.trim() || '김성호',
        phone: input.phone.trim() || '010-2345-6789',
        region: input.region || rawState.userRegion,
        provider: input.provider,
      };
      setRawState((prev) => ({
        ...prev,
        currentUser: user,
        userRegion: user.region,
        activeClubId: null,
        myClubIds: input.isNewUser
          ? []
          : prev.myClubIds.length > 0
            ? prev.myClubIds
            : initialAppState.myClubIds,
      }));
      showToast(
        input.isNewUser
          ? `${user.name}님, 가입을 환영합니다! 동호회를 참여하거나 개설해보세요.`
          : `${user.name}님, 반갑습니다! 동호회를 선택해주세요.`
      );
    },
    [rawState.userRegion, showToast]
  );

  const logout = useCallback(() => {
    setRawState((prev) => ({
      ...prev,
      currentUser: null,
      activeClubId: null,
    }));
    showToast('로그아웃되었습니다.');
  }, [showToast]);

  const clearActiveClub = useCallback(() => {
    setRawState((prev) => ({ ...prev, activeClubId: null }));
  }, []);

  const switchClub = useCallback(
    (clubId: string) => {
      const target = rawState.clubs.find((c) => c.id === clubId);
      if (!target) return;
      setRawState((prev) => ({ ...prev, activeClubId: clubId }));
      showToast(`"${target.name}" 동호회로 전환했습니다.`);
    },
    [rawState.clubs, showToast]
  );

  const joinClub = useCallback(
    (clubId: string) => {
      const target = rawState.clubs.find((c) => c.id === clubId);
      if (!target) return;
      setRawState((prev) => {
        const already = prev.myClubIds.includes(clubId);
        const existingWs =
          prev.clubWorkspaces[clubId] ??
          createClubWorkspace(target, target.ownerName);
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
            [clubId]: existingWs,
          },
        };
      });
      showToast(`"${target.name}"에 가입하고 바로 전환했습니다! 🎉`);
    },
    [rawState.clubs, showToast]
  );

  const toggleLikeClub = useCallback((clubId: string) => {
    setRawState((prev) => ({
      ...prev,
      clubs: prev.clubs.map((c) =>
        c.id === clubId ? { ...c, likes: c.likes + 1 } : c
      ),
    }));
  }, []);

  const createClub = useCallback(
    (input: {
      name: string;
      region: string;
      homeCourse: string;
      monthlyDues: number;
      intro: string;
      ownerName: string;
      bankAccount?: string;
    }) => {
      const id = makeId('club');
      const newClub: ClubInfo = {
        id,
        name: input.name.trim(),
        region: input.region.trim(),
        areaGroup: input.region.trim(),
        homeCourse: input.homeCourse.trim(),
        foundedYear: new Date().getFullYear(),
        monthlyDues: input.monthlyDues || 0,
        bankAccount: input.bankAccount?.trim() || '개설 후 총무 계좌를 등록하세요',
        inviteCode: generateInviteCode(input.name),
        announcement: `${input.name.trim()} 개설을 축하합니다! 첫 라운딩 일정을 등록해보세요.`,
        announcementDate: getTodayIso(),
        intro:
          input.intro.trim() ||
          '함께 웃고 건강하게 운동하는 새 파크골프 동호회입니다.',
        badge: '신규',
        avgScore: 33,
        memberCount: 1,
        likes: 1,
        ownerName: input.ownerName.trim() || '김성호',
      };
      const newWorkspace = createClubWorkspace(newClub, newClub.ownerName);

      setRawState((prev) => ({
        ...prev,
        clubs: [newClub, ...prev.clubs],
        myClubIds: [id, ...prev.myClubIds],
        activeClubId: id,
        clubWorkspaces: {
          ...prev.clubWorkspaces,
          [id]: newWorkspace,
        },
      }));
      showToast(`"${newClub.name}" 동호회가 개설되었습니다! 🎉`);
      return id;
    },
    [showToast]
  );

  const updateAnnouncement = useCallback(
    (text: string) => {
      setRawState((prev) => ({
        ...prev,
        clubs: prev.clubs.map((c) =>
          c.id === prev.activeClubId
            ? { ...c, announcement: text, announcementDate: getTodayIso() }
            : c
        ),
      }));
      showToast('공지사항이 저장되었습니다.');
    },
    [showToast]
  );

  const addMember = useCallback(
    (input: {
      name: string;
      nickname: string;
      phone: string;
      role: MemberRole;
      handicap: number;
      note?: string;
    }) => {
      const newMember: Member = {
        id: makeId('m'),
        name: input.name.trim(),
        nickname: input.nickname.trim() || input.name.trim(),
        phone: input.phone.trim(),
        role: input.role,
        status: '활동',
        joinedAt: getTodayIso(),
        handicap: Number.isFinite(input.handicap) ? input.handicap : 10,
        avgScore: 33 + Math.min(8, Math.max(0, Math.round(input.handicap / 2))),
        gamesPlayed: 0,
        monthlyDuesPaid: false,
        badges: ['신규 환영'],
        note: input.note?.trim() || undefined,
      };
      updateActiveWorkspace((ws) => ({
        ...ws,
        members: [...ws.members, newMember],
      }));
      showToast(`${newMember.name}님이 동호회에 추가되었습니다.`);
    },
    [showToast, updateActiveWorkspace]
  );

  const toggleMemberDues = useCallback(
    (memberId: string) => {
      const target = activeWorkspace.members.find((m) => m.id === memberId);
      if (!target) return;
      const nextPaid = !target.monthlyDuesPaid;
      updateActiveWorkspace((ws) => ({
        ...ws,
        members: ws.members.map((m) =>
          m.id === memberId ? { ...m, monthlyDuesPaid: nextPaid } : m
        ),
      }));
      showToast(
        `${target.name}님 회비가 ${nextPaid ? '완납 처리' : '미납으로 변경'}되었습니다.`
      );
    },
    [activeWorkspace.members, showToast, updateActiveWorkspace]
  );

  const approveMember = useCallback(
    (memberId: string) => {
      const target = activeWorkspace.members.find((m) => m.id === memberId);
      if (!target) return;
      updateActiveWorkspace((ws) => ({
        ...ws,
        members: ws.members.map((m) =>
          m.id === memberId ? { ...m, status: '활동' } : m
        ),
      }));
      showToast(`${target.name}님의 가입이 승인되었습니다.`);
    },
    [activeWorkspace.members, showToast, updateActiveWorkspace]
  );

  const updateMemberStatus = useCallback(
    (memberId: string, status: Member['status']) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        members: ws.members.map((m) =>
          m.id === memberId ? { ...m, status } : m
        ),
      }));
      showToast('회원 상태가 변경되었습니다.');
    },
    [showToast, updateActiveWorkspace]
  );

  const addReservation = useCallback(
    (input: {
      title: string;
      courseName: string;
      region: string;
      date: string;
      time: string;
      feePerPerson: number;
      capacity: number;
      note: string;
    }) => {
      const defaultMemberId = activeWorkspace.members[0]?.id ?? 'm1';
      const next: Reservation = {
        id: makeId('r'),
        ...input,
        attendeeIds: [defaultMemberId],
        waitlistIds: [],
        status: '모집중',
      };
      updateActiveWorkspace((ws) => ({
        ...ws,
        reservations: [next, ...ws.reservations],
      }));
      showToast('새 라운딩 예약이 등록되었습니다.');
    },
    [activeWorkspace.members, showToast, updateActiveWorkspace]
  );

  const toggleAttendance = useCallback(
    (reservationId: string, memberId: string) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        reservations: ws.reservations.map((r) => {
          if (r.id !== reservationId) return r;
          const isAttending = r.attendeeIds.includes(memberId);
          if (isAttending) {
            showToast('참석 신청이 취소되었습니다.');
            const nextAttendees = r.attendeeIds.filter((id) => id !== memberId);
            const [promoted, ...restWait] = r.waitlistIds;
            return {
              ...r,
              attendeeIds: promoted
                ? [...nextAttendees, promoted]
                : nextAttendees,
              waitlistIds: restWait,
            };
          }
          if (r.attendeeIds.length >= r.capacity) {
            const isWait = r.waitlistIds.includes(memberId);
            showToast(
              isWait
                ? '대기 신청이 취소되었습니다.'
                : '정원이 차서 대기 명단에 등록되었습니다.'
            );
            return {
              ...r,
              waitlistIds: isWait
                ? r.waitlistIds.filter((id) => id !== memberId)
                : [...r.waitlistIds, memberId],
            };
          }
          showToast('라운딩 참석이 완료되었습니다! ⛳');
          return { ...r, attendeeIds: [...r.attendeeIds, memberId] };
        }),
      }));
    },
    [showToast, updateActiveWorkspace]
  );

  const addLedgerEntry = useCallback(
    (input: Omit<LedgerEntry, 'id'>) => {
      const entry: LedgerEntry = { id: makeId('l'), ...input };
      updateActiveWorkspace((ws) => ({ ...ws, ledger: [entry, ...ws.ledger] }));
      showToast(`${input.type} 내역이 장부에 기록되었습니다.`);
    },
    [showToast, updateActiveWorkspace]
  );

  const toggleLedgerSettled = useCallback(
    (entryId: string) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        ledger: ws.ledger.map((e) =>
          e.id === entryId ? { ...e, settled: !e.settled } : e
        ),
      }));
      showToast('정산 확인 상태가 변경되었습니다.');
    },
    [showToast, updateActiveWorkspace]
  );

  const addProduct = useCallback(
    (input: Omit<StoreProduct, 'id'>) => {
      const product: StoreProduct = {
        id: makeId('p'),
        ...input,
        category: input.category as StoreCategory,
      };
      updateActiveWorkspace((ws) => ({
        ...ws,
        products: [product, ...ws.products],
      }));
      showToast(`${product.name} 상품이 등록되었습니다.`);
    },
    [showToast, updateActiveWorkspace]
  );

  const createOrder = useCallback(
    (productId: string, memberId: string, qty: number) => {
      const product = activeWorkspace.products.find((p) => p.id === productId);
      if (!product || qty <= 0 || product.stock < qty) {
        showToast('재고가 부족하여 주문할 수 없습니다.');
        return false;
      }
      const totalAmount = product.price * qty;
      updateActiveWorkspace((ws) => ({
        ...ws,
        products: ws.products.map((p) =>
          p.id === productId ? { ...p, stock: p.stock - qty } : p
        ),
        orders: [
          {
            id: makeId('o'),
            productId,
            memberId,
            qty,
            totalAmount,
            status: '주문접수',
            createdAt: getTodayIso(),
          },
          ...ws.orders,
        ],
      }));
      showToast(`${product.name} ${qty}개 주문이 접수되었습니다.`);
      return true;
    },
    [activeWorkspace.products, showToast, updateActiveWorkspace]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        orders: ws.orders.map((o) =>
          o.id === orderId ? { ...o, status } : o
        ),
      }));
      showToast(`주문 상태가 '${status}'(으)로 변경되었습니다.`);
    },
    [showToast, updateActiveWorkspace]
  );

  const selectScorecard = useCallback(
    (scorecardId: string) => {
      updateActiveWorkspace((ws) => {
        if (!ws.scorecards.some((sc) => sc.id === scorecardId)) return ws;
        return { ...ws, activeScorecardId: scorecardId };
      });
    },
    [updateActiveWorkspace]
  );

  const createScorecard = useCallback(
    (input: {
      title: string;
      courseName: string;
      date: string;
      playerIds: string[];
      memo?: string;
    }) => {
      const players = input.playerIds
        .map((id) => activeWorkspace.members.find((m) => m.id === id))
        .filter((m): m is Member => Boolean(m))
        .map((m) => ({
          memberId: m.id,
          name: m.name,
          scores: [...STANDARD_9HOLE_PARS],
        }));

      if (players.length === 0) {
        showToast('최소 1명 이상의 참가 선수를 선택해주세요.');
        return null;
      }

      const newId = makeId('sc');
      const newCard: RoundScorecard = {
        id: newId,
        title: input.title.trim() || `${input.date} 친선 라운딩`,
        courseName: input.courseName.trim() || activeClub.homeCourse,
        date: input.date || getTodayIso(),
        status: '진행중',
        memo: input.memo?.trim() || undefined,
        pars: [...STANDARD_9HOLE_PARS],
        players,
      };

      updateActiveWorkspace((ws) => ({
        ...ws,
        scorecards: [newCard, ...ws.scorecards],
        activeScorecardId: newId,
      }));
      showToast(`새 게임 "${newCard.title}"이 시작되었습니다! ⛳`);
      return newId;
    },
    [activeClub.homeCourse, activeWorkspace.members, showToast, updateActiveWorkspace]
  );

  const toggleScorecardStatus = useCallback(
    (scorecardId: string) => {
      const target = activeWorkspace.scorecards.find(
        (sc) => sc.id === scorecardId
      );
      if (!target) return;
      const nextStatus: RoundScorecard['status'] =
        target.status === '완료' ? '진행중' : '완료';
      updateActiveWorkspace((ws) => ({
        ...ws,
        scorecards: ws.scorecards.map((sc) =>
          sc.id === scorecardId ? { ...sc, status: nextStatus } : sc
        ),
      }));
      showToast(
        nextStatus === '완료'
          ? `"${target.title}" 기록이 완료 처리되었습니다.`
          : `"${target.title}"을 다시 수정할 수 있도록 열었습니다.`
      );
    },
    [activeWorkspace.scorecards, showToast, updateActiveWorkspace]
  );

  const deleteScorecard = useCallback(
    (scorecardId: string) => {
      if (activeWorkspace.scorecards.length <= 1) {
        showToast('최소 1개의 게임 기록은 남겨두어야 합니다.');
        return;
      }
      updateActiveWorkspace((ws) => {
        const remaining = ws.scorecards.filter((sc) => sc.id !== scorecardId);
        const nextActive =
          ws.activeScorecardId === scorecardId
            ? remaining[0].id
            : ws.activeScorecardId;
        return {
          ...ws,
          scorecards: remaining,
          activeScorecardId: nextActive,
        };
      });
      showToast('게임 기록이 삭제되었습니다.');
    },
    [activeWorkspace.scorecards.length, showToast, updateActiveWorkspace]
  );

  const adjustScore = useCallback(
    (playerIndex: number, holeIndex: number, delta: number) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        scorecards: ws.scorecards.map((sc) => {
          if (sc.id !== ws.activeScorecardId) return sc;
          return {
            ...sc,
            players: sc.players.map((p, pIdx) => {
              if (pIdx !== playerIndex) return p;
              const nextScores = p.scores.map((s, hIdx) => {
                if (hIdx !== holeIndex) return s;
                return Math.min(12, Math.max(1, s + delta));
              });
              return { ...p, scores: nextScores };
            }),
          };
        }),
      }));
    },
    [updateActiveWorkspace]
  );

  const resetScorecard = useCallback(() => {
    updateActiveWorkspace((ws) => ({
      ...ws,
      scorecards: ws.scorecards.map((sc) => {
        if (sc.id !== ws.activeScorecardId) return sc;
        return {
          ...sc,
          players: sc.players.map((p) => ({
            ...p,
            scores: [...sc.pars],
          })),
        };
      }),
    }));
    showToast('선택된 게임의 타수가 기준 타수(Par)로 초기화되었습니다.');
  }, [showToast, updateActiveWorkspace]);

  const createMatchRequest = useCallback(
    (input: {
      title: string;
      opponentClubId: string;
      date: string;
      time: string;
      courseName: string;
      region: string;
      playersPerTeam: number;
      format: MatchFormat;
      message: string;
    }) => {
      const opponent = rawState.partnerClubs.find(
        (c) => c.id === input.opponentClubId
      );
      if (!opponent) return;
      const newMatch: InterclubMatch = {
        id: makeId('mt'),
        title: input.title.trim() || `${opponent.name} 친선 교류전`,
        hostClubName: activeClub.name,
        opponentClubId: opponent.id,
        opponentClubName: opponent.name,
        region: input.region.trim() || opponent.region,
        courseName: input.courseName.trim() || opponent.homeCourse,
        date: input.date,
        time: input.time,
        playersPerTeam: input.playersPerTeam,
        format: input.format,
        status: '수락대기',
        message: input.message.trim(),
      };
      updateActiveWorkspace((ws) => ({
        ...ws,
        matches: [newMatch, ...ws.matches],
      }));
      showToast(`${opponent.name}에 교류전 신청을 보냈습니다!`);
    },
    [activeClub.name, rawState.partnerClubs, showToast, updateActiveWorkspace]
  );

  const updateMatchStatus = useCallback(
    (matchId: string, status: MatchStatus, resultText?: string) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        matches: ws.matches.map((m) =>
          m.id === matchId
            ? { ...m, status, resultText: resultText ?? m.resultText }
            : m
        ),
      }));
      showToast(`교류전 상태가 '${status}'(으)로 변경되었습니다.`);
    },
    [showToast, updateActiveWorkspace]
  );

  const resetDemoData = useCallback(() => {
    setRawState(initialAppState);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    showToast('기본 예시 데이터로 초기화되었습니다.');
  }, [showToast]);

  return (
    <AppContext.Provider
      value={{
        rawState,
        state,
        activeScorecard,
        hydrated,
        toast,
        showToast,
        copyText,
        setFontScale,
        setUserRegion,
        login,
        logout,
        clearActiveClub,
        switchClub,
        joinClub,
        toggleLikeClub,
        createClub,
        updateAnnouncement,
        addMember,
        toggleMemberDues,
        approveMember,
        updateMemberStatus,
        addReservation,
        toggleAttendance,
        addLedgerEntry,
        toggleLedgerSettled,
        addProduct,
        createOrder,
        updateOrderStatus,
        selectScorecard,
        createScorecard,
        toggleScorecardStatus,
        deleteScorecard,
        adjustScore,
        resetScorecard,
        createMatchRequest,
        updateMatchStatus,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppStore(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppStore must be used inside AppProvider');
  }
  return ctx;
}
