'use client';

import { RatingQuestion, Language } from '../../lib/types';
import { cn } from '../../lib/utils';
import { useTranslation } from '../../i18n/use-translation';

interface RatingScaleProps {
  question: RatingQuestion;
  value: number | null;
  onChange: (val: number) => void;
  error?: string | null;
  language: Language;
}

export function RatingScale({
  question,
  value,
  onChange,
  error,
  language,
}: RatingScaleProps) {
  const { t } = useTranslation();
  const legendId = `legend-${question.id}`;
  const helperId = `helper-${question.id}`;
  const errorId = `error-${question.id}`;
  const labelText = question.label[language] || question.label['tr'];
  const helperText = question.helperText?.[language];
  const minLabelText = question.minLabel?.[language] || t('rating.lowest');
  const maxLabelText = question.maxLabel?.[language] || t('rating.highest');
  const describedBy =
    [helperText ? helperId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined;

  const numbers: number[] = [];
  for (let i = question.min; i <= question.max; i++) {
    numbers.push(i);
  }

  return (
    <fieldset
      aria-describedby={describedBy}
      className="space-y-3 border-none p-0 m-0"
    >
      <legend
        id={legendId}
        className="block font-medium text-sm sm:text-base leading-snug text-foreground mb-1"
      >
        {labelText}
        {question.required && <span className="text-accent ml-1" aria-hidden="true">*</span>}
      </legend>

      {helperText && (
        <p id={helperId} className="text-[13px] text-muted leading-relaxed">
          {helperText}
        </p>
      )}

      <div
        className={cn(
          'grid gap-2',
          question.max <= 5 ? 'grid-cols-5' : 'grid-cols-5 sm:grid-cols-10'
        )}
      >
        {numbers.map((num) => {
          const isSelected = value === num;

          return (
            <button
              key={num}
              type="button"
              onClick={() => onChange(num)}
              className={cn(
                'w-full min-h-[44px] h-11 rounded-[2px] border border-border bg-background font-mono font-medium text-sm tabular-nums transition-[border-color,background-color,color,transform] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] pointer-fine:hover:border-foreground/40 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2',
                isSelected
                  ? 'bg-accent text-white dark:text-[#0a0a0a] border-accent'
                  : 'text-foreground'
              )}
              aria-label={t('rating.ariaLabel', { value: num, max: question.max })}
              aria-pressed={isSelected}
            >
              {num}
            </button>
          );
        })}
      </div>

      <div className="flex justify-between gap-4 text-[13px] text-muted font-mono px-0.5">
        <span>{question.min} ({minLabelText})</span>
        <span className="text-right">{question.max} ({maxLabelText})</span>
      </div>

      {error && (
        <p id={errorId} role="alert" className="text-[13px] text-accent font-mono mt-1">
          {error}
        </p>
      )}
    </fieldset>
  );
}
