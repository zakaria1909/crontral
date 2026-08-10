'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { ServerItem, ServerResourceMetricItem, extractList } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import Badge from '@/components/dashboard/Badge';
import { SkeletonCard } from '@/components/ui/Skeleton';

function UsageBar({ label, value, colorClass }: { label: string; value: number | null; colorClass: string }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between font-mono text-[11px] text-muted">
        <span>{label}</span>
        <span>{value !== null ? `${value.toFixed(0)}%` : '—'}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-panel2">
        <div
          className={`h-full rounded-full ${colorClass}`}
          style={{ width: value !== null ? `${Math.min(value, 100)}%` : '0%' }}
        />
      </div>
    </div>
  );
}

export default function MonitoringPage() {
  const { t } = useLanguage();
  const [servers, setServers] = useState<ServerItem[]>([]);
  const [latestMetrics, setLatestMetrics] = useState<Record<string, ServerResourceMetricItem>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const timeAgo = (dateStr: string | null): string => {
    if (!dateStr) return t('pages.daftarServer.never');
    const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
    if (seconds < 60) return t('common.secondsAgo', { n: seconds });
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return t('common.minutesAgo', { n: minutes });
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return t('common.hoursAgo', { n: hours });
    return t('common.daysAgo', { n: Math.floor(hours / 24) });
  };

  useEffect(() => {
    Promise.all([api.get('/servers/servers/'), api.get('/servers/metrics/', { params: { page_size: 200 } })])
      .then(([serversRes, metricsRes]) => {
        setServers(extractList(serversRes.data));

        const metrics: ServerResourceMetricItem[] = extractList(metricsRes.data);
        const latest: Record<string, ServerResourceMetricItem> = {};
        for (const m of metrics) {
          if (!latest[m.server]) latest[m.server] = m; // sudah urut -recorded_at dari backend
        }
        setLatestMetrics(latest);
      })
      .catch(() => setError(t('common.backendError')))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight">{t('pages.monitoring.title')}</h1>
      <p className="mt-1 font-body text-sm text-muted">{t('pages.monitoring.subtitle')}</p>

      {error && (
        <p className="mt-6 rounded border border-danger/40 bg-danger/10 px-4 py-3 font-body text-sm text-danger">
          {error}
        </p>
      )}

      {loading ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : servers.length === 0 ? (
        <div className="mt-8 flex h-40 items-center justify-center rounded-lg border border-dashed border-border bg-panel">
          <p className="font-mono text-xs text-muted">{t('pages.monitoring.empty')}</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {servers.map((server) => {
            const metric = latestMetrics[server.id];
            return (
              <Link
                key={server.id}
                href={`/dashboard/server/resource?server=${server.id}`}
                className="rounded-lg border border-border bg-panel p-5 transition-colors hover:border-teal/40"
              >
                <div className="flex items-center justify-between">
                  <span className="font-body text-sm font-medium text-ink">{server.name}</span>
                  <Badge status={server.status} />
                </div>
                <p className="mt-1 font-mono text-xs text-muted">{server.ip_address}</p>
                <p className="mt-1 font-mono text-[11px] text-muted">Heartbeat: {timeAgo(server.last_heartbeat)}</p>

                <div className="mt-4 space-y-2.5">
                  <UsageBar label="CPU" value={metric?.cpu_usage_percent ?? null} colorClass="bg-amber" />
                  <UsageBar label="RAM" value={metric?.ram_usage_percent ?? null} colorClass="bg-teal" />
                  <UsageBar label="Disk" value={metric?.disk_usage_percent ?? null} colorClass="bg-muted" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
