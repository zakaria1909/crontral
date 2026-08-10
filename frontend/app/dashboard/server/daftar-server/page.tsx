'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2, Copy, Check, Download } from 'lucide-react';
import { api } from '@/lib/api';
import { ServerItem, extractList } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import Badge from '@/components/dashboard/Badge';
import Modal from '@/components/dashboard/Modal';
import FormField from '@/components/auth/FormField';
import { SkeletonTableRows } from '@/components/ui/Skeleton';

export default function DaftarServerPage() {
  const { t, locale } = useLanguage();
  const [servers, setServers] = useState<ServerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [newServer, setNewServer] = useState({ name: '', host: '', ip_address: '', ssh_port: '22' });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [created, setCreated] = useState<{ id: string; name: string; key: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const loadServers = () => {
    setLoading(true);
    api
      .get('/servers/servers/')
      .then(({ data }) => setServers(extractList(data)))
      .catch(() => setError(t('common.backendError')))
      .finally(() => setLoading(false));
  };

  useEffect(loadServers, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setCreateError('');
    try {
      const { data } = await api.post('/servers/servers/', {
        ...newServer,
        ssh_port: Number(newServer.ssh_port),
      });
      setCreated({ id: data.id, name: data.name, key: data.agent_api_key });
      setNewServer({ name: '', host: '', ip_address: '', ssh_port: '22' });
      loadServers();
    } catch (err: any) {
      const data = err?.response?.data;
      const message = (typeof data === 'object' && Object.values(data || {})[0]) || t('pages.daftarServer.createError');
      setCreateError(Array.isArray(message) ? message[0] : String(message));
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t('pages.daftarServer.deleteConfirm'))) return;
    try {
      await api.delete(`/servers/servers/${id}/`);
      setServers((prev) => prev.filter((s) => s.id !== id));
    } catch {
      alert(t('pages.daftarServer.deleteError'));
    }
  };

  const handleDownloadAgent = async (id: string, name: string) => {
    setDownloadingId(id);
    try {
      const response = await api.get(`/servers/servers/${id}/download-agent/`, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/zip' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `crontral-agent-${name.replace(/\s+/g, '-')}.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      alert(t('pages.daftarServer.downloadError'));
    } finally {
      setDownloadingId(null);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setCreated(null);
    setCreateError('');
    setCopied(false);
  };

  const copyKey = () => {
    if (!created) return;
    navigator.clipboard.writeText(created.key);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">{t('pages.daftarServer.title')}</h1>
          <p className="mt-1 font-body text-sm text-muted">{t('pages.daftarServer.subtitle')}</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center justify-center gap-1.5 rounded bg-amber px-4 py-2 font-body text-sm font-semibold text-[#0B0F14] hover:opacity-90"
        >
          <Plus size={16} />
          {t('pages.daftarServer.addServer')}
        </button>
      </div>

      {error && (
        <p className="mt-6 rounded border border-danger/40 bg-danger/10 px-4 py-3 font-body text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-6 overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[680px] text-left">
          <thead className="bg-panel2">
            <tr>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('pages.daftarServer.name')}</th>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('pages.daftarServer.ip')}</th>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('common.status')}</th>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('pages.daftarServer.lastHeartbeat')}</th>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <SkeletonTableRows rows={3} cols={5} />
            ) : servers.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center font-mono text-xs text-muted">
                  {t('pages.daftarServer.empty')}
                </td>
              </tr>
            ) : (
              servers.map((server) => (
                <tr key={server.id} className="border-t border-border bg-panel">
                  <td className="px-4 py-3 font-body text-sm text-ink">{server.name}</td>
                  <td className="px-4 py-3 font-mono text-sm text-muted">{server.ip_address}</td>
                  <td className="px-4 py-3">
                    <Badge status={server.status} />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted">
                    {server.last_heartbeat
                      ? new Date(server.last_heartbeat).toLocaleString(locale === 'id' ? 'id-ID' : 'en-US')
                      : t('pages.daftarServer.never')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <button
                        onClick={() => handleDownloadAgent(server.id, server.name)}
                        disabled={downloadingId === server.id}
                        className="text-muted hover:text-teal disabled:opacity-50"
                        aria-label={`${t('pages.daftarServer.downloadAgent')} ${server.name}`}
                        title={t('pages.daftarServer.downloadAgent')}
                      >
                        <Download size={15} />
                      </button>
                      <button
                        onClick={() => handleDelete(server.id)}
                        className="text-muted hover:text-danger"
                        aria-label={`Delete ${server.name}`}
                        title={t('common.delete')}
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

      {showModal && (
        <Modal title={t('pages.daftarServer.modalTitle')} onClose={closeModal}>
          {created ? (
            <div>
              <p className="font-body text-sm text-ink">{t('pages.daftarServer.createdMessage')}</p>
              <div className="mt-4 flex items-center gap-2 rounded border border-border bg-panel2 px-3 py-2.5">
                <code className="flex-1 overflow-x-auto font-mono text-xs text-teal">{created.key}</code>
                <button onClick={copyKey} className="text-muted hover:text-ink" aria-label={t('common.copy')}>
                  {copied ? <Check size={15} className="text-teal" /> : <Copy size={15} />}
                </button>
              </div>

              <button
                onClick={() => handleDownloadAgent(created.id, created.name)}
                disabled={downloadingId === created.id}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded border border-teal/40 bg-teal/10 px-4 py-2.5 font-body text-sm font-medium text-teal hover:bg-teal/20 disabled:opacity-50"
              >
                <Download size={16} />
                {downloadingId === created.id ? t('pages.logsExport.preparing') : t('pages.daftarServer.downloadAgent')}
              </button>
              <p className="mt-2 font-mono text-[11px] text-muted">{t('pages.daftarServer.downloadHint')}</p>

              <button
                onClick={closeModal}
                className="mt-5 w-full rounded bg-teal px-4 py-2.5 font-body text-sm font-semibold text-[#0B0F14] hover:opacity-90"
              >
                {t('common.done')}
              </button>
            </div>
          ) : (
            <form onSubmit={handleCreate}>
              <FormField
                label={t('pages.daftarServer.name')}
                name="name"
                value={newServer.name}
                onChange={(v) => setNewServer((s) => ({ ...s, name: v }))}
                placeholder="prod-server-1"
              />
              <FormField
                label={t('pages.daftarServer.host')}
                name="host"
                value={newServer.host}
                onChange={(v) => setNewServer((s) => ({ ...s, host: v }))}
                placeholder="prod1.example.com"
              />
              <FormField
                label={t('pages.daftarServer.ipAddress')}
                name="ip_address"
                value={newServer.ip_address}
                onChange={(v) => setNewServer((s) => ({ ...s, ip_address: v }))}
                placeholder="192.168.1.10"
              />
              <FormField
                label={t('pages.daftarServer.sshPort')}
                name="ssh_port"
                value={newServer.ssh_port}
                onChange={(v) => setNewServer((s) => ({ ...s, ssh_port: v }))}
                placeholder="22"
              />

              {createError && <p className="mb-4 font-body text-sm text-danger">{createError}</p>}

              <button
                type="submit"
                disabled={creating}
                className="w-full rounded bg-amber px-4 py-2.5 font-body text-sm font-semibold text-[#0B0F14] hover:opacity-90 disabled:opacity-50"
              >
                {creating ? t('common.saving') : t('pages.daftarServer.saveServer')}
              </button>
            </form>
          )}
        </Modal>
      )}
    </div>
  );
}
