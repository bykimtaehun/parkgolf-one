'use client';

import React, { useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  Plus,
  Share2,
  ShoppingBag,
  UserPlus,
} from 'lucide-react';
import {
  buildRoundNoticeMessage,
  buildSettlementShareText,
  calculateFinancialSummary,
  formatDateKorean,
  formatWon,
  splitCostPerPerson,
  type LedgerCategory,
  type LedgerType,
  type MemberRole,
  type OrderStatus,
  type StoreCategory,
} from '@parkgolf-one/shared';
import { useAppStore, type ManageSubTab } from './AppStore';
import { Badge, BigButton, Card, FieldLabel, Modal, inputClassName } from './ui';

export function ManageView({
  subTab,
  onSubTabChange,
}: {
  subTab: ManageSubTab;
  onSubTabChange: (t: ManageSubTab) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[#D6DDD4] bg-white p-1.5 sm:grid-cols-4">
        {[
          { id: 'members' as const, label: '인원 관리' },
          { id: 'reservations' as const, label: '예약·출석' },
          { id: 'settlement' as const, label: '정산·장부' },
          { id: 'store' as const, label: '스토어' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSubTabChange(tab.id)}
            className={`min-h-[2.9rem] cursor-pointer rounded-xl px-2 text-[0.95rem] font-extrabold transition ${
              subTab === tab.id
                ? 'bg-[#1B5E3A] text-white shadow-sm'
                : 'text-[#4A5B52] hover:bg-[#EFF2EA]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subTab === 'members' && <MembersSection />}
      {subTab === 'reservations' && <ReservationsSection />}
      {subTab === 'settlement' && <SettlementSection />}
      {subTab === 'store' && <StoreSection />}
    </div>
  );
}

function MembersSection() {
  const { state, addMember, toggleMemberDues, approveMember } = useAppStore();
  const [filter, setFilter] = useState<'전체' | '활동' | '휴회' | '가입대기'>(
    '전체'
  );
  const [openAdd, setOpenAdd] = useState(false);
  const [name, setName] = useState('');
  const [nickname, setNickname] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<MemberRole>('회원');
  const [handicap, setHandicap] = useState(10);
  const [note, setNote] = useState('');

  const filtered = state.members.filter((m) =>
    filter === '전체' ? true : m.status === filter
  );

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[1.12rem] font-extrabold">
            회원 명단 ({state.members.length}명)
          </h2>
          <p className="text-[0.86rem] text-[#4A5B52]">
            버튼을 눌러 이번 달 회비 납부 여부를 바로 바꿀 수 있어요.
          </p>
        </div>
        <BigButton onClick={() => setOpenAdd(true)}>
          <UserPlus className="h-4 w-4" />
          회원 추가
        </BigButton>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {(['전체', '활동', '휴회', '가입대기'] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setFilter(status)}
            className={`min-h-[2.45rem] cursor-pointer rounded-full border px-3.5 text-[0.86rem] font-bold ${
              filter === status
                ? 'border-[#1B5E3A] bg-[#1B5E3A] text-white'
                : 'border-[#D6DDD4] bg-[#F6F7F2] text-[#4A5B52]'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-2.5">
        {filtered.map((m) => (
          <div
            key={m.id}
            className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E2E7DF] bg-[#FAFBF8] p-3.5 sm:flex-row sm:items-center"
          >
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[1.03rem] font-extrabold text-[#14211A]">
                  {m.name}
                </span>
                <Badge tone={m.role === '회원' ? 'gray' : 'green'}>
                  {m.role}
                </Badge>
                {m.status !== '활동' && (
                  <Badge tone={m.status === '가입대기' ? 'blue' : 'orange'}>
                    {m.status}
                  </Badge>
                )}
              </div>
              <p className="tabular-nums mt-1 text-[0.86rem] text-[#4A5B52]">
                {m.phone} · 별명 {m.nickname} · 평균 {m.avgScore}타
              </p>
              {m.note && (
                <p className="mt-1 text-[0.82rem] text-[#687A70]">{m.note}</p>
              )}
            </div>

            <div className="flex shrink-0 gap-2">
              {m.status === '가입대기' ? (
                <BigButton
                  variant="primary"
                  onClick={() => approveMember(m.id)}
                >
                  가입 승인
                </BigButton>
              ) : (
                <BigButton
                  variant={m.monthlyDuesPaid ? 'secondary' : 'danger'}
                  onClick={() => toggleMemberDues(m.id)}
                >
                  {m.monthlyDuesPaid ? '회비 완납 ✓' : '미납 (완납 처리)'}
                </BigButton>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={openAdd}
        title="새 회원 등록"
        onClose={() => setOpenAdd(false)}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || !phone.trim()) return;
            addMember({ name, nickname, phone, role, handicap, note });
            setName('');
            setNickname('');
            setPhone('');
            setNote('');
            setOpenAdd(false);
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="m-name">이름</FieldLabel>
              <input
                id="m-name"
                className={inputClassName}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="홍길동"
                required
              />
            </div>
            <div>
              <FieldLabel htmlFor="m-nick">별명 (선택)</FieldLabel>
              <input
                id="m-nick"
                className={inputClassName}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="버디왕"
              />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="m-phone">연락처</FieldLabel>
            <input
              id="m-phone"
              className={inputClassName}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="010-1234-5678"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="m-role">역할</FieldLabel>
              <select
                id="m-role"
                className={inputClassName}
                value={role}
                onChange={(e) => setRole(e.target.value as MemberRole)}
              >
                <option value="회원">회원</option>
                <option value="총무">총무</option>
                <option value="경기이사">경기이사</option>
                <option value="부회장">부회장</option>
                <option value="회장">회장</option>
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="m-hc">예상 핸디</FieldLabel>
              <input
                id="m-hc"
                type="number"
                className={inputClassName}
                value={handicap}
                onChange={(e) => setHandicap(Number(e.target.value) || 0)}
              />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="m-note">메모 (소개자 등)</FieldLabel>
            <input
              id="m-note"
              className={inputClassName}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="예: 박영숙 총무님 소개"
            />
          </div>
          <div className="flex gap-2">
            <BigButton
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setOpenAdd(false)}
            >
              취소
            </BigButton>
            <BigButton type="submit" className="flex-1">
              등록하기
            </BigButton>
          </div>
        </form>
      </Modal>
    </Card>
  );
}

function ReservationsSection() {
  const { state, addReservation, toggleAttendance, copyText } = useAppStore();
  const [openAdd, setOpenAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [courseName, setCourseName] = useState(state.club.homeCourse);
  const [region, setRegion] = useState(state.club.region);
  const [date, setDate] = useState('2027-01-17');
  const [time, setTime] = useState('09:00');
  const [feePerPerson, setFeePerPerson] = useState(15000);
  const [capacity, setCapacity] = useState(12);
  const [note, setNote] = useState('');

  const myId = 'm1';

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[1.12rem] font-extrabold">라운딩 예약 · 출석</h2>
          <p className="text-[0.86rem] text-[#4A5B52]">
            참석/대기 인원을 자동으로 정리하고 카톡 공지도 한 번에 복사해요.
          </p>
        </div>
        <BigButton onClick={() => setOpenAdd(true)}>
          <Plus className="h-4 w-4" />
          새 예약
        </BigButton>
      </div>

      <div className="mt-4 space-y-3">
        {state.reservations.map((r) => {
          const attending = r.attendeeIds.includes(myId);
          const attendeeNames = r.attendeeIds
            .map((id) => state.members.find((m) => m.id === id)?.name)
            .filter(Boolean);

          return (
            <div
              key={r.id}
              className="rounded-2xl border border-[#D6DDD4] bg-[#FAFBF8] p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-[1.04rem] font-extrabold text-[#14211A]">
                    {r.title}
                  </h3>
                  <p className="mt-0.5 text-[0.9rem] font-semibold text-[#1B5E3A]">
                    {formatDateKorean(r.date)} · {r.time}
                  </p>
                  <p className="text-[0.86rem] text-[#4A5B52]">
                    {r.courseName} ({r.region})
                  </p>
                </div>
                <Badge tone={r.status === '모집중' ? 'green' : 'gray'}>
                  {r.status}
                </Badge>
              </div>

              <div className="mt-3 rounded-xl bg-white p-3 text-[0.88rem]">
                <p className="tabular-nums font-bold text-[#14211A]">
                  참가비 {formatWon(r.feePerPerson)} · 신청 {r.attendeeIds.length}{' '}
                  / {r.capacity}명
                </p>
                <p className="mt-1 text-[#4A5B52]">
                  참석자: {attendeeNames.join(', ') || '아직 없음'}
                </p>
                {r.note && (
                  <p className="mt-1 text-[#687A70]">메모: {r.note}</p>
                )}
              </div>

              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                {r.status === '모집중' && (
                  <BigButton
                    className="flex-1"
                    variant={attending ? 'secondary' : 'primary'}
                    onClick={() => toggleAttendance(r.id, myId)}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {attending ? '참석 완료 (취소)' : '참석 신청하기'}
                  </BigButton>
                )}
                <BigButton
                  variant="outline"
                  onClick={() =>
                    copyText(
                      buildRoundNoticeMessage(state.club, r),
                      '라운딩 안내문'
                    )
                  }
                >
                  <Share2 className="h-4 w-4" />
                  카톡 공지 복사
                </BigButton>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={openAdd}
        title="새 라운딩 예약 만들기"
        onClose={() => setOpenAdd(false)}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            addReservation({
              title,
              courseName,
              region,
              date,
              time,
              feePerPerson,
              capacity,
              note,
            });
            setTitle('');
            setNote('');
            setOpenAdd(false);
          }}
        >
          <div>
            <FieldLabel htmlFor="r-title">모임 제목</FieldLabel>
            <input
              id="r-title"
              className={inputClassName}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 1월 셋째 주 정기 라운딩"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="r-date">날짜</FieldLabel>
              <input
                id="r-date"
                type="date"
                className={inputClassName}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
            <div>
              <FieldLabel htmlFor="r-time">시간</FieldLabel>
              <input
                id="r-time"
                type="time"
                className={inputClassName}
                value={time}
                onChange={(e) => setTime(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="r-course">구장명</FieldLabel>
              <input
                id="r-course"
                className={inputClassName}
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                required
              />
            </div>
            <div>
              <FieldLabel htmlFor="r-region">지역</FieldLabel>
              <input
                id="r-region"
                className={inputClassName}
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="r-fee">1인 참가비(원)</FieldLabel>
              <input
                id="r-fee"
                type="number"
                className={inputClassName}
                value={feePerPerson}
                onChange={(e) => setFeePerPerson(Number(e.target.value) || 0)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="r-cap">정원(명)</FieldLabel>
              <input
                id="r-cap"
                type="number"
                min={2}
                className={inputClassName}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value) || 8)}
              />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="r-note">안내 메모</FieldLabel>
            <input
              id="r-note"
              className={inputClassName}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="집결 장소, 식사 여부 등"
            />
          </div>
          <div className="flex gap-2">
            <BigButton
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setOpenAdd(false)}
            >
              취소
            </BigButton>
            <BigButton type="submit" className="flex-1">
              예약 등록
            </BigButton>
          </div>
        </form>
      </Modal>
    </Card>
  );
}

function SettlementSection() {
  const { state, addLedgerEntry, toggleLedgerSettled, copyText } =
    useAppStore();
  const [openAdd, setOpenAdd] = useState(false);
  const [splitTotal, setSplitTotal] = useState(125000);
  const [splitCount, setSplitCount] = useState(6);

  const [type, setType] = useState<LedgerType>('지출');
  const [category, setCategory] = useState<LedgerCategory>('식사·간식');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState(30000);
  const [person, setPerson] = useState('박영숙');
  const [memo, setMemo] = useState('');

  const summary = useMemo(
    () =>
      calculateFinancialSummary(
        state.club,
        state.members,
        state.ledger,
        state.orders
      ),
    [state.club, state.members, state.ledger, state.orders]
  );

  const split = useMemo(
    () => splitCostPerPerson(splitTotal, splitCount, 100),
    [splitTotal, splitCount]
  );

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[0.86rem] font-bold text-[#4A5B52]">
              현재 회비 통장 잔액
            </p>
            <p className="tabular-nums mt-0.5 text-[1.75rem] font-extrabold text-[#1B5E3A]">
              {formatWon(summary.balance)}
            </p>
            <p className="mt-1 text-[0.84rem] text-[#4A5B52]">
              계좌: {state.club.bankAccount}
            </p>
          </div>
          <BigButton
            variant="secondary"
            onClick={() =>
              copyText(
                buildSettlementShareText(state.club, summary),
                '정산 안내문'
              )
            }
          >
            <Share2 className="h-4 w-4" />
            카톡 정산 공유
          </BigButton>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-[#E4F5EB] p-3">
            <p className="text-[0.8rem] font-bold text-[#155E34]">총 수입</p>
            <p className="tabular-nums mt-0.5 text-[1.1rem] font-extrabold text-[#155E34]">
              {formatWon(summary.totalIncome)}
            </p>
          </div>
          <div className="rounded-xl bg-[#FCE8E6] p-3">
            <p className="text-[0.8rem] font-bold text-[#A42218]">총 지출</p>
            <p className="tabular-nums mt-0.5 text-[1.1rem] font-extrabold text-[#A42218]">
              {formatWon(summary.totalExpense)}
            </p>
          </div>
          <div className="col-span-2 rounded-xl bg-[#FDEEE4] p-3 sm:col-span-1">
            <p className="text-[0.8rem] font-bold text-[#B34F15]">
              미납 회원 ({summary.unpaidMembers.length}명)
            </p>
            <p className="mt-0.5 truncate text-[0.95rem] font-extrabold text-[#B34F15]">
              {summary.unpaidMembers.length > 0
                ? summary.unpaidMembers.map((m) => m.name).join(', ')
                : '전원 완납!'}
            </p>
          </div>
        </div>
      </Card>

      {/* 1/N 더치페이 계산기 */}
      <Card>
        <div className="mb-3 flex items-center gap-2">
          <Calculator className="h-5 w-5 text-[#1B5E3A]" />
          <h3 className="text-[1.06rem] font-extrabold">
            1/N 정확 정산 계산기
          </h3>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel htmlFor="split-total">총 금액 (원)</FieldLabel>
            <input
              id="split-total"
              type="number"
              className={inputClassName}
              value={splitTotal}
              onChange={(e) => setSplitTotal(Number(e.target.value) || 0)}
            />
          </div>
          <div>
            <FieldLabel htmlFor="split-count">인원수 (명)</FieldLabel>
            <input
              id="split-count"
              type="number"
              min={1}
              className={inputClassName}
              value={splitCount}
              onChange={(e) => setSplitCount(Number(e.target.value) || 1)}
            />
          </div>
        </div>
        <div className="mt-3 rounded-2xl bg-[#E6F2EB] p-4 text-center">
          <p className="text-[0.86rem] font-bold text-[#124229]">
            1인당 입금 금액 (100원 단위 올림)
          </p>
          <p className="tabular-nums mt-1 text-[1.6rem] font-extrabold text-[#124229]">
            {formatWon(split.perPerson)}
          </p>
          <p className="tabular-nums mt-1 text-[0.82rem] text-[#335C45]">
            총 수금 {formatWon(split.collectedTotal)} · 회비 통장 적립 차액{' '}
            {formatWon(split.remainder)}
          </p>
        </div>
      </Card>

      {/* 장부 내역 */}
      <Card>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-[1.08rem] font-extrabold">수입·지출 장부</h3>
          <BigButton onClick={() => setOpenAdd(true)}>
            <Plus className="h-4 w-4" />
            내역 기록
          </BigButton>
        </div>
        <div className="space-y-2.5">
          {state.ledger.map((e) => (
            <div
              key={e.id}
              className="flex flex-col justify-between gap-2 rounded-2xl border border-[#E2E7DF] bg-[#FAFBF8] p-3.5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone={e.type === '수입' ? 'green' : 'red'}>
                    {e.type}
                  </Badge>
                  <Badge tone="gray">{e.category}</Badge>
                  <span className="font-extrabold text-[#14211A]">
                    {e.title}
                  </span>
                </div>
                <p className="mt-1 text-[0.84rem] text-[#4A5B52]">
                  {e.date} · {e.person}
                  {e.memo ? ` · ${e.memo}` : ''}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <span
                  className={`tabular-nums text-[1.08rem] font-extrabold ${
                    e.type === '수입' ? 'text-[#155E34]' : 'text-[#A42218]'
                  }`}
                >
                  {e.type === '수입' ? '+' : '-'}
                  {formatWon(e.amount)}
                </span>
                <button
                  type="button"
                  onClick={() => toggleLedgerSettled(e.id)}
                  className={`min-h-[2.4rem] cursor-pointer rounded-xl px-3 text-[0.82rem] font-bold ${
                    e.settled
                      ? 'bg-[#E4F5EB] text-[#155E34]'
                      : 'bg-[#FDEEE4] text-[#B34F15]'
                  }`}
                >
                  {e.settled ? '정산완료' : '확인대기'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Modal
        open={openAdd}
        title="장부 내역 추가"
        onClose={() => setOpenAdd(false)}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim() || amount <= 0) return;
            addLedgerEntry({
              type,
              category,
              title: title.trim(),
              amount,
              date: new Date().toISOString().slice(0, 10),
              person: person.trim() || '총무',
              settled: true,
              memo: memo.trim() || undefined,
            });
            setTitle('');
            setMemo('');
            setOpenAdd(false);
          }}
        >
          <div className="grid grid-cols-2 gap-2">
            {(['수입', '지출'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`min-h-[3rem] cursor-pointer rounded-xl border-2 text-[0.98rem] font-extrabold ${
                  type === t
                    ? t === '수입'
                      ? 'border-[#1B5E3A] bg-[#E4F5EB] text-[#155E34]'
                      : 'border-[#B42318] bg-[#FCE8E6] text-[#A42218]'
                    : 'border-[#D6DDD4] bg-white text-[#4A5B52]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="l-cat">항목</FieldLabel>
              <select
                id="l-cat"
                className={inputClassName}
                value={category}
                onChange={(e) => setCategory(e.target.value as LedgerCategory)}
              >
                <option value="회비">회비</option>
                <option value="구장비">구장비</option>
                <option value="식사·간식">식사·간식</option>
                <option value="스토어">스토어</option>
                <option value="대회비">대회비</option>
                <option value="기타">기타</option>
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="l-amount">금액 (원)</FieldLabel>
              <input
                id="l-amount"
                type="number"
                className={inputClassName}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value) || 0)}
                required
              />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="l-title">내용</FieldLabel>
            <input
              id="l-title"
              className={inputClassName}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 정기 라운딩 간식 구매"
              required
            />
          </div>
          <div>
            <FieldLabel htmlFor="l-person">담당 / 대상</FieldLabel>
            <input
              id="l-person"
              className={inputClassName}
              value={person}
              onChange={(e) => setPerson(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel htmlFor="l-memo">메모 (선택)</FieldLabel>
            <input
              id="l-memo"
              className={inputClassName}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <BigButton
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setOpenAdd(false)}
            >
              취소
            </BigButton>
            <BigButton type="submit" className="flex-1">
              기록하기
            </BigButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function StoreSection() {
  const { state, addProduct, createOrder, updateOrderStatus } = useAppStore();
  const [openAdd, setOpenAdd] = useState(false);
  const [orderMemberId, setOrderMemberId] = useState('m1');
  const [categoryFilter, setCategoryFilter] = useState<'전체' | StoreCategory>(
    '전체'
  );

  const [name, setName] = useState('');
  const [category, setCategory] = useState<StoreCategory>('용품');
  const [price, setPrice] = useState(20000);
  const [stock, setStock] = useState(10);
  const [emoji, setEmoji] = useState('⛳');
  const [description, setDescription] = useState('');

  const products = state.products.filter((p) =>
    categoryFilter === '전체' ? true : p.category === categoryFilter
  );

  const nextStatus = (status: OrderStatus): OrderStatus => {
    if (status === '주문접수') return '입금확인';
    if (status === '입금확인') return '수령완료';
    return '수령완료';
  };

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[1.12rem] font-extrabold">
              동호회 공동구매 스토어
            </h2>
            <p className="text-[0.86rem] text-[#4A5B52]">
              재고와 주문·입금·수령 상태를 한눈에 정확하게 관리해요.
            </p>
          </div>
          <BigButton onClick={() => setOpenAdd(true)}>
            <Plus className="h-4 w-4" />
            상품 등록
          </BigButton>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {(['전체', '채', '볼', '장갑·의류', '가방·파우치', '용품'] as const).map(
              (c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategoryFilter(c)}
                  className={`min-h-[2.4rem] cursor-pointer rounded-full border px-3 text-[0.84rem] font-bold ${
                    categoryFilter === c
                      ? 'border-[#1B5E3A] bg-[#1B5E3A] text-white'
                      : 'border-[#D6DDD4] bg-[#F6F7F2] text-[#4A5B52]'
                  }`}
                >
                  {c}
                </button>
              )
            )}
          </div>
          <div className="flex items-center gap-2 text-[0.84rem] font-bold text-[#4A5B52]">
            <span>주문자:</span>
            <select
              className="rounded-lg border border-[#C8D2C5] bg-white px-2.5 py-1.5 font-bold text-[#14211A]"
              value={orderMemberId}
              onChange={(e) => setOrderMemberId(e.target.value)}
            >
              {state.members
                .filter((m) => m.status === '활동')
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {products.map((p) => (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-2xl border border-[#D6DDD4] bg-[#FAFBF8] p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-[1.5rem] shadow-xs">
                      {p.emoji}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-[1rem] font-extrabold text-[#14211A]">
                          {p.name}
                        </h3>
                        {p.badge && <Badge tone="orange">{p.badge}</Badge>}
                      </div>
                      <p className="mt-0.5 text-[0.84rem] text-[#4A5B52]">
                        {p.description}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="tabular-nums mt-3 flex items-center justify-between">
                  <span className="text-[1.15rem] font-extrabold text-[#1B5E3A]">
                    {formatWon(p.price)}
                  </span>
                  <Badge tone={p.stock > 5 ? 'green' : p.stock > 0 ? 'orange' : 'red'}>
                    재고 {p.stock}개
                  </Badge>
                </div>
              </div>
              <BigButton
                variant="secondary"
                className="mt-3 w-full"
                disabled={p.stock === 0}
                onClick={() => createOrder(p.id, orderMemberId, 1)}
              >
                <ShoppingBag className="h-4 w-4" />
                {p.stock > 0 ? '1개 주문 접수하기' : '품절'}
              </BigButton>
            </div>
          ))}
        </div>
      </Card>

      {/* 주문 관리 */}
      <Card>
        <h3 className="mb-3 text-[1.08rem] font-extrabold">
          주문·입금·수령 관리 ({state.orders.length}건)
        </h3>
        <div className="space-y-2.5">
          {state.orders.map((o) => {
            const product = state.products.find((p) => p.id === o.productId);
            const member = state.members.find((m) => m.id === o.memberId);
            return (
              <div
                key={o.id}
                className="flex flex-col justify-between gap-2 rounded-2xl border border-[#E2E7DF] bg-[#FAFBF8] p-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-extrabold text-[#14211A]">
                      {product?.name ?? '상품'} × {o.qty}
                    </span>
                    <Badge
                      tone={
                        o.status === '수령완료'
                          ? 'green'
                          : o.status === '입금확인'
                            ? 'blue'
                            : o.status === '주문접수'
                              ? 'orange'
                              : 'gray'
                      }
                    >
                      {o.status}
                    </Badge>
                  </div>
                  <p className="tabular-nums mt-1 text-[0.86rem] text-[#4A5B52]">
                    {member?.name ?? '회원'} · {formatWon(o.totalAmount)} ·{' '}
                    {o.createdAt}
                  </p>
                </div>
                {o.status !== '수령완료' && o.status !== '취소' && (
                  <BigButton
                    variant="outline"
                    onClick={() => updateOrderStatus(o.id, nextStatus(o.status))}
                  >
                    {o.status === '주문접수'
                      ? '입금 확인 처리'
                      : '수령 완료 처리'}
                  </BigButton>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <Modal
        open={openAdd}
        title="새 상품 등록"
        onClose={() => setOpenAdd(false)}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            addProduct({
              name: name.trim(),
              category,
              price,
              stock,
              emoji: emoji || '⛳',
              description: description.trim() || '동호회 회원 전용 상품',
            });
            setName('');
            setDescription('');
            setOpenAdd(false);
          }}
        >
          <div>
            <FieldLabel htmlFor="p-name">상품명</FieldLabel>
            <input
              id="p-name"
              className={inputClassName}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="예: 단체 햇빛 가리개 모자"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="p-cat">분류</FieldLabel>
              <select
                id="p-cat"
                className={inputClassName}
                value={category}
                onChange={(e) => setCategory(e.target.value as StoreCategory)}
              >
                <option value="채">채</option>
                <option value="볼">볼</option>
                <option value="장갑·의류">장갑·의류</option>
                <option value="가방·파우치">가방·파우치</option>
                <option value="용품">용품</option>
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="p-emoji">아이콘</FieldLabel>
              <input
                id="p-emoji"
                className={inputClassName}
                value={emoji}
                onChange={(e) => setEmoji(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="p-price">가격 (원)</FieldLabel>
              <input
                id="p-price"
                type="number"
                className={inputClassName}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value) || 0)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="p-stock">재고 (개)</FieldLabel>
              <input
                id="p-stock"
                type="number"
                className={inputClassName}
                value={stock}
                onChange={(e) => setStock(Number(e.target.value) || 0)}
              />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="p-desc">설명</FieldLabel>
            <input
              id="p-desc"
              className={inputClassName}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="색상, 사이즈, 특징 등"
            />
          </div>
          <div className="flex gap-2">
            <BigButton
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setOpenAdd(false)}
            >
              취소
            </BigButton>
            <BigButton type="submit" className="flex-1">
              상품 등록
            </BigButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
