'use client';

import { Check, X } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

// Urutan boolean ini harus sejajar dengan urutan string di pages.roles.permissions (translations.ts)
const PERMISSION_FLAGS: { admin: boolean; operator: boolean }[] = [
  { admin: true, operator: true },
  { admin: true, operator: false },
  { admin: true, operator: false },
  { admin: true, operator: true },
  { admin: true, operator: true },
  { admin: true, operator: false },
  { admin: true, operator: false },
  { admin: true, operator: false },
  { admin: true, operator: false },
  { admin: true, operator: true },
];

function PermissionIcon({ allowed }: { allowed: boolean }) {
  return allowed ? <Check size={16} className="mx-auto text-teal" /> : <X size={16} className="mx-auto text-muted" />;
}

export default function RolesPage() {
  const { t, tArray } = useLanguage();
  const capabilities = tArray('pages.roles.permissions');

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight">{t('pages.roles.title')}</h1>
      <p className="mt-1 font-body text-sm text-muted">{t('pages.roles.subtitle')}</p>

      <div className="mt-6 overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[480px] text-left">
          <thead className="bg-panel2">
            <tr>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('pages.roles.capability')}</th>
              <th className="px-4 py-3 text-center font-body text-xs font-medium uppercase tracking-wide text-muted">{t('nav.admin')}</th>
              <th className="px-4 py-3 text-center font-body text-xs font-medium uppercase tracking-wide text-muted">{t('nav.operator')}</th>
            </tr>
          </thead>
          <tbody>
            {capabilities.map((capability, i) => (
              <tr key={capability} className="border-t border-border bg-panel">
                <td className="px-4 py-3 font-body text-sm text-ink">{capability}</td>
                <td className="px-4 py-3 text-center">
                  <PermissionIcon allowed={PERMISSION_FLAGS[i]?.admin ?? false} />
                </td>
                <td className="px-4 py-3 text-center">
                  <PermissionIcon allowed={PERMISSION_FLAGS[i]?.operator ?? false} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-4 font-mono text-[11px] text-muted">{t('pages.roles.footnote')}</p>
    </div>
  );
}
