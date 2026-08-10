'use client';

import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';
import { AnomalyPredictionItem, extractList } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import PredictionsTable from '@/components/dashboard/PredictionsTable';

export default function PredictionsPage() {
  const { t } = useLanguage();
  const [predictions, setPredictions] = useState<AnomalyPredictionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [labelFilter, setLabelFilter] = useState('');
  const [running, setRunning] = useState(false);
  const [runMessage, setRunMessage] = useState('');

  const labelOptions = [
    { value: '', label: t('pages.predictions.allLabels') },
    { value: 'normal', label: 'Normal' },
    { value: 'warning', label: 'Warning' },
    { value: 'critical', label: 'Critical' },
  ];

  const load = () => {
    setLoading(true);
    api
      .get('/ai-detection/predictions/', { params: labelFilter ? { label: labelFilter } : {} })
      .then(({ data }) => setPredictions(extractList(data)))
      .catch(() => setError(t('common.backendError')))
      .finally(() => setLoading(false));
  };

  useEffect(load, [labelFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRunDetection = async () => {
    setRunning(true);
    setRunMessage('');
    try {
      const { data } = await api.post('/ai-detection/run-detection/');
      setRunMessage(data.message);
      load();
    } catch {
      setRunMessage(t('pages.predictions.runError'));
    } finally {
      setRunning(false);
    }
  };

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">{t('pages.predictions.title')}</h1>
          <p className="mt-1 font-body text-sm text-muted">{t('pages.predictions.subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={labelFilter}
            onChange={(e) => setLabelFilter(e.target.value)}
            className="rounded border border-border bg-panel2 px-3 py-2 font-body text-sm text-ink focus:border-teal"
          >
            {labelOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            onClick={handleRunDetection}
            disabled={running}
            className="flex items-center gap-1.5 rounded border border-teal/40 bg-teal/10 px-4 py-2 font-body text-sm font-medium text-teal hover:bg-teal/20 disabled:opacity-50"
          >
            <RefreshCw size={14} className={running ? 'animate-spin' : ''} />
            {running ? t('pages.predictions.analyzing') : t('pages.predictions.runDetection')}
          </button>
        </div>
      </div>

      {runMessage && <p className="mt-4 font-mono text-xs text-teal">{runMessage}</p>}

      {error && (
        <p className="mt-6 rounded border border-danger/40 bg-danger/10 px-4 py-3 font-body text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-6">
        <PredictionsTable predictions={predictions} loading={loading} emptyMessage={t('pages.predictions.empty')} />
      </div>
    </div>
  );
}
