'use client';

import { useState } from 'react';
import { Eye } from 'lucide-react';
import { AnomalyPredictionItem } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import Badge from '@/components/dashboard/Badge';
import PredictionDetailModal from '@/components/dashboard/PredictionDetailModal';
import { SkeletonTableRows } from '@/components/ui/Skeleton';

interface Props {
  predictions: AnomalyPredictionItem[];
  loading: boolean;
  emptyMessage: string;
  showRecommendation?: boolean;
}

export default function PredictionsTable({ predictions, loading, emptyMessage, showRecommendation }: Props) {
  const { t, locale } = useLanguage();
  const [selected, setSelected] = useState<AnomalyPredictionItem | null>(null);
  const colCount = showRecommendation ? 6 : 5;

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full min-w-[720px] text-left">
        <thead className="bg-panel2">
          <tr>
            <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('common.job')}</th>
            <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('common.server')}</th>
            <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('pages.recommendations.label')}</th>
            {showRecommendation && (
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('pages.recommendations.recommendation')}</th>
            )}
            <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('pages.recommendations.time')}</th>
            <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted"></th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <SkeletonTableRows rows={4} cols={colCount} />
          ) : predictions.length === 0 ? (
            <tr>
              <td colSpan={colCount} className="px-4 py-8 text-center font-mono text-xs text-muted">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            predictions.map((p) => (
              <tr key={p.id} className="border-t border-border bg-panel">
                <td className="px-4 py-3 font-body text-sm text-ink">{p.cron_job_name}</td>
                <td className="px-4 py-3 font-body text-sm text-muted">{p.server_name}</td>
                <td className="px-4 py-3">
                  <Badge status={p.label} />
                </td>
                {showRecommendation && (
                  <td className="px-4 py-3 max-w-xs truncate font-body text-xs text-muted" title={p.recommendation || ''}>
                    {p.recommendation || '—'}
                  </td>
                )}
                <td className="px-4 py-3 font-mono text-xs text-muted">
                  {new Date(p.started_at).toLocaleString(locale === 'id' ? 'id-ID' : 'en-US')}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => setSelected(p)}
                    className="text-muted hover:text-ink"
                    aria-label={`View detail ${p.cron_job_name}`}
                  >
                    <Eye size={15} />
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {selected && <PredictionDetailModal prediction={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
