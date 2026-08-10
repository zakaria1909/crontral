'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, Menu } from 'lucide-react';
import { api, clearAuthCookies } from '@/lib/api';
import Cookies from 'js-cookie';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import ThemeToggle from '@/components/ui/ThemeToggle';
import LanguageToggle from '@/components/ui/LanguageToggle';

interface Me {
  username: string;
  role: 'admin' | 'operator';
}

interface Props {
  onMenuClick: () => void;
}

export default function Topbar({ onMenuClick }: Props) {
  const router = useRouter();
  const { t } = useLanguage();
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    api
      .get('/auth/me/')
      .then(({ data }) => setMe(data))
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    try {
      const refresh = Cookies.get('refresh_token');
      if (refresh) {
        await api.post('/auth/logout/', { refresh });
      }
    } catch {
      // tetap lanjut logout di sisi frontend walau request gagal
    } finally {
      clearAuthCookies();
      router.push('/login');
    }
  };

  return (
    <header className="flex h-16 items-center justify-between border-b border-border bg-base px-4 sm:px-8">
      <div className="flex items-center gap-3">
        <button onClick={onMenuClick} className="text-muted hover:text-ink md:hidden" aria-label="Menu">
          <Menu size={20} />
        </button>
        <span className="hidden font-body text-sm text-muted sm:inline">
          {me ? `${t('dashboard.halo')}, ${me.username}` : ''}
        </span>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        <LanguageToggle />
        <ThemeToggle />
        {me && (
          <span className="hidden rounded-full border border-border bg-panel px-3 py-1 font-mono text-xs uppercase text-muted sm:inline">
            {me.role}
          </span>
        )}
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 rounded px-2 py-1.5 font-body text-sm text-muted transition-colors hover:text-danger sm:px-3"
        >
          <LogOut size={15} />
          <span className="hidden sm:inline">{t('nav.logout')}</span>
        </button>
      </div>
    </header>
  );
}
