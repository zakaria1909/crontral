'use client';

import Modal from '@/components/dashboard/Modal';
import Badge from '@/components/dashboard/Badge';
import { JobExecutionItem } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface Props {
  execution: JobExecutionItem;
  onClose: () => void;
}

export default function ExecutionDetailModal({ execution, onClose }: Props) {
  const { t } = useLanguage();

  return (
    <Modal title={execution.cron_job_name} onClose={onClose}>
      <div className="flex flex-wrap items-center gap-3 border-b border-border pb-4">
        <Badge status={execution.status} />
        <span className="font-mono text-xs text-muted">{execution.server_name}</span>
        <span className="font-mono text-xs text-muted">exit_code: {execution.exit_code ?? '—'}</span>
        <span className="font-mono text-xs text-muted">
          {execution.duration_seconds !== null ? `${execution.duration_seconds.toFixed(1)}s` : '—'}
        </span>
      </div>

      <div className="mt-4 space-y-4 max-h-80 overflow-y-auto">
        <div>
          <p className="mb-1.5 font-body text-xs font-medium uppercase tracking-wide text-muted">stdout</p>
          <pre className="whitespace-pre-wrap break-words rounded border border-border bg-panel2 p-3 font-mono text-xs text-ink">
            {execution.stdout_log || t('common.empty')}
          </pre>
        </div>
        <div>
          <p className="mb-1.5 font-body text-xs font-medium uppercase tracking-wide text-muted">stderr</p>
          <pre className="whitespace-pre-wrap break-words rounded border border-danger/30 bg-panel2 p-3 font-mono text-xs text-danger">
            {execution.stderr_log || t('common.empty')}
          </pre>
        </div>
      </div>
    </Modal>
  );
}
