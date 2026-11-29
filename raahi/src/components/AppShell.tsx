'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Building2,
  EyeOff,
  Lock,
  Map as MapIcon,
  MessageCircleHeart,
  Users,
} from 'lucide-react';
import CamouflageOverlay from '@/components/CamouflageOverlay';
import FloatingSOS from '@/components/FloatingSOS';
import TrustBadge from '@/components/TrustBadge';
import { usePersona } from '@/context/PersonaContext';
import type { TranslationKey } from '@/lib/i18n';
import { isSupabaseConfigured } from '@/lib/supabase';
import type { LanguageCode } from '@/types/raahi';

interface NavItem {
  href: string;
  labelKey: TranslationKey;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/', labelKey: 'nav.hub', icon: MessageCircleHeart },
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
  const {
    personas,
    activePersona,
    isLoadingPersonas,
    switchPersona,
    lang,
    setLang,
    t,
    isCamouflaged,
    toggleCamouflage,
  } = usePersona();

  const cloudConnected = isSupabaseConfigured();

  return (
    <>
      <div
        className="min-h-screen flex flex-col bg-[#FFFBF7] text-[#1F1720]"
        aria-hidden={isCamouflaged}
        inert={isCamouflaged}
      >
        <header className="sticky top-0 z-30 border-b border-[#F3E4DC] bg-[#FFFBF7]/95 backdrop-blur-sm">
          <div className="mx-auto max-w-6xl px-3 py-2.5 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <Link
                  href="/"
                  className="flex items-center gap-2 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9D174D]"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#9D174D] text-base font-extrabold text-white shadow-xs">
                    R
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-extrabold tracking-tight text-[#9D174D]">
                        {t('app.name')}
                      </span>
                      <span
                        className={`hidden sm:inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                          cloudConnected
                            ? 'bg-emerald-50 text-[#059669] border-emerald-200'
                            : 'bg-[#FFF5EF] text-[#6B5B65] border-[#F3E4DC]'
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
                    <p className="hidden sm:block text-[11px] text-[#6B5B65]">
                      {t('app.tagline')}
                    </p>
                  </div>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 rounded-xl border border-[#F3E4DC] bg-[#FFF5EF] px-2 py-1">
                  <label
                    htmlFor="raahi-persona-switcher"
                    className="sr-only"
                  >
                    {t('header.personaLabel')}
                  </label>
                  <select
                    id="raahi-persona-switcher"
                    aria-label={t('header.personaLabel')}
                    disabled={isLoadingPersonas || personas.length === 0}
                    value={activePersona?.id ?? ''}
                    onChange={(e) => switchPersona(e.target.value)}
                    className="bg-transparent text-xs font-semibold text-[#1F1720] focus:outline-none cursor-pointer max-w-[160px] sm:max-w-[200px]"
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
                  className="inline-flex items-center rounded-xl border border-[#F3E4DC] bg-[#FFF5EF] p-0.5"
                >
                  {LANG_OPTIONS.map((opt) => {
                    const active = lang === opt.code;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => setLang(opt.code)}
                        aria-pressed={active}
                        className={`rounded-lg px-2 py-1 text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#9D174D] text-white shadow-xs'
                            : 'text-[#6B5B65] hover:text-[#1F1720]'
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
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#F3E4DC] bg-[#FFF5EF] px-2.5 py-1.5 text-xs font-semibold text-[#1F1720] hover:bg-rose-50 transition-colors cursor-pointer min-h-[34px]"
                >
                  <EyeOff className="h-3.5 w-3.5 text-[#9D174D]" aria-hidden="true" />
                  <span className="hidden lg:inline">{t('header.camouflageButton')}</span>
                </button>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#F3E4DC]/80 pt-2">
              <div className="flex flex-wrap items-center gap-2">
                {activePersona && (
                  <TrustBadge
                    profile={activePersona}
                    showVouchButton
                    compact
                  />
                )}
              </div>

              <nav
                aria-label="Primary navigation"
                className="hidden md:flex items-center gap-1"
              >
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    item.href === '/'
                      ? pathname === '/'
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isActive
                          ? 'bg-[#9D174D] text-white shadow-xs'
                          : 'text-[#6B5B65] hover:bg-[#FFF5EF] hover:text-[#1F1720]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden={true} />
                      <span>{t(item.labelKey)}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-6xl px-3 py-5 sm:px-6 pb-28 md:pb-12">
          {children}
        </main>

        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#F3E4DC] bg-[#FFFBF7]/95 backdrop-blur-sm"
        >
          <div className="grid grid-cols-5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-semibold transition-colors ${
                    isActive
                      ? 'text-[#9D174D] bg-rose-50/60'
                      : 'text-[#6B5B65] hover:text-[#1F1720]'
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
