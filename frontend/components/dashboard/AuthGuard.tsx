'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, getAccessToken } from '@/lib/api';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { t } = useLanguage();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!getAccessToken()) {
      router.replace('/login');
      return;
    }

    api
      .get('/auth/me/')
      .then(({ data }) => {
        if (data.must_change_password) {
          router.replace('/change-password');
        } else {
          setChecked(true);
        }
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  if (!checked) {
    return (
      <div className="flex h-screen items-center justify-center bg-base">
        <span className="font-mono text-sm text-muted">{t('common.loading')}</span>
      </div>
    );
  }

  return <>{children}</>;
}
