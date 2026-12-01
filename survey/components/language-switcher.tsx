'use client';

import { useTranslation } from '../i18n/use-translation';
import { Language } from '../lib/types';
import { cn } from '../lib/utils';

export function LanguageSwitcher({ className }: { className?: string }) {
  const { language, setLanguage } = useTranslation();

  const toggleLang = (lang: Language) => {
    if (language !== lang) {
      setLanguage(lang);
    }
  };

  return (
    <div className={cn('flex items-center gap-1 font-mono text-xs tracking-wider', className)}>
      <button
        type="button"
        onClick={() => toggleLang('tr')}
        className={cn(
          'px-3 py-2 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[2px] font-medium transition-[color,background-color,border-color,transform] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97]',
          language === 'tr'
            ? 'bg-foreground text-background border border-foreground'
            : 'bg-surface text-muted border border-border pointer-fine:hover:text-foreground pointer-fine:hover:border-border-strong'
        )}
        aria-label="Türkçe diline geç"
        aria-pressed={language === 'tr'}
      >
        TR
      </button>
      <span className="text-muted font-medium px-0.5" aria-hidden="true">/</span>
      <button
        type="button"
        onClick={() => toggleLang('en')}
        className={cn(
          'px-3 py-2 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[2px] font-medium transition-[color,background-color,border-color,transform] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97]',
          language === 'en'
            ? 'bg-foreground text-background border border-foreground'
            : 'bg-surface text-muted border border-border pointer-fine:hover:text-foreground pointer-fine:hover:border-border-strong'
        )}
        aria-label="Switch to English language"
        aria-pressed={language === 'en'}
      >
        EN
      </button>
    </div>
  );
}
