'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Trash2, Pause, Play } from 'lucide-react';
import { api } from '@/lib/api';
import { CronJobItem, extractList } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import Badge from '@/components/dashboard/Badge';
import { SkeletonTableRows } from '@/components/ui/Skeleton';

export default function SemuaJobPage() {
  const { t } = useLanguage();
  const [jobs, setJobs] = useState<CronJobItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadJobs = () => {
    setLoading(true);
    api
      .get('/cron-jobs/jobs/')
      .then(({ data }) => setJobs(extractList(data)))
      .catch(() => setError(t('common.backendError')))
      .finally(() => setLoading(false));
  };

  useEffect(loadJobs, []); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleStatus = async (job: CronJobItem) => {
    const nextStatus = job.status === 'active' ? 'paused' : 'active';
    try {
      await api.patch(`/cron-jobs/jobs/${job.id}/`, { status: nextStatus });
      setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, status: nextStatus } : j)));
    } catch {
      alert(t('pages.semuaJob.toggleError'));
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t('pages.semuaJob.deleteConfirm'))) return;
    try {
      await api.delete(`/cron-jobs/jobs/${id}/`);
      setJobs((prev) => prev.filter((j) => j.id !== id));
    } catch {
      alert(t('pages.semuaJob.deleteError'));
    }
  };

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">{t('pages.semuaJob.title')}</h1>
          <p className="mt-1 font-body text-sm text-muted">{t('pages.semuaJob.subtitle')}</p>
        </div>
        <Link
          href="/dashboard/cron-jobs/tambah-job"
          className="flex items-center justify-center gap-1.5 rounded bg-amber px-4 py-2 font-body text-sm font-semibold text-[#0B0F14] hover:opacity-90"
        >
          <Plus size={16} />
          {t('pages.semuaJob.addJob')}
        </Link>
      </div>

      {error && (
        <p className="mt-6 rounded border border-danger/40 bg-danger/10 px-4 py-3 font-body text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-6 overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[720px] text-left">
          <thead className="bg-panel2">
            <tr>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('pages.semuaJob.name')}</th>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('common.server')}</th>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('pages.semuaJob.schedule')}</th>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('common.status')}</th>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <SkeletonTableRows rows={4} cols={5} />
            ) : jobs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center font-mono text-xs text-muted">
                  {t('pages.semuaJob.empty')}
                </td>
              </tr>
            ) : (
              jobs.map((job) => (
                <tr key={job.id} className="border-t border-border bg-panel">
                  <td className="px-4 py-3">
                    <div className="font-body text-sm text-ink">{job.name}</div>
                    {job.description && <div className="font-body text-xs text-muted">{job.description}</div>}
                  </td>
                  <td className="px-4 py-3 font-body text-sm text-muted">{job.server_name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-ink">{job.cron_expression}</td>
                  <td className="px-4 py-3">
                    <Badge status={job.status} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-3">
                      <button
                        onClick={() => toggleStatus(job)}
                        className="text-muted hover:text-ink"
                        aria-label={job.status === 'active' ? t('pages.semuaJob.pause') : t('pages.semuaJob.resume')}
                        title={job.status === 'active' ? t('pages.semuaJob.pause') : t('pages.semuaJob.resume')}
                      >
                        {job.status === 'active' ? <Pause size={15} /> : <Play size={15} />}
                      </button>
                      <button
                        onClick={() => handleDelete(job.id)}
                        className="text-muted hover:text-danger"
                        aria-label={`Delete ${job.name}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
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
