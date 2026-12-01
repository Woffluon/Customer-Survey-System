import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { BASE_URL } from '@/survey/lib/config';

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

function safeJsonStringify(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f4f4f0' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: 'Efe Arabacı | Müşteri Anket ve Keşif Sistemi',
    template: '%s | Efe Arabacı',
  },
  description:
    'Efe Arabacı dijital web ve yayın stüdyosu için hazırlanmış müşteri başlangıç keşif ve proje teslimat geri bildirim formu.',
  keywords: [
    'Efe Arabacı',
    'Dijital Web Stüdyosu',
    'Design Engineer',
    'Müşteri Anket Sistemi',
    'Customer Survey System',
    'Project Onboarding',
    'Client Feedback',
  ],
  authors: [{ name: 'Efe Arabacı', url: BASE_URL }],
  creator: 'Efe Arabacı',
  publisher: 'Efe Arabacı',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'tr_TR',
    alternateLocale: 'en_US',
    url: BASE_URL,
    siteName: 'Efe Arabacı — Müşteri Anket Sistemi',
    title: 'Efe Arabacı | Müşteri Anket ve Keşif Sistemi',
    description:
      'Efe Arabacı dijital web ve yayın stüdyosu için hazırlanmış müşteri başlangıç keşif ve proje teslimat geri bildirim formu.',
    images: [
      {
        url: `${BASE_URL}/og`,
        width: 1200,
        height: 630,
        alt: 'Efe Arabacı Müşteri Anket Sistemi',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Efe Arabacı | Müşteri Anket ve Keşif Sistemi',
    description:
      'Efe Arabacı dijital web ve yayın stüdyosu için hazırlanmış müşteri başlangıç keşif ve proje teslimat geri bildirim formu.',
    creator: '@efearabaci_dev',
    images: [`${BASE_URL}/og`],
  },
  alternates: {
    canonical: BASE_URL,
    languages: {
      'tr-TR': `${BASE_URL}`,
      'en-US': `${BASE_URL}?lang=en`,
    },
  },
};

const personSchema = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: 'Efe Arabacı',
  jobTitle: 'Dijital Web ve Yayın Stüdyosu Kurucusu & Design Engineer',
  url: BASE_URL,
  sameAs: [
    'https://github.com/woffluon',
    'https://www.linkedin.com/in/efearabacı',
    'https://x.com/efearabaci_dev',
  ],
  knowsAbout: [
    'Web Design & Engineering',
    'Editorial Systems',
    'Next.js',
    'TypeScript',
    'React',
    'WebGL',
  ],
};

const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'Efe Arabacı — Müşteri Anket Sistemi',
  url: BASE_URL,
  author: {
    '@type': 'Person',
    name: 'Efe Arabacı',
  },
  inLanguage: ['tr-TR', 'en-US'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr" className={jetbrainsMono.variable} suppressHydrationWarning>
      <head>
        <script
          key="theme-script"
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('survey_theme');
                  var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
                  if (theme === 'dark' || (!theme && prefersDark)) {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                  var lang = localStorage.getItem('survey_lang');
                  if (lang === 'en' || lang === 'tr') {
                    document.documentElement.setAttribute('lang', lang === 'tr' ? 'tr-TR' : 'en-US');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
        <script
          key="person-jsonld"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonStringify(personSchema) }}
        />
        <script
          key="website-jsonld"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonStringify(websiteSchema) }}
        />
      </head>

      <body className="min-h-dvh bg-background text-foreground antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
