'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { OperatorItem } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import Badge from '@/components/dashboard/Badge';
import { SkeletonTableRows } from '@/components/ui/Skeleton';

export default function AdminListPage() {
  const { t, locale } = useLanguage();
  const [admins, setAdmins] = useState<OperatorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/auth/admins/')
      .then(({ data }) => setAdmins(data))
      .catch(() => setError(t('pages.admin.loadError')))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight">{t('pages.admin.title')}</h1>
      <p className="mt-1 font-body text-sm text-muted">{t('pages.admin.subtitle')}</p>

      {error && (
        <p className="mt-6 rounded border border-danger/40 bg-danger/10 px-4 py-3 font-body text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-6 overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[560px] text-left">
          <thead className="bg-panel2">
            <tr>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('common.username')}</th>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('common.email')}</th>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('pages.admin.loginVia')}</th>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('pages.admin.joined')}</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <SkeletonTableRows rows={2} cols={4} />
            ) : (
              admins.map((a) => (
                <tr key={a.id} className="border-t border-border bg-panel">
                  <td className="px-4 py-3 font-body text-sm text-ink">{a.username}</td>
                  <td className="px-4 py-3 font-body text-sm text-muted">{a.email}</td>
                  <td className="px-4 py-3">
                    <Badge status={a.auth_provider === 'google' ? 'active' : 'unknown'} />
                    <span className="ml-2 font-mono text-[11px] text-muted">
                      {a.auth_provider === 'google' ? 'Google' : 'Email & Password'}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted">
                    {new Date(a.created_at).toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US')}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-4 font-mono text-[11px] text-muted">
        {t('pages.admin.promoteHint')}
        <a href="/dashboard/users/operator" className="text-teal hover:underline">
          {t('pages.admin.operatorLink')}
        </a>
        {t('pages.admin.page')}
      </p>
    </div>
  );
}
