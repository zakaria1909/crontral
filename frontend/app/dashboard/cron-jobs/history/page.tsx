'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { JobExecutionItem, extractList } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import ExecutionsTable from '@/components/dashboard/ExecutionsTable';

export default function HistoryPage() {
  const { t } = useLanguage();
  const [executions, setExecutions] = useState<JobExecutionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const statusOptions = [
    { value: '', label: t('pages.history.allStatuses') },
    { value: 'success', label: 'Success' },
    { value: 'failed', label: 'Failed' },
    { value: 'running', label: 'Running' },
  ];

  useEffect(() => {
    setLoading(true);
    api
      .get('/cron-jobs/executions/', { params: statusFilter ? { status: statusFilter } : {} })
      .then(({ data }) => setExecutions(extractList(data)))
      .catch(() => setError(t('common.backendError')))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">{t('pages.history.title')}</h1>
          <p className="mt-1 font-body text-sm text-muted">{t('pages.history.subtitle')}</p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded border border-border bg-panel2 px-3 py-2 font-body text-sm text-ink focus:border-teal"
        >
          {statusOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p className="mt-6 rounded border border-danger/40 bg-danger/10 px-4 py-3 font-body text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-6">
        <ExecutionsTable executions={executions} loading={loading} emptyMessage={t('pages.history.empty')} />
      </div>
    </div>
  );
}
