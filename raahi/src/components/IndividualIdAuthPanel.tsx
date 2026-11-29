'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BadgeCheck,
  KeyRound,
  LogOut,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { usePersona } from '@/context/PersonaContext';
import { getMemberCode, resolveMemberByQuery } from '@/lib/memberId';
import { PUNE_CORRIDORS, type Profile } from '@/types/raahi';

interface IndividualIdAuthPanelProps {
  nextPath?: string;
  onSuccess?: () => void;
  compact?: boolean;
}

type AuthTab = 'existing' | 'create';

export default function IndividualIdAuthPanel({
  nextPath = '/hub',
  onSuccess,
  compact = false,
}: IndividualIdAuthPanelProps) {
  const router = useRouter();
  const {
    personas,
    activePersona,
    isAuthenticated,
    isLoadingPersonas,
    loginWithPersona,
    registerAndLogin,
    logout,
  } = usePersona();

  const [tab, setTab] = useState<AuthTab>('existing');
  const [memberQuery, setMemberQuery] = useState<string>('');
  const [selectedId, setSelectedId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  // Create new Tier-1 ID form state
  const [newName, setNewName] = useState('');
  const [newCorridor, setNewCorridor] = useState<string>(PUNE_CORRIDORS[0].name);
  const [newInstitution, setNewInstitution] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [creating, setCreating] = useState(false);

  const matchedProfile: Profile | null = useMemo(() => {
    if (memberQuery.trim()) {
      return resolveMemberByQuery(memberQuery, personas);
    }
    if (selectedId) {
      return personas.find((p) => p.id === selectedId) ?? null;
    }
    return null;
  }, [memberQuery, selectedId, personas]);

  const navigateAfterAuth = () => {
    onSuccess?.();
    router.push(nextPath.startsWith('/') ? nextPath : '/hub');
  };

  const handleExistingLogin = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!matchedProfile) {
      setError(
        'Member ID not found. Enter a code like RAAHI-01, a full name, or pick an ID below.'
      );
      return;
    }
    loginWithPersona(matchedProfile.id);
    navigateAfterAuth();
  };

  const handleQuickPick = (profile: Profile) => {
    setError(null);
    setSelectedId(profile.id);
    setMemberQuery(getMemberCode(profile));
  };

  const handleQuickEnter = (profile: Profile) => {
    setError(null);
    loginWithPersona(profile.id);
    navigateAfterAuth();
  };

  const handleCreateId = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const trimmedName = newName.trim();
    if (!trimmedName) {
      setError('Enter your name or chosen community alias to generate an individual ID.');
      return;
    }
    setCreating(true);
    try {
      await registerAndLogin({
        display_name: trimmedName,
        home_corridor: newCorridor,
        institution_name: newInstitution.trim() || null,
        trusted_contact_phone: newPhone.trim() || '+91-9822000000',
      });
      navigateAfterAuth();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Could not create profile right now. Try an existing ID.'
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <div
      className={`sense-glass-strong rounded-[28px] ${
        compact ? 'p-5 sm:p-6' : 'p-6 sm:p-7'
      } space-y-5 text-[#1F1B24]`}
    >
      {/* Active Session Strip if already signed in */}
      {isAuthenticated && activePersona && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/80 px-4 py-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#059669]">
              Active session · {getMemberCode(activePersona)}
            </p>
            <p className="truncate text-sm font-bold text-[#1F1B24]">
              {activePersona.display_name} (Tier {activePersona.trust_tier})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={navigateAfterAuth}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1B24] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#31293B] transition-colors cursor-pointer"
            >
              <span>Continue to Hub</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1 rounded-full border border-[#1F1B24]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#5C5563] hover:text-[#1F1B24] cursor-pointer"
            >
              <LogOut className="h-3 w-3" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}

      {/* Auth Mode Toggle */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div
          role="tablist"
          aria-label="Member ID Login Mode"
          className="inline-flex rounded-full border border-white/90 bg-white/60 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'existing'}
            onClick={() => {
              setTab('existing');
              setError(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              tab === 'existing'
                ? 'bg-[#1F1B24] text-white shadow-xs'
                : 'text-[#5C5563] hover:text-[#1F1B24]'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            Enter Member ID
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'create'}
            onClick={() => {
              setTab('create');
              setError(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              tab === 'create'
                ? 'bg-[#1F1B24] text-white shadow-xs'
                : 'text-[#5C5563] hover:text-[#1F1B24]'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            New Tier-1 ID
          </button>
        </div>
        <span className="text-[11px] font-semibold text-[#6C6474]">
          {personas.length} Pune profiles synced
        </span>
      </div>

      {tab === 'existing' ? (
        <form onSubmit={handleExistingLogin} className="space-y-4">
          <div>
            <label
              htmlFor="raahi-member-id-input"
              className="block text-xs font-bold text-[#1F1B24] mb-1.5"
            >
              Individual Raahi ID or Member Name
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="raahi-member-id-input"
                type="text"
                value={memberQuery}
                onChange={(e) => {
                  setMemberQuery(e.target.value);
                  setSelectedId('');
                  setError(null);
                }}
                placeholder="e.g. RAAHI-01, Ananya Deshmukh, or UUID"
                className="flex-1 rounded-full border border-white/95 bg-white/85 px-4 py-3 text-sm font-medium text-[#1F1B24] placeholder:text-[#8E8696] outline-none focus:border-[#9D174D] focus:bg-white transition-colors"
                autoComplete="off"
              />
              <button
                type="submit"
                disabled={isLoadingPersonas || !matchedProfile}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1F1B24] px-6 py-3 text-sm font-semibold text-white shadow-md transition-all hover:bg-[#9D174D] disabled:opacity-45 cursor-pointer shrink-0"
              >
                <span>
                  {matchedProfile
                    ? `Enter as ${matchedProfile.display_name.split(' ')[0]}`
                    : 'Verify & Enter'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Live Resolved Member Preview */}
          {matchedProfile && (
            <div
              data-testid="resolved-member-preview"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white bg-white/80 px-4 py-3 shadow-2xs"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="sense-orb h-9 w-9 rounded-full shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-[#1F1B24] truncate">
                      {matchedProfile.display_name}
                    </span>
                    <span className="rounded-full bg-[#1F1B24]/8 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#1F1B24]">
                      {getMemberCode(matchedProfile)}
                    </span>
                  </div>
                  <p className="text-xs text-[#6C6474] truncate">
                    {matchedProfile.home_corridor}
                    {matchedProfile.institution_name
                      ? ` · ${matchedProfile.institution_name}`
                      : ' · Community Member'}
                  </p>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                  matchedProfile.trust_tier >= 2
                    ? 'bg-emerald-50 text-[#059669] border border-emerald-200/80'
                    : 'bg-amber-50 text-[#D97706] border border-amber-200/80'
                }`}
              >
                {matchedProfile.trust_tier >= 2 ? (
                  <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Tier {matchedProfile.trust_tier}
              </span>
            </div>
          )}

          {/* Individual ID Directory Quick-Select */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#5C5563]">
                Pune Individual IDs (select to fill or enter)
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 max-h-[220px] overflow-y-auto pr-1">
              {isLoadingPersonas && personas.length === 0 ? (
                <p className="text-xs text-[#6C6474] col-span-2 py-2">
                  Loading verified Pune profiles…
                </p>
              ) : (
                personas.map((persona) => {
                  const code = getMemberCode(persona);
                  const selected = matchedProfile?.id === persona.id;
                  return (
                    <div
                      key={persona.id}
                      className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 transition-all ${
                        selected
                          ? 'border-[#9D174D]/50 bg-white shadow-xs'
                          : 'border-white/90 bg-white/60 hover:bg-white/85'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleQuickPick(persona)}
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] font-bold text-[#9D174D]">
                            {code}
                          </span>
                          <span className="text-[10px] font-semibold text-[#6C6474]">
                            T{persona.trust_tier}
                          </span>
                        </div>
                        <p className="truncate text-xs font-bold text-[#1F1B24]">
                          {persona.display_name}
                        </p>
                        <p className="truncate text-[10px] text-[#6C6474]">
                          {persona.home_corridor}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickEnter(persona)}
                        title={`Log in directly as ${persona.display_name}`}
                        className="shrink-0 rounded-full bg-[#1F1B24]/8 px-2.5 py-1 text-[11px] font-bold text-[#1F1B24] hover:bg-[#1F1B24] hover:text-white transition-colors cursor-pointer"
                      >
                        Enter
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </form>
      ) : (
        <form onSubmit={handleCreateId} className="space-y-3.5">
          <div className="rounded-2xl bg-white/65 border border-white px-3.5 py-2.5 text-xs text-[#5C5563] flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#9D174D] shrink-0" aria-hidden="true" />
            <span>
              New accounts start at <strong>Tier 1 · Community</strong>. Earn 2 peer vouches in the Hub to unlock Micro-Commute Pods.
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="raahi-new-name" className="block text-xs font-bold text-[#1F1B24] mb-1">
                Your Name or Alias
              </label>
              <input
                id="raahi-new-name"
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Priya Sawant"
                className="w-full rounded-full border border-white/95 bg-white/85 px-4 py-2.5 text-sm text-[#1F1B24] outline-none focus:border-[#9D174D]"
                required
              />
            </div>
            <div>
              <label htmlFor="raahi-new-corridor" className="block text-xs font-bold text-[#1F1B24] mb-1">
                Primary Pune Corridor
              </label>
              <select
                id="raahi-new-corridor"
                value={newCorridor}
                onChange={(e) => setNewCorridor(e.target.value)}
                className="w-full rounded-full border border-white/95 bg-white/85 px-4 py-2.5 text-sm text-[#1F1B24] outline-none focus:border-[#9D174D]"
              >
                {PUNE_CORRIDORS.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="raahi-new-inst" className="block text-xs font-bold text-[#1F1B24] mb-1">
                Campus / Collective (optional)
              </label>
              <input
                id="raahi-new-inst"
                type="text"
                value={newInstitution}
                onChange={(e) => setNewInstitution(e.target.value)}
                placeholder="e.g. Fergusson College"
                className="w-full rounded-full border border-white/95 bg-white/85 px-4 py-2.5 text-sm text-[#1F1B24] outline-none focus:border-[#9D174D]"
              />
            </div>
            <div>
              <label htmlFor="raahi-new-phone" className="block text-xs font-bold text-[#1F1B24] mb-1">
                Emergency Contact (optional)
              </label>
              <input
                id="raahi-new-phone"
                type="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="+91-98..."
                className="w-full rounded-full border border-white/95 bg-white/85 px-4 py-2.5 text-sm text-[#1F1B24] outline-none focus:border-[#9D174D]"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={creating || !newName.trim()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#1F1B24] px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-[#9D174D] transition-colors disabled:opacity-50 cursor-pointer"
          >
            <span>{creating ? 'Generating Individual ID…' : 'Create Tier-1 ID & Enter'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-2xl bg-red-50/90 px-4 py-2.5 text-xs font-semibold text-red-700"
        >
          {error}
        </p>
      )}
    </div>
  );
}
