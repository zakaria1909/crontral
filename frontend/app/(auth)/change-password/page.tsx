'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, setAuthCookies } from '@/lib/api';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import FormField from '@/components/auth/FormField';

export default function ChangePasswordPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/change-password/', {
        old_password: oldPassword,
        new_password: newPassword,
        new_password_confirm: newPasswordConfirm,
      });
      setAuthCookies(data.access, data.refresh);
      router.push('/dashboard');
    } catch (err: any) {
      const detail =
        err?.response?.data?.old_password?.[0] ||
        err?.response?.data?.new_password?.[0] ||
        err?.response?.data?.new_password_confirm?.[0] ||
        t('auth.changePasswordError');
      setError(detail);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h1 className="font-display text-xl font-semibold tracking-tight">{t('auth.changePasswordTitle')}</h1>
      <p className="mt-1 font-body text-sm text-muted">{t('auth.changePasswordSubtitle')}</p>

      <form onSubmit={handleSubmit} className="mt-6">
        <FormField
          label={t('auth.currentPassword')}
          type="password"
          name="old_password"
          value={oldPassword}
          onChange={setOldPassword}
        />
        <FormField
          label={t('auth.newPassword')}
          type="password"
          name="new_password"
          value={newPassword}
          onChange={setNewPassword}
        />
        <FormField
          label={t('auth.newPasswordConfirm')}
          type="password"
          name="new_password_confirm"
          value={newPasswordConfirm}
          onChange={setNewPasswordConfirm}
        />

        {error && <p className="mb-4 font-body text-sm text-danger">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded bg-teal px-4 py-2.5 font-body text-sm font-semibold text-[#0B0F14] transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {loading ? t('common.saving') : t('auth.changePasswordButton')}
        </button>
      </form>
    </>
  );
}
