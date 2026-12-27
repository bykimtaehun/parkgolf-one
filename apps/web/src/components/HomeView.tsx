'use client';

import React, { useState } from 'react';
import {
  CalendarCheck,
  ChevronRight,
  Flag,
  Megaphone,
  Pencil,
  Share2,
  ShoppingBag,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import {
  buildInviteMessage,
  calculateFinancialSummary,
  formatDateKorean,
  formatWon,
} from '@parkgolf-one/shared';
import {
  useAppStore,
  type MainTab,
  type ManageSubTab,
} from './AppStore';
import { Badge, BigButton, Card, FieldLabel, Modal, inputClassName } from './ui';

export function HomeView({
  onNavigate,
  onOpenInvite,
}: {
  onNavigate: (tab: MainTab, sub?: ManageSubTab) => void;
  onOpenInvite: () => void;
}) {
  const { state, toggleAttendance, updateAnnouncement, copyText } =
    useAppStore();
  const [editingNotice, setEditingNotice] = useState(false);
  const [noticeDraft, setNoticeDraft] = useState(state.club.announcement);

  const summary = calculateFinancialSummary(
    state.club,
    state.members,
    state.ledger,
    state.orders
  );
  const nextRound = state.reservations.find((r) => r.status === '모집중');
  const nextMatch = state.matches.find(
    (m) => m.status === '확정' || m.status === '모집중'
  );
  const myId = 'm1';
  const isAttendingNext = nextRound?.attendeeIds.includes(myId) ?? false;
  const pendingMembersCount = state.members.filter(
    (m) => m.status === '가입대기'
  ).length;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 인사 배너 */}
      <section className="rounded-3xl bg-gradient-to-br from-[#1B5E3A] to-[#124229] p-5 text-white shadow-md sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[0.88rem] font-semibold text-[#CFE6D8]">
              {state.club.region} · {state.club.homeCourse}
            </p>
            <h1 className="mt-1 text-[1.45rem] font-extrabold tracking-tight sm:text-[1.65rem]">
              {state.club.name}
            </h1>
            <p className="mt-1 text-[0.95rem] text-[#E6F2EB]">
              김성호 회장님, 오늘도 건강하고 즐거운 라운딩 되세요!
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenInvite}
            className="inline-flex min-h-[2.9rem] cursor-pointer items-center gap-2 rounded-xl bg-[#FEE500] px-4 py-2 text-[0.9rem] font-extrabold text-[#191919] shadow-sm transition hover:bg-[#F5DC00]"
          >
            <Share2 className="h-4 w-4" />
            카톡 초대
          </button>
        </div>

        {/* 요약 숫자 3칸 */}
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('manage', 'members')}
            className="cursor-pointer rounded-2xl bg-white/12 p-3 text-left transition hover:bg-white/20"
          >
            <p className="text-[0.78rem] text-[#CFE6D8]">활동 회원</p>
            <p className="tabular-nums mt-0.5 text-[1.25rem] font-extrabold">
              {state.members.filter((m) => m.status === '활동').length}명
            </p>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('manage', 'settlement')}
            className="cursor-pointer rounded-2xl bg-white/12 p-3 text-left transition hover:bg-white/20"
          >
            <p className="text-[0.78rem] text-[#CFE6D8]">회비 잔액</p>
            <p className="tabular-nums mt-0.5 text-[1.1rem] font-extrabold sm:text-[1.25rem]">
              {Math.round(summary.balance / 10000)}만원
            </p>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('manage', 'store')}
            className="cursor-pointer rounded-2xl bg-white/12 p-3 text-left transition hover:bg-white/20"
          >
            <p className="text-[0.78rem] text-[#CFE6D8]">접수 주문</p>
            <p className="tabular-nums mt-0.5 text-[1.25rem] font-extrabold">
              {state.orders.filter((o) => o.status === '주문접수').length}건
            </p>
          </button>
        </div>
      </section>

      {/* 공지사항 */}
      <Card className="border-[#E8CFA2] bg-[#FFFDF5]">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 text-[#B34F15]">
            <Megaphone className="h-5 w-5 shrink-0" />
            <h2 className="text-[1.02rem] font-extrabold">동호회 공지</h2>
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

      {/* 큰 빠른 실행 버튼 4개 */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: '점수 기록',
            sub: '큰 글씨 점수판',
            icon: Flag,
            color: 'bg-[#E6F2EB] text-[#155E34]',
            action: () => onNavigate('play'),
          },
          {
            label: '라운딩 예약',
            sub: '출석 체크',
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
          {
            label: '타 동호회전',
            sub: '친선전 신청',
            icon: Sparkles,
            color: 'bg-[#FAF3DC] text-[#8A6500]',
            action: () => onNavigate('matches'),
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.action}
              className="flex min-h-[6.2rem] cursor-pointer flex-col items-start justify-between rounded-2xl border border-[#D6DDD4] bg-white p-4 text-left shadow-[0_2px_8px_rgba(20,33,26,0.03)] transition hover:border-[#1B5E3A] hover:shadow-md active:scale-[0.99]"
            >
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.color}`}
              >
                <Icon className="h-6 w-6" />
              </span>
              <div className="mt-2">
                <p className="text-[1rem] font-extrabold text-[#14211A]">
                  {item.label}
                </p>
                <p className="text-[0.8rem] text-[#4A5B52]">{item.sub}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* 다가오는 라운딩 */}
      {nextRound && (
        <Card>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge tone="green">다음 라운딩</Badge>
              <h2 className="text-[1.08rem] font-extrabold">
                {nextRound.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('manage', 'reservations')}
              className="inline-flex cursor-pointer items-center text-[0.85rem] font-bold text-[#1B5E3A]"
            >
              전체보기
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 rounded-xl bg-[#F6F7F2] p-3.5 text-[0.95rem] text-[#243129]">
            <p className="font-bold">
              {formatDateKorean(nextRound.date)} · 오전 {nextRound.time}
            </p>
            <p className="mt-1 text-[#4A5B52]">{nextRound.courseName}</p>
            <p className="tabular-nums mt-1 text-[#4A5B52]">
              참가비 {formatWon(nextRound.feePerPerson)} · 현재{' '}
              <strong className="text-[#1B5E3A]">
                {nextRound.attendeeIds.length} / {nextRound.capacity}명
              </strong>{' '}
              신청
            </p>
          </div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <BigButton
              className="flex-1"
              variant={isAttendingNext ? 'secondary' : 'primary'}
              onClick={() => toggleAttendance(nextRound.id, myId)}
            >
              {isAttendingNext ? '참석 완료 (누르면 취소)' : '버튼 한 번으로 참석하기'}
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

      {/* 운영 알림 요약 */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-[1.05rem] font-extrabold">회비·정산 현황</h2>
            <button
              type="button"
              onClick={() => onNavigate('manage', 'settlement')}
              className="inline-flex cursor-pointer items-center text-[0.85rem] font-bold text-[#1B5E3A]"
            >
              장부 보기 <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <p className="tabular-nums mt-3 text-[1.55rem] font-extrabold text-[#1B5E3A]">
            {formatWon(summary.balance)}
          </p>
          <p className="mt-1 text-[0.9rem] text-[#4A5B52]">
            납부 완료 {summary.paidMemberCount}명 · 미납{' '}
            <strong className="text-[#B42318]">
              {summary.unpaidMembers.length}명
            </strong>
          </p>
          {pendingMembersCount > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('manage', 'members')}
              className="mt-3 flex w-full cursor-pointer items-center justify-between rounded-xl bg-[#E8F1FD] px-3.5 py-2.5 text-[0.88rem] font-bold text-[#174EA6]"
            >
              <span className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                가입 대기 회원 {pendingMembersCount}명이 있어요
              </span>
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-[1.05rem] font-extrabold">교류전 · 스토어</h2>
            <button
              type="button"
              onClick={() => onNavigate('matches')}
              className="inline-flex cursor-pointer items-center text-[0.85rem] font-bold text-[#1B5E3A]"
            >
              교류전 보기 <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          {nextMatch && (
            <div className="mt-3 rounded-xl bg-[#F6F7F2] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#14211A]">
                  {nextMatch.title}
                </span>
                <Badge tone={nextMatch.status === '확정' ? 'green' : 'orange'}>
                  {nextMatch.status}
                </Badge>
              </div>
              <p className="mt-1 text-[0.86rem] text-[#4A5B52]">
                {formatDateKorean(nextMatch.date)} · {nextMatch.opponentClubName}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={() => onNavigate('manage', 'store')}
            className="mt-3 flex w-full cursor-pointer items-center justify-between rounded-xl bg-[#FDEEE4] px-3.5 py-2.5 text-[0.88rem] font-bold text-[#B34F15]"
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" />
              동호회 스토어 ({state.products.length}개 상품)
            </span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </Card>
      </div>

      <Modal
        open={editingNotice}
        title="동호회 공지 수정"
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
              placeholder="회원들에게 전할 공지를 입력하세요"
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
