'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2, Copy, Check, ShieldCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { OperatorItem } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import Badge from '@/components/dashboard/Badge';
import Modal from '@/components/dashboard/Modal';
import FormField from '@/components/auth/FormField';
import { SkeletonTableRows } from '@/components/ui/Skeleton';

export default function OperatorPage() {
  const { t } = useLanguage();
  const [operators, setOperators] = useState<OperatorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ username: '', email: '' });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [result, setResult] = useState<{ username: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const loadOperators = () => {
    setLoading(true);
    api
      .get('/auth/operators/')
      .then(({ data }) => setOperators(data))
      .catch(() => setError(t('pages.operator.loadError')))
      .finally(() => setLoading(false));
  };

  useEffect(loadOperators, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setCreateError('');
    try {
      const { data } = await api.post('/auth/operators/', form);
      setResult({ username: data.user.username, password: data.temporary_password });
      setForm({ username: '', email: '' });
      loadOperators();
    } catch (err: any) {
      const data = err?.response?.data;
      const message = (typeof data === 'object' && Object.values(data || {})[0]) || t('pages.operator.createError');
      setCreateError(Array.isArray(message) ? message[0] : String(message));
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string, username: string) => {
    if (!confirm(t('pages.operator.deleteConfirm', { name: username }))) return;
    try {
      await api.delete(`/auth/operators/${id}/`);
      setOperators((prev) => prev.filter((o) => o.id !== id));
    } catch {
      alert(t('pages.operator.deleteError'));
    }
  };

  const handlePromote = async (id: string, username: string) => {
    if (!confirm(t('pages.operator.promoteConfirm', { name: username }))) return;
    try {
      await api.post(`/auth/operators/${id}/promote/`);
      setOperators((prev) => prev.filter((o) => o.id !== id));
      alert(t('pages.operator.promoteSuccess', { name: username }));
    } catch {
      alert(t('pages.operator.promoteError'));
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setResult(null);
    setCreateError('');
    setCopied(false);
  };

  const copyPassword = () => {
    if (!result) return;
    navigator.clipboard.writeText(result.password);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">{t('pages.operator.title')}</h1>
          <p className="mt-1 font-body text-sm text-muted">{t('pages.operator.subtitle')}</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center justify-center gap-1.5 rounded bg-amber px-4 py-2 font-body text-sm font-semibold text-[#0B0F14] hover:opacity-90"
        >
          <Plus size={16} />
          {t('pages.operator.addOperator')}
        </button>
      </div>

      {error && (
        <p className="mt-6 rounded border border-danger/40 bg-danger/10 px-4 py-3 font-body text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-6 overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[560px] text-left">
          <thead className="bg-panel2">
            <tr>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('common.username')}</th>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('common.email')}</th>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted">{t('common.status')}</th>
              <th className="px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-muted"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <SkeletonTableRows rows={2} cols={4} />
            ) : operators.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center font-mono text-xs text-muted">
                  {t('pages.operator.empty')}
                </td>
              </tr>
            ) : (
              operators.map((op) => (
                <tr key={op.id} className="border-t border-border bg-panel">
                  <td className="px-4 py-3 font-body text-sm text-ink">{op.username}</td>
                  <td className="px-4 py-3 font-body text-sm text-muted">{op.email}</td>
                  <td className="px-4 py-3">
                    {op.must_change_password ? <Badge status="warning" /> : <Badge status="active" />}
                    <span className="ml-2 font-mono text-[11px] text-muted">
                      {op.must_change_password ? t('pages.operator.pendingPasswordChange') : t('pages.operator.active')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <button
                        onClick={() => handlePromote(op.id, op.username)}
                        className="text-muted hover:text-teal"
                        aria-label={`${t('pages.operator.makeAdmin')} ${op.username}`}
                        title={t('pages.operator.makeAdmin')}
                      >
                        <ShieldCheck size={15} />
                      </button>
                      <button
                        onClick={() => handleDelete(op.id, op.username)}
                        className="text-muted hover:text-danger"
                        aria-label={`Delete ${op.username}`}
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
        <Modal title={t('pages.operator.modalTitle')} onClose={closeModal}>
          {result ? (
            <div>
              <p className="font-body text-sm text-ink">
                {t('pages.operator.createdMessage', { username: result.username })}
              </p>
              <div className="mt-4 flex items-center gap-2 rounded border border-border bg-panel2 px-3 py-2.5">
                <code className="flex-1 overflow-x-auto font-mono text-xs text-teal">{result.password}</code>
                <button onClick={copyPassword} className="text-muted hover:text-ink" aria-label={t('common.copy')}>
                  {copied ? <Check size={15} className="text-teal" /> : <Copy size={15} />}
                </button>
              </div>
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
                label={t('common.username')}
                name="username"
                value={form.username}
                onChange={(v) => setForm((f) => ({ ...f, username: v }))}
                placeholder="operator1"
              />
              <FormField
                label={t('common.email')}
                type="email"
                name="email"
                value={form.email}
                onChange={(v) => setForm((f) => ({ ...f, email: v }))}
                placeholder="operator1@email.com"
              />

              {createError && <p className="mb-4 font-body text-sm text-danger">{createError}</p>}

              <button
                type="submit"
                disabled={creating}
                className="w-full rounded bg-amber px-4 py-2.5 font-body text-sm font-semibold text-[#0B0F14] hover:opacity-90 disabled:opacity-50"
              >
                {creating ? t('common.saving') : t('pages.operator.addOperator')}
              </button>
            </form>
          )}
        </Modal>
      )}
    </div>
  );
}
