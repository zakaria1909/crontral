'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { Locale, translations } from './translations';

interface LanguageContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  tArray: (key: string) => string[];
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const STORAGE_KEY = 'crontral-locale';
const DEFAULT_LOCALE: Locale = 'en';

function getByPath(obj: Record<string, any>, path: string): any {
  return path.split('.').reduce<any>((acc, key) => (acc && typeof acc === 'object' ? acc[key] : undefined), obj);
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY) as Locale | null;
    if (stored === 'en' || stored === 'id') setLocaleState(stored);
  }, []);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    localStorage.setItem(STORAGE_KEY, next);
  };

  const t = (key: string, vars?: Record<string, string | number>): string => {
    const raw = getByPath(translations[locale], key) ?? getByPath(translations[DEFAULT_LOCALE], key) ?? key;
    const str = typeof raw === 'string' ? raw : key;
    if (!vars) return str;
    return Object.entries(vars).reduce((acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)), str);
  };

  const tArray = (key: string): string[] => {
    const raw = getByPath(translations[locale], key) ?? getByPath(translations[DEFAULT_LOCALE], key);
    return Array.isArray(raw) ? raw : [];
  };

  return <LanguageContext.Provider value={{ locale, setLocale, t, tArray }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage harus dipakai di dalam LanguageProvider');
  return ctx;
}
