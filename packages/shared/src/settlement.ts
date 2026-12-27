import type { ClubInfo, LedgerEntry, Member, StoreOrder } from './types';
import { formatWon } from './format';

export interface FinancialSummary {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  unsettledCount: number;
  unpaidMembers: Member[];
  paidMemberCount: number;
  expectedDuesTotal: number;
  collectedDuesTotal: number;
  pendingOrderAmount: number;
}

export function calculateFinancialSummary(
  club: ClubInfo,
  members: Member[],
  ledger: LedgerEntry[],
  orders: StoreOrder[]
): FinancialSummary {
  const totalIncome = ledger
    .filter((e) => e.type === '수입')
    .reduce((sum, e) => sum + e.amount, 0);

  const totalExpense = ledger
    .filter((e) => e.type === '지출')
    .reduce((sum, e) => sum + e.amount, 0);

  const unsettledCount = ledger.filter((e) => !e.settled).length;

  const activeMembers = members.filter((m) => m.status === '활동');
  const unpaidMembers = activeMembers.filter((m) => !m.monthlyDuesPaid);
  const paidMemberCount = activeMembers.length - unpaidMembers.length;

  const pendingOrderAmount = orders
    .filter((o) => o.status === '주문접수')
    .reduce((sum, o) => sum + o.totalAmount, 0);

  return {
    totalIncome,
    totalExpense,
    balance: totalIncome - totalExpense,
    unsettledCount,
    unpaidMembers,
    paidMemberCount,
    expectedDuesTotal: activeMembers.length * club.monthlyDues,
    collectedDuesTotal: paidMemberCount * club.monthlyDues,
    pendingOrderAmount,
  };
}

/**
 * 1/N 더치페이 계산 (100원 단위 올림/잔액 계산으로 총무가 정확하게 정산 가능)
 */
export function splitCostPerPerson(
  totalAmount: number,
  headcount: number,
  roundUnit = 100
): {
  perPerson: number;
  collectedTotal: number;
  remainder: number;
} {
  if (headcount <= 0) {
    return { perPerson: 0, collectedTotal: 0, remainder: 0 };
  }
  const raw = totalAmount / headcount;
  const perPerson =
    roundUnit > 0 ? Math.ceil(raw / roundUnit) * roundUnit : Math.round(raw);
  const collectedTotal = perPerson * headcount;
  const remainder = collectedTotal - totalAmount;
  return { perPerson, collectedTotal, remainder };
}

export function buildSettlementShareText(
  club: ClubInfo,
  summary: FinancialSummary
): string {
  const unpaidNames =
    summary.unpaidMembers.length > 0
      ? summary.unpaidMembers.map((m) => m.name).join(', ')
      : '없음 (전원 완납 🎉)';

  return [
    `[${club.name}] 이번 달 회비·정산 안내`,
    `• 현재 회비 잔액: ${formatWon(summary.balance)}`,
    `• 총 수입: ${formatWon(summary.totalIncome)}`,
    `• 총 지출: ${formatWon(summary.totalExpense)}`,
    `• 월 회비 납부: ${summary.paidMemberCount}명 완료 / ${summary.unpaidMembers.length}명 미납`,
    `• 미납자: ${unpaidNames}`,
    `• 입금 계좌: ${club.bankAccount}`,
    ``,
    `확인 부탁드리며 문의는 총무에게 연락주세요 😊`,
  ].join('\n');
}
