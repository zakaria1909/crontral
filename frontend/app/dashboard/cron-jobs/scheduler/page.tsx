'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { ScheduledJobItem } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { Skeleton } from '@/components/ui/Skeleton';

export default function SchedulerPage() {
  const { t, locale } = useLanguage();
  const [jobs, setJobs] = useState<ScheduledJobItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const formatRelative = (dateStr: string): string => {
    const diffMs = new Date(dateStr).getTime() - Date.now();
    const minutes = Math.round(diffMs / 60000);
    if (minutes < 1) return t('pages.scheduler.soon');
    if (minutes < 60) return t('pages.scheduler.minutesLeft', { n: minutes });
    const hours = Math.round(minutes / 60);
    if (hours < 24) return t('pages.scheduler.hoursLeft', { n: hours });
    return t('pages.scheduler.daysLeft', { n: Math.round(hours / 24) });
  };

  useEffect(() => {
    api
      .get('/cron-jobs/scheduler/')
      .then(({ data }) => setJobs(data))
      .catch(() => setError(t('common.backendError')))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight">{t('pages.scheduler.title')}</h1>
      <p className="mt-1 font-body text-sm text-muted">{t('pages.scheduler.subtitle')}</p>

      {error && (
        <p className="mt-6 rounded border border-danger/40 bg-danger/10 px-4 py-3 font-body text-sm text-danger">
          {error}
        </p>
      )}

      {loading ? (
        <div className="mt-6 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-lg border border-border bg-panel p-5">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="mt-3 h-5 w-64" />
            </div>
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="mt-8 flex h-40 items-center justify-center rounded-lg border border-dashed border-border bg-panel">
          <p className="font-mono text-xs text-muted">{t('pages.scheduler.empty')}</p>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {jobs.map((job) => (
            <div key={job.id} className="rounded-lg border border-border bg-panel p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-body text-sm font-medium text-ink">{job.name}</p>
                  <p className="font-mono text-xs text-muted">{job.server_name}</p>
                </div>
                <code className="w-fit rounded border border-border bg-panel2 px-2.5 py-1 font-mono text-xs text-amber">
                  {job.cron_expression}
                </code>
              </div>

              {job.next_runs.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {job.next_runs.map((runTime, i) => (
                    <span
                      key={runTime}
                      className={`rounded-full border px-3 py-1 font-mono text-[11px] ${
                        i === 0 ? 'border-teal/40 bg-teal/10 text-teal' : 'border-border bg-panel2 text-muted'
                      }`}
                    >
                      {new Date(runTime).toLocaleString(locale === 'id' ? 'id-ID' : 'en-US', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                      {' — '}
                      {formatRelative(runTime)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
