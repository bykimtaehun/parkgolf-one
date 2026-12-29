'use client';

import React, { useState } from 'react';
import {
  ChevronLeft,
  ClipboardList,
  Copy,
  Flag,
  Handshake,
  Home,
  LogIn,
  LogOut,
  RotateCcw,
  Share2,
  Smartphone,
  Trophy,
} from 'lucide-react';
import {
  REGION_OPTIONS,
  buildInviteMessage,
  fontScaleLabels,
  type FontScaleMode,
} from '@parkgolf-one/shared';
import {
  useAppStore,
  type MainTab,
  type ManageSubTab,
} from './AppStore';
import { PublicHomeView } from './PublicHomeView';
import { HomeView } from './HomeView';
import { PlayView } from './PlayView';
import { RankingView } from './RankingView';
import { MatchesView } from './MatchesView';
import { ManageView } from './ManageView';
import { BigButton, FieldLabel, Modal, inputClassName } from './ui';

const NAV_ITEMS: Array<{
  id: MainTab;
  label: string;
  shortLabel: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: '홈', shortLabel: '홈', desc: '동호회 소식', icon: Home },
  {
    id: 'play',
    label: '라운딩',
    shortLabel: '라운딩',
    desc: '점수판·새 게임',
    icon: Flag,
  },
  {
    id: 'ranking',
    label: '랭킹',
    shortLabel: '랭킹',
    desc: '날짜별 우승·순위',
    icon: Trophy,
  },
  {
    id: 'matches',
    label: '교류전',
    shortLabel: '교류전',
    desc: '타 동호회전',
    icon: Handshake,
  },
  {
    id: 'manage',
    label: '모임관리',
    shortLabel: '관리',
    desc: '인원·정산·스토어',
    icon: ClipboardList,
  },
];

