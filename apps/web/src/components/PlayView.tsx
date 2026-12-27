'use client';

import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Dices,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
  Users,
} from 'lucide-react';
import {
  ROULETTE_MISSIONS,
  calculateSkinsGame,
  calculateTeamScramble,
  formatDateKorean,
  formatRelativeToPar,
  getHoleScoreBadge,
  getParTotal,
  getPlayerTotal,
  getRoundStandings,
  groupScorecardsByDate,
} from '@parkgolf-one/shared';
import { useAppStore } from './AppStore';
import { Badge, BigButton, Card, FieldLabel, Modal, inputClassName } from './ui';

type PlaySubTab = 'scorecard' | 'history' | 'minigame';

export function PlayView() {
  const {
    state,
    activeScorecard,
    adjustScore,
    resetScorecard,
    selectScorecard,
    createScorecard,
    toggleScorecardStatus,
    deleteScorecard,
  } = useAppStore();

  const [subTab, setSubTab] = useState<PlaySubTab>('scorecard');
  const [selectedHole, setSelectedHole] = useState(0);
  const [missionIndex, setMissionIndex] = useState(0);
  const [spinning, setSpinning] = useState(false);

  // 새 게임 시작 모달 상태
  const activeMembers = useMemo(
    () => state.members.filter((m) => m.status === '활동'),
    [state.members]
  );
  const [newGameOpen, setNewGameOpen] = useState(false);
  const [gameTitle, setGameTitle] = useState('');
  const [gameCourse, setGameCourse] = useState(state.club.homeCourse);
  const [gameDate, setGameDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [gameMemo, setGameMemo] = useState('');
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>(() =>
    state.members
      .filter((m) => m.status === '활동')
      .slice(0, 4)
      .map((m) => m.id)
  );

  const card = activeScorecard;
  const parTotal = getParTotal(card.pars);
  const currentPar = card.pars[selectedHole];

  const skins = useMemo(() => calculateSkinsGame(card), [card]);
  const teamGame = useMemo(() => calculateTeamScramble(card), [card]);
  const dateGroups = useMemo(
    () => groupScorecardsByDate(state.scorecards),
    [state.scorecards]
  );

  const spinRoulette = () => {
    setSpinning(true);
    window.setTimeout(() => {
      const next = Math.floor(Math.random() * ROULETTE_MISSIONS.length);
      setMissionIndex(next);
      setSpinning(false);
    }, 550);
  };

  const openNewGameModal = () => {
    const today = new Date().toISOString().slice(0, 10);
    setGameDate(today);
    setGameTitle(`${Number(today.slice(5, 7))}월 ${Number(today.slice(8, 10))}일 친선 라운딩`);
    setGameCourse(state.club.homeCourse);
    setGameMemo('');
    setSelectedPlayerIds(activeMembers.slice(0, 4).map((m) => m.id));
    setNewGameOpen(true);
  };

  const togglePlayerSelection = (memberId: string) => {
    setSelectedPlayerIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
  };

  return (
    <div className="space-y-4">
      {/* 상단 액션 바 */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h1 className="text-[1.28rem] font-extrabold text-[#14211A]">
            라운딩
          </h1>
          <p className="text-[0.86rem] text-[#4A5B52]">
            날짜별 게임을 정리하고 언제든 새 게임을 시작하세요.
          </p>
        </div>
        <BigButton variant="accent" onClick={openNewGameModal}>
          <Plus className="h-5 w-5" />
          새 게임 시작
        </BigButton>
      </div>

      {/* 상단 탭 */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[#D6DDD4] bg-white p-1.5">
        {[
          { id: 'scorecard' as const, label: '점수판' },
          {
            id: 'history' as const,
            label: `날짜별 기록 (${state.scorecards.length})`,
          },
          { id: 'minigame' as const, label: '재미게임' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`min-h-[2.9rem] cursor-pointer rounded-xl px-1.5 text-[0.9rem] font-extrabold transition sm:text-[0.95rem] ${
              subTab === tab.id
                ? 'bg-[#1B5E3A] text-white shadow-sm'
                : 'text-[#4A5B52] hover:bg-[#EFF2EA]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subTab === 'scorecard' && (
        <div className="space-y-4">
          <Card>
            {/* 현재 선택된 게임 정보 + 전환/완료 버튼 */}
            <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-[#E2E7DF] pb-3.5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone="blue">{formatDateKorean(card.date)}</Badge>
                  <Badge tone={card.status === '완료' ? 'green' : 'orange'}>
                    {card.status}
                  </Badge>
                </div>
                <h2 className="mt-1.5 text-[1.18rem] font-extrabold text-[#14211A]">
                  {card.title}
                </h2>
                <p className="text-[0.88rem] text-[#4A5B52]">
                  {card.courseName} · 전체 Par {parTotal}
                </p>
                {card.memo && (
                  <p className="mt-1 text-[0.84rem] text-[#687A70]">
                    메모: {card.memo}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => toggleScorecardStatus(card.id)}
                  className={`inline-flex min-h-[2.5rem] cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-[0.84rem] font-bold transition ${
                    card.status === '완료'
                      ? 'bg-[#FDEEE4] text-[#B34F15]'
                      : 'bg-[#E4F5EB] text-[#155E34]'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {card.status === '완료' ? '다시 수정하기' : '게임 완료'}
                </button>
                <button
                  type="button"
                  onClick={resetScorecard}
                  className="inline-flex min-h-[2.5rem] cursor-pointer items-center gap-1.5 rounded-xl border border-[#D6DDD4] bg-[#F6F7F2] px-3 py-1.5 text-[0.84rem] font-bold text-[#4A5B52] hover:bg-[#E7ECE2]"
                >
                  <RotateCcw className="h-4 w-4" />
                  초기화
                </button>
              </div>
            </div>

            {/* 빠른 날짜 게임 전환 스트립 */}
            {state.scorecards.length > 1 && (
              <div className="mt-3">
                <p className="mb-1.5 text-[0.82rem] font-bold text-[#4A5B52]">
                  다른 날짜 게임 빠르게 전환
                </p>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {[...state.scorecards]
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map((sc) => {
                      const active = sc.id === card.id;
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => {
                            selectScorecard(sc.id);
                            setSelectedHole(0);
                          }}
                          className={`shrink-0 cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.82rem] font-bold transition ${
                            active
                              ? 'border-[#1B5E3A] bg-[#E6F2EB] text-[#124229]'
                              : 'border-[#D6DDD4] bg-[#FAFBF8] text-[#4A5B52] hover:border-[#1B5E3A]'
                          }`}
                        >
                          <span className="block">{sc.date}</span>
                          <span className="block max-w-[10rem] truncate text-[0.76rem] font-semibold opacity-85">
                            {sc.title}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>
            )}

            {/* 1~9홀 큰 선택 버튼 */}
            <div className="mt-4">
              <p className="mb-2 text-[0.86rem] font-bold text-[#4A5B52]">
                홀을 눌러 점수를 입력하세요
              </p>
              <div className="grid grid-cols-5 gap-2 sm:grid-cols-9">
                {card.pars.map((par, idx) => {
                  const active = idx === selectedHole;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedHole(idx)}
                      className={`flex min-h-[3.6rem] cursor-pointer flex-col items-center justify-center rounded-xl border-2 text-center transition ${
                        active
                          ? 'border-[#1B5E3A] bg-[#1B5E3A] text-white shadow-sm'
                          : 'border-[#D6DDD4] bg-[#F6F7F2] text-[#14211A] hover:border-[#1B5E3A]'
                      }`}
                    >
                      <span className="text-[0.95rem] font-extrabold">
                        {idx + 1}홀
                      </span>
                      <span
                        className={`text-[0.74rem] font-semibold ${
                          active ? 'text-[#CFE6D8]' : 'text-[#687A70]'
                        }`}
                      >
                        P{par}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 선택된 홀 점수 입력 카드 */}
            <div className="mt-4 rounded-2xl border-2 border-[#CFE6D8] bg-[#F2F8F4] p-3.5 sm:p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[1.12rem] font-extrabold text-[#124229]">
                  {selectedHole + 1}번 홀
                </h3>
                <Badge tone="green">기준 Par {currentPar}</Badge>
              </div>
              <div className="space-y-3">
                {card.players.map((player, pIdx) => {
                  const score = player.scores[selectedHole];
                  const badge = getHoleScoreBadge(score, currentPar);
                  const total = getPlayerTotal(player);
                  const rel = total - parTotal;
                  const tone =
                    badge.tone === 'eagle'
                      ? 'gold'
                      : badge.tone === 'birdie'
                        ? 'blue'
                        : badge.tone === 'par'
                          ? 'green'
                          : badge.tone === 'bogey'
                            ? 'orange'
                            : 'red';

                  return (
                    <div
                      key={player.memberId}
                      className="flex items-center justify-between gap-2 rounded-2xl bg-white p-3 shadow-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[1.05rem] font-extrabold text-[#14211A]">
                            {player.name}
                          </span>
                          <Badge tone={tone}>{badge.shortLabel}</Badge>
                        </div>
                        <p className="tabular-nums mt-0.5 text-[0.82rem] text-[#4A5B52]">
                          누적 {total}타 ({formatRelativeToPar(rel)})
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => adjustScore(pIdx, selectedHole, -1)}
                          aria-label={`${player.name} 타수 줄이기`}
                          className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl border-2 border-[#C8D2C5] bg-[#F6F7F2] text-[#14211A] active:scale-95"
                        >
                          <Minus className="h-5 w-5" />
                        </button>
                        <span className="tabular-nums w-10 text-center text-[1.45rem] font-extrabold text-[#14211A]">
                          {score}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustScore(pIdx, selectedHole, 1)}
                          aria-label={`${player.name} 타수 늘리기`}
                          className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl bg-[#1B5E3A] text-white active:scale-95"
                        >
                          <Plus className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 flex gap-2">
                <BigButton
                  variant="outline"
                  className="flex-1"
                  disabled={selectedHole === 0}
                  onClick={() => setSelectedHole((h) => Math.max(0, h - 1))}
                >
                  이전 홀
                </BigButton>
                <BigButton
                  className="flex-1"
                  disabled={selectedHole === card.pars.length - 1}
                  onClick={() =>
                    setSelectedHole((h) =>
                      Math.min(card.pars.length - 1, h + 1)
                    )
                  }
                >
                  다음 홀
                </BigButton>
              </div>
            </div>
          </Card>

          {/* 전체 합계표 */}
          <Card>
            <h3 className="mb-3 text-[1.05rem] font-extrabold">전체 점수표</h3>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] text-left text-[0.88rem]">
                <thead>
                  <tr className="border-b border-[#D6DDD4] text-[#4A5B52]">
                    <th className="py-2 pr-2 font-bold">선수</th>
                    {card.pars.map((_, idx) => (
                      <th key={idx} className="px-1 py-2 text-center font-bold">
                        {idx + 1}
                      </th>
                    ))}
                    <th className="pl-2 py-2 text-right font-extrabold text-[#14211A]">
                      합계
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-[#EFF2EA] bg-[#F6F7F2] text-[#4A5B52]">
                    <td className="py-1.5 pr-2 font-bold">Par</td>
                    {card.pars.map((p, idx) => (
                      <td
                        key={idx}
                        className="tabular-nums px-1 py-1.5 text-center"
                      >
                        {p}
                      </td>
                    ))}
                    <td className="tabular-nums pl-2 py-1.5 text-right font-bold">
                      {parTotal}
                    </td>
                  </tr>
                  {card.players.map((p) => {
                    const total = getPlayerTotal(p);
                    return (
                      <tr
                        key={p.memberId}
                        className="border-b border-[#EFF2EA]"
                      >
                        <td className="py-2.5 pr-2 font-extrabold text-[#14211A]">
                          {p.name}
                        </td>
                        {p.scores.map((s, idx) => {
                          const diff = s - card.pars[idx];
                          return (
                            <td
                              key={idx}
                              className={`tabular-nums px-1 py-2.5 text-center font-bold ${
                                diff < 0
                                  ? 'text-[#175CD3]'
                                  : diff > 0
                                    ? 'text-[#B34F15]'
                                    : 'text-[#14211A]'
                              }`}
                            >
                              {s}
                            </td>
                          );
                        })}
                        <td className="tabular-nums pl-2 py-2.5 text-right font-extrabold text-[#1B5E3A]">
                          {total}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {subTab === 'history' && (
        <div className="space-y-4">
          {dateGroups.map((group) => (
            <Card key={group.date}>
              <div className="mb-3 flex items-center gap-2 border-b border-[#E2E7DF] pb-2.5">
                <CalendarDays className="h-5 w-5 text-[#1B5E3A]" />
                <h2 className="text-[1.08rem] font-extrabold text-[#14211A]">
                  {formatDateKorean(group.date)}
                </h2>
                <Badge tone="gray">{group.rounds.length}게임</Badge>
              </div>

              <div className="space-y-3">
                {group.rounds.map((sc) => {
                  const standings = getRoundStandings(sc);
                  const winner = standings[0];
                  const isCurrent = sc.id === card.id;

                  return (
                    <div
                      key={sc.id}
                      className={`rounded-2xl border-2 p-4 ${
                        isCurrent
                          ? 'border-[#1B5E3A] bg-[#F2F8F4]'
                          : 'border-[#D6DDD4] bg-[#FAFBF8]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="text-[1.04rem] font-extrabold text-[#14211A]">
                              {sc.title}
                            </h3>
                            <Badge
                              tone={sc.status === '완료' ? 'green' : 'orange'}
                            >
                              {sc.status}
                            </Badge>
                            {isCurrent && <Badge tone="blue">선택됨</Badge>}
                          </div>
                          <p className="mt-0.5 text-[0.86rem] text-[#4A5B52]">
                            {sc.courseName} · 참가 {sc.players.length}명
                          </p>
                          {winner && (
                            <p className="tabular-nums mt-1.5 text-[0.92rem] font-extrabold text-[#155E34]">
                              🥇 1위: {winner.name} ({winner.total}타,{' '}
                              {formatRelativeToPar(winner.relative)})
                            </p>
                          )}
                          {sc.memo && (
                            <p className="mt-1 text-[0.84rem] text-[#687A70]">
                              {sc.memo}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {standings.map((s, idx) => (
                          <span
                            key={s.memberId}
                            className="tabular-nums rounded-lg bg-white px-2.5 py-1 text-[0.82rem] font-bold text-[#243129] border border-[#E2E7DF]"
                          >
                            {idx + 1}. {s.name} {s.total}타
                          </span>
                        ))}
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <BigButton
                          className="flex-1"
                          onClick={() => {
                            selectScorecard(sc.id);
                            setSelectedHole(0);
                            setSubTab('scorecard');
                          }}
                        >
                          {sc.status === '완료'
                            ? '점수판 보기'
                            : '이어서 점수 입력'}
                        </BigButton>
                        <BigButton
                          variant="outline"
                          onClick={() => toggleScorecardStatus(sc.id)}
                        >
                          {sc.status === '완료' ? '수정 열기' : '완료'}
                        </BigButton>
                        {state.scorecards.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `"${sc.title}" 게임 기록을 삭제할까요?`
                                )
                              ) {
                                deleteScorecard(sc.id);
                              }
                            }}
                            aria-label="게임 삭제"
                            className="flex min-h-[3.1rem] w-[3.1rem] cursor-pointer items-center justify-center rounded-xl border border-[#F4C4BE] bg-[#FCE8E6] text-[#B42318] hover:bg-[#F8D4D0]"
                          >
                            <Trash2 className="h-5 w-5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      )}

      {subTab === 'minigame' && (
        <div className="space-y-4">
          <Card className="bg-[#F2F8F4] border-[#CFE6D8]">
            <p className="text-[0.84rem] font-bold text-[#155E34]">
              현재 연동된 게임
            </p>
            <p className="mt-0.5 text-[1.04rem] font-extrabold text-[#124229]">
              {formatDateKorean(card.date)} · {card.title}
            </p>
          </Card>

          {/* 스킨스 게임 */}
          <Card>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[1.1rem] font-extrabold">
                스킨스 포인트 게임
              </h2>
              <Badge tone="blue">실시간 점수 연동</Badge>
            </div>
            <p className="mt-1 text-[0.88rem] text-[#4A5B52]">
              각 홀에서 혼자 최저타를 치면 포인트를 가져가고, 동타면 다음 홀로
              이월됩니다!
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {Object.entries(skins.totals)
                .sort((a, b) => b[1] - a[1])
                .map(([name, pts]) => (
                  <div
                    key={name}
                    className="flex items-center justify-between rounded-xl bg-[#F6F7F2] px-3.5 py-3"
                  >
                    <span className="font-extrabold text-[#14211A]">{name}</span>
                    <span className="tabular-nums text-[1.15rem] font-extrabold text-[#1B5E3A]">
                      {pts}점
                    </span>
                  </div>
                ))}
            </div>
          </Card>

          {/* 청팀 vs 홍팀 */}
          <Card>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-[#1B5E3A]" />
              <h2 className="text-[1.1rem] font-extrabold">
                청팀 vs 홍팀 베스트볼
              </h2>
            </div>
            <p className="mt-1 text-[0.88rem] text-[#4A5B52]">
              홀마다 팀원 중 더 잘 친 점수를 합산하는 협동전입니다.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border-2 border-[#C4DBF9] bg-[#E8F1FD] p-3.5 text-center">
                <p className="text-[0.9rem] font-extrabold text-[#174EA6]">
                  {teamGame.teamAName}
                </p>
                <p className="mt-0.5 text-[0.82rem] text-[#355A8A]">
                  {teamGame.teamAPlayers.join(', ')}
                </p>
                <p className="tabular-nums mt-2 text-[1.6rem] font-extrabold text-[#174EA6]">
                  {teamGame.teamATotal}타
                </p>
              </div>
              <div className="rounded-2xl border-2 border-[#F4C4BE] bg-[#FCE8E6] p-3.5 text-center">
                <p className="text-[0.9rem] font-extrabold text-[#A42218]">
                  {teamGame.teamBName}
                </p>
                <p className="mt-0.5 text-[0.82rem] text-[#8E3A33]">
                  {teamGame.teamBPlayers.join(', ')}
                </p>
                <p className="tabular-nums mt-2 text-[1.6rem] font-extrabold text-[#A42218]">
                  {teamGame.teamBTotal}타
                </p>
              </div>
            </div>
            <p className="mt-3 rounded-xl bg-[#E6F2EB] py-2.5 text-center text-[0.95rem] font-extrabold text-[#124229]">
              현재 결과: {teamGame.winnerLabel}
            </p>
          </Card>

          {/* 행운의 미션 룰렛 */}
          <Card className="border-[#EAD694] bg-[#FFFDF4]">
            <div className="flex items-center gap-2">
              <Dices className="h-5 w-5 text-[#B34F15]" />
              <h2 className="text-[1.1rem] font-extrabold">행운의 웃음 미션</h2>
            </div>
            <p className="mt-1 text-[0.88rem] text-[#4A5B52]">
              돈내기 대신 유쾌하고 부담 없는 미션으로 라운딩이 두 배
              재미있어져요!
            </p>
            <div className="mt-3 rounded-2xl border-2 border-dashed border-[#D96B27] bg-white p-5 text-center">
              <p
                className={`text-[1.1rem] font-extrabold text-[#14211A] transition ${
                  spinning ? 'opacity-40' : 'opacity-100'
                }`}
              >
                {spinning
                  ? '오늘의 미션을 고르는 중...'
                  : ROULETTE_MISSIONS[missionIndex]}
              </p>
            </div>
            <BigButton
              variant="accent"
              className="mt-3 w-full"
              onClick={spinRoulette}
              disabled={spinning}
            >
              <Dices className="h-5 w-5" />
              다른 재미 미션 뽑기
            </BigButton>
          </Card>
        </div>
      )}

      {/* 새 게임 시작 모달 */}
      <Modal
        open={newGameOpen}
        title="새 게임(라운딩) 시작하기"
        onClose={() => setNewGameOpen(false)}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const created = createScorecard({
              title: gameTitle,
              courseName: gameCourse,
              date: gameDate,
              playerIds: selectedPlayerIds,
              memo: gameMemo,
            });
            if (created) {
              setSelectedHole(0);
              setSubTab('scorecard');
              setNewGameOpen(false);
            }
          }}
        >
          <div>
            <FieldLabel htmlFor="ng-date">라운딩 날짜</FieldLabel>
            <input
              id="ng-date"
              type="date"
              className={inputClassName}
              value={gameDate}
              onChange={(e) => setGameDate(e.target.value)}
              required
            />
          </div>
          <div>
            <FieldLabel htmlFor="ng-title">게임 이름</FieldLabel>
            <input
              id="ng-title"
              className={inputClassName}
              value={gameTitle}
              onChange={(e) => setGameTitle(e.target.value)}
              placeholder="예: 난지 A코스 오전 친선전"
              required
            />
          </div>
          <div>
            <FieldLabel htmlFor="ng-course">구장·코스</FieldLabel>
            <input
              id="ng-course"
              className={inputClassName}
              value={gameCourse}
              onChange={(e) => setGameCourse(e.target.value)}
              placeholder="예: 난지 한강 파크골프장 A코스 (9홀)"
              required
            />
          </div>
          <div>
            <FieldLabel>
              참가 선수 선택 ({selectedPlayerIds.length}명 선택됨)
            </FieldLabel>
            <div className="grid grid-cols-2 gap-2">
              {activeMembers.map((m) => {
                const checked = selectedPlayerIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => togglePlayerSelection(m.id)}
                    className={`min-h-[2.95rem] cursor-pointer rounded-xl border-2 px-3 text-left text-[0.92rem] font-extrabold transition ${
                      checked
                        ? 'border-[#1B5E3A] bg-[#E6F2EB] text-[#124229]'
                        : 'border-[#D6DDD4] bg-[#FAFBF8] text-[#4A5B52]'
                    }`}
                  >
                    {checked ? '✓ ' : ''}
                    {m.name}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="ng-memo">메모 (선택)</FieldLabel>
            <input
              id="ng-memo"
              className={inputClassName}
              value={gameMemo}
              onChange={(e) => setGameMemo(e.target.value)}
              placeholder="예: 스킨스 게임, 날씨 좋음"
            />
          </div>
          <div className="flex gap-2">
            <BigButton
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setNewGameOpen(false)}
            >
              취소
            </BigButton>
            <BigButton
              type="submit"
              className="flex-1"
              disabled={selectedPlayerIds.length === 0}
            >
              새 게임 시작
            </BigButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
