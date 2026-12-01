'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { LanguageProvider, useTranslation } from '@/survey/i18n/use-translation';
import { ThemeProvider, useTheme } from '@/survey/lib/theme-context';
import { BrandLogo } from './brand-logo';
import { LanguageSwitcher } from './language-switcher';
import { ThemeToggle } from './theme-toggle';

const Silk = dynamic(() => import('./silk'), { ssr: false });

function ShellInner({ children }: { children?: React.ReactNode }) {
  const { isDark } = useTheme();
  const { t } = useTranslation();

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2.5 focus:min-h-[44px] focus:inline-flex focus:items-center focus:bg-surface focus:text-foreground focus:border focus:border-border-strong focus:rounded-[2px] focus:text-sm focus:font-medium"
      >
        {t('common.skipToContent')}
      </a>

      {/* Full-viewport Silk background — fixed, behind everything */}
      <div
        aria-hidden="true"
        className="fixed inset-0 w-full h-full pointer-events-none z-0 overflow-hidden bg-background"
      >
        <Silk
          speed={1}
          scale={1}
          color={isDark ? '#161614' : '#ECEAE4'}
          noiseIntensity={1.5}
          rotation={0}
        />
        {/* Readability overlay mask — stronger in light mode so muted text maintains >=4.5:1 contrast over Silk */}
        <div className="absolute inset-0 bg-background/90 dark:bg-background/25 pointer-events-none" />
      </div>

      {/* Page shell with safe-area padding and equal content edges */}
      <div className="relative z-10 min-h-dvh flex flex-col pt-[max(1rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] px-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6">
        <header className="w-full max-w-2xl mx-auto flex items-center justify-between gap-4 py-2">
          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center rounded-[2px] -ml-1 pr-2 focus-visible:outline-2 focus-visible:outline-accent"
            aria-label="Efe Arabacı"
          >
            <BrandLogo size={22} showWordmark />
          </Link>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-2xl mx-auto flex flex-col justify-center py-8 sm:py-12 focus:outline-none"
        >
          {children}
        </main>
      </div>
    </>
  );
}

export function SurveyShell({ children }: { children?: React.ReactNode }) {
  return (
    <ThemeProvider>
      <LanguageProvider defaultLanguage="tr">
        <ShellInner>{children}</ShellInner>
      </LanguageProvider>
    </ThemeProvider>
  );
}
