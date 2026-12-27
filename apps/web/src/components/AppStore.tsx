'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  initialAppState,
  type AppState,
  type FontScaleMode,
  type InterclubMatch,
  type LedgerEntry,
  type MatchFormat,
  type MatchStatus,
  type Member,
  type MemberRole,
  type OrderStatus,
  type Reservation,
  type StoreCategory,
  type StoreProduct,
} from '@parkgolf-one/shared';

const STORAGE_KEY = 'parkgolf_one_state_v1';

export type MainTab = 'home' | 'play' | 'matches' | 'manage';
export type ManageSubTab = 'members' | 'reservations' | 'settlement' | 'store';

interface AppContextValue {
  state: AppState;
  hydrated: boolean;
  toast: string | null;
  showToast: (msg: string) => void;
  copyText: (text: string, label?: string) => Promise<void>;
  setFontScale: (mode: FontScaleMode) => void;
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

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(initialAppState);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as AppState;
        if (parsed && parsed.club && Array.isArray(parsed.members)) {
          setState(parsed);
        }
      }
    } catch {
      // ignore corrupted local storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-font-scale', state.fontScale);
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state, hydrated]);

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
      setState((prev) => ({ ...prev, fontScale: mode }));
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

  const updateAnnouncement = useCallback(
    (text: string) => {
      setState((prev) => ({
        ...prev,
        club: {
          ...prev.club,
          announcement: text,
          announcementDate: getTodayIso(),
        },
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
      setState((prev) => ({ ...prev, members: [...prev.members, newMember] }));
      showToast(`${newMember.name}님이 동호회에 추가되었습니다.`);
    },
    [showToast]
  );

  const toggleMemberDues = useCallback(
    (memberId: string) => {
      setState((prev) => {
        const target = prev.members.find((m) => m.id === memberId);
        if (!target) return prev;
        const nextPaid = !target.monthlyDuesPaid;
        showToast(
          `${target.name}님 회비가 ${nextPaid ? '완납 처리' : '미납으로 변경'}되었습니다.`
        );
        return {
          ...prev,
          members: prev.members.map((m) =>
            m.id === memberId ? { ...m, monthlyDuesPaid: nextPaid } : m
          ),
        };
      });
    },
    [showToast]
  );

  const approveMember = useCallback(
    (memberId: string) => {
      setState((prev) => {
        const target = prev.members.find((m) => m.id === memberId);
        if (!target) return prev;
        showToast(`${target.name}님의 가입이 승인되었습니다.`);
        return {
          ...prev,
          members: prev.members.map((m) =>
            m.id === memberId ? { ...m, status: '활동' } : m
          ),
        };
      });
    },
    [showToast]
  );

  const updateMemberStatus = useCallback(
    (memberId: string, status: Member['status']) => {
      setState((prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.id === memberId ? { ...m, status } : m
        ),
      }));
      showToast('회원 상태가 변경되었습니다.');
    },
    [showToast]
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
      const next: Reservation = {
        id: makeId('r'),
        ...input,
        attendeeIds: ['m1'],
        waitlistIds: [],
        status: '모집중',
      };
      setState((prev) => ({
        ...prev,
        reservations: [next, ...prev.reservations],
      }));
      showToast('새 라운딩 예약이 등록되었습니다.');
    },
    [showToast]
  );

  const toggleAttendance = useCallback(
    (reservationId: string, memberId: string) => {
      setState((prev) => ({
        ...prev,
        reservations: prev.reservations.map((r) => {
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
              isWait ? '대기 신청이 취소되었습니다.' : '정원이 차서 대기 명단에 등록되었습니다.'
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
    [showToast]
  );

  const addLedgerEntry = useCallback(
    (input: Omit<LedgerEntry, 'id'>) => {
      const entry: LedgerEntry = { id: makeId('l'), ...input };
      setState((prev) => ({ ...prev, ledger: [entry, ...prev.ledger] }));
      showToast(`${input.type} 내역이 장부에 기록되었습니다.`);
    },
    [showToast]
  );

  const toggleLedgerSettled = useCallback(
    (entryId: string) => {
      setState((prev) => ({
        ...prev,
        ledger: prev.ledger.map((e) =>
          e.id === entryId ? { ...e, settled: !e.settled } : e
        ),
      }));
      showToast('정산 확인 상태가 변경되었습니다.');
    },
    [showToast]
  );

  const addProduct = useCallback(
    (input: Omit<StoreProduct, 'id'>) => {
      const product: StoreProduct = {
        id: makeId('p'),
        ...input,
        category: input.category as StoreCategory,
      };
      setState((prev) => ({ ...prev, products: [product, ...prev.products] }));
      showToast(`${product.name} 상품이 등록되었습니다.`);
    },
    [showToast]
  );

  const createOrder = useCallback(
    (productId: string, memberId: string, qty: number) => {
      const product = state.products.find((p) => p.id === productId);
      if (!product || qty <= 0 || product.stock < qty) {
        showToast('재고가 부족하여 주문할 수 없습니다.');
        return false;
      }
      const totalAmount = product.price * qty;
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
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
          ...prev.orders,
        ],
      }));
      showToast(`${product.name} ${qty}개 주문이 접수되었습니다.`);
      return true;
    },
    [showToast, state.products]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId ? { ...o, status } : o
        ),
      }));
      showToast(`주문 상태가 '${status}'(으)로 변경되었습니다.`);
    },
    [showToast]
  );

  const adjustScore = useCallback(
    (playerIndex: number, holeIndex: number, delta: number) => {
      setState((prev) => ({
        ...prev,
        activeScorecard: {
          ...prev.activeScorecard,
          players: prev.activeScorecard.players.map((p, pIdx) => {
            if (pIdx !== playerIndex) return p;
            const nextScores = p.scores.map((s, hIdx) => {
              if (hIdx !== holeIndex) return s;
              return Math.min(12, Math.max(1, s + delta));
            });
            return { ...p, scores: nextScores };
          }),
        },
      }));
    },
    []
  );

  const resetScorecard = useCallback(() => {
    setState((prev) => ({
      ...prev,
      activeScorecard: {
        ...prev.activeScorecard,
        players: prev.activeScorecard.players.map((p) => ({
          ...p,
          scores: [...prev.activeScorecard.pars],
        })),
      },
    }));
    showToast('스코어카드가 기준 타수(Par)로 초기화되었습니다.');
  }, [showToast]);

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
      const opponent = state.partnerClubs.find(
        (c) => c.id === input.opponentClubId
      );
      if (!opponent) return;
      const newMatch: InterclubMatch = {
        id: makeId('mt'),
        title: input.title.trim() || `${opponent.name} 친선 교류전`,
        hostClubName: state.club.name,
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
      setState((prev) => ({ ...prev, matches: [newMatch, ...prev.matches] }));
      showToast(`${opponent.name}에 교류전 신청을 보냈습니다!`);
    },
    [showToast, state.club.name, state.partnerClubs]
  );

  const updateMatchStatus = useCallback(
    (matchId: string, status: MatchStatus, resultText?: string) => {
      setState((prev) => ({
        ...prev,
        matches: prev.matches.map((m) =>
          m.id === matchId
            ? { ...m, status, resultText: resultText ?? m.resultText }
            : m
        ),
      }));
      showToast(`교류전 상태가 '${status}'(으)로 변경되었습니다.`);
    },
    [showToast]
  );

  const resetDemoData = useCallback(() => {
    setState(initialAppState);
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
        state,
        hydrated,
        toast,
        showToast,
        copyText,
        setFontScale,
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
