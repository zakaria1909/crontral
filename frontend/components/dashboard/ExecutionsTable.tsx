'use client';

import { useState } from 'react';
import { Eye } from 'lucide-react';
import { JobExecutionItem } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import Badge from '@/components/dashboard/Badge';
import ExecutionDetailModal from '@/components/dashboard/ExecutionDetailModal';
import { SkeletonTableRows } from '@/components/ui/Skeleton';

interface Props {
  executions: JobExecutionItem[];
  loading: boolean;
  emptyMessage: string;
}

export default function ExecutionsTable({ executions, loading, emptyMessage }: Props) {
  const { t, locale } = useLanguage();
  const [selected, setSelected] = useState<JobExecutionItem | null>(null);

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full min-w-[720px] text-left">
        <thead className="bg-panel2">
          <tr>
            <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('common.job')}</th>
            <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('common.server')}</th>
            <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('common.status')}</th>
            <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">Started</th>
            <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">Duration</th>
            <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted"></th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <SkeletonTableRows rows={4} cols={6} />
          ) : executions.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-4 py-8 text-center font-mono text-xs text-muted">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            executions.map((execution) => (
              <tr key={execution.id} className="border-t border-border bg-panel">
                <td className="px-4 py-3 font-body text-sm text-ink">{execution.cron_job_name}</td>
                <td className="px-4 py-3 font-body text-sm text-muted">{execution.server_name}</td>
                <td className="px-4 py-3">
                  <Badge status={execution.status} />
                </td>
                <td className="px-4 py-3 font-mono text-xs text-muted">
                  {new Date(execution.started_at).toLocaleString(locale === 'id' ? 'id-ID' : 'en-US')}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-muted">
                  {execution.duration_seconds !== null ? `${execution.duration_seconds.toFixed(1)}s` : '—'}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => setSelected(execution)}
                    className="text-muted hover:text-ink"
                    aria-label={`View log ${execution.cron_job_name}`}
                  >
                    <Eye size={15} />
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {selected && <ExecutionDetailModal execution={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
