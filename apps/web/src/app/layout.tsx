import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PARKGOLF ONE - 쉽고 큰 글씨 파크골프 동호회 관리',
  description:
    '인원 관리, 정산·회비, 라운딩 예약, 동호회 스토어, 큰 글씨 스코어카드, 타 동호회 친선전까지 한 곳에서 쉽고 정확하게 관리하세요.',
  openGraph: {
    title: 'PARKGOLF ONE - 한강 푸른솔 파크골프회',
    description:
      '카카오톡 링크로 바로 열리는 큰 글씨 파크골프 동호회 웹·앱! 참석 체크, 점수 기록, 회비 정산까지 버튼 한 번에.',
    type: 'website',
    locale: 'ko_KR',
    siteName: 'PARKGOLF ONE',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'PARKGOLF ONE',
  },
};

export const viewport: Viewport = {
  themeColor: '#1B5E3A',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" data-font-scale="large">
      <body className="antialiased selection:bg-[#CFE6D8] selection:text-[#124229]">
        {children}
      </body>
    </html>
  );
}
