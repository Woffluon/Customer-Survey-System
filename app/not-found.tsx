'use client';

import Link from 'next/link';
import { SurveyShell } from '@/survey/components/survey-shell';
import { useTranslation } from '@/survey/i18n/use-translation';

function NotFoundContent() {
  const { t } = useTranslation();

  return (
    <div className="w-full bg-surface border border-border rounded-[2px] flex flex-col items-center justify-center text-center p-8 sm:p-12">
      <p className="font-mono text-xs uppercase tracking-widest text-accent mb-3">
        {t('notFound.badge')}
      </p>

      <p
        className="font-mono text-[6rem] sm:text-[8rem] font-medium leading-none text-foreground/15 select-none mb-2"
        aria-hidden="true"
      >
        404
      </p>

      <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-foreground mb-3">
        {t('notFound.title')}
      </h1>
      <p className="text-muted text-sm sm:text-base leading-relaxed max-w-sm mb-8">
        {t('notFound.message')}
      </p>

      <Link
        href="/"
        className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-[2px] border border-border-strong bg-surface text-foreground text-sm font-medium transition-[border-color,background-color,transform] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] pointer-fine:hover:border-foreground pointer-fine:hover:bg-secondary active:scale-[0.97]"
      >
        {t('notFound.back')}
      </Link>
    </div>
  );
}

export default function NotFound() {
  return (
    <SurveyShell>
      <NotFoundContent />
    </SurveyShell>
  );
}
