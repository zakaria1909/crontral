import Link from 'next/link';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-12">
      <Link href="/" className="mb-8 font-display text-lg font-semibold tracking-tight">
        cron<span className="text-teal">tral</span>
      </Link>
      <div className="w-full max-w-sm rounded-lg border border-border bg-panel p-8">{children}</div>
    </main>
  );
}
