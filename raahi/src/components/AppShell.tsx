'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2,
  EyeOff,
  Lock,
  LogOut,
  Map as MapIcon,
  MessageCircleHeart,
  Users,
} from 'lucide-react';
import CamouflageOverlay from '@/components/CamouflageOverlay';
import FloatingSOS from '@/components/FloatingSOS';
import TrustBadge from '@/components/TrustBadge';
import { usePersona } from '@/context/PersonaContext';
import type { TranslationKey } from '@/lib/i18n';
import { getMemberCode } from '@/lib/memberId';
import { isSupabaseConfigured } from '@/lib/supabase';
import type { LanguageCode } from '@/types/raahi';

interface NavItem {
  href: string;
  labelKey: TranslationKey;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/hub', labelKey: 'nav.hub', icon: MessageCircleHeart },
  { href: '/pods', labelKey: 'nav.pods', icon: Users },
  { href: '/map', labelKey: 'nav.map', icon: MapIcon },
  { href: '/vault', labelKey: 'nav.vault', icon: Lock },
  { href: '/civic', labelKey: 'nav.civic', icon: Building2 },
];

const LANG_OPTIONS: Array<{ code: LanguageCode; label: string }> = [
  { code: 'en', label: 'EN' },
  { code: 'hi', label: 'हिं' },
  { code: 'mr', label: 'मर' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    personas,
    activePersona,
    isLoadingPersonas,
    isAuthenticated,
    isAuthReady,
    switchPersona,
    logout,
    lang,
    setLang,
    t,
    isCamouflaged,
    toggleCamouflage,
  } = usePersona();

  const isLandingRoute = pathname === '/';
  const cloudConnected = isSupabaseConfigured();
  const signingOutRef = useRef(false);

  useEffect(() => {
    if (isLandingRoute) {
      signingOutRef.current = false;
      return;
    }
    if (isAuthReady && !isAuthenticated && !signingOutRef.current) {
      router.replace(`/?login=1&next=${encodeURIComponent(pathname || '/hub')}`);
    }
  }, [isLandingRoute, isAuthReady, isAuthenticated, pathname, router]);

  if (isLandingRoute) {
    return (
      <>
        <div
          className="min-h-screen flex flex-col text-[#1F1B24]"
          aria-hidden={isCamouflaged}
          inert={isCamouflaged}
        >
          {children}
        </div>
        <CamouflageOverlay />
      </>
    );
  }

  if (!isAuthReady || !isAuthenticated) {
    return (
      <>
        <div className="min-h-screen flex items-center justify-center p-6 text-[#1F1B24]">
          <div className="sense-glass rounded-[28px] px-7 py-6 text-center space-y-2 max-w-sm w-full">
            <span className="sense-orb mx-auto block h-10 w-10 rounded-full" aria-hidden="true" />
            <p className="text-sm font-bold text-[#1F1B24]">Raahi Member Verification</p>
            <p className="text-xs text-[#6C6474]">
              Please log in with your individual Raahi ID on the home page to enter.
            </p>
          </div>
        </div>
        <CamouflageOverlay />
      </>
    );
  }

  const handleSignOut = () => {
    signingOutRef.current = true;
    logout();
    router.push('/');
  };

  return (
    <>
      <div
        className="min-h-screen flex flex-col text-[#1F1B24]"
        aria-hidden={isCamouflaged}
        inert={isCamouflaged}
      >
        {/* Top Utility Header */}
        <header data-testid="app-header" className="sticky top-0 z-30 px-3 pt-3 sm:px-6">
          <div className="mx-auto max-w-7xl sense-glass rounded-full px-4 py-2 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* Mobile Brand + Desktop Tagline */}
              <Link
                href="/"
                className="flex items-center gap-2.5 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9D174D]"
              >
                <span className="sense-orb h-8 w-8 rounded-full shrink-0" aria-hidden="true" />
                <div className="flex items-center gap-2">
                  <span className="text-base font-extrabold tracking-tight text-[#1F1B24]">
                    {t('app.name')}
                  </span>
                  <span
                    className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold border ${
                      cloudConnected
                        ? 'bg-emerald-50/80 text-[#059669] border-emerald-200/80'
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
                </div>
              </Link>

              {/* Right Utility Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 rounded-full border border-white/90 bg-white/75 px-3 py-1 shadow-2xs">
                  <label htmlFor="raahi-persona-switcher" className="sr-only">
                    {t('header.personaLabel')}
                  </label>
                  <select
                    id="raahi-persona-switcher"
                    aria-label={t('header.personaLabel')}
                    disabled={isLoadingPersonas || personas.length === 0}
                    value={activePersona?.id ?? ''}
                    onChange={(e) => switchPersona(e.target.value)}
                    className="bg-transparent text-xs font-semibold text-[#1F1B24] focus:outline-none cursor-pointer max-w-[145px] sm:max-w-[200px]"
                  >
                    {personas.length === 0 ? (
                      <option value="">Loading...</option>
                    ) : (
                      personas.map((persona) => (
                        <option key={persona.id} value={persona.id}>
                          {persona.display_name} (T{persona.trust_tier})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div
                  role="group"
                  aria-label={t('header.languageLabel')}
                  className="inline-flex items-center rounded-full border border-white/90 bg-white/60 p-0.5"
                >
                  {LANG_OPTIONS.map((opt) => {
                    const active = lang === opt.code;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => setLang(opt.code)}
                        aria-pressed={active}
                        className={`rounded-full px-2.5 py-1 text-xs font-bold transition-all cursor-pointer ${
                          active
                            ? 'bg-white text-[#1F1B24] shadow-xs'
                            : 'text-[#6C6474] hover:text-[#1F1B24]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={toggleCamouflage}
                  title={t('header.camouflageTitle')}
                  aria-label={t('header.camouflageButton')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/75 px-3 py-1.5 text-xs font-semibold text-[#1F1B24] hover:bg-white transition-colors cursor-pointer min-h-[34px] shadow-2xs"
                >
                  <EyeOff className="h-3.5 w-3.5 text-[#9D174D]" aria-hidden="true" />
                  <span className="hidden lg:inline">{t('header.camouflageButton')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSignOut}
                  title="Sign out to switch Raahi Member ID"
                  aria-label="Sign out"
                  className="inline-flex items-center gap-1 rounded-full border border-white/90 bg-white/75 px-3 py-1.5 text-xs font-semibold text-[#5C5563] hover:text-[#1F1B24] hover:bg-white transition-colors cursor-pointer min-h-[34px] shadow-2xs"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Switch ID</span>
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Main Workspace: Floating Glass Sidebar (Desktop) + Content */}
        <div className="mx-auto flex w-full max-w-7xl flex-1 gap-5 px-3 py-5 sm:px-6 pb-28 md:pb-24">
          <aside className="hidden md:flex w-64 shrink-0 flex-col gap-4 self-start sticky top-20">
            <div className="sense-glass rounded-[28px] p-4 space-y-4">
              <div className="px-2 pt-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6C6474]">
                  {t('app.name')} • Pune
                </p>
                <p className="mt-0.5 text-xs text-[#6C6474] leading-snug">
                  {t('app.tagline')}
                </p>
              </div>

              <nav aria-label="Primary navigation" className="flex flex-col gap-1.5">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    item.href === '/hub'
                      ? pathname.startsWith('/hub')
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold transition-all ${
                        isActive
                          ? 'bg-white text-[#1F1B24] shadow-sm'
                          : 'text-[#5C5563] hover:bg-white/50 hover:text-[#1F1B24]'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 ${isActive ? 'text-[#E06A5A]' : 'text-[#6C6474]'}`}
                        aria-hidden={true}
                      />
                      <span>{t(item.labelKey)}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            {activePersona && (
              <div data-testid="active-trust-badge" className="sense-glass rounded-[28px] p-4 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="sense-orb h-8 w-8 rounded-full shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#1F1B24]">
                      {activePersona.display_name}
                    </p>
                    <p className="truncate text-[11px] text-[#6C6474]">
                      {getMemberCode(activePersona)} · {activePersona.home_corridor}
                    </p>
                  </div>
                </div>
                <TrustBadge profile={activePersona} showVouchButton compact />
              </div>
            )}
          </aside>

          <main className="min-w-0 flex-1">
            {activePersona && (
              <div data-testid="active-trust-badge" className="mb-4 flex md:hidden flex-wrap items-center justify-between gap-2 sense-glass rounded-2xl px-3.5 py-2.5">
                <TrustBadge profile={activePersona} showVouchButton compact />
              </div>
            )}
            {children}
          </main>
        </div>

        {/* Mobile Bottom Glass Nav */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-white/80 bg-white/80 backdrop-blur-xl"
        >
          <div className="grid grid-cols-5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/hub'
                  ? pathname.startsWith('/hub')
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-semibold transition-colors ${
                    isActive
                      ? 'text-[#9D174D] bg-white/70'
                      : 'text-[#6C6474] hover:text-[#1F1B24]'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden={true} />
                  <span className="truncate max-w-full">{t(item.labelKey)}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        <FloatingSOS />
      </div>

      <CamouflageOverlay />
    </>
  );
}

export default AppShell;
