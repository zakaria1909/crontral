'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { api } from '@/lib/api';
import { ServerItem, ServerResourceMetricItem, extractList } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';

function ResourceContent() {
  const { t, locale } = useLanguage();
  const searchParams = useSearchParams();
  const serverIdFromQuery = searchParams.get('server') || '';

  const [servers, setServers] = useState<ServerItem[]>([]);
  const [selectedServer, setSelectedServer] = useState(serverIdFromQuery);
  const [metrics, setMetrics] = useState<ServerResourceMetricItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/servers/servers/')
      .then(({ data }) => {
        const list = extractList<ServerItem>(data);
        setServers(list);
        if (!selectedServer && list.length > 0) setSelectedServer(list[0].id);
      })
      .catch(() => setError(t('common.backendError')));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedServer) return;
    setLoading(true);
    api
      .get('/servers/metrics/', { params: { server: selectedServer, page_size: 100 } })
      .then(({ data }) => {
        const list = extractList<ServerResourceMetricItem>(data);
        setMetrics([...list].reverse()); // urut kronologis buat chart
      })
      .catch(() => setError(t('common.backendError')))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedServer]);

  const chartData = metrics.map((m) => ({
    time: new Date(m.recorded_at).toLocaleTimeString(locale === 'id' ? 'id-ID' : 'en-US', { hour: '2-digit', minute: '2-digit' }),
    CPU: m.cpu_usage_percent,
    RAM: m.ram_usage_percent,
    Disk: m.disk_usage_percent ?? undefined,
  }));

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">{t('pages.resource.title')}</h1>
          <p className="mt-1 font-body text-sm text-muted">{t('pages.resource.subtitle')}</p>
        </div>
        <select
          value={selectedServer}
          onChange={(e) => setSelectedServer(e.target.value)}
          className="rounded border border-border bg-panel2 px-3 py-2 font-body text-sm text-ink focus:border-teal"
        >
          {servers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p className="mt-6 rounded border border-danger/40 bg-danger/10 px-4 py-3 font-body text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-6 rounded-lg border border-border bg-panel p-4 sm:p-6">
        {loading ? (
          <div className="flex h-72 animate-pulse items-center justify-center">
            <p className="font-mono text-xs text-muted">{t('common.loading')}</p>
          </div>
        ) : chartData.length === 0 ? (
          <div className="flex h-72 items-center justify-center">
            <p className="font-mono text-xs text-muted">{t('pages.resource.empty')}</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--color-border))" />
              <XAxis dataKey="time" stroke="rgb(var(--color-muted))" fontSize={11} />
              <YAxis stroke="rgb(var(--color-muted))" fontSize={11} domain={[0, 100]} unit="%" />
              <Tooltip
                contentStyle={{
                  background: 'rgb(var(--color-panel2))',
                  border: '1px solid rgb(var(--color-border))',
                  borderRadius: 6,
                  fontSize: 12,
                }}
                labelStyle={{ color: 'rgb(var(--color-muted))' }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="CPU" stroke="#F5A623" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="RAM" stroke="#3FD6C5" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="Disk" stroke="rgb(var(--color-muted))" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

export default function ResourcePage() {
  return (
    <Suspense fallback={<p className="font-mono text-xs text-muted">Loading...</p>}>
      <ResourceContent />
    </Suspense>
  );
}
