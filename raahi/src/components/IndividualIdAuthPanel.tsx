'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock3,
  Fingerprint,
  KeyRound,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { usePersona } from '@/context/PersonaContext';
import {
  DEMO_AADHAAR_OTP,
  DEMO_VALID_AADHAAR,
  getMaskedAadhaarLast4,
  isValidAadhaarNumber,
} from '@/lib/aadhaar';
import {
  DEMO_MEMBER_PASSCODE,
  getMemberCode,
  resolveMemberByQuery,
} from '@/lib/memberId';
import { PUNE_CORRIDORS, type Profile, type VerificationMethod } from '@/types/raahi';

interface IndividualIdAuthPanelProps {
  nextPath?: string;
  onSuccess?: () => void;
  compact?: boolean;
}

type AuthTab = 'login' | 'signup';

function tierLabel(profile: Profile): string {
  if (profile.verification_status === 'pending_moderator') return 'Pending Approval';
  if (profile.verification_status === 'rejected') return 'Declined';
  if (profile.trust_tier === 3) return 'T3 Moderator';
  if (profile.trust_tier === 2) return 'T2 Verifier';
  return 'T1 Community';
}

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
    registerAccount,
    refreshPersonas,
    logout,
  } = usePersona();

  const [tab, setTab] = useState<AuthTab>('login');
  const [memberQuery, setMemberQuery] = useState<string>('');
  const [passcode, setPasscode] = useState<string>(DEMO_MEMBER_PASSCODE);
  const [selectedId, setSelectedId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [pendingApplicantId, setPendingApplicantId] = useState<string | null>(null);
  const [checkingPending, setCheckingPending] = useState(false);

  // Strict Sign-Up state (Aadhaar or Moderator verification mandatory)
  const [signupName, setSignupName] = useState('');
  const [signupCorridor, setSignupCorridor] = useState<string>(PUNE_CORRIDORS[0].name);
  const [signupInstitution, setSignupInstitution] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [verifyMethod, setVerifyMethod] = useState<VerificationMethod>('aadhaar');

  // Aadhaar e-KYC states
  const [aadhaarInput, setAadhaarInput] = useState('');
  const [womanConfirmed, setWomanConfirmed] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState('');

  // Moderator verification request state
  const [moderatorNote, setModeratorNote] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [idProofType, setIdProofType] = useState('College / Hostel ID');
  const [idProofNumber, setIdProofNumber] = useState('');
  const [referenceContact, setReferenceContact] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const matchedProfile: Profile | null = useMemo(() => {
    if (memberQuery.trim()) {
      return resolveMemberByQuery(memberQuery, personas);
    }
    if (selectedId) {
      return personas.find((p) => p.id === selectedId) ?? null;
    }
    return null;
  }, [memberQuery, selectedId, personas]);

  const livePendingApplicant: Profile | null = useMemo(() => {
    if (!pendingApplicantId) return null;
    return personas.find((p) => p.id === pendingApplicantId) ?? null;
  }, [pendingApplicantId, personas]);

  const tier3Moderators = useMemo(
    () =>
      personas.filter(
        (p) =>
          (p.trust_tier === 3 || p.role === 'admin') &&
          p.verification_status !== 'pending_moderator'
      ),
    [personas]
  );

  const navigateAfterAuth = (profile?: Profile) => {
    onSuccess?.();
    if (profile?.role === 'admin') {
      router.push('/civic');
      return;
    }
    router.push(nextPath.startsWith('/') ? nextPath : '/hub');
  };

  const attemptLogin = (profile: Profile) => {
    setError(null);
    if (!passcode.trim() || passcode.trim().length < 4) {
      setError(`Enter member passcode (demo accounts use ${DEMO_MEMBER_PASSCODE}).`);
      return;
    }
    const res = loginWithPersona(profile.id);
    if (!res.ok) {
      if (res.reason === 'pending_moderator') {
        setPendingApplicantId(profile.id);
        return;
      }
      if (res.reason === 'rejected') {
        setError('This verification request was declined by a Local Moderator.');
        return;
      }
      setError('Member ID not found.');
      return;
    }
    setPendingApplicantId(null);
    navigateAfterAuth(profile);
  };

  const handleExistingLogin = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!matchedProfile) {
      setError(
        'Member ID not found. Enter a code like RAAHI-01, a full name, or pick a demo account below.'
      );
      return;
    }
    attemptLogin(matchedProfile);
  };

  const handleQuickFillDemo = (profile: Profile) => {
    setError(null);
    setSelectedId(profile.id);
    setMemberQuery(getMemberCode(profile));
    setPasscode(DEMO_MEMBER_PASSCODE);
  };

  const handleDirectDemoLogin = (profile: Profile) => {
    setError(null);
    setSelectedId(profile.id);
    setMemberQuery(getMemberCode(profile));
    setPasscode(DEMO_MEMBER_PASSCODE);
    const res = loginWithPersona(profile.id);
    if (!res.ok) {
      if (res.reason === 'pending_moderator') {
        setPendingApplicantId(profile.id);
        return;
      }
      setError('This verification request was declined.');
      return;
    }
    navigateAfterAuth(profile);
  };

  const handleRecheckApproval = async () => {
    if (!pendingApplicantId) return;
    setCheckingPending(true);
    setError(null);
    try {
      await refreshPersonas();
      const res = loginWithPersona(pendingApplicantId);
      if (res.ok) {
        setPendingApplicantId(null);
        navigateAfterAuth(res.profile);
      } else if (res.reason === 'pending_moderator') {
        setError('Still awaiting approval from a Tier-3 Local Moderator.');
      } else if (res.reason === 'rejected') {
        setError('This request was declined by a Local Moderator.');
      }
    } finally {
      setCheckingPending(false);
    }
  };

  const handleSendOtp = () => {
    setError(null);
    if (!isValidAadhaarNumber(aadhaarInput)) {
      setError(
        `Enter a valid 12-digit Verhoeff Aadhaar number (or click "Use Test Aadhaar": ${DEMO_VALID_AADHAAR}).`
      );
      return;
    }
    setOtpSent(true);
  };

  const handleSignUpSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const trimmedName = signupName.trim();
    if (!trimmedName) {
      setError('Enter your full name or community alias.');
      return;
    }

    if (verifyMethod === 'aadhaar') {
      if (!isValidAadhaarNumber(aadhaarInput)) {
        setError(
          `Valid 12-digit Aadhaar verification is required (sandbox test: ${DEMO_VALID_AADHAAR}).`
        );
        return;
      }
      if (!womanConfirmed) {
        setError('Confirm Aadhaar e-KYC women verification to unlock instant access.');
        return;
      }
      if (otpInput.trim() !== DEMO_AADHAAR_OTP) {
        setError(`Enter the 6-digit UIDAI verification OTP (demo OTP: ${DEMO_AADHAAR_OTP}).`);
        return;
      }
    } else {
      const digits = mobileNumber.replace(/\D/g, '').replace(/^91/, '');
      if (!/^[6-9]\d{9}$/.test(digits)) {
        setError('Enter a valid 10-digit Indian mobile number so the moderator can reach you.');
        return;
      }
      if (idProofNumber.trim().length < 4) {
        setError('Enter your college / hostel / workplace ID number (at least 4 characters).');
        return;
      }
      if (referenceContact.trim().length < 6) {
        setError('Add a reference person (name and phone) who can confirm you, e.g. hostel warden or batchmate.');
        return;
      }
      if (moderatorNote.trim().length < 6) {
        setError(
          'Provide a short campus/hostel/local reference note so a Tier-3 Local Moderator can verify you.'
        );
        return;
      }
    }

    const structuredModeratorNote =
      verifyMethod === 'moderator'
        ? [
            `Mobile: +91-${mobileNumber.replace(/\D/g, '').replace(/^91/, '')}`,
            `ID (${idProofType}): ${idProofNumber.trim()}`,
            `Reference: ${referenceContact.trim()}`,
            `Note: ${moderatorNote.trim()}`,
          ].join(' | ')
        : null;

    setSubmitting(true);
    try {
      const result = await registerAccount({
        display_name: trimmedName,
        home_corridor: signupCorridor,
        institution_name: signupInstitution.trim() || null,
        trusted_contact_phone: signupPhone.trim() || '+91-9822000000',
        verification_method: verifyMethod,
        aadhaar_verified: verifyMethod === 'aadhaar',
        aadhaar_last4:
          verifyMethod === 'aadhaar' ? getMaskedAadhaarLast4(aadhaarInput) : null,
        moderator_note: structuredModeratorNote,
      });

      if (result.entered) {
        navigateAfterAuth();
      } else {
        setPendingApplicantId(result.profile.id);
      }
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Could not complete verification right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Strict Waiting Gate for Moderator-Verification Applicants
  if (livePendingApplicant) {
    const approvedNow = livePendingApplicant.verification_status === 'approved';
    const declinedNow = livePendingApplicant.verification_status === 'rejected';
    return (
      <div
        data-testid="pending-moderator-gate"
        className={`sense-glass-strong rounded-[28px] ${
          compact ? 'p-5 sm:p-6' : 'p-6 sm:p-7'
        } space-y-4 text-[#1F1B24]`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-11 w-11 items-center justify-center rounded-full shrink-0 ${
                approvedNow
                  ? 'bg-emerald-100 text-[#059669]'
                  : declinedNow
                    ? 'bg-red-100 text-[#DC2626]'
                    : 'bg-amber-100 text-[#D97706]'
              }`}
            >
              {approvedNow ? (
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Clock3 className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#9D174D]">
                {getMemberCode(livePendingApplicant)} · Moderator Queue
              </p>
              <h3 className="text-lg font-extrabold text-[#1F1B24]">
                {approvedNow
                  ? 'Approved! Welcome to Raahi'
                  : declinedNow
                    ? 'Verification Declined'
                    : 'Waiting for Local Moderator Verification'}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setPendingApplicantId(null);
              setError(null);
            }}
            className="rounded-full border border-[#1F1B24]/15 bg-white px-3 py-1 text-xs font-semibold text-[#5C5563] hover:text-[#1F1B24] cursor-pointer"
          >
            Back
          </button>
        </div>

        <div className="rounded-2xl border border-white bg-white/80 p-4 space-y-2 text-xs">
          <p className="font-bold text-sm text-[#1F1B24]">
            {livePendingApplicant.display_name} ({livePendingApplicant.home_corridor})
          </p>
          {livePendingApplicant.moderator_note && (
            <p className="text-[#5C5563]">
              <strong>Reference:</strong> {livePendingApplicant.moderator_note}
            </p>
          )}
          <p className="text-[#6C6474]">
            {approvedNow
              ? 'A Tier-3 Local Moderator approved your request. Click below to enter at Tier 1 (Community).'
              : 'Without Aadhaar e-KYC, access remains locked until a Tier-3 Local Moderator verifies your application.'}
          </p>
        </div>

        {!approvedNow && !declinedNow && (
          <div className="rounded-2xl bg-white/60 border border-white px-4 py-3 text-xs space-y-1">
            <p className="font-bold text-[#1F1B24]">
              Active Tier-3 Local Moderators who can approve you:
            </p>
            <p className="text-[#5C5563]">
              {tier3Moderators
                .map((m) => `${m.display_name} (${getMemberCode(m)})`)
                .join(' · ')}
            </p>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-2xl bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900">
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={checkingPending || declinedNow}
            onClick={() => void handleRecheckApproval()}
            className="inline-flex items-center gap-2 rounded-full bg-[#1F1B24] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#9D174D] transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${checkingPending ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{approvedNow ? 'Enter Hub Now' : 'Check Approval Status & Enter'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPendingApplicantId(null);
              setTab('signup');
              setVerifyMethod('aadhaar');
              setSignupName(livePendingApplicant.display_name);
              setError(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#9D174D]/25 bg-white px-4 py-2.5 text-xs font-bold text-[#9D174D] hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <Fingerprint className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Switch to Instant Aadhaar Verification</span>
          </button>
        </div>
      </div>
    );
  }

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
              Signed in · {getMemberCode(activePersona)} · {tierLabel(activePersona)}
            </p>
            <p className="truncate text-sm font-bold text-[#1F1B24]">
              {activePersona.display_name}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigateAfterAuth(activePersona)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1B24] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#31293B] transition-colors cursor-pointer"
            >
              <span>{activePersona.role === 'admin' ? 'Continue to Civic Pulse' : 'Continue to Hub'}</span>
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
          aria-label="Member Authentication Mode"
          className="inline-flex rounded-full border border-white/90 bg-white/60 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            onClick={() => {
              setTab('login');
              setError(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              tab === 'login'
                ? 'bg-[#1F1B24] text-white shadow-xs'
                : 'text-[#5C5563] hover:text-[#1F1B24]'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            Sign In (Member / Demo)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'signup'}
            onClick={() => {
              setTab('signup');
              setError(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              tab === 'signup'
                ? 'bg-[#1F1B24] text-white shadow-xs'
                : 'text-[#5C5563] hover:text-[#1F1B24]'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Verified Sign Up
          </button>
        </div>
        <span className="text-[11px] font-semibold text-[#6C6474]">
          {personas.length} Pune profiles
        </span>
      </div>

      {tab === 'login' ? (
        <form onSubmit={handleExistingLogin} className="space-y-4">
          <div className="grid gap-2.5 sm:grid-cols-12">
            <div className="sm:col-span-7">
              <label
                htmlFor="raahi-member-id-input"
                className="block text-xs font-bold text-[#1F1B24] mb-1"
              >
                Individual Raahi ID or Name
              </label>
              <input
                id="raahi-member-id-input"
                type="text"
                value={memberQuery}
                onChange={(e) => {
                  setMemberQuery(e.target.value);
                  setSelectedId('');
                  setError(null);
                }}
                placeholder="e.g. RAAHI-01, Meera, or RAAHI-09"
                className="w-full rounded-full border border-white/95 bg-white/85 px-4 py-2.5 text-sm font-medium text-[#1F1B24] placeholder:text-[#8E8696] outline-none focus:border-[#9D174D] focus:bg-white transition-colors"
                autoComplete="off"
              />
            </div>
            <div className="sm:col-span-5">
              <label
                htmlFor="raahi-member-passcode"
                className="block text-xs font-bold text-[#1F1B24] mb-1"
              >
                Member Passcode
              </label>
              <input
                id="raahi-member-passcode"
                type="password"
                value={passcode}
                onChange={(e) => {
                  setPasscode(e.target.value);
                  setError(null);
                }}
                placeholder={`Demo: ${DEMO_MEMBER_PASSCODE}`}
                className="w-full rounded-full border border-white/95 bg-white/85 px-4 py-2.5 text-sm font-medium text-[#1F1B24] outline-none focus:border-[#9D174D] focus:bg-white transition-colors"
              />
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
                    {matchedProfile.aadhaar_verified ? ' · Aadhaar e-KYC ✓' : ' · Moderator Path'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold border ${
                    matchedProfile.verification_status === 'pending_moderator'
                      ? 'bg-amber-50 text-[#D97706] border-amber-200/80'
                      : matchedProfile.trust_tier === 3
                        ? 'bg-rose-50 text-[#9D174D] border-rose-200/80'
                        : matchedProfile.trust_tier === 2
                          ? 'bg-emerald-50 text-[#059669] border-emerald-200/80'
                          : 'bg-amber-50 text-[#D97706] border-amber-200/80'
                  }`}
                >
                  {matchedProfile.trust_tier >= 2 ? (
                    <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {tierLabel(matchedProfile)}
                </span>
                <button
                  type="submit"
                  disabled={isLoadingPersonas}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1B24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9D174D] transition-colors cursor-pointer"
                >
                  <span>
                    {matchedProfile.verification_status === 'pending_moderator'
                      ? 'Check Status'
                      : `Sign in as ${matchedProfile.display_name.split(' ')[0]}`}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {!matchedProfile && (
            <button
              type="submit"
              disabled={isLoadingPersonas || !memberQuery.trim()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#1F1B24] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#9D174D] disabled:opacity-45 transition-colors cursor-pointer"
            >
              <span>Sign In to Single Session</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          {/* Demo Accounts Quick-Login Strip */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#5C5563]">
                Seeded Demo Accounts (Passcode: <code className="font-mono font-bold text-[#9D174D]">{DEMO_MEMBER_PASSCODE}</code> · 1 session per device)
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 max-h-[225px] overflow-y-auto pr-1">
              {isLoadingPersonas && personas.length === 0 ? (
                <p className="text-xs text-[#6C6474] col-span-2 py-2">
                  Loading Pune accounts…
                </p>
              ) : (
                personas.map((persona) => {
                  const code = getMemberCode(persona);
                  const selected = matchedProfile?.id === persona.id;
                  const isPending = persona.verification_status === 'pending_moderator';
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
                        onClick={() => handleQuickFillDemo(persona)}
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-[10px] font-bold text-[#9D174D]">
                            {code}
                          </span>
                          <span
                            className={`text-[10px] font-bold ${
                              isPending
                                ? 'text-[#D97706]'
                                : persona.trust_tier === 3
                                  ? 'text-[#9D174D]'
                                  : persona.trust_tier === 2
                                    ? 'text-[#059669]'
                                    : 'text-[#6C6474]'
                            }`}
                          >
                            {tierLabel(persona)}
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
                        onClick={() => handleDirectDemoLogin(persona)}
                        className="shrink-0 rounded-full bg-[#1F1B24]/8 px-2.5 py-1 text-[11px] font-bold text-[#1F1B24] hover:bg-[#1F1B24] hover:text-white transition-colors cursor-pointer"
                      >
                        {isPending ? 'Status' : 'Sign in'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSignUpSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="raahi-new-name" className="block text-xs font-bold text-[#1F1B24] mb-1">
                Full Name or Community Alias
              </label>
              <input
                id="raahi-new-name"
                type="text"
                value={signupName}
                onChange={(e) => setSignupName(e.target.value)}
                placeholder="e.g. Priya Sawant"
                className="w-full rounded-full border border-white/95 bg-white/85 px-4 py-2 text-sm text-[#1F1B24] outline-none focus:border-[#9D174D]"
                required
              />
            </div>
            <div>
              <label htmlFor="raahi-new-corridor" className="block text-xs font-bold text-[#1F1B24] mb-1">
                Primary Pune Corridor
              </label>
              <select
                id="raahi-new-corridor"
                value={signupCorridor}
                onChange={(e) => setSignupCorridor(e.target.value)}
                className="w-full rounded-full border border-white/95 bg-white/85 px-4 py-2 text-sm text-[#1F1B24] outline-none focus:border-[#9D174D]"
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
                value={signupInstitution}
                onChange={(e) => setSignupInstitution(e.target.value)}
                placeholder="e.g. COEP / Fergusson Hostel"
                className="w-full rounded-full border border-white/95 bg-white/85 px-4 py-2 text-sm text-[#1F1B24] outline-none focus:border-[#9D174D]"
              />
            </div>
            <div>
              <label htmlFor="raahi-new-phone" className="block text-xs font-bold text-[#1F1B24] mb-1">
                Emergency Contact (optional)
              </label>
              <input
                id="raahi-new-phone"
                type="tel"
                value={signupPhone}
                onChange={(e) => setSignupPhone(e.target.value)}
                placeholder="+91-98..."
                className="w-full rounded-full border border-white/95 bg-white/85 px-4 py-2 text-sm text-[#1F1B24] outline-none focus:border-[#9D174D]"
              />
            </div>
          </div>

          {/* Mandatory Verification Gate Chooser */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#1F1B24]">
              Choose Required Verification Method
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setVerifyMethod('aadhaar');
                  setError(null);
                }}
                aria-pressed={verifyMethod === 'aadhaar'}
                className={`rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                  verifyMethod === 'aadhaar'
                    ? 'border-[#059669] bg-emerald-50/75 shadow-xs'
                    : 'border-white/90 bg-white/60 hover:bg-white/85'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#059669]">
                  <Fingerprint className="h-4 w-4" aria-hidden="true" />
                  <span>Aadhaar Women e-KYC</span>
                </div>
                <p className="mt-1 text-[11px] text-[#5C5563]">
                  Instant access at <strong>Tier 2 Verifier</strong>. Eligible later for Tier-3 Moderator promotion.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setVerifyMethod('moderator');
                  setError(null);
                }}
                aria-pressed={verifyMethod === 'moderator'}
                className={`rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                  verifyMethod === 'moderator'
                    ? 'border-[#9D174D] bg-rose-50/75 shadow-xs'
                    : 'border-white/90 bg-white/60 hover:bg-white/85'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#9D174D]">
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Local Moderator Review</span>
                </div>
                <p className="mt-1 text-[11px] text-[#5C5563]">
                  Wait in queue until a Tier-3 Local Moderator approves you at <strong>Tier 1 Community</strong>.
                </p>
              </button>
            </div>
          </div>

          {verifyMethod === 'aadhaar' ? (
            <div className="rounded-2xl border border-emerald-200/80 bg-white/75 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="raahi-aadhaar-input" className="text-xs font-bold text-[#1F1B24]">
                  12-Digit Aadhaar Number (Zero-PII Verified)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setAadhaarInput(DEMO_VALID_AADHAAR);
                    setWomanConfirmed(true);
                    setOtpSent(true);
                    setOtpInput(DEMO_AADHAAR_OTP);
                    setError(null);
                  }}
                  className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-[#059669] hover:bg-emerald-100 cursor-pointer"
                >
                  Use Sandbox Test Aadhaar
                </button>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="raahi-aadhaar-input"
                  type="text"
                  inputMode="numeric"
                  value={aadhaarInput}
                  onChange={(e) => setAadhaarInput(e.target.value)}
                  placeholder={`e.g. ${DEMO_VALID_AADHAAR}`}
                  className="flex-1 rounded-full border border-white bg-white px-4 py-2 font-mono text-sm text-[#1F1B24] outline-none focus:border-[#059669]"
                />
                <button
                  type="button"
                  onClick={handleSendOtp}
                  className="rounded-full bg-[#1F1B24] px-4 py-2 text-xs font-bold text-white hover:bg-[#059669] transition-colors cursor-pointer shrink-0"
                >
                  {otpSent ? 'OTP Sent ✓' : 'Send UIDAI OTP'}
                </button>
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-[#1F1B24] cursor-pointer">
                <input
                  type="checkbox"
                  checked={womanConfirmed}
                  onChange={(e) => setWomanConfirmed(e.target.checked)}
                  className="accent-[#059669]"
                />
                <span>
                  I confirm DigiLocker / UIDAI e-KYC verifies my gender as Woman (raw Aadhaar is never stored).
                </span>
              </label>
              {otpSent && (
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="raahi-aadhaar-otp" className="text-xs font-bold text-[#1F1B24]">
                    Enter OTP:
                  </label>
                  <input
                    id="raahi-aadhaar-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    placeholder={`Demo OTP: ${DEMO_AADHAAR_OTP}`}
                    className="w-40 rounded-full border border-emerald-300 bg-white px-3.5 py-1.5 font-mono text-xs text-[#1F1B24] outline-none"
                  />
                  <span className="text-[11px] text-[#059669] font-semibold">
                    Sandbox OTP: {DEMO_AADHAAR_OTP}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-rose-200/80 bg-white/75 p-4 space-y-3">
              <p className="text-xs font-bold text-[#1F1B24]">
                Identity details for Tier-3 Moderator review (shared only with moderators)
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <label className="block text-[11px] font-semibold text-[#6C6474]">
                  Mobile Number *
                  <input
                    id="raahi-mod-mobile"
                    type="tel"
                    inputMode="numeric"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="10-digit mobile, e.g. 98XXXXXX10"
                    className="mt-1 w-full rounded-2xl border border-white bg-white px-3.5 py-2 text-xs text-[#1F1B24] outline-none focus:border-[#9D174D]"
                  />
                </label>
                <label className="block text-[11px] font-semibold text-[#6C6474]">
                  ID Proof Type *
                  <select
                    value={idProofType}
                    onChange={(e) => setIdProofType(e.target.value)}
                    className="mt-1 w-full rounded-2xl border border-white bg-white px-3 py-2 text-xs text-[#1F1B24] outline-none"
                  >
                    <option>College / Hostel ID</option>
                    <option>Employer / Office ID</option>
                    <option>PG Rent Agreement No.</option>
                    <option>Voter ID / Driving Licence</option>
                  </select>
                </label>
                <label className="block text-[11px] font-semibold text-[#6C6474]">
                  ID Number *
                  <input
                    id="raahi-mod-idnumber"
                    value={idProofNumber}
                    onChange={(e) => setIdProofNumber(e.target.value)}
                    placeholder="e.g. COEP/21/IT/0457"
                    className="mt-1 w-full rounded-2xl border border-white bg-white px-3.5 py-2 text-xs text-[#1F1B24] outline-none focus:border-[#9D174D]"
                  />
                </label>
                <label className="block text-[11px] font-semibold text-[#6C6474]">
                  Reference Person (name &amp; phone) *
                  <input
                    id="raahi-mod-reference"
                    value={referenceContact}
                    onChange={(e) => setReferenceContact(e.target.value)}
                    placeholder="e.g. Hostel warden Mrs. Joshi 98XXXXXX22"
                    className="mt-1 w-full rounded-2xl border border-white bg-white px-3.5 py-2 text-xs text-[#1F1B24] outline-none focus:border-[#9D174D]"
                  />
                </label>
              </div>
              <label htmlFor="raahi-mod-note" className="block text-xs font-bold text-[#1F1B24]">
                Local Corridor Reference for Tier-3 Moderator Review
              </label>
              <textarea
                id="raahi-mod-note"
                rows={2}
                value={moderatorNote}
                onChange={(e) => setModeratorNote(e.target.value)}
                placeholder="Mention your hostel, college batch, PG street, or workplace so a local Pune Tier-3 moderator can verify you..."
                className="w-full rounded-2xl border border-white bg-white px-3.5 py-2 text-xs text-[#1F1B24] outline-none focus:border-[#9D174D]"
              />
              <p className="text-[11px] text-[#6C6474]">
                Access stays locked in a pending queue until approved by a Tier-3 Local Moderator.
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !signupName.trim()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#1F1B24] px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-[#9D174D] transition-colors disabled:opacity-50 cursor-pointer"
          >
            <span>
              {submitting
                ? 'Verifying…'
                : verifyMethod === 'aadhaar'
                  ? 'Verify Aadhaar & Enter Raahi (Tier 2)'
                  : 'Submit for Local Moderator Approval'}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      )}

      {error && (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-2xl bg-red-50/90 px-4 py-2.5 text-xs font-semibold text-red-700"
        >
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}
