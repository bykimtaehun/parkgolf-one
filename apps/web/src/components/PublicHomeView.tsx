'use client';

import React, { useMemo } from 'react';
import {
  CalendarDays,
  Flag,
  Flame,
  Heart,
  LogIn,
  MapPin,
  Plus,
  Trophy,
} from 'lucide-react';
import {
  REGION_OPTIONS,
  formatDateKorean,
  formatRelativeToPar,
  formatWon,
  getRoundStandings,
  type ClubInfo,
} from '@parkgolf-one/shared';
import { useAppStore } from './AppStore';
import { Badge, BigButton, Card } from './ui';

export function PublicHomeView({
  onRequestLogin,
}: {
  onRequestLogin: (hint?: string, mode?: 'login' | 'signup') => void;
}) {
  const { rawState, setUserRegion, toggleLikeClub } = useAppStore();

  // 모든 동호회의 최근 라운딩 소식 모음
  const recentRoundNews = useMemo(() => {
    const items: Array<{
      id: string;
      club: ClubInfo;
      title: string;
      courseName: string;
      date: string;
      status: '진행중' | '완료';
      winnerName: string;
      winnerTotal: number;
      winnerRel: number;
      playerCount: number;
      memo?: string;
    }> = [];

    for (const club of rawState.clubs) {
      const ws = rawState.clubWorkspaces[club.id];
      if (!ws) continue;
      for (const sc of ws.scorecards) {
        if (sc.players.length < 2) continue;
        const standings = getRoundStandings(sc);
        const winner = standings[0];
        if (!winner) continue;
        items.push({
          id: `${club.id}-${sc.id}`,
          club,
          title: sc.title,
          courseName: sc.courseName,
          date: sc.date,
          status: sc.status,
          winnerName: winner.name,
          winnerTotal: winner.total,
          winnerRel: winner.relative,
          playerCount: sc.players.length,
          memo: sc.memo,
        });
      }
    }

    return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
  }, [rawState.clubWorkspaces, rawState.clubs]);

  const localPopularClubs = useMemo(() => {
    const matched = rawState.clubs.filter(
      (c) =>
        c.areaGroup === rawState.userRegion ||
        c.region.includes(rawState.userRegion.split(' ')[0])
    );
    const list = matched.length > 0 ? matched : rawState.clubs;
    return [...list].sort((a, b) => b.likes - a.likes).slice(0, 4);
  }, [rawState.clubs, rawState.userRegion]);

  const nationalPopularClubs = useMemo(
    () =>
      [...rawState.clubs]
        .sort((a, b) => b.likes - a.likes || b.memberCount - a.memberCount)
        .slice(0, 4),
    [rawState.clubs]
  );

  const renderClubCard = (club: ClubInfo, rank?: number) => (
    <div
      key={club.id}
      className="flex flex-col justify-between rounded-2xl border border-[#D6DDD4] bg-white p-4 shadow-[0_2px_8px_rgba(20,33,26,0.03)]"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              {rank !== undefined && (
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#FAF3DC] text-[0.78rem] font-extrabold text-[#8A6500]">
                  {rank}
                </span>
              )}
              <h3 className="truncate text-[1.03rem] font-extrabold text-[#14211A]">
                {club.name}
              </h3>
              {club.badge && <Badge tone="gold">{club.badge}</Badge>}
            </div>
            <p className="mt-1 flex items-center gap-1 text-[0.84rem] text-[#4A5B52]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#1B5E3A]" />
              {club.region} · {club.homeCourse}
            </p>
          </div>
          <button
            type="button"
            onClick={() => toggleLikeClub(club.id)}
            aria-label={`${club.name} 좋아요`}
            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[#FCE8E6] px-2.5 py-1 text-[0.8rem] font-bold text-[#B42318]"
          >
            <Heart className="h-3.5 w-3.5 fill-current" />
            <span className="tabular-nums">{club.likes}</span>
          </button>
        </div>

        <p className="mt-2 line-clamp-2 text-[0.88rem] leading-relaxed text-[#2D3B33]">
          {club.intro}
        </p>
        <div className="tabular-nums mt-2.5 flex flex-wrap gap-1.5 text-[0.8rem] font-bold text-[#4A5B52]">
          <span className="rounded-lg bg-[#F6F7F2] px-2 py-1">
            회원 {club.memberCount}명
          </span>
          <span className="rounded-lg bg-[#F6F7F2] px-2 py-1">
            평균 {club.avgScore}타
          </span>
          <span className="rounded-lg bg-[#F6F7F2] px-2 py-1">
            월회비 {formatWon(club.monthlyDues)}
          </span>
        </div>
      </div>

      <BigButton
        variant="secondary"
        className="mt-3 w-full"
        onClick={() =>
          onRequestLogin(`"${club.name}"에 참여하려면 먼저 로그인해 주세요.`)
        }
      >
        <LogIn className="h-4 w-4" />
        로그인하고 동호회 보기
      </BigButton>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* 로그인 전 웰컴 히어로 */}
      <section className="rounded-3xl bg-gradient-to-br from-[#1B5E3A] to-[#124229] p-6 text-white shadow-md sm:p-8">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[0.82rem] font-bold text-[#E6F2EB]">
            <Flag className="h-4 w-4" />
            쉽고 글씨가 큰 파크골프 동호회 플랫폼
          </p>
          <h1 className="mt-3 text-[1.6rem] font-extrabold leading-snug tracking-tight sm:text-[1.95rem]">
            우리동네 파크골프 동호회 소식,
            <br />
            PARKGOLF ONE에서 한눈에!
          </h1>
          <p className="mt-2.5 text-[0.98rem] leading-relaxed text-[#E6F2EB]">
            로그인하면 내 동호회를 선택해 <strong>라운딩 점수판</strong>,{' '}
            <strong>날짜별 우승 랭킹</strong>, <strong>교류전</strong>,{' '}
            <strong>인원·예약·정산·스토어</strong>를 바로 관리할 수 있습니다.
          </p>
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => onRequestLogin()}
              className="inline-flex min-h-[3.2rem] cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#FEE500] px-5 py-3 text-[1rem] font-extrabold text-[#191919] shadow-sm transition hover:bg-[#F5DC00]"
            >
              <LogIn className="h-5 w-5" />
              로그인하고 시작하기
            </button>
            <button
              type="button"
              onClick={() =>
                onRequestLogin(
                  '신규 가입 후 초대 코드 참여·동호회 가입·새 동호회 개설을 바로 선택할 수 있어요.',
                  'signup'
                )
              }
              className="inline-flex min-h-[3.2rem] cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-white/40 bg-white/10 px-5 py-3 text-[0.98rem] font-extrabold text-white transition hover:bg-white/20"
            >
              <Plus className="h-5 w-5" />회원가입 · 동호회 시작
            </button>
          </div>
        </div>
      </section>

      {/* 최근 라운딩 소식 */}
      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-[1.16rem] font-extrabold text-[#14211A]">
              <Trophy className="h-5 w-5 text-[#B8860B]" />
              최근 라운딩 소식
            </h2>
            <p className="mt-0.5 text-[0.86rem] text-[#4A5B52]">
              전국의 동호회에서 방금 마친 라운딩 결과와 우승 소식입니다.
            </p>
          </div>
          <Badge tone="gold">실시간 소식</Badge>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {recentRoundNews.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-[#E2E7DF] bg-[#FAFBF8] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[0.82rem] font-bold text-[#1B5E3A]">
                  <CalendarDays className="h-4 w-4" />
                  {formatDateKorean(item.date)}
                </span>
                <Badge tone={item.status === '완료' ? 'green' : 'orange'}>
                  {item.status}
                </Badge>
              </div>
              <p className="mt-1.5 text-[0.84rem] font-bold text-[#4A5B52]">
                {item.club.name} · {item.club.region}
              </p>
              <h3 className="mt-0.5 text-[1.04rem] font-extrabold text-[#14211A]">
                {item.title}
              </h3>
              <p className="mt-0.5 text-[0.84rem] text-[#687A70]">
                {item.courseName} · 참가 {item.playerCount}명
              </p>
              <p className="tabular-nums mt-2.5 rounded-xl bg-[#FAF3DC] px-3 py-2 text-[0.9rem] font-extrabold text-[#8A6500]">
                🥇 우승: {item.winnerName} ({item.winnerTotal}타,{' '}
                {formatRelativeToPar(item.winnerRel)})
              </p>
              {item.memo && (
                <p className="mt-2 text-[0.84rem] text-[#4A5B52]">
                  “{item.memo}”
                </p>
              )}
            </article>
          ))}
        </div>
      </Card>

      {/* 지역별 인기 동호회 */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h2 className="flex items-center gap-2 text-[1.16rem] font-extrabold text-[#14211A]">
              <MapPin className="h-5 w-5 text-[#1B5E3A]" />
              지역별 인기 동호회
            </h2>
            <p className="mt-0.5 text-[0.86rem] text-[#4A5B52]">
              원하시는 지역을 선택해 가까운 동호회를 둘러보세요.
            </p>
          </div>
          <select
            aria-label="지역 선택"
            value={rawState.userRegion}
            onChange={(e) => setUserRegion(e.target.value)}
            className="min-h-[2.75rem] cursor-pointer rounded-xl border-2 border-[#C8D2C5] bg-[#F6F7F2] px-3 text-[0.9rem] font-extrabold text-[#14211A]"
          >
            {REGION_OPTIONS.map((region) => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {localPopularClubs.map((club) => renderClubCard(club))}
        </div>
      </Card>

      {/* 전국 인기 동호회 */}
      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-[1.16rem] font-extrabold text-[#14211A]">
              <Flame className="h-5 w-5 text-[#D96B27]" />
              전국 인기 동호회 TOP
            </h2>
            <p className="mt-0.5 text-[0.86rem] text-[#4A5B52]">
              회원분들의 사랑과 활동이 가장 활발한 동호회입니다.
            </p>
          </div>
          <Badge tone="orange">전체 {rawState.clubs.length}곳</Badge>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {nationalPopularClubs.map((club, idx) =>
            renderClubCard(club, idx + 1)
          )}
        </div>
      </Card>
    </div>
  );
}
