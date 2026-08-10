'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, setAuthCookies } from '@/lib/api';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import FormField from '@/components/auth/FormField';

function VerifyEmailForm() {
  const router = useRouter();
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const emailFromQuery = searchParams.get('email') || '';

  const [email, setEmail] = useState(emailFromQuery);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/verify-email/', { email, code });
      setAuthCookies(data.access, data.refresh);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err?.response?.data?.code?.[0] || err?.response?.data?.email?.[0] || t('auth.verifyError'));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setInfo('');
    setResending(true);
    try {
      await api.post('/auth/resend-code/', { email });
      setInfo(t('auth.resendSuccess'));
    } catch {
      setError(t('auth.resendError'));
    } finally {
      setResending(false);
    }
  };

  return (
    <>
      <h1 className="font-display text-xl font-semibold tracking-tight">{t('auth.verifyTitle')}</h1>
      <p className="mt-1 font-body text-sm text-muted">{t('auth.verifySubtitle')}</p>

      <form onSubmit={handleSubmit} className="mt-6">
        <FormField label={t('common.email')} type="email" name="email" value={email} onChange={setEmail} />
        <FormField label={t('auth.verificationCode')} name="code" value={code} onChange={setCode} placeholder="123456" />

        {error && <p className="mb-4 font-body text-sm text-danger">{error}</p>}
        {info && <p className="mb-4 font-body text-sm text-teal">{info}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded bg-teal px-4 py-2.5 font-body text-sm font-semibold text-[#0B0F14] transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {loading ? t('auth.verifyLoading') : t('auth.verifyButton')}
        </button>
      </form>

      <button
        type="button"
        onClick={handleResend}
        disabled={resending || !email}
        className="mt-4 w-full text-center font-body text-sm text-muted hover:text-ink disabled:opacity-50"
      >
        {resending ? t('auth.resending') : t('auth.resendCode')}
      </button>
    </>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailForm />
    </Suspense>
  );
}
