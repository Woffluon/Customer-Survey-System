'use client';

import { LongTextQuestion, Language } from '../../lib/types';
import { SmoothTextarea } from '../smooth-input';

interface LongTextProps {
  question: LongTextQuestion;
  value: string;
  onChange: (val: string) => void;
  error?: string | null;
  language: Language;
}

export function LongText({
  question,
  value,
  onChange,
  error,
  language,
}: LongTextProps) {
  const inputId = `question-${question.id}`;
  const helperId = `helper-${question.id}`;
  const errorId = `error-${question.id}`;
  const labelText = question.label[language] || question.label['tr'];
  const helperText = question.helperText?.[language] ?? question.helperText?.['tr'];
  const placeholderText = question.placeholder?.[language] ?? question.placeholder?.['tr'];

  const describedBy =
    [helperText ? helperId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div className="space-y-2">
      <label
        htmlFor={inputId}
        className="block font-medium text-base leading-snug text-foreground"
      >
        {labelText}
        {question.required && <span className="text-accent ml-1" aria-hidden="true">*</span>}
      </label>
      {helperText && (
        <p id={helperId} className="text-[13px] leading-relaxed text-muted">
          {helperText}
        </p>
      )}
      <SmoothTextarea
        id={inputId}
        rows={4}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholderText}
        maxLength={2000}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={error ? 'border-accent focus-visible:border-accent' : undefined}
      />
      {error && (
        <p id={errorId} role="alert" className="text-[13px] text-accent font-mono mt-1">
          {error}
        </p>
      )}
    </div>
  );
}
