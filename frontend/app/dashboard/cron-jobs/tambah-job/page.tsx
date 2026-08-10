'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { ServerItem, extractList } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import FormField from '@/components/auth/FormField';

export default function TambahJobPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [servers, setServers] = useState<ServerItem[]>([]);
  const [loadingServers, setLoadingServers] = useState(true);

  const [form, setForm] = useState({
    name: '',
    description: '',
    server: '',
    command: '',
    cron_expression: '*/5 * * * *',
    timeout_seconds: '300',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get('/servers/servers/')
      .then(({ data }) => setServers(extractList(data)))
      .catch(() => setError(t('common.backendError')))
      .finally(() => setLoadingServers(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.post('/cron-jobs/jobs/', {
        ...form,
        timeout_seconds: Number(form.timeout_seconds),
      });
      router.push('/dashboard/cron-jobs/semua-job');
    } catch (err: any) {
      const data = err?.response?.data;
      const message = (typeof data === 'object' && Object.values(data || {})[0]) || t('pages.tambahJob.saveError');
      setError(Array.isArray(message) ? message[0] : String(message));
    } finally {
      setSaving(false);
    }
  };

  if (!loadingServers && servers.length === 0) {
    return (
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">{t('pages.tambahJob.title')}</h1>
        <div className="mt-6 rounded-lg border border-dashed border-border bg-panel p-8 text-center">
          <p className="font-body text-sm text-muted">{t('pages.tambahJob.noServers')}</p>
          <Link
            href="/dashboard/server/daftar-server"
            className="mt-4 inline-block rounded bg-amber px-4 py-2 font-body text-sm font-semibold text-[#0B0F14] hover:opacity-90"
          >
            {t('pages.tambahJob.goToServers')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight">{t('pages.tambahJob.title')}</h1>
      <p className="mt-1 font-body text-sm text-muted">{t('pages.tambahJob.subtitle')}</p>

      <form onSubmit={handleSubmit} className="mt-6 max-w-lg">
        <FormField label={t('pages.tambahJob.jobName')} name="name" value={form.name} onChange={set('name')} placeholder="backup_database" />

        <div className="mb-4">
          <label htmlFor="description" className="mb-1.5 block font-body text-xs font-medium text-muted">
            {t('pages.tambahJob.description')}
          </label>
          <textarea
            id="description"
            value={form.description}
            onChange={(e) => set('description')(e.target.value)}
            rows={2}
            placeholder="Daily database backup to S3"
            className="w-full rounded border border-border bg-panel2 px-3 py-2.5 font-body text-sm text-ink placeholder:text-muted/60 focus:border-teal"
          />
        </div>

        <div className="mb-4">
          <label htmlFor="server" className="mb-1.5 block font-body text-xs font-medium text-muted">
            {t('common.server')}
          </label>
          <select
            id="server"
            required
            value={form.server}
            onChange={(e) => set('server')(e.target.value)}
            className="w-full rounded border border-border bg-panel2 px-3 py-2.5 font-body text-sm text-ink focus:border-teal"
          >
            <option value="">{t('pages.tambahJob.selectServer')}</option>
            {servers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.ip_address})
              </option>
            ))}
          </select>
        </div>

        <div className="mb-4">
          <label htmlFor="command" className="mb-1.5 block font-body text-xs font-medium text-muted">
            {t('pages.tambahJob.command')}
          </label>
          <textarea
            id="command"
            required
            value={form.command}
            onChange={(e) => set('command')(e.target.value)}
            rows={3}
            placeholder="/usr/local/bin/backup.sh"
            className="w-full rounded border border-border bg-panel2 px-3 py-2.5 font-mono text-sm text-ink placeholder:text-muted/60 focus:border-teal"
          />
        </div>

        <FormField
          label={t('pages.tambahJob.cronExpression')}
          name="cron_expression"
          value={form.cron_expression}
          onChange={set('cron_expression')}
          placeholder="*/5 * * * *"
        />
        <p className="-mt-3 mb-4 font-mono text-[11px] text-muted">{t('pages.tambahJob.cronFormat')}</p>

        <FormField
          label={t('pages.tambahJob.timeout')}
          name="timeout_seconds"
          value={form.timeout_seconds}
          onChange={set('timeout_seconds')}
        />

        {error && <p className="mb-4 font-body text-sm text-danger">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="rounded bg-amber px-5 py-2.5 font-body text-sm font-semibold text-[#0B0F14] hover:opacity-90 disabled:opacity-50"
        >
          {saving ? t('common.saving') : t('pages.tambahJob.saveJob')}
        </button>
      </form>
    </div>
  );
}
