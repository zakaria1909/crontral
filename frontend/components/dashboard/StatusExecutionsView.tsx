'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { JobExecutionItem, extractList } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import ExecutionsTable from '@/components/dashboard/ExecutionsTable';

interface Props {
  status: 'success' | 'failed';
  titleKey: string;
  descriptionKey: string;
  emptyMessageKey: string;
}

export default function StatusExecutionsView({ status, titleKey, descriptionKey, emptyMessageKey }: Props) {
  const { t } = useLanguage();
  const [executions, setExecutions] = useState<JobExecutionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/cron-jobs/executions/', { params: { status } })
      .then(({ data }) => setExecutions(extractList(data)))
      .catch(() => setError(t('common.backendError')))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight">{t(titleKey)}</h1>
      <p className="mt-1 font-body text-sm text-muted">{t(descriptionKey)}</p>

      {error && (
        <p className="mt-6 rounded border border-danger/40 bg-danger/10 px-4 py-3 font-body text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-6">
        <ExecutionsTable executions={executions} loading={loading} emptyMessage={t(emptyMessageKey)} />
      </div>
    </div>
  );
}
