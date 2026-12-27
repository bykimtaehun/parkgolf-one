'use client';

import React, { useMemo, useState } from 'react';
import {
  Dices,
  Minus,
  Plus,
  RotateCcw,
  Trophy,
  Users,
} from 'lucide-react';
import {
  ROULETTE_MISSIONS,
  calculateSkinsGame,
  calculateTeamScramble,
  formatRelativeToPar,
  getHoleScoreBadge,
  getParTotal,
  getPlayerTotal,
} from '@parkgolf-one/shared';
import { useAppStore } from './AppStore';
import { Badge, BigButton, Card } from './ui';

type PlaySubTab = 'scorecard' | 'minigame' | 'ranking';

export function PlayView() {
  const { state, adjustScore, resetScorecard } = useAppStore();
  const [subTab, setSubTab] = useState<PlaySubTab>('scorecard');
  const [selectedHole, setSelectedHole] = useState(0);
  const [missionIndex, setMissionIndex] = useState(0);
  const [spinning, setSpinning] = useState(false);

  const card = state.activeScorecard;
  const parTotal = getParTotal(card.pars);
  const currentPar = card.pars[selectedHole];

  const skins = useMemo(() => calculateSkinsGame(card), [card]);
  const teamGame = useMemo(() => calculateTeamScramble(card), [card]);

  const rankedMembers = useMemo(
    () =>
      [...state.members]
        .filter((m) => m.status === '활동')
        .sort((a, b) => a.avgScore - b.avgScore),
    [state.members]
  );

  const spinRoulette = () => {
    setSpinning(true);
    window.setTimeout(() => {
      const next = Math.floor(Math.random() * ROULETTE_MISSIONS.length);
      setMissionIndex(next);
      setSpinning(false);
    }, 550);
  };

  return (
    <div className="space-y-4">
      {/* 상단 탭 */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[#D6DDD4] bg-white p-1.5">
        {[
          { id: 'scorecard' as const, label: '점수판' },
          { id: 'minigame' as const, label: '재미게임' },
          { id: 'ranking' as const, label: '랭킹·배지' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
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

      {subTab === 'scorecard' && (
        <div className="space-y-4">
          <Card>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-[1.15rem] font-extrabold">{card.title}</h2>
                <p className="text-[0.88rem] text-[#4A5B52]">
                  {card.courseName} · 전체 Par {parTotal}
                </p>
              </div>
              <button
                type="button"
                onClick={resetScorecard}
                className="inline-flex min-h-[2.5rem] cursor-pointer items-center gap-1.5 rounded-xl border border-[#D6DDD4] bg-[#F6F7F2] px-3 py-1.5 text-[0.84rem] font-bold text-[#4A5B52] hover:bg-[#E7ECE2]"
              >
                <RotateCcw className="h-4 w-4" />
                초기화
              </button>
            </div>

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
                      <td key={idx} className="tabular-nums px-1 py-1.5 text-center">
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
                      <tr key={p.memberId} className="border-b border-[#EFF2EA]">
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

      {subTab === 'minigame' && (
        <div className="space-y-4">
          {/* 스킨스 게임 */}
          <Card>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[1.1rem] font-extrabold">스킨스 포인트 게임</h2>
              <Badge tone="blue">실시간 점수 연동</Badge>
            </div>
            <p className="mt-1 text-[0.88rem] text-[#4A5B52]">
              각 홀에서 혼자 최저타를 치면 포인트를 가져가고, 동타면 다음 홀로 이월됩니다!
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
              돈내기 대신 유쾌하고 부담 없는 미션으로 라운딩이 두 배 재미있어져요!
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

      {subTab === 'ranking' && (
        <Card>
          <div className="mb-3 flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[#B8860B]" />
            <h2 className="text-[1.1rem] font-extrabold">
              이달의 평균 타수 랭킹
            </h2>
          </div>
          <div className="space-y-2.5">
            {rankedMembers.map((m, idx) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E2E7DF] bg-[#FAFBF8] p-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[1rem] font-extrabold ${
                      idx === 0
                        ? 'bg-[#FAF3DC] text-[#8A6500]'
                        : idx === 1
                          ? 'bg-[#E8F1FD] text-[#174EA6]'
                          : idx === 2
                            ? 'bg-[#FDEEE4] text-[#B34F15]'
                            : 'bg-[#EFF2EA] text-[#4A5B52]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-extrabold text-[#14211A]">
                      {m.name}{' '}
                      <span className="text-[0.84rem] font-semibold text-[#687A70]">
                        ({m.nickname})
                      </span>
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {m.badges.length > 0 ? (
                        m.badges.map((b) => (
                          <Badge key={b} tone="gold">
                            {b}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-[0.8rem] text-[#687A70]">
                          다음 라운딩 배지 도전!
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="tabular-nums text-[1.18rem] font-extrabold text-[#1B5E3A]">
                    {m.avgScore}타
                  </p>
                  <p className="tabular-nums text-[0.78rem] text-[#687A70]">
                    핸디 {m.handicap} · {m.gamesPlayed}회
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
