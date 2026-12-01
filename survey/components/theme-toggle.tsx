'use client';

import { useRef, useCallback } from 'react';
import { Sun, Moon } from 'lucide-react';
import { flushSync } from 'react-dom';
import { cn } from '../lib/utils';
import { useTheme } from '../lib/theme-context';
import { useTranslation } from '../i18n/use-translation';

interface DocumentWithViewTransition extends Omit<Document, 'startViewTransition'> {
  startViewTransition?: (callback: () => void) => { ready: Promise<void> };
}

export function ThemeToggle({ className }: { className?: string }) {
  const { isDark, toggleTheme: contextToggleTheme } = useTheme();
  const { t } = useTranslation();
  const buttonRef = useRef<HTMLButtonElement>(null);

  const baseToggleTheme = useCallback(() => {
    contextToggleTheme();
  }, [contextToggleTheme]);

  const toggleTheme = useCallback(() => {
    const button = buttonRef.current;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!button || prefersReducedMotion) {
      baseToggleTheme();
      return;
    }

    const { top, left, width, height } = button.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;

    const viewportWidth = window.visualViewport?.width ?? window.innerWidth;
    const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
    const maxRadius = Math.hypot(
      Math.max(x, viewportWidth - x),
      Math.max(y, viewportHeight - y)
    );

    const doc = document as DocumentWithViewTransition;

    if (!doc.startViewTransition) {
      baseToggleTheme();
      return;
    }

    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        baseToggleTheme();
      });
    });

    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${maxRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 380,
          easing: 'cubic-bezier(0.65, 0.05, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    });
  }, [baseToggleTheme]);

  const label = isDark ? t('theme.switchToLight') : t('theme.switchToDark');

  return (
    <button
      type="button"
      ref={buttonRef}
      onClick={toggleTheme}
      className={cn(
        'relative min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[2px] bg-surface border border-border text-foreground transition-[border-color,background-color,transform] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] pointer-fine:hover:border-border-strong active:scale-[0.97]',
        className
      )}
      aria-label={label}
    >
      <div className="w-5 h-5 flex items-center justify-center">
        {isDark ? (
          <Sun className="w-4 h-4 text-foreground" aria-hidden="true" />
        ) : (
          <Moon className="w-4 h-4 text-foreground" aria-hidden="true" />
        )}
      </div>
      <span className="sr-only">{label}</span>
    </button>
  );
}
