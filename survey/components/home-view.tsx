'use client';

import React from 'react';
import Link from 'next/link';
import { useTranslation } from '@/survey/i18n/use-translation';
import { ArrowUpRight, FileText } from 'lucide-react';

export function HomeView() {
  const { t } = useTranslation();

  const surveys = [
    {
      slug: 'client-onboarding',
      title: t('home.onboardingTitle'),
      description: t('home.onboardingDesc'),
      badge: t('home.onboardingBadge'),
    },
    {
      slug: 'project-completion',
      title: t('home.completionTitle'),
      description: t('home.completionDesc'),
      badge: t('home.completionBadge'),
    },
  ];

  return (
    <div className="space-y-10 py-4">
      {/* Header Section */}
      <header className="space-y-4">
        <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-foreground">
          {t('home.title')}
        </h1>

        <p className="text-muted text-sm sm:text-base max-w-xl leading-relaxed">
          {t('home.description')}
        </p>
      </header>

      {/* Surveys List Section */}
      <section aria-label={t('home.activeForms')} className="space-y-5">
        <div className="flex items-center justify-between border-b border-border pb-3 gap-4">
          <h2 className="text-lg font-medium text-foreground flex items-center gap-2">
            <FileText className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
            {t('home.activeForms')}
          </h2>
          <span className="text-xs font-mono text-muted shrink-0">
            {t('home.availableCount', { count: surveys.length })}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-1">
          {surveys.map((survey) => {
            const cardId = `survey-card-${survey.slug}`;

            return (
              <article
                key={survey.slug}
                aria-labelledby={cardId}
                className="group relative flex flex-col justify-between p-6 rounded-[2px] bg-surface border border-border transition-[border-color,transform] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] pointer-fine:hover:border-border-strong active:scale-[0.99]"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-block text-xs font-mono font-medium uppercase tracking-wider px-2.5 py-1 rounded-[2px] bg-secondary text-secondary-foreground border border-border">
                      {survey.badge}
                    </span>
                    <ArrowUpRight
                      className="w-5 h-5 text-muted transition-[color,transform] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] pointer-fine:group-hover:text-foreground pointer-fine:group-hover:translate-x-0.5 pointer-fine:group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </div>

                  <h3
                    id={cardId}
                    className="text-xl font-medium text-foreground transition-colors duration-[160ms] pointer-fine:group-hover:text-accent"
                  >
                    <Link
                      href={`/${survey.slug}`}
                      className="focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-[2px]"
                    >
                      <span className="absolute inset-0" aria-hidden="true" />
                      {survey.title}
                    </Link>
                  </h3>

                  <p className="text-sm text-muted leading-relaxed">
                    {survey.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-border flex items-center justify-between text-xs text-muted">
                  <span className="inline-flex items-center gap-2 text-foreground font-medium">
                    <span
                      className="w-2 h-2 rounded-[2px] bg-accent shrink-0"
                      aria-hidden="true"
                    />
                    {t('home.activeStatus')}
                  </span>
                  <span className="font-mono text-foreground font-medium pointer-fine:group-hover:underline flex items-center gap-1">
                    {t('home.startSurvey')} <span aria-hidden="true">→</span>
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="pt-6 border-t border-border text-xs text-muted flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
        <p>
          © {new Date().getFullYear()}{' '}
          <strong className="font-medium text-foreground">Efe Arabacı</strong>.{' '}
          {t('home.rights')}
        </p>
        <p className="text-xs text-muted">{t('home.tagline')}</p>
      </footer>
    </div>
  );
}
