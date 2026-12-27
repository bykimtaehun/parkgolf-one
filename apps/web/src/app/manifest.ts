import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PARKGOLF ONE - 파크골프 동호회 통합 관리',
    short_name: 'PARKGOLF ONE',
    description:
      '큰 글씨로 쉽고 재미있게! 파크골프 동호회 인원, 정산, 예약, 스토어, 스코어카드, 타 동호회 교류전까지 한 번에.',
    start_url: `${basePath}/`,
    display: 'standalone',
    background_color: '#F6F7F2',
    theme_color: '#1B5E3A',
    lang: 'ko',
    icons: [
      {
        src: `${basePath}/icon.svg`,
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
