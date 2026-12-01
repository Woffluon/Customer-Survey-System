'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useTranslation } from '@/survey/i18n/use-translation';

function ThankYouContent() {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const title = searchParams.get('title');

  return (
    <div className="w-full bg-surface border border-border rounded-[2px] p-8 sm:p-12 text-center">
      {/* Check mark */}
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-[2px] border border-border bg-secondary mb-6">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-accent"
          aria-hidden="true"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>

      <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-foreground mb-3">
        {t('thankYou.title')}
      </h1>

      <p className="text-muted text-sm sm:text-base leading-relaxed max-w-sm mx-auto mb-8">
        {title ? t('thankYou.message', { title }) : t('thankYou.generic')}
      </p>

      <Link
        href="/"
        className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-[2px] border border-border-strong bg-surface text-foreground text-sm font-medium transition-[border-color,background-color,transform] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] pointer-fine:hover:border-foreground pointer-fine:hover:bg-secondary active:scale-[0.97]"
      >
        {t('thankYou.backHome')}
      </Link>
    </div>
  );
}

export default function ThankYouPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-24">
          <div className="w-6 h-6 rounded-full border-2 border-border border-t-accent animate-spin" />
        </div>
      }
    >
      <ThankYouContent />
    </Suspense>
  );
}
