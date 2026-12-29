export type FontScaleMode = 'normal' | 'large' | 'xlarge';

export type MemberRole = '회장' | '부회장' | '총무' | '경기이사' | '회원';
export type MemberStatus = '활동' | '휴회' | '가입대기';

export interface Member {
  id: string;
  name: string;
  nickname: string;
  phone: string;
  role: MemberRole;
  status: MemberStatus;
  joinedAt: string;
  handicap: number;
  avgScore: number;
  gamesPlayed: number;
  monthlyDuesPaid: boolean;
  badges: string[];
  note?: string;
}

export interface ClubInfo {
  id: string;
  name: string;
  region: string;
  areaGroup: string; // 예: '서울 마포·영등포', '서울 송파', '경기 양평'
  homeCourse: string;
  foundedYear: number;
  monthlyDues: number;
  bankAccount: string;
  inviteCode: string;
  announcement: string;
  announcementDate: string;
  intro: string;
  badge?: string;
  avgScore: number;
  memberCount: number; // 플랫폼 노출 회원 수 (워크스페이스 확장 기준)
  likes: number;
  ownerName: string;
}

export interface ClubWorkspace {
  members: Member[];
  reservations: Reservation[];
  ledger: LedgerEntry[];
  products: StoreProduct[];
  orders: StoreOrder[];
  scorecards: RoundScorecard[];
  activeScorecardId: string;
  matches: InterclubMatch[];
}

export type ReservationStatus = '모집중' | '마감' | '완료';

export interface Reservation {
  id: string;
  title: string;
  courseName: string;
  region: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  feePerPerson: number;
  capacity: number;
  attendeeIds: string[];
  waitlistIds: string[];
  status: ReservationStatus;
  note: string;
}

export type LedgerType = '수입' | '지출';
export type LedgerCategory =
  | '회비'
  | '구장비'
  | '식사·간식'
  | '스토어'
  | '대회비'
  | '기타';

export interface LedgerEntry {
  id: string;
  type: LedgerType;
  category: LedgerCategory;
  title: string;
  amount: number;
  date: string;
  person: string;
  settled: boolean;
  memo?: string;
}

export type StoreCategory =
  | '채'
  | '볼'
  | '장갑·의류'
  | '가방·파우치'
  | '용품';

export interface StoreProduct {
  id: string;
  name: string;
  category: StoreCategory;
  price: number;
  stock: number;
  emoji: string;
  badge?: string;
  description: string;
}

export type OrderStatus = '주문접수' | '입금확인' | '수령완료' | '취소';

export interface StoreOrder {
  id: string;
  productId: string;
  memberId: string;
  qty: number;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
}

export interface ScorecardPlayer {
  memberId: string;
  name: string;
  scores: number[]; // 9홀 기준
}

export type RoundStatus = '진행중' | '완료';

export interface RoundScorecard {
  id: string;
  title: string;
  courseName: string;
  date: string; // YYYY-MM-DD
  pars: number[]; // 기본 Par 33 (9홀)
  players: ScorecardPlayer[];
  status: RoundStatus;
  memo?: string;
}

export type MiniGameType =
  | 'skins'
  | 'team'
  | 'nearest'
  | 'roulette';

export interface PartnerClub {
  id: string;
  name: string;
  region: string;
  homeCourse: string;
  memberCount: number;
  avgScore: number;
  record: { win: number; draw: number; loss: number };
  contactName: string;
  intro: string;
  badge: string;
}

export type MatchFormat =
  | '친선 4인 1조'
  | '단체 대항전'
  | '혼성 복식'
  | '교류 리그';

export type MatchStatus = '모집중' | '수락대기' | '확정' | '종료';

export interface InterclubMatch {
  id: string;
  title: string;
  hostClubName: string;
  opponentClubId: string;
  opponentClubName: string;
  region: string;
  courseName: string;
  date: string;
  time: string;
  playersPerTeam: number;
  format: MatchFormat;
  status: MatchStatus;
  message: string;
  resultText?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  phone: string;
  region: string;
  provider: 'kakao' | 'phone';
}

export interface AppState {
  currentUser: UserProfile | null;
  userRegion: string;
  clubs: ClubInfo[];
  myClubIds: string[];
  activeClubId: string | null;
  clubWorkspaces: Record<string, ClubWorkspace>;
  partnerClubs: PartnerClub[];
  fontScale: FontScaleMode;
}
