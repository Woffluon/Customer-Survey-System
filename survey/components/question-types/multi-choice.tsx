'use client';

import { MultiChoiceQuestion, Language } from '../../lib/types';
import { cn } from '../../lib/utils';

interface MultiChoiceProps {
  question: MultiChoiceQuestion;
  value: string[];
  onChange: (val: string[]) => void;
  error?: string | null;
  language: Language;
}

export function MultiChoice({
  question,
  value = [],
  onChange,
  error,
  language,
}: MultiChoiceProps) {
  const legendId = `legend-${question.id}`;
  const helperId = `helper-${question.id}`;
  const errorId = `error-${question.id}`;
  const labelText = question.label[language] || question.label['tr'];
  const helperText = question.helperText?.[language];
  const describedBy =
    [helperText ? helperId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined;

  const toggleOption = (optionId: string) => {
    const currentValues = Array.isArray(value) ? value : [];
    if (currentValues.includes(optionId)) {
      onChange(currentValues.filter((id) => id !== optionId));
    } else {
      onChange([...currentValues, optionId]);
    }
  };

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

      <div className="space-y-2">
        {question.options.map((option) => {
          const optionLabel = option.label[language] || option.label['tr'];
          const isSelected = Array.isArray(value) && value.includes(option.id);

          return (
            <label
              key={option.id}
              className={cn(
                'flex items-center min-h-[44px] p-3.5 rounded-[2px] border border-border bg-background cursor-pointer transition-[border-color,background-color,transform] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] pointer-fine:hover:border-foreground/30 active:scale-[0.99]',
                isSelected && 'border-accent bg-accent/5'
              )}
            >
              <input
                type="checkbox"
                name={`question-${question.id}`}
                value={option.id}
                checked={isSelected}
                onChange={() => toggleOption(option.id)}
                className="w-4 h-4 shrink-0 text-accent border-border accent-accent rounded-[2px] focus-visible:ring-accent"
              />
              <span className="ml-3 text-sm sm:text-base font-normal text-foreground">
                {optionLabel}
              </span>
            </label>
          );
        })}
      </div>

      {error && (
        <p id={errorId} role="alert" className="text-[13px] text-accent font-mono mt-1">
          {error}
        </p>
      )}
    </fieldset>
  );
}
