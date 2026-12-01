'use client';

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import React, {
  type ComponentPropsWithoutRef,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { cn } from '../lib/utils';

const PASSWORD_CHAR =
  typeof window !== 'undefined' && typeof navigator !== 'undefined' && navigator.userAgent.match(/firefox|fxios/i)
    ? '\u25CF'
    : '\u2022';

const SPRING = { stiffness: 500, damping: 30, mass: 0.5 };

interface CachedInputMetrics {
  font: string;
  letterSpacing: string;
  paddingLeft: number;
  paddingRight: number;
}

function readInputMetrics(input: HTMLInputElement): CachedInputMetrics {
  const s = window.getComputedStyle(input);
  const isPassword = input.type === 'password';
  let fontSize = s.fontSize;
  if (
    PASSWORD_CHAR === '\u2022' &&
    isPassword &&
    typeof navigator !== 'undefined' &&
    !navigator.userAgent.match(/chrome|chromium|crios/i)
  ) {
    fontSize = `${parseFloat(fontSize) + 6.25}px`;
  }
  return {
    font: `${s.fontStyle} ${s.fontWeight} ${fontSize} ${s.fontFamily}`,
    letterSpacing: s.letterSpacing,
    paddingLeft: parseFloat(s.paddingLeft) || 0,
    paddingRight: parseFloat(s.paddingRight) || 0,
  };
}

// ---------------------------------------------------------------------------
// SmoothInput — single-line
// ---------------------------------------------------------------------------

type SmoothInputProps = ComponentPropsWithoutRef<'input'> & {
  wrapperClassName?: string;
};

export function SmoothInput({
  className,
  wrapperClassName,
  value,
  defaultValue,
  onChange,
  onBlur,
  onFocus,
  type = 'text',
  ...props
}: SmoothInputProps) {
  const [internalValue, setInternalValue] = useState<string>(
    typeof defaultValue === 'string' ? defaultValue : '',
  );
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const caretX = useMotionValue(0);
  const caretOpacity = useMotionValue(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const metricsRef = useRef<CachedInputMetrics | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const isControlled = value !== undefined;
  const inputValue = isControlled ? String(value) : internalValue;

  const springCaretX = useSpring(
    caretX,
    prefersReducedMotion ? { stiffness: 10000, damping: 100, mass: 0.1 } : SPRING,
  );

  const syncMetrics = useCallback(() => {
    if (typeof window === 'undefined') return null;
    const input = inputRef.current;
    const span = measureRef.current;
    if (!input || !span) return null;
    const metrics = readInputMetrics(input);
    metricsRef.current = metrics;
    span.style.font = metrics.font;
    span.style.letterSpacing = metrics.letterSpacing;
    return metrics;
  }, []);

  const getMetrics = useCallback(
    (target: HTMLInputElement): CachedInputMetrics | null => {
      if (metricsRef.current) return metricsRef.current;
      const metrics = readInputMetrics(target);
      metricsRef.current = metrics;
      const span = measureRef.current;
      if (span) {
        span.style.font = metrics.font;
        span.style.letterSpacing = metrics.letterSpacing;
      }
      return metrics;
    },
    [],
  );

  const measurePrefixWidth = useCallback(
    (target: HTMLInputElement, text: string, metrics: CachedInputMetrics): number | null => {
      const span = measureRef.current;
      if (!span) return null;
      span.textContent = text;
      return text.length > 0 ? span.offsetWidth + metrics.paddingLeft : metrics.paddingLeft - 1;
    },
    [],
  );

  const scrollCaretIntoView = useCallback(
    (target: HTMLInputElement, absW: number, metrics: CachedInputMetrics) => {
      const pl = metrics.paddingLeft;
      const pr = metrics.paddingRight;
      const maxScroll = Math.max(0, target.scrollWidth - target.clientWidth);
      const visRight = target.scrollLeft + target.clientWidth - pr;
      const visLeft = target.scrollLeft + pl;
      if (absW > visRight) {
        target.scrollLeft = Math.min(absW - target.clientWidth + pr, maxScroll);
      } else if (absW < visLeft) {
        target.scrollLeft = Math.max(0, absW - pl);
      }
    },
    [],
  );

  const updateCaretFromInput = useCallback(
    (target: HTMLInputElement) => {
      if (typeof window === 'undefined' || isTouchDevice) return;
      const ss = target.selectionStart ?? 0;
      const se = target.selectionEnd ?? 0;
      const hasSelection = ss !== se;
      const idx = ss === se ? ss : target.selectionDirection === 'backward' ? ss : se;
      const isPassword = target.type === 'password';
      const textBefore = isPassword
        ? PASSWORD_CHAR.repeat(idx)
        : target.value.slice(0, idx);

      const metrics = getMetrics(target);
      if (!metrics) return;

      const absW = measurePrefixWidth(target, textBefore, metrics);
      if (absW === null) return;

      scrollCaretIntoView(target, absW, metrics);

      const pl = metrics.paddingLeft;
      const pr = metrics.paddingRight;
      const pos = absW - target.scrollLeft;
      const minX = pl - 1;
      const maxX = target.clientWidth - pr;
      const visible = pos >= minX && pos <= maxX + 1;

      caretX.set(Math.min(pos, maxX));

      if (!visible || hasSelection) {
        caretOpacity.set(0);
      } else {
        caretOpacity.set(1);
      }
    },
    [caretOpacity, caretX, getMetrics, isTouchDevice, measurePrefixWidth, scrollCaretIntoView],
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mediaQuery = window.matchMedia('(pointer: coarse)');
    const updateTouchState = () => setIsTouchDevice(mediaQuery.matches);
    updateTouchState();
    mediaQuery.addEventListener('change', updateTouchState);
    return () => mediaQuery.removeEventListener('change', updateTouchState);
  }, []);

  useEffect(() => {
    if (isTouchDevice) return;
    syncMetrics();
  }, [isTouchDevice, syncMetrics, type]);

  useEffect(() => {
    const input = inputRef.current;
    if (!isTouchDevice && input && document.activeElement === input) {
      updateCaretFromInput(input);
    }
  }, [inputValue, isTouchDevice, updateCaretFromInput]);

  useEffect(() => {
    if (typeof window === 'undefined' || isTouchDevice) return;
    const input = inputRef.current;
    const container = containerRef.current;
    if (!input || !container) return;

    const refreshAndUpdate = () => {
      syncMetrics();
      if (document.activeElement === input) {
        updateCaretFromInput(input);
      }
    };
    const updateIfFocused = () => {
      if (document.activeElement === input) {
        updateCaretFromInput(input);
      }
    };
    const onSelectionChange = () => {
      if (document.activeElement !== input) return;
      requestAnimationFrame(() => {
        if (document.activeElement === input) {
          updateCaretFromInput(input);
        }
      });
    };

    document.addEventListener('selectionchange', onSelectionChange);
    if (document.fonts) {
      document.fonts.addEventListener('loadingdone', refreshAndUpdate);
      void document.fonts.ready.then(refreshAndUpdate);
    }
    input.addEventListener('scroll', updateIfFocused);

    const ro = new ResizeObserver(refreshAndUpdate);
    ro.observe(container);

    return () => {
      document.removeEventListener('selectionchange', onSelectionChange);
      if (document.fonts) {
        document.fonts.removeEventListener('loadingdone', refreshAndUpdate);
      }
      input.removeEventListener('scroll', updateIfFocused);
      ro.disconnect();
    };
  }, [isTouchDevice, syncMetrics, updateCaretFromInput]);

  return (
    <div className={cn('relative', wrapperClassName)}>
      <div
        ref={containerRef}
        className="relative grid grid-cols-1"
        style={{ caretColor: isTouchDevice ? 'auto' : 'transparent' }}
      >
        <input
          {...props}
          ref={inputRef}
          type={type}
          value={inputValue}
          className={cn(
            'col-start-1 col-end-2 row-start-1 row-end-2',
            'w-full min-h-[44px] px-4 py-3 bg-background border border-border rounded-[2px]',
            'text-foreground text-[16px] pointer-fine:text-sm placeholder:text-muted/60',
            'transition-[border-color,background-color] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
            'pointer-fine:hover:border-border-strong focus:outline-none focus-visible:border-accent',
            className,
          )}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            if (!isControlled) setInternalValue(e.target.value);
            onChange?.(e);
            if (!isTouchDevice) {
              const target = e.target;
              requestAnimationFrame(() => updateCaretFromInput(target));
            }
          }}
          onFocus={(e: React.FocusEvent<HTMLInputElement>) => {
            onFocus?.(e);
            if (!isTouchDevice) {
              const target = e.target;
              requestAnimationFrame(() => updateCaretFromInput(target));
            }
          }}
          onBlur={(e: React.FocusEvent<HTMLInputElement>) => {
            caretOpacity.set(0);
            onBlur?.(e);
          }}
        />
        <span
          ref={measureRef}
          aria-hidden
          className="pointer-events-none invisible absolute top-0 left-0 whitespace-pre"
        />
        {!isTouchDevice && (
          <motion.div
            className="bg-foreground pointer-events-none col-start-1 col-end-2 row-start-1 row-end-2 h-[0.9em] w-0.5 self-center"
            style={{ x: springCaretX, opacity: caretOpacity }}
          />
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// SmoothTextarea — multi-line
// ---------------------------------------------------------------------------

type SmoothTextareaProps = ComponentPropsWithoutRef<'textarea'> & {
  wrapperClassName?: string;
};

export function SmoothTextarea({
  className,
  wrapperClassName,
  value,
  defaultValue,
  onChange,
  rows = 4,
  ...props
}: SmoothTextareaProps) {
  return (
    <div className={cn('relative', wrapperClassName)}>
      <textarea
        {...props}
        rows={rows}
        value={value}
        defaultValue={defaultValue}
        onChange={onChange}
        className={cn(
          'w-full px-4 py-3 bg-background border border-border rounded-[2px]',
          'text-foreground text-[16px] pointer-fine:text-sm placeholder:text-muted/60',
          'transition-[border-color,background-color] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
          'pointer-fine:hover:border-border-strong focus:outline-none focus-visible:border-accent',
          'resize-y min-h-[120px]',
          'caret-foreground',
          className,
        )}
      />
    </div>
  );
}
