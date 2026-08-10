'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { Skeleton } from '@/components/ui/Skeleton';

interface Stats {
  totalServers: number;
  totalJobs: number;
  failedToday: number;
}

export default function DashboardOverviewPage() {
  const { t } = useLanguage();
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/servers/servers/'),
      api.get('/cron-jobs/jobs/'),
      api.get('/cron-jobs/executions/', { params: { status: 'failed' } }),
    ])
      .then(([servers, jobs, failed]) => {
        setStats({
          totalServers: servers.data.count ?? servers.data.length ?? 0,
          totalJobs: jobs.data.count ?? jobs.data.length ?? 0,
          failedToday: failed.data.count ?? failed.data.length ?? 0,
        });
      })
      .catch(() => setError(t('common.backendError')));
  }, [t]);

  const cards = [
    { label: t('dashboard.totalServers'), value: stats?.totalServers, accent: 'border-l-muted' },
    { label: t('dashboard.activeCronJobs'), value: stats?.totalJobs, accent: 'border-l-amber' },
    { label: t('dashboard.failedExecutions'), value: stats?.failedToday, accent: 'border-l-danger' },
  ];

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight">{t('dashboard.overviewTitle')}</h1>
      <p className="mt-1 font-body text-sm text-muted">{t('dashboard.overviewSubtitle')}</p>

      {error && (
        <p className="mt-6 rounded border border-danger/40 bg-danger/10 px-4 py-3 font-body text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className={`rounded-lg border-l-2 border border-border bg-panel p-5 ${card.accent}`}>
            <p className="font-body text-xs uppercase tracking-wide text-muted">{card.label}</p>
            {stats ? (
              <p className="mt-2 font-mono text-3xl font-medium text-ink">{card.value}</p>
            ) : (
              <Skeleton className="mt-3 h-8 w-16" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
