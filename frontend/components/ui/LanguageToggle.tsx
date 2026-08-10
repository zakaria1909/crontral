'use client';

import { useState } from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { LOCALE_LABELS, Locale } from '@/lib/i18n/translations';

export default function LanguageToggle() {
  const { locale, setLocale } = useLanguage();
  const [open, setOpen] = useState(false);

  const handleSelect = (next: Locale) => {
    setLocale(next);
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Change language"
        className="flex h-8 items-center gap-1.5 rounded border border-border px-2.5 text-muted transition-colors hover:text-ink"
      >
        <Globe size={14} />
        <span className="font-mono text-[11px] uppercase">{locale}</span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-50 mt-1.5 w-40 overflow-hidden rounded border border-border bg-panel shadow-lg">
            {(Object.keys(LOCALE_LABELS) as Locale[]).map((key) => (
              <button
                key={key}
                onClick={() => handleSelect(key)}
                className={`block w-full px-3 py-2 text-left font-body text-sm transition-colors hover:bg-panel2 ${
                  locale === key ? 'text-teal' : 'text-ink'
                }`}
              >
                {LOCALE_LABELS[key]}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