export function ParkGolfOneShell() {
  const {
    rawState,
    state,
    toast,
    setFontScale,
    login,
    logout,
    clearActiveClub,
    copyText,
    resetDemoData,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [manageSubTab, setManageSubTab] = useState<ManageSubTab>('members');
  const [inviteOpen, setInviteOpen] = useState(false);

  // 로그인 / 회원가입 모달 상태
  const [loginOpen, setLoginOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [loginHint, setLoginHint] = useState<string | null>(null);
  const [loginName, setLoginName] = useState('김성호');
  const [loginPhone, setLoginPhone] = useState('010-2345-6789');
  const [loginRegion, setLoginRegion] = useState<string>(rawState.userRegion);

  const isLoggedIn = rawState.currentUser !== null;
  const hasSelectedClub = isLoggedIn && rawState.activeClubId !== null;

  const openLoginModal = (hint?: string, mode: 'login' | 'signup' = 'login') => {
    setLoginHint(hint ?? null);
    setAuthMode(mode);
    if (mode === 'signup') {
      setLoginName('');
      setLoginPhone('');
    } else {
      setLoginName('김성호');
      setLoginPhone('010-2345-6789');
    }
    setLoginRegion(rawState.userRegion);
    setLoginOpen(true);
  };

  const handleNavigate = (tab: MainTab, sub?: ManageSubTab) => {
    setActiveTab(tab);
    if (sub) setManageSubTab(sub);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToHub = () => {
    clearActiveClub();
    setActiveTab('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const inviteMessage = buildInviteMessage(
    state.club,
    typeof window !== 'undefined' ? window.location.origin : undefined
  );

  return (
    <div className="min-h-screen bg-[#F6F7F2] text-[#14211A]">
      {/* 상단 고정 헤더 */}
      <header className="sticky top-0 z-30 border-b border-[#D6DDD4] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            {hasSelectedClub && (
              <button
                type="button"
                onClick={handleBackToHub}
                title="내 동호회 목록으로 이동"
                className="inline-flex min-h-[2.4rem] shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-[#D6DDD4] bg-[#F6F7F2] px-2.5 text-[0.8rem] font-extrabold text-[#124229] hover:bg-[#E6F2EB]"
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="hidden sm:inline">내 동호회</span>
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                hasSelectedClub ? handleNavigate('home') : handleBackToHub()
              }
              className="flex min-w-0 cursor-pointer items-center gap-2 text-left"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1B5E3A] text-white shadow-sm">
                <Flag className="h-5 w-5" />
              </span>
              <div className="min-w-0 leading-tight">
                <span className="block truncate text-[1.04rem] font-extrabold tracking-tight text-[#124229]">
                  PARKGOLF ONE
                </span>
                <span className="hidden truncate text-[0.74rem] font-semibold text-[#687A70] sm:block">
                  {hasSelectedClub
                    ? state.club.name
                    : isLoggedIn
                      ? `${rawState.currentUser?.name}님 · 동호회를 선택하세요`
                      : '우리동네 파크골프 동호회 플랫폼'}
                </span>
              </div>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* 글씨 크기 조절 버튼 */}
            <div
              className="flex items-center gap-0.5 rounded-xl border border-[#D6DDD4] bg-[#F6F7F2] p-1 sm:gap-1"
              role="group"
              aria-label="글씨 크기 조절"
            >
              {(['normal', 'large', 'xlarge'] as FontScaleMode[]).map(
                (mode) => {
                  const active = rawState.fontScale === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setFontScale(mode)}
                      className={`min-h-[2.05rem] cursor-pointer rounded-lg px-2 text-[0.75rem] font-extrabold transition sm:px-2.5 sm:text-[0.78rem] ${
                        active
                          ? 'bg-[#1B5E3A] text-white shadow-xs'
                          : 'text-[#4A5B52] hover:bg-white'
                      }`}
                    >
                      {fontScaleLabels[mode]}
                    </button>
                  );
                }
              )}
            </div>

            {isLoggedIn ? (
              <button
                type="button"
                onClick={() => {
                  logout();
                  setActiveTab('home');
                }}
                title="로그아웃"
                className="inline-flex min-h-[2.4rem] cursor-pointer items-center gap-1 rounded-xl border border-[#D6DDD4] bg-white px-2.5 text-[0.8rem] font-bold text-[#4A5B52] hover:bg-[#EFF2EA]"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">로그아웃</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openLoginModal()}
                className="inline-flex min-h-[2.4rem] cursor-pointer items-center gap-1.5 rounded-xl bg-[#FEE500] px-3 text-[0.84rem] font-extrabold text-[#191919] shadow-xs hover:bg-[#F5DC00]"
              >
                <LogIn className="h-4 w-4" />
                로그인
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                resetDemoData();
                setActiveTab('home');
              }}
              title="예시 데이터 초기화"
              className="hidden h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#D6DDD4] bg-white text-[#4A5B52] hover:bg-[#EFF2EA] sm:flex"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* 본문 레이아웃 */}
      <div
        className={`mx-auto flex max-w-6xl gap-6 px-4 pt-4 sm:px-6 lg:pt-6 ${
          hasSelectedClub ? 'pb-28 lg:pb-10' : 'pb-12'
        }`}
      >
        {/* PC/태블릿 좌측 사이드바 — 동호회를 선택한 뒤에만 표시 */}
        {hasSelectedClub && (
          <aside className="hidden w-60 shrink-0 lg:block">
            <nav className="sticky top-24 space-y-2 rounded-3xl border border-[#D6DDD4] bg-white p-3 shadow-[0_2px_12px_rgba(20,33,26,0.04)]">
              <button
                type="button"
                onClick={handleBackToHub}
                className="mb-1 flex w-full cursor-pointer items-center gap-1.5 rounded-xl bg-[#F6F7F2] px-3 py-2 text-[0.82rem] font-bold text-[#4A5B52] hover:bg-[#E6F2EB] hover:text-[#124229]"
              >
                <ChevronLeft className="h-4 w-4" />
                다른 동호회 선택하기
              </button>
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-3.5 text-left transition ${
                      active
                        ? 'bg-[#1B5E3A] text-white shadow-sm'
                        : 'text-[#243129] hover:bg-[#EFF2EA]'
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <div>
                      <p className="text-[1rem] font-extrabold leading-tight">
                        {item.label}
                      </p>
                      <p
                        className={`text-[0.76rem] font-medium ${
                          active ? 'text-[#CFE6D8]' : 'text-[#687A70]'
                        }`}
                      >
                        {item.desc}
                      </p>
                    </div>
                  </button>
                );
              })}

              <div className="mt-3 border-t border-[#E2E7DF] pt-3">
                <button
                  type="button"
                  onClick={() => setInviteOpen(true)}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#FEE500] px-3 py-3 text-[0.92rem] font-extrabold text-[#191919] transition hover:bg-[#F5DC00]"
                >
                  <Share2 className="h-4 w-4" />
                  카톡 링크 초대
                </button>
              </div>
            </nav>
          </aside>
        )}

        {/* 메인 콘텐츠 */}
        <main className="min-w-0 flex-1">
          {!isLoggedIn ? (
            <PublicHomeView onRequestLogin={openLoginModal} />
          ) : !hasSelectedClub ? (
            <HomeView
              mode="hub"
              onNavigate={handleNavigate}
              onOpenInvite={() => setInviteOpen(true)}
            />
          ) : (
            <>
              {activeTab === 'home' && (
                <HomeView
                  mode="club"
                  onNavigate={handleNavigate}
                  onOpenInvite={() => setInviteOpen(true)}
                />
              )}
              {activeTab === 'play' && <PlayView />}
              {activeTab === 'ranking' && (
                <RankingView onOpenRound={() => handleNavigate('play')} />
              )}
              {activeTab === 'matches' && <MatchesView />}
              {activeTab === 'manage' && (
                <ManageView
                  subTab={manageSubTab}
                  onSubTabChange={setManageSubTab}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* 모바일 하단 고정 탭바 — 로그인 후 동호회를 선택한 뒤에만 표시 */}
      {hasSelectedClub && (
        <nav
          className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-[#D6DDD4] bg-white/98 backdrop-blur lg:hidden"
          aria-label="주요 메뉴"
        >
          <div className="mx-auto grid max-w-xl grid-cols-5 px-1.5 pt-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`flex min-h-[3.8rem] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl px-0.5 transition ${
                    active ? 'bg-[#E6F2EB] text-[#155E34]' : 'text-[#5A6C62]'
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 sm:h-6 sm:w-6 ${
                      active ? 'stroke-[2.5]' : ''
                    }`}
                  />
                  <span className="whitespace-nowrap text-[0.76rem] font-extrabold leading-none sm:text-[0.8rem]">
                    {item.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* 간편 로그인 / 회원가입 모달 */}
      <Modal
        open={loginOpen}
        title={authMode === 'signup' ? '간편 회원가입' : 'PARKGOLF ONE 로그인'}
        onClose={() => setLoginOpen(false)}
      >
        <div className="space-y-4">
          {/* 로그인 / 신규 회원가입 탭 */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#D6DDD4] bg-[#F6F7F2] p-1">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setLoginName('김성호');
                setLoginPhone('010-2345-6789');
              }}
              className={`min-h-[2.6rem] cursor-pointer rounded-lg text-[0.9rem] font-extrabold transition ${
                authMode === 'login'
                  ? 'bg-[#1B5E3A] text-white shadow-xs'
                  : 'text-[#4A5B52]'
              }`}
            >
              기존 회원 로그인
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('signup');
                setLoginName('');
                setLoginPhone('');
              }}
              className={`min-h-[2.6rem] cursor-pointer rounded-lg text-[0.9rem] font-extrabold transition ${
                authMode === 'signup'
                  ? 'bg-[#1B5E3A] text-white shadow-xs'
                  : 'text-[#4A5B52]'
              }`}
            >
              신규 회원가입
            </button>
          </div>

          {loginHint && (
            <div className="rounded-xl bg-[#E6F2EB] p-3 text-[0.9rem] font-bold text-[#124229]">
              {loginHint}
            </div>
          )}

          {authMode === 'signup' && (
            <p className="rounded-xl bg-[#FFFDF5] border border-[#E8CFA2] p-3 text-[0.86rem] text-[#5C3D00]">
              가입 직후 <strong>① 초대 코드로 참여 ② 우리동네 동호회 가입 ③ 새 동호회 개설</strong> 중 하나를 편하게 고를 수 있습니다!
            </p>
          )}

          <button
            type="button"
            onClick={() => {
              login({
                name: loginName || (authMode === 'signup' ? '신규회원' : '김성호'),
                phone: loginPhone || '010-0000-0000',
                region: loginRegion,
                provider: 'kakao',
                isNewUser: authMode === 'signup',
              });
              setLoginOpen(false);
              setActiveTab('home');
            }}
            className="flex min-h-[3.25rem] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#FEE500] px-4 text-[1rem] font-extrabold text-[#191919] shadow-xs transition hover:bg-[#F5DC00]"
          >
            {authMode === 'signup'
              ? '카카오로 3초 간편 가입 (체험)'
              : '카카오로 3초 로그인 (체험)'}
          </button>

          <div className="relative py-1 text-center text-[0.82rem] font-bold text-[#687A70]">
            <span className="relative z-10 bg-white px-3">
              또는 이름·전화번호 입력
            </span>
            <div className="absolute inset-x-0 top-1/2 border-t border-[#D6DDD4]" />
          </div>

          <form
            className="space-y-3.5"
            onSubmit={(e) => {
              e.preventDefault();
              login({
                name: loginName,
                phone: loginPhone,
                region: loginRegion,
                provider: 'phone',
                isNewUser: authMode === 'signup',
              });
              setLoginOpen(false);
              setActiveTab('home');
            }}
          >
            <div>
              <FieldLabel htmlFor="login-name">이름</FieldLabel>
              <input
                id="login-name"
                className={inputClassName}
                value={loginName}
                onChange={(e) => setLoginName(e.target.value)}
                placeholder="홍길동"
                required
              />
            </div>
            <div>
              <FieldLabel htmlFor="login-phone">휴대폰 번호</FieldLabel>
              <input
                id="login-phone"
                className={inputClassName}
                value={loginPhone}
                onChange={(e) => setLoginPhone(e.target.value)}
                placeholder="010-1234-5678"
                required
              />
            </div>
            <div>
              <FieldLabel htmlFor="login-region">주 활동 지역</FieldLabel>
              <select
                id="login-region"
                className={inputClassName}
                value={loginRegion}
                onChange={(e) => setLoginRegion(e.target.value)}
              >
                {REGION_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <BigButton type="submit" className="w-full">
              {authMode === 'signup'
                ? '가입하고 동호회 시작하기'
                : '로그인하기'}
            </BigButton>
          </form>
        </div>
      </Modal>

      {/* 카톡 초대 & 앱 설치 안내 모달 */}
      <Modal
        open={inviteOpen}
        title="카카오톡 초대 & 홈 화면 설치"
        onClose={() => setInviteOpen(false)}
      >
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#FFFBEA] p-4 text-[0.9rem] text-[#3A3000]">
            <p className="font-extrabold">
              초대 코드:{' '}
              <span className="tracking-wider">{state.club.inviteCode}</span>
            </p>
            <p className="mt-1">
              아래 안내문을 복사해서 카카오톡 단체방에 붙여넣으면, 회원분들이
              링크를 눌러 바로 들어올 수 있습니다.
            </p>
          </div>

          <pre className="whitespace-pre-wrap rounded-2xl border border-[#D6DDD4] bg-[#F6F7F2] p-3.5 text-[0.85rem] leading-relaxed text-[#243129]">
            {inviteMessage}
          </pre>

          <BigButton
            className="w-full"
            onClick={() => copyText(inviteMessage, '카톡 초대 안내문')}
          >
            <Copy className="h-4 w-4" />
            카톡 초대 안내문 복사하기
          </BigButton>

          <div className="rounded-2xl border border-[#CFE6D8] bg-[#F2F8F4] p-4 text-[0.86rem] text-[#1E3B2B]">
            <p className="flex items-center gap-1.5 font-extrabold">
              <Smartphone className="h-4 w-4" />
              휴대폰 바탕화면에 앱처럼 설치하는 법
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>
                <strong>안드로이드(크롬):</strong> 오른쪽 위 ⋮ →{' '}
                <em>홈 화면에 추가</em>
              </li>
              <li>
                <strong>아이폰(사파리):</strong> 아래 공유 버튼(□↑) →{' '}
                <em>홈 화면에 추가</em>
              </li>
            </ul>
          </div>
        </div>
      </Modal>

      {/* 토스트 알림 */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-20 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl bg-[#14211A] px-4 py-3 text-center text-[0.92rem] font-bold text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
