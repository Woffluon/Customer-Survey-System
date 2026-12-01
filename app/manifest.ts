import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Efe Arabacı — Müşteri Anket ve Keşif Sistemi',
    short_name: 'Efe Arabacı Anket',
    description:
      'Efe Arabacı dijital web ve yayın stüdyosu müşteri başlangıç keşif ve teslimat değerlendirme platformu.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f4f4f0',
    theme_color: '#0a0a0a',
    icons: [
      {
        src: '/favicon.ico',
        sizes: 'any',
        type: 'image/x-icon',
      },
    ],
  };
}
