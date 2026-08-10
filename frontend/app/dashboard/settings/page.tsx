'use client';

import { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';
import { api, setAuthCookies } from '@/lib/api';
import { OrganizationInfo } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useTheme } from '@/lib/theme/ThemeContext';
import { LOCALE_LABELS, Locale } from '@/lib/i18n/translations';
import FormField from '@/components/auth/FormField';

interface Me {
  username: string;
  email: string;
  role: 'admin' | 'operator';
  auth_provider: 'local' | 'google';
  organization_name: string;
}

export default function SettingsPage() {
  const { t, locale, setLocale } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const [me, setMe] = useState<Me | null>(null);
  const [org, setOrg] = useState<OrganizationInfo | null>(null);

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const [orgName, setOrgName] = useState('');
  const [orgError, setOrgError] = useState('');
  const [orgSuccess, setOrgSuccess] = useState('');
  const [savingOrg, setSavingOrg] = useState(false);

  useEffect(() => {
    api.get('/auth/me/').then(({ data }) => setMe(data));
    api.get('/auth/organization/').then(({ data }) => {
      setOrg(data);
      setOrgName(data.name);
    });
  }, []);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');
    setChangingPassword(true);
    try {
      const { data } = await api.post('/auth/change-password/', {
        old_password: oldPassword,
        new_password: newPassword,
        new_password_confirm: newPasswordConfirm,
      });
      setAuthCookies(data.access, data.refresh);
      setPasswordSuccess(t('pages.settings.passwordChanged'));
      setOldPassword('');
      setNewPassword('');
      setNewPasswordConfirm('');
    } catch (err: any) {
      const detail =
        err?.response?.data?.old_password?.[0] ||
        err?.response?.data?.new_password?.[0] ||
        err?.response?.data?.new_password_confirm?.[0] ||
        t('auth.changePasswordError');
      setPasswordError(detail);
    } finally {
      setChangingPassword(false);
    }
  };

  const handleSaveOrgName = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrgError('');
    setOrgSuccess('');
    setSavingOrg(true);
    try {
      const { data } = await api.patch('/auth/organization/', { name: orgName });
      setOrg((prev) => (prev ? { ...prev, name: data.name } : prev));
      setOrgSuccess(t('pages.settings.workspaceSaved'));
    } catch (err: any) {
      setOrgError(err?.response?.data?.name || err?.response?.data?.detail || t('pages.settings.workspaceSaveError'));
    } finally {
      setSavingOrg(false);
    }
  };

  if (!me) {
    return <p className="font-mono text-xs text-muted">{t('common.loading')}</p>;
  }

  return (
    <div className="max-w-lg">
      <h1 className="font-display text-2xl font-semibold tracking-tight">{t('pages.settings.title')}</h1>
      <p className="mt-1 font-body text-sm text-muted">{t('pages.settings.subtitle')}</p>

      {/* Appearance */}
      <section className="mt-6 rounded-lg border border-border bg-panel p-6">
        <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-muted">{t('pages.settings.appearance')}</h2>

        <div className="mt-4 flex items-center justify-between">
          <span className="font-body text-sm text-ink">{t('pages.settings.theme')}</span>
          <button
            onClick={toggleTheme}
            className="flex items-center gap-2 rounded border border-border px-3 py-1.5 font-body text-sm text-ink hover:border-teal/40"
          >
            {theme === 'dark' ? <Moon size={14} /> : <Sun size={14} />}
            {theme === 'dark' ? t('pages.settings.dark') : t('pages.settings.light')}
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <span className="font-body text-sm text-ink">{t('pages.settings.language')}</span>
          <select
            value={locale}
            onChange={(e) => setLocale(e.target.value as Locale)}
            className="rounded border border-border bg-panel2 px-3 py-1.5 font-body text-sm text-ink focus:border-teal"
          >
            {(Object.keys(LOCALE_LABELS) as Locale[]).map((key) => (
              <option key={key} value={key}>
                {LOCALE_LABELS[key]}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Profile */}
      <section className="mt-6 rounded-lg border border-border bg-panel p-6">
        <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-muted">{t('pages.settings.profile')}</h2>
        <dl className="mt-4 space-y-3">
          <div className="flex items-center justify-between">
            <dt className="font-body text-sm text-muted">{t('common.username')}</dt>
            <dd className="font-mono text-sm text-ink">{me.username}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="font-body text-sm text-muted">{t('common.email')}</dt>
            <dd className="font-mono text-sm text-ink">{me.email}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="font-body text-sm text-muted">{t('pages.settings.role')}</dt>
            <dd className="font-mono text-sm uppercase text-teal">{me.role}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="font-body text-sm text-muted">{t('pages.settings.loginVia')}</dt>
            <dd className="font-mono text-sm text-ink">{me.auth_provider === 'google' ? 'Google' : 'Email & Password'}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="font-body text-sm text-muted">{t('pages.settings.workspace')}</dt>
            <dd className="font-mono text-sm text-ink">{me.organization_name}</dd>
          </div>
        </dl>
      </section>

      {/* Change password */}
      <section className="mt-6 rounded-lg border border-border bg-panel p-6">
        <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-muted">{t('pages.settings.changePassword')}</h2>

        {me.auth_provider === 'google' ? (
          <p className="mt-3 font-body text-sm text-muted">{t('pages.settings.googleNoPassword')}</p>
        ) : (
          <form onSubmit={handleChangePassword} className="mt-4">
            <FormField
              label={t('pages.settings.currentPassword')}
              type="password"
              name="old_password"
              value={oldPassword}
              onChange={setOldPassword}
            />
            <FormField
              label={t('pages.settings.newPassword')}
              type="password"
              name="new_password"
              value={newPassword}
              onChange={setNewPassword}
            />
            <FormField
              label={t('pages.settings.newPasswordConfirm')}
              type="password"
              name="new_password_confirm"
              value={newPasswordConfirm}
              onChange={setNewPasswordConfirm}
            />

            {passwordError && <p className="mb-4 font-body text-sm text-danger">{passwordError}</p>}
            {passwordSuccess && <p className="mb-4 font-body text-sm text-teal">{passwordSuccess}</p>}

            <button
              type="submit"
              disabled={changingPassword}
              className="rounded bg-teal px-4 py-2.5 font-body text-sm font-semibold text-[#0B0F14] hover:opacity-90 disabled:opacity-50"
            >
              {changingPassword ? t('common.saving') : t('pages.settings.changePasswordButton')}
            </button>
          </form>
        )}
      </section>

      {/* Organization (admin only) */}
      {me.role === 'admin' && org && (
        <section className="mt-6 rounded-lg border border-border bg-panel p-6">
          <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-muted">{t('pages.settings.workspaceSettings')}</h2>
          <p className="mt-1 font-mono text-[11px] text-muted">{t('pages.settings.members', { n: org.member_count ?? 0 })}</p>

          <form onSubmit={handleSaveOrgName} className="mt-4">
            <FormField label={t('pages.settings.workspaceName')} name="org_name" value={orgName} onChange={setOrgName} />

            {orgError && <p className="mb-4 font-body text-sm text-danger">{orgError}</p>}
            {orgSuccess && <p className="mb-4 font-body text-sm text-teal">{orgSuccess}</p>}

            <button
              type="submit"
              disabled={savingOrg}
              className="rounded bg-amber px-4 py-2.5 font-body text-sm font-semibold text-[#0B0F14] hover:opacity-90 disabled:opacity-50"
            >
              {savingOrg ? t('common.saving') : t('common.save')}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
