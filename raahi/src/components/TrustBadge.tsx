'use client';

import React, { useState } from 'react';
import { Award, Check, Fingerprint, Shield, ShieldCheck, UserPlus } from 'lucide-react';
import { usePersona } from '@/context/PersonaContext';
import type { Profile } from '@/types/raahi';

export interface TrustBadgeProps {
  profile?: Profile | null;
  profileId?: string;
  showVouchButton?: boolean;
  compact?: boolean;
  onVouched?: (updated: Profile) => void;
  className?: string;
}

export function TrustBadge({
  profile,
  profileId,
  showVouchButton = true,
  compact = false,
  onVouched,
  className = '',
}: TrustBadgeProps) {
  const { personas, activePersona, hasVouchedFor, vouchForPeer, t } = usePersona();
  const [isVouching, setIsVouching] = useState(false);
  const [vouchError, setVouchError] = useState<string | null>(null);

  const targetId = profile?.id ?? profileId;
  const resolved =
    (targetId ? personas.find((p) => p.id === targetId) : undefined) ??
    profile ??
    null;

  if (!resolved) {
    return null;
  }

  const tier = resolved.trust_tier;
  const isSelf = activePersona?.id === resolved.id;
  const alreadyVouched = hasVouchedFor(resolved.id);
  const actorCanVouch =
    Boolean(activePersona) &&
    activePersona?.role !== 'admin' &&
    (activePersona?.trust_tier ?? 1) >= 2 &&
    !isSelf;

  const badgeLabel =
    tier === 3
      ? t('trust.tier3Badge')
      : tier === 2
        ? t('trust.tier2Badge')
        : t('trust.tier1Badge');

  const badgeStyle =
    tier === 3
      ? 'bg-rose-50/90 text-[#9D174D] border-rose-200/80'
      : tier === 2
        ? 'bg-emerald-50/90 text-[#059669] border-emerald-200/80'
        : 'bg-amber-50/90 text-[#D97706] border-amber-200/80';

  const handleVouch = async () => {
    if (isVouching || alreadyVouched || isSelf) return;
    setIsVouching(true);
    setVouchError(null);
    try {
      const updated = await vouchForPeer(resolved.id);
      onVouched?.(updated);
    } catch (e) {
      setVouchError(e instanceof Error ? e.message : 'Could not submit vouch.');
    } finally {
      setIsVouching(false);
    }
  };

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1.5 ${className}`}
      data-trust-tier={tier}
    >
      <span
        className={`inline-flex items-center gap-1 rounded-full font-semibold border ${
          compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
        } ${badgeStyle}`}
      >
        {tier === 3 ? (
          <Award className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden="true" />
        ) : tier === 2 ? (
          <ShieldCheck className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden="true" />
        ) : (
          <Shield className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden="true" />
        )}
        <span>{badgeLabel}</span>
      </span>

      {resolved.aadhaar_verified && !compact && (
        <span className="inline-flex items-center gap-1 rounded-full bg-white/85 border border-white px-2.5 py-1 text-[11px] font-semibold text-[#059669]">
          <Fingerprint className="h-3 w-3" aria-hidden="true" />
          Aadhaar Verified
        </span>
      )}

      <span
        className={`inline-flex items-center rounded-full bg-white/80 border border-white text-[#6C6474] font-medium ${
          compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
        }`}
      >
        {resolved.vouch_count} {t('trust.vouchesCount')}
      </span>

      {tier === 1 && !compact && (
        <span className="text-[11px] font-medium text-[#D97706]">
          {t('trust.vouchesNeeded')}
        </span>
      )}

      {showVouchButton && actorCanVouch && (
        alreadyVouched ? (
          <span
            data-testid="vouched-pill"
            className={`inline-flex items-center gap-1 rounded-full font-semibold bg-emerald-50 text-[#059669] border border-emerald-200/80 ${
              compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
            }`}
          >
            <Check className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden="true" />
            <span>Vouched</span>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => void handleVouch()}
            disabled={isVouching}
            className={`inline-flex items-center gap-1 rounded-full font-semibold transition-all cursor-pointer disabled:opacity-60 ${
              compact
                ? 'px-2.5 py-0.5 text-[11px] bg-white text-[#9D174D] border border-[#9D174D]/20 hover:bg-rose-50'
                : 'px-3 py-1 text-xs bg-[#9D174D] text-white hover:bg-[#831843] shadow-xs'
            }`}
          >
            <UserPlus className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden="true" />
            <span>{isVouching ? '...' : t('trust.vouchForPeer')}</span>
          </button>
        )
      )}

      {vouchError && (
        <span className="text-[11px] font-medium text-[#DC2626]" role="alert">
          {vouchError}
        </span>
      )}
    </div>
  );
}

export default TrustBadge;
