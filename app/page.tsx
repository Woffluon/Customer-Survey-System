import type { Metadata } from 'next';
import { SurveyShell } from '@/survey/components/survey-shell';
import { JsonLd } from '@/survey/components/json-ld';
import { HomeView } from '@/survey/components/home-view';
import { BASE_URL } from '@/survey/lib/config';

export const metadata: Metadata = {
  title: 'Efe Arabacı | Müşteri Anket & Geri Bildirim Sistemi',
  description:
    'Web & Dijital Yayın Stüdyosu Efe Arabacı tarafından müşteri keşif, başlangıç ve teslimat değerlendirme süreçleri için tasarlanan anket sistemi.',
  alternates: {
    canonical: BASE_URL,
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Efe Arabacı Müşteri Anket Sistemi',
  operatingSystem: 'Web',
  applicationCategory: 'BusinessApplication',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'TRY',
  },
  author: {
    '@type': 'Person',
    name: 'Efe Arabacı',
    jobTitle: 'Web & Dijital Yayın Stüdyosu',
    url: BASE_URL,
  },
  description:
    'Web & Dijital Yayın Stüdyosu Efe Arabacı için müşteri keşif, başlangıç ve teslimat değerlendirme sistemi.',
};

export default function HomePage() {
  return (
    <SurveyShell>
      <JsonLd data={softwareSchema} />
      <HomeView />
    </SurveyShell>
  );
}
