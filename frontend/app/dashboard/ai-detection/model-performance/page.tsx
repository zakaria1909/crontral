'use client';

import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import { AIModelVersionItem, extractList } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import Badge from '@/components/dashboard/Badge';
import { SkeletonTableRows } from '@/components/ui/Skeleton';

const MODEL_LABELS: Record<string, string> = {
  rule_based: 'Rule-based (heuristic)',
  isolation_forest: 'Isolation Forest',
  random_forest: 'Random Forest',
  lstm: 'LSTM',
};

export default function ModelPerformancePage() {
  const { t, locale } = useLanguage();
  const [versions, setVersions] = useState<AIModelVersionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [training, setTraining] = useState(false);
  const [trainMessage, setTrainMessage] = useState('');
  const [trainError, setTrainError] = useState('');

  const load = () => {
    setLoading(true);
    api
      .get('/ai-detection/models/')
      .then(({ data }) => setVersions(extractList(data)))
      .catch(() => setError(t('common.backendError')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    api
      .get('/auth/me/')
      .then(({ data }) => setIsAdmin(data.role === 'admin'))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTrain = async () => {
    setTraining(true);
    setTrainMessage('');
    setTrainError('');
    try {
      const { data } = await api.post('/ai-detection/train-model/');
      setTrainMessage(t('pages.modelPerformance.trainSuccess', { n: data.training_data_size }));
      load();
    } catch (err: any) {
      setTrainError(err?.response?.data?.detail || t('pages.modelPerformance.trainError'));
    } finally {
      setTraining(false);
    }
  };

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">{t('pages.modelPerformance.title')}</h1>
          <p className="mt-1 font-body text-sm text-muted">{t('pages.modelPerformance.subtitle')}</p>
        </div>
        {isAdmin && (
          <button
            onClick={handleTrain}
            disabled={training}
            className="flex items-center justify-center gap-1.5 rounded bg-teal px-4 py-2 font-body text-sm font-semibold text-[#0B0F14] hover:opacity-90 disabled:opacity-50"
          >
            <Sparkles size={15} />
            {training ? t('pages.modelPerformance.training') : t('pages.modelPerformance.trainNow')}
          </button>
        )}
      </div>

      {trainMessage && (
        <p className="mt-4 rounded border border-teal/30 bg-teal/5 px-4 py-3 font-body text-sm text-teal">{trainMessage}</p>
      )}
      {trainError && (
        <p className="mt-4 rounded border border-danger/30 bg-danger/5 px-4 py-3 font-body text-sm text-danger">{trainError}</p>
      )}

      {error && (
        <p className="mt-6 rounded border border-danger/40 bg-danger/10 px-4 py-3 font-body text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-6 overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[640px] text-left">
          <thead className="bg-panel2">
            <tr>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('pages.modelPerformance.model')}</th>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('pages.modelPerformance.version')}</th>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('pages.modelPerformance.trainingData')}</th>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('common.status')}</th>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('pages.modelPerformance.trainedAt')}</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <SkeletonTableRows rows={2} cols={5} />
            ) : versions.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center font-mono text-xs text-muted">
                  {t('pages.modelPerformance.empty')}
                  {isAdmin && t('pages.modelPerformance.emptyAdminHint')}
                </td>
              </tr>
            ) : (
              versions.map((v) => (
                <tr key={v.id} className="border-t border-border bg-panel">
                  <td className="px-4 py-3 font-body text-sm text-ink">{MODEL_LABELS[v.model_type] || v.model_type}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted">{v.version}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted">{v.training_data_size ?? '—'}</td>
                  <td className="px-4 py-3">
                    <Badge status={v.is_active ? 'active' : 'disabled'} />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted">
                    {new Date(v.trained_at).toLocaleString(locale === 'id' ? 'id-ID' : 'en-US')}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
