'use client';

import React, { useState } from 'react';
import { CalendarDays, Handshake, MapPin, Plus, Users } from 'lucide-react';
import {
  formatDateKorean,
  type MatchFormat,
  type PartnerClub,
} from '@parkgolf-one/shared';
import { useAppStore } from './AppStore';
import { Badge, BigButton, Card, FieldLabel, Modal, inputClassName } from './ui';

export function MatchesView() {
  const { state, createMatchRequest, updateMatchStatus } = useAppStore();
  const [selectedClub, setSelectedClub] = useState<PartnerClub | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2027-02-07');
  const [time, setTime] = useState('09:00');
  const [courseName, setCourseName] = useState('');
  const [playersPerTeam, setPlayersPerTeam] = useState(4);
  const [format, setFormat] = useState<MatchFormat>('친선 4인 1조');
  const [message, setMessage] = useState('');

  const openChallengeModal = (club: PartnerClub) => {
    setSelectedClub(club);
    setTitle(`${state.club.name} vs ${club.name}`);
    setCourseName(club.homeCourse);
    setMessage('즐겁고 매너 있는 친선 교류전 함께해요!');
  };

  return (
    <div className="space-y-5">
      {/* 진행·예정 교류전 */}
      <Card>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Handshake className="h-5 w-5 text-[#1B5E3A]" />
            <h2 className="text-[1.12rem] font-extrabold">우리 동호회 교류전</h2>
          </div>
          <Badge tone="green">총 {state.matches.length}건</Badge>
        </div>

        <div className="space-y-3">
          {state.matches.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl border border-[#D6DDD4] bg-[#FAFBF8] p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-[1.03rem] font-extrabold text-[#14211A]">
                    {m.title}
                  </h3>
                  <p className="mt-0.5 text-[0.88rem] font-semibold text-[#4A5B52]">
                    상대: {m.opponentClubName}
                  </p>
                </div>
                <Badge
                  tone={
                    m.status === '확정'
                      ? 'green'
                      : m.status === '모집중'
                        ? 'blue'
                        : m.status === '수락대기'
                          ? 'orange'
                          : 'gray'
                  }
                >
                  {m.status}
                </Badge>
              </div>

              <div className="mt-2.5 space-y-1 text-[0.88rem] text-[#4A5B52]">
                <p className="flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4 text-[#1B5E3A]" />
                  {formatDateKorean(m.date)} · {m.time}
                </p>
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#1B5E3A]" />
                  {m.courseName} ({m.region})
                </p>
                <p className="flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-[#1B5E3A]" />
                  {m.format} · 팀당 {m.playersPerTeam}명
                </p>
              </div>

              {m.message && (
                <p className="mt-2.5 rounded-xl bg-white p-2.5 text-[0.88rem] text-[#243129]">
                  “{m.message}”
                </p>
              )}

              {m.resultText && (
                <p className="mt-2.5 rounded-xl bg-[#E6F2EB] px-3 py-2 text-[0.9rem] font-extrabold text-[#124229]">
                  결과: {m.resultText}
                </p>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                {m.status === '모집중' && (
                  <BigButton
                    className="flex-1"
                    onClick={() => updateMatchStatus(m.id, '확정')}
                  >
                    교류전 참가 확정하기
                  </BigButton>
                )}
                {m.status === '수락대기' && (
                  <BigButton
                    variant="secondary"
                    className="flex-1"
                    onClick={() => updateMatchStatus(m.id, '확정')}
                  >
                    상대 수락 완료 처리
                  </BigButton>
                )}
                {m.status === '확정' && (
                  <BigButton
                    variant="outline"
                    className="flex-1"
                    onClick={() =>
                      updateMatchStatus(
                        m.id,
                        '종료',
                        '훈훈한 친선 경기 완료! 다음에도 함께해요'
                      )
                    }
                  >
                    경기 종료 기록
                  </BigButton>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* 다른 동호회 찾기 */}
      <Card>
        <div className="mb-3">
          <h2 className="text-[1.12rem] font-extrabold">
            주변 파크골프 동호회 찾기
          </h2>
          <p className="mt-0.5 text-[0.88rem] text-[#4A5B52]">
            마음에 드는 동호회에 버튼 한 번으로 친선 교류전을 신청해보세요.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {state.partnerClubs.map((club) => (
            <div
              key={club.id}
              className="flex flex-col justify-between rounded-2xl border border-[#D6DDD4] bg-white p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-[1.03rem] font-extrabold text-[#14211A]">
                      {club.name}
                    </h3>
                    <p className="text-[0.84rem] text-[#4A5B52]">
                      {club.region} · {club.homeCourse}
                    </p>
                  </div>
                  <Badge tone="gold">{club.badge}</Badge>
                </div>
                <p className="mt-2.5 text-[0.9rem] leading-relaxed text-[#243129]">
                  {club.intro}
                </p>
                <div className="tabular-nums mt-3 flex flex-wrap gap-2 text-[0.84rem] font-bold text-[#4A5B52]">
                  <span className="rounded-lg bg-[#F6F7F2] px-2.5 py-1">
                    회원 {club.memberCount}명
                  </span>
                  <span className="rounded-lg bg-[#F6F7F2] px-2.5 py-1">
                    평균 {club.avgScore}타
                  </span>
                  <span className="rounded-lg bg-[#F6F7F2] px-2.5 py-1">
                    전적 {club.record.win}승 {club.record.draw}무{' '}
                    {club.record.loss}패
                  </span>
                </div>
              </div>
              <BigButton
                variant="secondary"
                className="mt-3.5 w-full"
                onClick={() => openChallengeModal(club)}
              >
                <Plus className="h-4 w-4" />
                친선 교류전 신청하기
              </BigButton>
            </div>
          ))}
        </div>
      </Card>

      <Modal
        open={selectedClub !== null}
        title="친선 교류전 신청"
        onClose={() => setSelectedClub(null)}
      >
        {selectedClub && (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              createMatchRequest({
                title,
                opponentClubId: selectedClub.id,
                date,
                time,
                courseName,
                region: selectedClub.region,
                playersPerTeam,
                format,
                message,
              });
              setSelectedClub(null);
            }}
          >
            <div className="rounded-xl bg-[#E6F2EB] p-3 text-[0.9rem] font-bold text-[#124229]">
              신청 대상: {selectedClub.name} ({selectedClub.contactName})
            </div>
            <div>
              <FieldLabel htmlFor="mt-title">교류전 이름</FieldLabel>
              <input
                id="mt-title"
                className={inputClassName}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="mt-date">희망 날짜</FieldLabel>
                <input
                  id="mt-date"
                  type="date"
                  className={inputClassName}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <FieldLabel htmlFor="mt-time">시작 시간</FieldLabel>
                <input
                  id="mt-time"
                  type="time"
                  className={inputClassName}
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  required
                />
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="mt-course">희망 구장</FieldLabel>
              <input
                id="mt-course"
                className={inputClassName}
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="mt-format">경기 방식</FieldLabel>
                <select
                  id="mt-format"
                  className={inputClassName}
                  value={format}
                  onChange={(e) => setFormat(e.target.value as MatchFormat)}
                >
                  <option value="친선 4인 1조">친선 4인 1조</option>
                  <option value="단체 대항전">단체 대항전</option>
                  <option value="혼성 복식">혼성 복식</option>
                  <option value="교류 리그">교류 리그</option>
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="mt-players">팀당 인원</FieldLabel>
                <input
                  id="mt-players"
                  type="number"
                  min={2}
                  max={32}
                  className={inputClassName}
                  value={playersPerTeam}
                  onChange={(e) =>
                    setPlayersPerTeam(Number(e.target.value) || 4)
                  }
                />
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="mt-msg">인사말 / 안내</FieldLabel>
              <textarea
                id="mt-msg"
                rows={3}
                className={inputClassName}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <BigButton
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setSelectedClub(null)}
              >
                취소
              </BigButton>
              <BigButton type="submit" className="flex-1">
                신청 보내기
              </BigButton>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
