'use client';

import { useTranslation } from '../i18n/use-translation';

interface ProgressBarProps {
  currentStep: number; // 0-indexed
  totalSteps: number;
}

export function ProgressBar({ currentStep, totalSteps }: ProgressBarProps) {
  const { t } = useTranslation();
  const safeTotal = Math.max(totalSteps, 1);
  const clampedStep = Math.min(Math.max(currentStep + 1, 1), safeTotal);
  const ratio = Math.min(Math.max(clampedStep / safeTotal, 0), 1);
  const percentage = Math.round(ratio * 100);
  const stepLabel = t('form.step', { current: clampedStep, total: safeTotal });

  return (
    <div className="w-full space-y-2 mb-6">
      <div className="flex justify-between items-center text-[13px] font-mono tabular-nums text-muted">
        <span>{stepLabel}</span>
        <span className="tabular-nums">{percentage}%</span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={stepLabel}
        className="w-full h-[2px] bg-border overflow-hidden"
      >
        <div
          className="h-full w-full bg-foreground origin-left transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: `scaleX(${ratio})` }}
        />
      </div>
    </div>
  );
}
