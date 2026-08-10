'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, setAuthCookies } from '@/lib/api';
import { useGoogleAuth } from '@/lib/useGoogleAuth';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import FormField from '@/components/auth/FormField';
import GoogleButton from '@/components/auth/GoogleButton';

export default function LoginPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleCredential = async (idToken: string) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/google/', { id_token: idToken });
      setAuthCookies(data.access, data.refresh);
      router.push('/dashboard');
    } catch {
      setError(t('auth.googleLoginError'));
    } finally {
      setLoading(false);
    }
  };

  const { triggerGoogleLogin } = useGoogleAuth(handleGoogleCredential);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login/', { identifier, password });
      setAuthCookies(data.access, data.refresh);
      router.push(data.user.must_change_password ? '/change-password' : '/dashboard');
    } catch (err: any) {
      const detail = err?.response?.data?.non_field_errors?.[0] || err?.response?.data?.detail || t('auth.loginError');
      setError(detail);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h1 className="font-display text-xl font-semibold tracking-tight">{t('auth.loginTitle')}</h1>
      <p className="mt-1 font-body text-sm text-muted">{t('auth.loginSubtitle')}</p>

      <form onSubmit={handleSubmit} className="mt-6">
        <FormField
          label={t('auth.usernameOrEmail')}
          name="identifier"
          value={identifier}
          onChange={setIdentifier}
          placeholder="zaka or zaka@email.com"
        />
        <FormField
          label={t('common.password')}
          type="password"
          name="password"
          value={password}
          onChange={setPassword}
          placeholder="••••••••"
        />

        {error && <p className="mb-4 font-body text-sm text-danger">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded bg-teal px-4 py-2.5 font-body text-sm font-semibold text-[#0B0F14] transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {loading ? t('auth.loginLoading') : t('auth.loginButton')}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-border" />
        <span className="font-body text-xs text-muted">{t('common.or')}</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <GoogleButton onClick={triggerGoogleLogin} label={t('auth.loginWithGoogle')} />

      <p className="mt-6 text-center font-body text-sm text-muted">
        {t('auth.noAccount')}{' '}
        <Link href="/register" className="text-teal hover:underline">
          {t('auth.signUpLink')}
        </Link>
      </p>
    </>
  );
}
