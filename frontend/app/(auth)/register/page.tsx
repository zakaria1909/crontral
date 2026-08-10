'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, setAuthCookies } from '@/lib/api';
import { useGoogleAuth } from '@/lib/useGoogleAuth';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import FormField from '@/components/auth/FormField';
import GoogleButton from '@/components/auth/GoogleButton';

interface FieldErrors {
  username?: string[];
  email?: string[];
  password?: string[];
  password_confirm?: string[];
}

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleCredential = async (idToken: string) => {
    setLoading(true);
    setFormError('');
    try {
      const { data } = await api.post('/auth/google/', { id_token: idToken });
      setAuthCookies(data.access, data.refresh);
      router.push('/dashboard');
    } catch {
      setFormError(t('auth.googleRegisterError'));
    } finally {
      setLoading(false);
    }
  };

  const { triggerGoogleLogin } = useGoogleAuth(handleGoogleCredential);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFieldErrors({});
    setLoading(true);
    try {
      await api.post('/auth/register/', {
        username,
        email,
        password,
        password_confirm: passwordConfirm,
        organization_name: organizationName || undefined,
      });
      router.push(`/verify-email?email=${encodeURIComponent(email)}`);
    } catch (err: any) {
      const data = err?.response?.data;
      if (data && typeof data === 'object') {
        setFieldErrors(data);
      } else {
        setFormError(t('auth.registerError'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h1 className="font-display text-xl font-semibold tracking-tight">{t('auth.registerTitle')}</h1>
      <p className="mt-1 font-body text-sm text-muted">{t('auth.registerSubtitle')}</p>

      <form onSubmit={handleSubmit} className="mt-6">
        <FormField
          label={t('auth.workspaceName')}
          name="organization_name"
          value={organizationName}
          onChange={setOrganizationName}
          placeholder={t('auth.workspaceNamePlaceholder')}
          required={false}
        />
        <FormField
          label={t('common.username')}
          name="username"
          value={username}
          onChange={setUsername}
          placeholder="zaka"
          error={fieldErrors.username?.[0]}
        />
        <FormField
          label={t('common.email')}
          type="email"
          name="email"
          value={email}
          onChange={setEmail}
          placeholder="zaka@email.com"
          error={fieldErrors.email?.[0]}
        />
        <FormField
          label={t('common.password')}
          type="password"
          name="password"
          value={password}
          onChange={setPassword}
          placeholder="Min. 8 characters"
          error={fieldErrors.password?.[0]}
        />
        <FormField
          label={t('auth.passwordConfirm')}
          type="password"
          name="password_confirm"
          value={passwordConfirm}
          onChange={setPasswordConfirm}
          error={fieldErrors.password_confirm?.[0]}
        />

        {formError && <p className="mb-4 font-body text-sm text-danger">{formError}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded bg-teal px-4 py-2.5 font-body text-sm font-semibold text-[#0B0F14] transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {loading ? t('auth.registerLoading') : t('auth.registerButton')}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-border" />
        <span className="font-body text-xs text-muted">{t('common.or')}</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <GoogleButton onClick={triggerGoogleLogin} label={t('auth.registerWithGoogle')} />

      <p className="mt-6 text-center font-body text-sm text-muted">
        {t('auth.haveAccount')}{' '}
        <Link href="/login" className="text-teal hover:underline">
          {t('auth.loginLink')}
        </Link>
      </p>
    </>
  );
}
