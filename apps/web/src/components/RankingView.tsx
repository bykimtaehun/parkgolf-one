'use client';

import React, { useMemo, useState } from 'react';
import {
  Award,
  CalendarDays,
  ChevronRight,
  Flag,
  Trash2,
  Trophy,
} from 'lucide-react';
import {
  formatDateKorean,
  formatRelativeToPar,
  getRoundStandings,
  groupScorecardsByDate,
} from '@parkgolf-one/shared';
import { useAppStore } from './AppStore';
import { Badge, BigButton, Card } from './ui';

type RankingTab = 'overall' | 'byDate';

export function RankingView({
  onOpenRound,
}: {
  onOpenRound: (scorecardId: string) => void;
}) {
  const { state, selectScorecard, toggleScorecardStatus, deleteScorecard } =
    useAppStore();
  const [tab, setTab] = useState<RankingTab>('byDate');

  // 실제 날짜별 스코어카드 기반 전체 회원 누적 통계 집계
  const roundStats = useMemo(() => {
    const map = new Map<
      string,
      {
        rounds: number;
        totalScore: number;
        bestScore: number;
        birdies: number;
        wins: number;
      }
    >();

    for (const sc of state.scorecards) {
      const standings = getRoundStandings(sc);
      const best = standings[0]?.total;
      for (const s of standings) {
        const cur = map.get(s.memberId) ?? {
          rounds: 0,
          totalScore: 0,
          bestScore: s.total,
          birdies: 0,
          wins: 0,
        };
        cur.rounds += 1;
        cur.totalScore += s.total;
        cur.bestScore = Math.min(cur.bestScore, s.total);
        cur.birdies += s.birdies;
        if (s.total === best) cur.wins += 1;
        map.set(s.memberId, cur);
      }
    }
    return map;
  }, [state.scorecards]);

  const rankedMembers = useMemo(() => {
    return [...state.members]
      .filter((m) => m.status === '활동')
      .map((m) => {
        const st = roundStats.get(m.id);
        const liveAvg = st
          ? Number((st.totalScore / st.rounds).toFixed(1))
          : m.avgScore;
        return {
          ...m,
          liveAvg,
          recordedRounds: st?.rounds ?? 0,
          bestScore: st?.bestScore ?? m.avgScore,
          birdies: st?.birdies ?? 0,
          wins: st?.wins ?? 0,
        };
      })
      .sort((a, b) => a.liveAvg - b.liveAvg);
  }, [roundStats, state.members]);

  const dateGroups = useMemo(
    () => groupScorecardsByDate(state.scorecards),
    [state.scorecards]
  );

  const leader = rankedMembers[0];

  return (
    <div className="space-y-4">
      {/* 상단 챔피언 배너 */}
      <section className="rounded-3xl bg-gradient-to-br from-[#B8860B] to-[#8A6100] p-5 text-white shadow-md sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-[0.88rem] font-bold text-[#FFF3C4]">
              <Trophy className="h-4 w-4" />
              PARKGOLF ONE 동호회 랭킹
            </p>
            <h1 className="mt-1 text-[1.45rem] font-extrabold tracking-tight sm:text-[1.6rem]">
              {leader ? `현재 1위: ${leader.name}님` : '랭킹을 집계 중이에요'}
            </h1>
            {leader && (
              <p className="tabular-nums mt-1 text-[0.95rem] text-[#FFF8DC]">
                평균 {leader.liveAvg}타 · 최고 기록 {leader.bestScore}타 · 우승{' '}
                {leader.wins}회
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <div className="rounded-2xl bg-white/15 px-3.5 py-2.5 text-center">
              <p className="text-[0.76rem] text-[#FFF3C4]">누적 라운드</p>
              <p className="tabular-nums text-[1.25rem] font-extrabold">
                {state.scorecards.length}회
              </p>
            </div>
            <div className="rounded-2xl bg-white/15 px-3.5 py-2.5 text-center">
              <p className="text-[0.76rem] text-[#FFF3C4]">참여 회원</p>
              <p className="tabular-nums text-[1.25rem] font-extrabold">
                {rankedMembers.length}명
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 전환 탭 */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[#D6DDD4] bg-white p-1.5">
        <button
          type="button"
          onClick={() => setTab('byDate')}
          className={`min-h-[2.95rem] cursor-pointer rounded-xl px-2 text-[0.96rem] font-extrabold transition ${
            tab === 'byDate'
              ? 'bg-[#1B5E3A] text-white shadow-sm'
              : 'text-[#4A5B52] hover:bg-[#EFF2EA]'
          }`}
        >
          날짜별 우승 ({state.scorecards.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('overall')}
          className={`min-h-[2.95rem] cursor-pointer rounded-xl px-2 text-[0.96rem] font-extrabold transition ${
            tab === 'overall'
              ? 'bg-[#1B5E3A] text-white shadow-sm'
              : 'text-[#4A5B52] hover:bg-[#EFF2EA]'
          }`}
        >
          전체 회원 순위
        </button>
      </div>

      {tab === 'byDate' && (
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
                  return (
                    <div
                      key={sc.id}
                      className="rounded-2xl border border-[#D6DDD4] bg-[#FAFBF8] p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="text-[1.03rem] font-extrabold text-[#14211A]">
                              {sc.title}
                            </h3>
                            <Badge
                              tone={sc.status === '완료' ? 'green' : 'orange'}
                            >
                              {sc.status}
                            </Badge>
                          </div>
                          <p className="mt-0.5 text-[0.86rem] text-[#4A5B52]">
                            {sc.courseName} · 참가 {sc.players.length}명
                          </p>
                          {winner && (
                            <p className="tabular-nums mt-1.5 text-[0.94rem] font-extrabold text-[#8A6500]">
                              🥇 우승: {winner.name} ({winner.total}타,{' '}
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

                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {standings.map((s, idx) => (
                          <div
                            key={s.memberId}
                            className="flex items-center justify-between rounded-xl border border-[#E2E7DF] bg-white px-3 py-2.5"
                          >
                            <span className="font-bold text-[#14211A]">
                              {idx === 0
                                ? '🥇'
                                : idx === 1
                                  ? '🥈'
                                  : idx === 2
                                    ? '🥉'
                                    : `${idx + 1}.`}{' '}
                              {s.name}
                            </span>
                            <span className="tabular-nums text-[0.94rem] font-extrabold text-[#1B5E3A]">
                              {s.total}타 ({formatRelativeToPar(s.relative)})
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <BigButton
                          variant="secondary"
                          className="flex-1"
                          onClick={() => {
                            selectScorecard(sc.id);
                            onOpenRound(sc.id);
                          }}
                        >
                          <Flag className="h-4 w-4" />
                          {sc.status === '완료'
                            ? '점수판 보기'
                            : '이어서 점수 입력'}
                          <ChevronRight className="h-4 w-4" />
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

      {tab === 'overall' && (
        <Card>
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-[#B8860B]" />
              <h2 className="text-[1.12rem] font-extrabold">
                전체 회원 순위 & 기록
              </h2>
            </div>
            <Badge tone="gold">실시간 기록 반영</Badge>
          </div>
          <p className="mb-3 text-[0.86rem] text-[#4A5B52]">
            라운딩 점수판에 기록한 모든 게임 결과가 자동으로 합산됩니다.
          </p>

          <div className="space-y-2.5">
            {rankedMembers.map((m, idx) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E2E7DF] bg-[#FAFBF8] p-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[1.08rem] font-extrabold ${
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
                    <p className="text-[1.02rem] font-extrabold text-[#14211A]">
                      {m.name}{' '}
                      <span className="text-[0.84rem] font-semibold text-[#687A70]">
                        ({m.nickname})
                      </span>
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {m.wins > 0 && (
                        <Badge tone="orange">우승 {m.wins}회</Badge>
                      )}
                      {m.birdies > 0 && (
                        <Badge tone="blue">버디 {m.birdies}개</Badge>
                      )}
                      {m.badges.map((b) => (
                        <Badge key={b} tone="gold">
                          {b}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="tabular-nums text-[1.22rem] font-extrabold text-[#1B5E3A]">
                    {m.liveAvg}타
                  </p>
                  <p className="tabular-nums text-[0.78rem] text-[#687A70]">
                    최고 {m.bestScore}타 · {m.recordedRounds}게임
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
