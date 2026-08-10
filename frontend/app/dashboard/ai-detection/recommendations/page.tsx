'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { AnomalyPredictionItem } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import PredictionsTable from '@/components/dashboard/PredictionsTable';

export default function RecommendationsPage() {
  const { t } = useLanguage();
  const [predictions, setPredictions] = useState<AnomalyPredictionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/ai-detection/recommendations/')
      .then(({ data }) => setPredictions(data))
      .catch(() => setError(t('common.backendError')))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight">{t('pages.recommendations.title')}</h1>
      <p className="mt-1 font-body text-sm text-muted">{t('pages.recommendations.subtitle')}</p>

      {error && (
        <p className="mt-6 rounded border border-danger/40 bg-danger/10 px-4 py-3 font-body text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-6">
        <PredictionsTable
          predictions={predictions}
          loading={loading}
          emptyMessage={t('pages.recommendations.empty')}
          showRecommendation
        />
      </div>
    </div>
  );
}
