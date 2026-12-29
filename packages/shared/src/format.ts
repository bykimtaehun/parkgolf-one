import type { ClubInfo, Reservation } from './types';

export function formatWon(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}${Math.abs(Math.round(amount)).toLocaleString('ko-KR')}원`;
}

export function formatDateKorean(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [, month, day] = parts;
  const dateObj = new Date(`${dateStr}T00:00:00`);
  const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
  const dayLabel = Number.isNaN(dateObj.getTime())
    ? ''
    : ` (${weekdays[dateObj.getDay()]})`;
  return `${Number(month)}월 ${Number(day)}일${dayLabel}`;
}

export function buildInviteMessage(club: ClubInfo, baseUrl?: string): string {
  const link = baseUrl
    ? `${baseUrl.replace(/\/$/, '')}?invite=${club.inviteCode}`
    : `https://parkgolfone.app/?invite=${club.inviteCode}`;

  return [
    `[${club.name}] 파크골프 동호회에 초대합니다! ⛳`,
    `• 활동 지역: ${club.region}`,
    `• 주 구장: ${club.homeCourse}`,
    `• 월 회비: ${formatWon(club.monthlyDues)}`,
    `• 초대 코드: ${club.inviteCode}`,
    ``,
    `아래 링크를 누르면 별도 설치 없이 바로 열리고, 홈 화면에 추가해 앱처럼 쓸 수 있습니다.`,
    link,
  ].join('\n');
}

export function normalizeInviteCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, '');
}

export function findClubByInviteCode(
  clubs: ClubInfo[],
  code: string
): ClubInfo | undefined {
  const normalized = normalizeInviteCode(code);
  if (!normalized) return undefined;
  return clubs.find((c) => normalizeInviteCode(c.inviteCode) === normalized);
}

export function buildRoundNoticeMessage(
  club: ClubInfo,
  reservation: Reservation
): string {
  return [
    `[${club.name}] 라운딩 안내 ⛳`,
    `• 일정: ${formatDateKorean(reservation.date)} ${reservation.time}`,
    `• 구장: ${reservation.courseName} (${reservation.region})`,
    `• 참가비: ${formatWon(reservation.feePerPerson)}`,
    `• 현재 신청: ${reservation.attendeeIds.length} / ${reservation.capacity}명`,
    reservation.note ? `• 메모: ${reservation.note}` : '',
    ``,
    `PARKGOLF ONE 앱에서 버튼 한 번으로 참석 눌러주세요!`,
  ]
    .filter(Boolean)
    .join('\n');
}
