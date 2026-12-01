'use client';

import React, { createContext, useContext, useState, useSyncExternalStore } from 'react';
import { Language } from '../lib/types';
import tr from './tr.json';
import en from './en.json';

const dictionaries: Record<Language, Record<string, unknown>> = { tr, en };
const STORAGE_KEY = 'survey_lang';
const STORAGE_CHANGE_EVENT = 'survey-lang-change';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

function subscribeToLanguageStorage(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(STORAGE_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(STORAGE_CHANGE_EVENT, callback);
  };
}

function readStoredLanguage(): Language | null {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'tr' || saved === 'en') {
      return saved;
    }
  } catch {
    // Ignore localStorage errors
  }
  return null;
}

function translateFromDictionary(
  language: Language,
  key: string,
  params?: Record<string, string | number>,
): string {
  const dict = dictionaries[language] || dictionaries['tr'];
  const keys = key.split('.');
  let current: unknown = dict;

  for (const k of keys) {
    if (current && typeof current === 'object' && k in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[k];
    } else {
      current = key;
      break;
    }
  }

  let text = typeof current === 'string' ? current : key;

  if (params) {
    Object.entries(params).forEach(([paramKey, val]) => {
      text = text.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(val));
    });
  }

  return text;
}

export function LanguageProvider({
  children,
  defaultLanguage = 'tr',
}: {
  children?: React.ReactNode;
  defaultLanguage?: Language;
}) {
  const [overrideLanguage, setOverrideLanguage] = useState<Language | null>(null);
  const storedLanguage = useSyncExternalStore(
    subscribeToLanguageStorage,
    readStoredLanguage,
    () => null,
  );

  const language = overrideLanguage ?? storedLanguage ?? defaultLanguage;

  const setLanguage = (lang: Language) => {
    setOverrideLanguage(lang);
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
      window.dispatchEvent(new Event(STORAGE_CHANGE_EVENT));
    } catch {
      // Ignore localStorage errors
    }
  };

  const t = (key: string, params?: Record<string, string | number>): string =>
    translateFromDictionary(language, key, params);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(LanguageContext);
  if (!context) {
    const fallbackT = (key: string, params?: Record<string, string | number>): string =>
      translateFromDictionary('tr', key, params);

    return {
      language: 'tr' as Language,
      setLanguage: () => {},
      t: fallbackT,
    };
  }
  return context;
}
