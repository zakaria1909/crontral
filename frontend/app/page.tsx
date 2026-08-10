'use client';

import Link from 'next/link';
import { Wrench, Activity, BrainCircuit, ShieldCheck, Zap, Sparkles } from 'lucide-react';
import CronTicker from '@/components/landing/CronTicker';
import FAQAccordion from '@/components/landing/FAQAccordion';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import ThemeToggle from '@/components/ui/ThemeToggle';
import LanguageToggle from '@/components/ui/LanguageToggle';

export default function LandingPage() {
  const { t, tArray } = useLanguage();

  const domains = [
    { label: t('landing.domainJobTitle'), accent: 'amber', desc: t('landing.domainJobDesc'), icon: Wrench },
    { label: t('landing.domainMonitoringTitle'), accent: 'neutral', desc: t('landing.domainMonitoringDesc'), icon: Activity },
    { label: t('landing.domainAiTitle'), accent: 'teal', desc: t('landing.domainAiDesc'), icon: BrainCircuit },
  ] as const;

  const flowSteps = tArray('landing.flowSteps');

  const trustBadges = [
    { icon: ShieldCheck, label: t('landing.trustBadge1') },
    { icon: Zap, label: t('landing.trustBadge2') },
    { icon: Sparkles, label: t('landing.trustBadge3') },
  ];

  const steps = [
    { title: t('landing.step1Title'), desc: t('landing.step1Desc') },
    { title: t('landing.step2Title'), desc: t('landing.step2Desc') },
    { title: t('landing.step3Title'), desc: t('landing.step3Desc'), code: t('landing.step3Code'), note: t('landing.step3Note') },
    { title: t('landing.step4Title'), desc: t('landing.step4Desc') },
    { title: t('landing.step5Title'), desc: t('landing.step5Desc') },
  ];

  const faqItems = [1, 2, 3, 4, 5].map((n) => ({
    question: t(`landing.faq${n}Q`),
    answer: t(`landing.faq${n}A`),
  }));

  return (
    <main className="min-h-screen">
      {/* NAV */}
      <nav className="sticky top-0 z-30 border-b border-border/60 bg-base/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <span className="font-display text-lg font-semibold tracking-tight">
            cron<span className="text-teal">tral</span>
          </span>
          <div className="flex items-center gap-3 sm:gap-6">
            <a href="#fitur" className="hidden font-body text-sm text-muted hover:text-ink lg:inline">
              {t('landing.featuresNav')}
            </a>
            <a href="#cara-pakai" className="hidden font-body text-sm text-muted hover:text-ink lg:inline">
              {t('landing.stepsNav')}
            </a>
            <a href="#faq" className="hidden font-body text-sm text-muted hover:text-ink lg:inline">
              {t('landing.faqNav')}
            </a>
            <LanguageToggle />
            <ThemeToggle />
            <Link href="/login" className="hidden font-body text-sm text-muted hover:text-ink sm:inline">
              {t('landing.login')}
            </Link>
            <Link
              href="/register"
              className="rounded border border-teal/40 bg-teal/10 px-3 py-2 font-body text-sm font-medium text-teal transition-colors hover:bg-teal/20 sm:px-4"
            >
              {t('landing.signup')}
            </Link>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[48rem] -translate-x-1/2 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #F5A623 0%, transparent 70%)' }}
          aria-hidden="true"
        />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 py-12 sm:px-6 md:grid-cols-2 md:items-center md:py-24">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-amber">{t('landing.tagline')}</span>
            <h1 className="mt-4 font-display text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl md:text-5xl">
              {t('landing.heroTitle')}
            </h1>
            <p className="mt-5 max-w-md font-body text-base leading-relaxed text-muted">{t('landing.heroSubtitle')}</p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/register"
                className="rounded bg-amber px-5 py-3 font-body text-sm font-semibold text-[#0B0F14] transition-opacity hover:opacity-90"
              >
                {t('landing.getStarted')}
              </Link>
              <a href="#cara-pakai" className="font-body text-sm text-muted hover:text-ink">
                {t('landing.seeHowItWorks')}
              </a>
            </div>

            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3">
              {trustBadges.map((badge) => (
                <div key={badge.label} className="flex items-center gap-1.5">
                  <badge.icon size={14} className="text-teal" />
                  <span className="font-mono text-[11px] text-muted">{badge.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-center md:justify-end">
            <CronTicker />
          </div>
        </div>
      </section>

      {/* DOMAINS */}
      <section id="fitur" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="font-display text-2xl font-semibold tracking-tight">{t('landing.featuresTitle')}</h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 md:grid-cols-3">
          {domains.map((d) => (
            <div key={d.label} className="rounded-lg border border-border bg-panel p-6 transition-colors hover:border-teal/30">
              <div
                className={`mb-4 flex h-10 w-10 items-center justify-center rounded-lg ${
                  d.accent === 'amber' ? 'bg-amber/10 text-amber' : d.accent === 'teal' ? 'bg-teal/10 text-teal' : 'bg-muted/10 text-muted'
                }`}
              >
                <d.icon size={18} />
              </div>
              <h3 className="font-display text-lg font-medium">{d.label}</h3>
              <p className="mt-2 font-body text-sm leading-relaxed text-muted">{d.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* GETTING STARTED — CARA PAKAI */}
      <section id="cara-pakai" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="font-display text-2xl font-semibold tracking-tight">{t('landing.stepsTitle')}</h2>
        <p className="mt-2 max-w-lg font-body text-sm text-muted">{t('landing.stepsSubtitle')}</p>

        <div className="mt-10 space-y-8">
          {steps.map((step, i) => (
            <div key={step.title} className="flex gap-5">
              <div className="flex flex-col items-center">
                <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-amber/40 bg-amber/10 font-mono text-sm font-medium text-amber">
                  {i + 1}
                </div>
                {i < steps.length - 1 && <div className="mt-2 w-px flex-1 bg-border" />}
              </div>
              <div className="flex-1 pb-2">
                <h3 className="font-display text-base font-medium text-ink">{step.title}</h3>
                <p className="mt-1.5 max-w-xl font-body text-sm leading-relaxed text-muted">{step.desc}</p>
                {step.code && (
                  <>
                    <pre className="mt-4 max-w-xl overflow-x-auto rounded-lg border border-border bg-panel2 p-4 font-mono text-xs leading-relaxed text-ink">
                      {step.code.split('\n').map((line, li) => (
                        <div key={li} className={line.trim().startsWith('#') ? 'text-muted' : ''}>
                          {line}
                        </div>
                      ))}
                    </pre>
                    {step.note && (
                      <p className="mt-2 max-w-xl font-mono text-[11px] text-muted">{step.note}</p>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FLOW / ARCHITECTURE */}
      <section id="alur" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="font-display text-2xl font-semibold tracking-tight">{t('landing.flowTitle')}</h2>
        <p className="mt-2 max-w-lg font-body text-sm text-muted">{t('landing.flowSubtitle')}</p>
        <div className="mt-8 flex flex-wrap items-center gap-y-4 overflow-x-auto rounded-lg border border-border bg-panel p-6">
          {flowSteps.map((step, i) => (
            <div key={step} className="flex items-center">
              <span className="whitespace-nowrap rounded-sm border border-border bg-panel2 px-3 py-1.5 font-mono text-xs text-ink">
                {step}
              </span>
              {i < flowSteps.length - 1 && <span className="mx-3 font-mono text-muted">→</span>}
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="font-display text-2xl font-semibold tracking-tight">{t('landing.faqTitle')}</h2>
        <div className="mt-8 max-w-3xl">
          <FAQAccordion items={faqItems} />
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="rounded-lg border border-teal/20 bg-teal/5 px-6 py-12 text-center sm:px-12">
          <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{t('landing.heroTitle')}</h2>
          <div className="mt-6">
            <Link
              href="/register"
              className="inline-block rounded bg-amber px-6 py-3 font-body text-sm font-semibold text-[#0B0F14] transition-opacity hover:opacity-90"
            >
              {t('landing.getStarted')}
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 border-t border-border pt-10 sm:grid-cols-3">
          <div>
            <span className="font-display text-base font-semibold tracking-tight">
              cron<span className="text-teal">tral</span>
            </span>
            <p className="mt-2 max-w-xs font-body text-xs text-muted">{t('landing.footerTagline')}</p>
          </div>
          <div>
            <p className="font-body text-xs font-medium uppercase tracking-wide text-muted">{t('landing.footerProduct')}</p>
            <div className="mt-3 flex flex-col gap-2">
              <a href="#fitur" className="font-body text-sm text-muted hover:text-ink">{t('landing.featuresNav')}</a>
              <a href="#cara-pakai" className="font-body text-sm text-muted hover:text-ink">{t('landing.stepsNav')}</a>
              <a href="#faq" className="font-body text-sm text-muted hover:text-ink">{t('landing.faqNav')}</a>
            </div>
          </div>
          <div>
            <p className="font-body text-xs font-medium uppercase tracking-wide text-muted">{t('landing.footerAccount')}</p>
            <div className="mt-3 flex flex-col gap-2">
              <Link href="/login" className="font-body text-sm text-muted hover:text-ink">{t('landing.login')}</Link>
              <Link href="/register" className="font-body text-sm text-muted hover:text-ink">{t('landing.signup')}</Link>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-border pt-6 font-body text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} Crontral</span>
          <span className="font-mono">{t('landing.footerStatus')}</span>
        </div>
      </footer>
    </main>
  );
}
