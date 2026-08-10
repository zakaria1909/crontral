'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { api } from '@/lib/api';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface ExportHistoryItem {
  id: string;
  format: string;
  filters: Record<string, string>;
  requested_by_username: string;
  created_at: string;
}

const FORMATS = [
  { value: 'csv', label: 'CSV', mime: 'text/csv' },
  { value: 'json', label: 'JSON', mime: 'application/json' },
  { value: 'pdf', label: 'PDF', mime: 'application/pdf' },
] as const;

export default function ExportLogsPage() {
  const { t, locale } = useLanguage();
  const [format, setFormat] = useState<'csv' | 'json' | 'pdf'>('csv');
  const [status, setStatus] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<ExportHistoryItem[]>([]);

  const loadHistory = () => {
    api
      .get('/logs/export-history/')
      .then(({ data }) => setHistory(data))
      .catch(() => {});
  };

  useEffect(loadHistory, []);

  const handleExport = async () => {
    setError('');
    setDownloading(true);
    try {
      const params: Record<string, string> = { export_format: format };
      if (status) params.status = status;
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;

      const response = await api.get('/logs/export/', { params, responseType: 'blob' });

      const mime = FORMATS.find((f) => f.value === format)?.mime || 'application/octet-stream';
      const blob = new Blob([response.data], { type: mime });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `crontral_logs.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      loadHistory();
    } catch {
      setError(t('pages.logsExport.exportError'));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight">{t('pages.logsExport.title')}</h1>
      <p className="mt-1 font-body text-sm text-muted">{t('pages.logsExport.subtitle')}</p>

      <div className="mt-6 max-w-lg rounded-lg border border-border bg-panel p-6">
        <div className="mb-4">
          <label className="mb-1.5 block font-body text-xs font-medium text-muted">{t('pages.logsExport.format')}</label>
          <div className="flex gap-2">
            {FORMATS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setFormat(f.value)}
                className={`rounded border px-4 py-2 font-mono text-sm ${
                  format === f.value
                    ? 'border-teal/50 bg-teal/10 text-teal'
                    : 'border-border bg-panel2 text-muted hover:text-ink'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-4">
          <label htmlFor="status" className="mb-1.5 block font-body text-xs font-medium text-muted">
            {t('pages.logsExport.status')}
          </label>
          <select
            id="status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full rounded border border-border bg-panel2 px-3 py-2.5 font-body text-sm text-ink focus:border-teal"
          >
            <option value="">{t('pages.logsExport.allStatuses')}</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
            <option value="running">Running</option>
          </select>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="date_from" className="mb-1.5 block font-body text-xs font-medium text-muted">
              {t('pages.logsExport.dateFrom')}
            </label>
            <input
              id="date_from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded border border-border bg-panel2 px-3 py-2.5 font-body text-sm text-ink focus:border-teal"
            />
          </div>
          <div>
            <label htmlFor="date_to" className="mb-1.5 block font-body text-xs font-medium text-muted">
              {t('pages.logsExport.dateTo')}
            </label>
            <input
              id="date_to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded border border-border bg-panel2 px-3 py-2.5 font-body text-sm text-ink focus:border-teal"
            />
          </div>
        </div>

        {error && <p className="mb-4 font-body text-sm text-danger">{error}</p>}

        <button
          onClick={handleExport}
          disabled={downloading}
          className="flex w-full items-center justify-center gap-2 rounded bg-amber px-4 py-2.5 font-body text-sm font-semibold text-[#0B0F14] hover:opacity-90 disabled:opacity-50"
        >
          <Download size={16} />
          {downloading ? t('pages.logsExport.preparing') : t('pages.logsExport.download')}
        </button>
        <p className="mt-2 font-mono text-[11px] text-muted">{t('pages.logsExport.maxRows')}</p>
      </div>

      {history.length > 0 && (
        <div className="mt-8">
          <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-muted">{t('pages.logsExport.history')}</h2>
          <div className="mt-3 overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[420px] text-left">
              <thead className="bg-panel2">
                <tr>
                  <th className="px-4 py-2.5 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('pages.logsExport.format')}</th>
                  <th className="px-4 py-2.5 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('pages.logsExport.requestedBy')}</th>
                  <th className="px-4 py-2.5 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('pages.logsExport.time')}</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id} className="border-t border-border bg-panel">
                    <td className="px-4 py-2.5 font-mono text-xs uppercase text-ink">{h.format}</td>
                    <td className="px-4 py-2.5 font-body text-sm text-muted">{h.requested_by_username}</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-muted">
                      {new Date(h.created_at).toLocaleString(locale === 'id' ? 'id-ID' : 'en-US')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
