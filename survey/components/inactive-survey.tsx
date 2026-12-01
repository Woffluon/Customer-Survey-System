'use client';

import { CircleOff } from 'lucide-react';
import { useTranslation } from '../i18n/use-translation';

interface InactiveSurveyProps {
  messageKey?: 'survey.inactive' | 'survey.expired';
}

export function InactiveSurvey({ messageKey = 'survey.inactive' }: InactiveSurveyProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center justify-center p-8 sm:p-12 text-center bg-surface border border-border rounded-[2px] my-8">
      <div className="w-12 h-12 rounded-[2px] bg-accent/10 border border-border flex items-center justify-center text-accent mb-5">
        <CircleOff className="w-6 h-6" aria-hidden="true" />
      </div>
      <h2 className="text-xl sm:text-2xl font-medium mb-2 text-foreground">
        {t(messageKey)}
      </h2>
      <p className="text-muted text-sm sm:text-base max-w-md leading-relaxed">
        {t(messageKey === 'survey.expired' ? 'survey.expiredMessage' : 'survey.inactiveMessage')}
      </p>
    </div>
  );
}
