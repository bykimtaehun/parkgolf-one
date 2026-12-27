import type { RoundScorecard, ScorecardPlayer } from './types';

export const STANDARD_9HOLE_PARS = [3, 4, 4, 3, 4, 3, 5, 3, 4]; // 합계 Par 33

export function sumArray(values: number[]): number {
  return values.reduce((acc, v) => acc + v, 0);
}

export function getParTotal(pars: number[]): number {
  return sumArray(pars);
}

export function getPlayerTotal(player: ScorecardPlayer): number {
  return sumArray(player.scores);
}

export function getRelativeToPar(score: number, par: number): number {
  return score - par;
}

export function formatRelativeToPar(diff: number): string {
  if (diff === 0) return '이븐 (E)';
  return diff > 0 ? `+${diff}` : `${diff}`;
}

export interface HoleBadgeInfo {
  label: string;
  shortLabel: string;
  tone: 'eagle' | 'birdie' | 'par' | 'bogey' | 'double';
}

export function getHoleScoreBadge(score: number, par: number): HoleBadgeInfo {
  const diff = score - par;
  if (score === 1) return { label: '홀인원!', shortLabel: '홀인원', tone: 'eagle' };
  if (diff <= -2) return { label: '이글', shortLabel: '이글', tone: 'eagle' };
  if (diff === -1) return { label: '버디', shortLabel: '버디', tone: 'birdie' };
  if (diff === 0) return { label: '파', shortLabel: '파', tone: 'par' };
  if (diff === 1) return { label: '보기', shortLabel: '보기', tone: 'bogey' };
  return { label: `+${diff}`, shortLabel: `+${diff}`, tone: 'double' };
}

export interface SkinsHoleResult {
  holeNumber: number;
  winnerNames: string[];
  potCarried: number;
  bestScore: number;
}

export interface SkinsSummary {
  holes: SkinsHoleResult[];
  totals: Record<string, number>;
}

/**
 * 스킨스 미니게임 계산: 홀별 단독 최저타가 누적 스킨(포인트) 획득, 동타면 다음 홀로 이월
 */
export function calculateSkinsGame(card: RoundScorecard): SkinsSummary {
  const totals: Record<string, number> = {};
  for (const player of card.players) {
    totals[player.name] = 0;
  }

  let carry = 0;
  const holes: SkinsHoleResult[] = card.pars.map((_, holeIdx) => {
    const holeScores = card.players.map((p) => ({
      name: p.name,
      score: p.scores[holeIdx] ?? card.pars[holeIdx],
    }));
    const bestScore = Math.min(...holeScores.map((s) => s.score));
    const winners = holeScores.filter((s) => s.score === bestScore);
    const pot = carry + 1;

    if (winners.length === 1) {
      totals[winners[0].name] = (totals[winners[0].name] ?? 0) + pot;
      carry = 0;
      return {
        holeNumber: holeIdx + 1,
        winnerNames: [winners[0].name],
        potCarried: pot,
        bestScore,
      };
    }

    carry = pot;
    return {
      holeNumber: holeIdx + 1,
      winnerNames: [],
      potCarried: pot,
      bestScore,
    };
  });

  return { holes, totals };
}

export interface TeamGameSummary {
  teamAName: string;
  teamBName: string;
  teamAPlayers: string[];
  teamBPlayers: string[];
  teamATotal: number;
  teamBTotal: number;
  winnerLabel: string;
}

export function calculateTeamScramble(card: RoundScorecard): TeamGameSummary {
  const teamA = card.players.filter((_, idx) => idx % 2 === 0);
  const teamB = card.players.filter((_, idx) => idx % 2 === 1);

  const teamATotal = card.pars.reduce((acc, par, holeIdx) => {
    if (teamA.length === 0) return acc;
    return acc + Math.min(...teamA.map((p) => p.scores[holeIdx] ?? par));
  }, 0);

  const teamBTotal = card.pars.reduce((acc, par, holeIdx) => {
    if (teamB.length === 0) return acc;
    return acc + Math.min(...teamB.map((p) => p.scores[holeIdx] ?? par));
  }, 0);

  let winnerLabel = '무승부!';
  if (teamATotal < teamBTotal) {
    winnerLabel = `청팀 ${teamBTotal - teamATotal}타 차 우세`;
  } else if (teamBTotal < teamATotal) {
    winnerLabel = `홍팀 ${teamATotal - teamBTotal}타 차 우세`;
  }

  return {
    teamAName: '청팀',
    teamBName: '홍팀',
    teamAPlayers: teamA.map((p) => p.name),
    teamBPlayers: teamB.map((p) => p.name),
    teamATotal,
    teamBTotal,
    winnerLabel,
  };
}

export function getRoundStandings(card: RoundScorecard): Array<{
  memberId: string;
  name: string;
  total: number;
  relative: number;
  birdies: number;
}> {
  const parTotal = getParTotal(card.pars);
  return card.players
    .map((p) => {
      const total = getPlayerTotal(p);
      const birdies = p.scores.filter((s, idx) => s < card.pars[idx]).length;
      return {
        memberId: p.memberId,
        name: p.name,
        total,
        relative: total - parTotal,
        birdies,
      };
    })
    .sort((a, b) => a.total - b.total);
}

export function groupScorecardsByDate(
  scorecards: RoundScorecard[]
): Array<{ date: string; rounds: RoundScorecard[] }> {
  const map = new Map<string, RoundScorecard[]>();
  const sorted = [...scorecards].sort((a, b) => b.date.localeCompare(a.date));
  for (const sc of sorted) {
    const list = map.get(sc.date) ?? [];
    list.push(sc);
    map.set(sc.date, list);
  }
  return Array.from(map.entries()).map(([date, rounds]) => ({ date, rounds }));
}

export const ROULETTE_MISSIONS = [
  '이번 홀 파(Par) 달성 시 전원 기립 박수!',
  '티샷 전에 파트너에게 응원 한마디 외치기',
  '다음 홀 2m 이내 퍼팅 성공 시 커피 한 잔 칭호',
  'OB 없이 그린 안착 시 "나이스 샷!" 3회 연호',
  '오늘은 꼴찌가 아니라 가장 많이 웃은 사람이 MVP!',
  '단체 사진 포즈 담당 (손가락 하트 필수)',
  '다음 홀 버디 찬스 시 전원 조용히 집중 응원',
  '라운딩 후 식사 첫 건배사 맡기',
];
