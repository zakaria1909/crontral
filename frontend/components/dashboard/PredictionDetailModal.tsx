'use client';

import Modal from '@/components/dashboard/Modal';
import Badge from '@/components/dashboard/Badge';
import { AnomalyPredictionItem } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';

const MODEL_LABEL_KEYS: Record<string, string> = {
  rule_based: 'pages.predictionModal.ruleBasedLabel',
  isolation_forest: 'Isolation Forest',
  random_forest: 'Random Forest',
  lstm: 'LSTM',
};

const FEATURE_LABEL_KEYS: Record<string, string> = {
  duration_seconds: 'pages.predictionModal.durationSeconds',
  exit_code: 'pages.predictionModal.exitCode',
  fail_frequency_7d: 'pages.predictionModal.failFrequency7d',
  hour_of_day: 'pages.predictionModal.hourOfDay',
  cpu_usage_percent: 'pages.predictionModal.cpuPercent',
  ram_usage_percent: 'pages.predictionModal.ramPercent',
};

interface Props {
  prediction: AnomalyPredictionItem;
  onClose: () => void;
}

export default function PredictionDetailModal({ prediction, onClose }: Props) {
  const { t } = useLanguage();

  const modelLabel = (() => {
    const key = MODEL_LABEL_KEYS[prediction.model_type];
    if (!key) return prediction.model_type;
    return key.startsWith('pages.') ? t(key) : key;
  })();

  const featureLabel = (key: string) => {
    const translationKey = FEATURE_LABEL_KEYS[key];
    return translationKey ? t(translationKey) : key;
  };

  return (
    <Modal title={prediction.cron_job_name} onClose={onClose}>
      <div className="flex flex-wrap items-center gap-3 border-b border-border pb-4">
        <Badge status={prediction.label} />
        <span className="font-mono text-xs text-muted">{prediction.server_name}</span>
        <span className="font-mono text-xs text-muted">{modelLabel}</span>
      </div>

      {prediction.recommendation && (
        <div className="mt-4 rounded border border-amber/30 bg-amber/5 p-3">
          <p className="mb-1 font-body text-xs font-medium uppercase tracking-wide text-amber">
            {t('pages.predictionModal.recommendation')}
          </p>
          <p className="font-body text-sm text-ink">{prediction.recommendation}</p>
        </div>
      )}

      <div className="mt-4">
        <p className="mb-2 font-body text-xs font-medium uppercase tracking-wide text-muted">
          {t('pages.predictionModal.featuresAnalyzed')}
        </p>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(prediction.features).map(([key, value]) => (
            <div key={key} className="rounded border border-border bg-panel2 px-3 py-2">
              <p className="font-mono text-[10px] uppercase text-muted">{featureLabel(key)}</p>
              <p className="font-mono text-sm text-ink">{typeof value === 'number' ? value.toFixed(2) : String(value)}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between font-mono text-[11px] text-muted">
        <span>anomaly_score: {prediction.anomaly_score.toFixed(3)}</span>
        {prediction.confidence !== null && <span>confidence: {(prediction.confidence * 100).toFixed(0)}%</span>}
      </div>
    </Modal>
  );
}
