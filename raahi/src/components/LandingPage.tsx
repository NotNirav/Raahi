'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  EyeOff,
  Lock,
  MapPin,
  Play,
  Radio,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import IndividualIdAuthPanel from '@/components/IndividualIdAuthPanel';
import { usePersona } from '@/context/PersonaContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { PUNE_CORRIDORS, type LanguageCode } from '@/types/raahi';

const LANG_OPTIONS: Array<{ code: LanguageCode; label: string }> = [
  { code: 'en', label: 'EN' },
  { code: 'hi', label: 'हिं' },
  { code: 'mr', label: 'मर' },
];

export default function LandingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    activePersona,
    isAuthenticated,
    lang,
    setLang,
    t,
    toggleCamouflage,
  } = usePersona();

  const shouldAutoOpen = searchParams.get('login') === '1';
  const nextPath = searchParams.get('next') || '/hub';

  const [manualModalOpen, setManualModalOpen] = useState<boolean | null>(null);
  const loginModalOpen = manualModalOpen ?? shouldAutoOpen;

  useEffect(() => {
    if (!loginModalOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setManualModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [loginModalOpen]);

  const cloudConnected = isSupabaseConfigured();

  const handlePrimaryHeroAction = () => {
    if (isAuthenticated && activePersona) {
      router.push(nextPath.startsWith('/') ? nextPath : '/hub');
      return;
    }
    setManualModalOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col text-[#1F1B24]">
      {/* Seniora-Inspired Trio Header */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-[#E7E6EB]/70 border-b border-white/50">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 h-20 grid grid-cols-2 md:grid-cols-3 items-center gap-4">
          {/* Left Navigation Links */}
          <nav aria-label="Landing sections" className="hidden md:flex items-center gap-7 text-[13px] font-medium text-[#4A4352]">
            <a href="#top" className="text-[#1F1B24] font-semibold hover:text-[#9D174D] transition-colors">
              Home
            </a>
            <a href="#mission-workflow" className="hover:text-[#1F1B24] transition-colors">
              Mission
            </a>
            <a href="#safety-pillars" className="hover:text-[#1F1B24] transition-colors">
              Workflow
            </a>
            <a href="#login-portal" className="hover:text-[#1F1B24] transition-colors">
              Member ID
            </a>
          </nav>

          {/* Centered Editorial Brand Wordmark */}
          <div className="flex md:justify-center items-center">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9D174D] rounded-full"
            >
              <span className="sense-orb h-6 w-6 rounded-full shrink-0" aria-hidden="true" />
              <span className="font-editorial text-[28px] sm:text-[32px] font-bold tracking-[-0.03em] leading-none text-[#1F1B24]">
                raahi
              </span>
            </Link>
          </div>

          {/* Right Utility & Login Pair */}
          <div className="flex items-center justify-end gap-2.5 sm:gap-3">
            <div
              role="group"
              aria-label={t('header.languageLabel')}
              className="hidden sm:inline-flex items-center rounded-full border border-white/85 bg-white/55 p-0.5"
            >
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLang(opt.code)}
                  aria-pressed={lang === opt.code}
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold transition-all cursor-pointer ${
                    lang === opt.code
                      ? 'bg-white text-[#1F1B24] shadow-2xs'
                      : 'text-[#6C6474] hover:text-[#1F1B24]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setManualModalOpen(true)}
              className="text-[13px] font-semibold text-[#1F1B24] hover:text-[#9D174D] transition-colors px-2 py-1.5 cursor-pointer"
            >
              {isAuthenticated ? 'Switch ID' : 'Login'}
            </button>

            <button
              type="button"
              onClick={handlePrimaryHeroAction}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-[13px] font-bold text-[#1F1B24] shadow-sm border border-white hover:bg-[#1F1B24] hover:text-white transition-colors cursor-pointer"
            >
              <span>{isAuthenticated ? 'Open Hub' : 'Enter ID'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* BAND 01 — Airy Asymmetric Hero + Signature Tall Arch Visual */}
      <section id="top" className="relative overflow-hidden pt-8 pb-16 sm:pt-12 sm:pb-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="grid lg:grid-cols-12 items-center gap-12 lg:gap-8">
            {/* Hero Editorial Copy */}
            <div className="lg:col-span-6 space-y-7">
              <div className="flex items-center gap-4">
                <span className="h-[1.5px] w-14 bg-[#1F1B24]/75" aria-hidden="true" />
                <p className="text-[13px] font-medium tracking-wide text-[#4A4352]">
                  Pune, India · 5 Verified Corridors
                </p>
              </div>

              <div className="space-y-4">
                <h1 className="text-[2.75rem] sm:text-[3.6rem] lg:text-[4.15rem] font-semibold leading-[1.06] tracking-[-0.035em] text-[#1F1B24]">
                  Women backing
                  <br />
                  women, every
                  <br />
                  <span className="text-white drop-shadow-[0_6px_22px_rgba(157,23,77,0.28)]">
                    street.
                  </span>
                </h1>
                <p className="max-w-md text-[15px] sm:text-base leading-relaxed text-[#5C5563]">
                  Trust-verified commute pods, live Pune street context, encrypted evidence storage, and Golden-Minute 2G SOS in one calm workspace.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <button
                  type="button"
                  onClick={handlePrimaryHeroAction}
                  className="inline-flex items-center gap-2 rounded-full bg-[#1F1B24] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_14px_30px_-10px_rgba(31,27,36,0.48)] hover:bg-[#9D174D] transition-colors cursor-pointer"
                >
                  <span>
                    {isAuthenticated && activePersona
                      ? `Continue as ${activePersona.display_name.split(' ')[0]}`
                      : 'Login with Member ID'}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <a
                  href="#mission-workflow"
                  className="group inline-flex items-center gap-3 text-sm font-medium text-[#1F1B24]"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/85 shadow-sm border border-white group-hover:scale-105 transition-transform">
                    <Play className="h-4 w-4 fill-[#1F1B24] text-[#1F1B24] ml-0.5" aria-hidden="true" />
                  </span>
                  <span className="underline underline-offset-4 decoration-[#1F1B24]/50 group-hover:decoration-[#9D174D]">
                    See the workflow
                  </span>
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 text-xs font-medium text-[#5C5563]">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 border ${
                    cloudConnected
                      ? 'bg-white/75 text-[#059669] border-white'
                      : 'bg-white/70 text-[#6C6474] border-white'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      cloudConnected ? 'bg-[#059669]' : 'bg-[#D97706]'
                    }`}
                    aria-hidden="true"
                  />
                  {cloudConnected ? t('app.demoModeCloud') : t('app.demoModeLocal')}
                </span>
                <button
                  type="button"
                  onClick={toggleCamouflage}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/60 border border-white/80 px-3 py-1 hover:bg-white transition-colors cursor-pointer"
                >
                  <EyeOff className="h-3.5 w-3.5 text-[#9D174D]" aria-hidden="true" />
                  <span>{t('header.camouflageButton')} (Esc × 2)</span>
                </button>
              </div>
            </div>

            {/* Right Tall Arch Visual Showcase (Seniora Architectural Arch Insight) */}
            <div className="lg:col-span-6 flex justify-center lg:justify-end">
              <div className="relative w-full max-w-[430px] pt-4 pb-6 px-4 sm:px-0">
                {/* Main Arched Glass Frame */}
                <div
                  className="relative overflow-hidden rounded-t-[230px] rounded-b-[28px] border border-white/75 shadow-[0_28px_60px_-24px_rgba(64,34,54,0.28)] min-h-[430px] sm:min-h-[480px] flex flex-col justify-between px-7 pt-8 pb-16"
                  style={{
                    background:
                      'linear-gradient(170deg, rgba(226, 200, 206, 0.85) 0%, rgba(206, 198, 214, 0.72) 56%, rgba(235, 206, 224, 0.88) 100%)',
                  }}
                >
                  <div className="sense-dots absolute inset-0 opacity-70" aria-hidden="true" />

                  {/* Central Luminous Sense Orb + Pune Mesh */}
                  <div className="relative z-10 flex flex-col items-center text-center pt-10">
                    <div className="relative flex items-center justify-center">
                      <span
                        className="absolute h-44 w-44 rounded-full border border-white/55 animate-[spin_28s_linear_infinite]"
                        aria-hidden="true"
                      />
                      <span
                        className="absolute h-56 w-56 rounded-full border border-dashed border-[#9D174D]/20"
                        aria-hidden="true"
                      />
                      <span className="sense-orb h-28 w-28 sm:h-32 sm:w-32 rounded-full" aria-hidden="true" />
                    </div>

                    <p className="mt-7 text-[11px] font-bold uppercase tracking-[0.2em] text-[#9D174D]">
                      Live Pune Safety Network
                    </p>
                    <p className="mt-1.5 text-lg font-bold tracking-tight text-[#1F1B24]">
                      5 Corridors · 12 Verified Havens
                    </p>
                  </div>

                  {/* Corridor Strip Anchored Cleanly Above Bottom Floating Card */}
                  <div className="relative z-10 flex flex-wrap justify-center gap-1.5 pt-6">
                    {PUNE_CORRIDORS.map((corridor) => (
                      <span
                        key={corridor.name}
                        className="rounded-full bg-white/85 backdrop-blur-sm px-2.5 py-1 text-[11px] font-semibold text-[#1F1B24] shadow-2xs"
                      >
                        {corridor.name}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Overlapping Floating Cards Stepping Outside the Arch Edge */}
                <div className="sense-glass-strong absolute top-14 -left-1 sm:-left-8 rounded-2xl px-4 py-3 max-w-[215px]">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-[#059669]">
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-extrabold text-[#1F1B24]">12 Safe Havens</p>
                      <p className="text-[10px] text-[#6C6474]">24/7 Hostels &amp; Pharmacies</p>
                    </div>
                  </div>
                </div>

                <div className="sense-glass-strong absolute -bottom-2 right-0 sm:-right-6 rounded-2xl px-4 py-3 max-w-[235px]">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100 text-[#DC2626]">
                      <Radio className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-extrabold text-[#1F1B24]">Golden-Minute SOS</p>
                      <p className="text-[10px] text-[#6C6474]">CAD Dispatch + 2G SMS Bridge</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 02 — Deep Obsidian Narrative Band + Staggered Ascending Capsule Arches */}
      <section
        id="mission-workflow"
        className="bg-[#110E15] text-white py-16 sm:py-24 border-y border-white/10"
      >
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="grid lg:grid-cols-12 items-center gap-12">
            {/* Left Narrative + Blush-Pearl Stat Pill */}
            <div className="lg:col-span-5 space-y-6">
              <div className="flex items-baseline gap-3">
                <span className="text-2xl sm:text-3xl font-bold text-[#6C6474]">02 /</span>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  About Raahi
                </h2>
              </div>

              <p className="text-sm sm:text-[15px] leading-relaxed text-[#C9C3D0]">
                Built for Pune’s evening lab returns, PG lanes, and late IT shifts. Raahi pairs an everyday women’s solidarity hub with Tier-2 peer vouching so no impersonator enters a commute pod, an AES-GCM browser vault that expires automatically, and Zero-PII municipal triage.
              </p>

              {/* Signature Blush-Pearl Pill Stat Capsule */}
              <div
                className="inline-flex w-full sm:w-auto items-center justify-between gap-6 sm:gap-8 rounded-[38px] px-7 py-5 text-[#1F1B24] shadow-xl"
                style={{
                  background:
                    'linear-gradient(135deg, #F5E5E7 0%, #EFE2EE 52%, #F9EFEA 100%)',
                }}
              >
                <div>
                  <p className="text-3xl sm:text-4xl font-extrabold tracking-tight">12</p>
                  <p className="text-xs font-semibold text-[#5C5563]">24/7 Safe Havens</p>
                </div>
                <span className="h-12 w-px bg-[#1F1B24]/15" aria-hidden="true" />
                <div>
                  <p className="text-3xl sm:text-4xl font-extrabold tracking-tight">5</p>
                  <p className="text-xs font-semibold text-[#5C5563]">Pune Corridors</p>
                </div>
                <span className="hidden sm:block h-12 w-px bg-[#1F1B24]/15" aria-hidden="true" />
                <div className="hidden sm:block">
                  <p className="text-3xl sm:text-4xl font-extrabold tracking-tight">2G</p>
                  <p className="text-xs font-semibold text-[#5C5563]">Offline SOS</p>
                </div>
              </div>
            </div>

            {/* Right Three Staggered Ascending Vertical Arches */}
            <div
              id="safety-pillars"
              className="lg:col-span-7 flex flex-col sm:flex-row items-stretch sm:items-end justify-center lg:justify-end gap-4 sm:gap-5"
            >
              {/* Arch 1 (Shortest) */}
              <div className="flex-1 sm:max-w-[178px] rounded-full bg-gradient-to-b from-[#3A2331] to-[#1F1723] border border-white/15 px-5 py-7 sm:h-[265px] flex flex-col justify-between items-center text-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E06A5A]/20 text-[#F58F7C]">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="space-y-1.5 py-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#F58F7C]">
                    Tier-2 Trust
                  </p>
                  <h3 className="text-sm font-bold text-white">Commute Pods</h3>
                  <p className="text-xs leading-snug text-[#C9C3D0]">
                    2 peer vouches unlock shared metro & hostel walks.
                  </p>
                </div>
                <span className="text-[10px] font-mono text-white/55">01</span>
              </div>

              {/* Arch 2 (Middle) */}
              <div className="flex-1 sm:max-w-[178px] rounded-full bg-gradient-to-b from-[#2A3330] to-[#171E1D] border border-white/15 px-5 py-8 sm:h-[315px] flex flex-col justify-between items-center text-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="space-y-1.5 py-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    Context Map
                  </p>
                  <h3 className="text-sm font-bold text-white">Expiring Pins & SOS</h3>
                  <p className="text-xs leading-snug text-[#C9C3D0]">
                    No route is guaranteed safe — live conditions + CAD dispatch.
                  </p>
                </div>
                <span className="text-[10px] font-mono text-white/55">02</span>
              </div>

              {/* Arch 3 (Tallest) */}
              <div className="flex-1 sm:max-w-[178px] rounded-full bg-gradient-to-b from-[#44223B] to-[#1D1526] border border-white/20 px-5 py-9 sm:h-[365px] flex flex-col justify-between items-center text-center shadow-[0_20px_50px_-15px_rgba(157,23,77,0.4)]">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-[#F9C4D2]">
                  <Lock className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="space-y-1.5 py-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#F9C4D2]">
                    Zero-PII
                  </p>
                  <h3 className="text-sm font-bold text-white">Vault & Civic Pulse</h3>
                  <p className="text-xs leading-snug text-[#C9C3D0]">
                    AES-GCM encrypted local evidence + anonymized AI SLA tickets.
                  </p>
                </div>
                <span className="flex items-center gap-1 text-[10px] font-mono text-white/55">
                  <Building2 className="h-3 w-3" aria-hidden="true" /> 03
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 03 — Individual Member ID Entry Portal */}
      <section id="login-portal" className="py-16 sm:py-22">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-baseline gap-3">
                <span className="text-xl font-bold text-[#9D174D] whitespace-nowrap shrink-0">
                  03 /
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F1B24]">
                  Log in with your individual ID
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-[#5C5563]">
                Every action in Raahi — peer vouching, joining a pod, reporting street lighting, or triggering Golden-Minute SOS — is tied to your individual member profile. Enter an existing ID code (such as <code className="rounded bg-white/80 px-1.5 py-0.5 text-xs font-bold text-[#9D174D]">RAAHI-01</code>) or generate a new Tier-1 ID to enter.
              </p>
              <ul className="space-y-2.5 pt-2 text-xs text-[#5C5563]">
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-2 w-2 rounded-full bg-[#9D174D] shrink-0" aria-hidden="true" />
                  <span><strong className="text-[#1F1B24]">Tier 3 Local Moderators</strong> (<code className="font-mono font-semibold text-[#1F1B24]">RAAHI-01, 08</code>): Top Aadhaar-verified women who approve pending signups &amp; elevate Tier-2 peers.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-2 w-2 rounded-full bg-[#059669] shrink-0" aria-hidden="true" />
                  <span><strong className="text-[#1F1B24]">Tier 2 Verifiers</strong> (<code className="font-mono font-semibold text-[#1F1B24]">RAAHI-02, 05, 06</code> or new Aadhaar signups): Instant Pods, SOS Bridge, and 1 vouch per candidate.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-2 w-2 rounded-full bg-[#D97706] shrink-0" aria-hidden="true" />
                  <span><strong className="text-[#1F1B24]">Tier 1 Community &amp; Pending</strong> (<code className="font-mono font-semibold text-[#1F1B24]">RAAHI-03, 07</code> approved; <code className="font-mono font-semibold text-[#1F1B24]">RAAHI-09</code> awaits Moderator approval).</span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-7">
              <IndividualIdAuthPanel nextPath={nextPath} />
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-white/70 bg-white/40 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#6C6474]">
          <div className="flex items-center gap-2.5">
            <span className="sense-orb h-5 w-5 rounded-full shrink-0" aria-hidden="true" />
            <span className="font-bold text-[#1F1B24]">Raahi</span>
            <span>· {t('map.guardrailBanner')}</span>
          </div>
          <p className="text-[11px] font-medium text-[#5C5563]">
            Zero-PII Privacy Guarantee · Personal posts &amp; vault files never train municipal tickets.
          </p>
        </div>
      </footer>

      {/* Login Modal */}
      {loginModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="raahi-login-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1B24]/45 backdrop-blur-sm p-4"
        >
          <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-[32px] bg-[#EFEBF1] p-1.5 shadow-2xl border border-white">
            <div className="flex items-center justify-between px-5 pt-4 pb-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#9D174D]">
                  Raahi Member Access
                </p>
                <h2
                  id="raahi-login-modal-title"
                  className="text-lg font-extrabold text-[#1F1B24]"
                >
                  Enter Individual Member ID
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setManualModalOpen(false)}
                aria-label="Close login modal"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#1F1B24] shadow-2xs hover:bg-[#1F1B24] hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="p-3 sm:p-4">
              <IndividualIdAuthPanel
                nextPath={nextPath}
                onSuccess={() => setManualModalOpen(false)}
                compact
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
