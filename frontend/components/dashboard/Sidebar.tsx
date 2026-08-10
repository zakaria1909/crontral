'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Server,
  Clock,
  FileText,
  BrainCircuit,
  Users,
  Settings,
  X,
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface NavItem {
  labelKey: string;
  href: string;
}

interface NavGroup {
  labelKey: string;
  icon: React.ElementType;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    labelKey: 'nav.server',
    icon: Server,
    items: [
      { labelKey: 'nav.daftarServer', href: '/dashboard/server/daftar-server' },
      { labelKey: 'nav.monitoring', href: '/dashboard/server/monitoring' },
      { labelKey: 'nav.resource', href: '/dashboard/server/resource' },
    ],
  },
  {
    labelKey: 'nav.cronJobs',
    icon: Clock,
    items: [
      { labelKey: 'nav.semuaJob', href: '/dashboard/cron-jobs/semua-job' },
      { labelKey: 'nav.tambahJob', href: '/dashboard/cron-jobs/tambah-job' },
      { labelKey: 'nav.scheduler', href: '/dashboard/cron-jobs/scheduler' },
      { labelKey: 'nav.history', href: '/dashboard/cron-jobs/history' },
    ],
  },
  {
    labelKey: 'nav.logs',
    icon: FileText,
    items: [
      { labelKey: 'nav.success', href: '/dashboard/logs/success' },
      { labelKey: 'nav.failed', href: '/dashboard/logs/failed' },
      { labelKey: 'nav.export', href: '/dashboard/logs/export' },
    ],
  },
  {
    labelKey: 'nav.aiDetection',
    icon: BrainCircuit,
    items: [
      { labelKey: 'nav.predictions', href: '/dashboard/ai-detection/predictions' },
      { labelKey: 'nav.anomalyDetection', href: '/dashboard/ai-detection/anomaly-detection' },
      { labelKey: 'nav.recommendations', href: '/dashboard/ai-detection/recommendations' },
      { labelKey: 'nav.modelPerformance', href: '/dashboard/ai-detection/model-performance' },
    ],
  },
  {
    labelKey: 'nav.users',
    icon: Users,
    items: [
      { labelKey: 'nav.admin', href: '/dashboard/users/admin' },
      { labelKey: 'nav.operator', href: '/dashboard/users/operator' },
      { labelKey: 'nav.roles', href: '/dashboard/users/roles' },
    ],
  },
];

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: Props) {
  const pathname = usePathname();
  const { t } = useLanguage();

  return (
    <>
      {isOpen && <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={onClose} aria-hidden="true" />}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-64 flex-shrink-0 flex-col border-r border-border bg-panel transition-transform duration-200 md:static md:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-6 py-6">
          <Link href="/dashboard" className="font-display text-lg font-semibold tracking-tight" onClick={onClose}>
            cron<span className="text-teal">tral</span>
          </Link>
          <button onClick={onClose} className="text-muted hover:text-ink md:hidden" aria-label={t('common.close')}>
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          <Link
            href="/dashboard"
            onClick={onClose}
            className={`mb-4 flex items-center gap-2.5 rounded px-3 py-2 font-body text-sm ${
              pathname === '/dashboard' ? 'bg-panel2 text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            <LayoutDashboard size={16} />
            {t('nav.dashboard')}
          </Link>

          {NAV_GROUPS.map((group) => {
            const GroupIcon = group.icon;
            return (
              <div key={group.labelKey} className="mb-5">
                <div className="mb-1.5 flex items-center gap-2.5 px-3 font-body text-xs font-medium uppercase tracking-wide text-muted">
                  <GroupIcon size={13} />
                  {t(group.labelKey)}
                </div>
                <div className="flex flex-col gap-0.5">
                  {group.items.map((item) => {
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onClose}
                        className={`rounded px-3 py-1.5 pl-9 font-body text-sm transition-colors ${
                          active ? 'bg-panel2 text-teal' : 'text-muted hover:text-ink'
                        }`}
                      >
                        {t(item.labelKey)}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="border-t border-border px-3 py-3">
          <Link
            href="/dashboard/settings"
            onClick={onClose}
            className={`flex items-center gap-2.5 rounded px-3 py-2 font-body text-sm ${
              pathname === '/dashboard/settings' ? 'bg-panel2 text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            <Settings size={16} />
            {t('nav.settings')}
          </Link>
        </div>
      </aside>
    </>
  );
}
