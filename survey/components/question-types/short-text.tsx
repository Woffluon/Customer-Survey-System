'use client';

import type { InputHTMLAttributes } from 'react';
import { ShortTextQuestion, Language } from '../../lib/types';
import { SmoothInput } from '../smooth-input';

interface ShortTextProps {
  question: ShortTextQuestion;
  value: string;
  onChange: (val: string) => void;
  error?: string | null;
  language: Language;
  enterKeyHint?: InputHTMLAttributes<HTMLInputElement>['enterKeyHint'];
  inputMode?: InputHTMLAttributes<HTMLInputElement>['inputMode'];
  autoComplete?: string;
}

export function ShortText({
  question,
  value,
  onChange,
  error,
  language,
  enterKeyHint,
  inputMode,
  autoComplete,
}: ShortTextProps) {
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
      <SmoothInput
        id={inputId}
        type="text"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholderText}
        enterKeyHint={enterKeyHint}
        inputMode={inputMode}
        autoComplete={autoComplete}
        maxLength={500}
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
