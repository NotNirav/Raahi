'use client';

import React, { useState } from 'react';
import { Shield, ShieldCheck, UserPlus } from 'lucide-react';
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
  const { personas, vouchForPeer, t } = usePersona();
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

  const isTier2 = resolved.trust_tier === 2;

  const handleVouch = async () => {
    if (isVouching) return;
    setIsVouching(true);
    setVouchError(null);
    try {
      const updated = await vouchForPeer(resolved.id);
      onVouched?.(updated);
    } catch {
      setVouchError('Could not submit vouch.');
    } finally {
      setIsVouching(false);
    }
  };

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1.5 ${className}`}
      data-trust-tier={resolved.trust_tier}
    >
      <span
        className={`inline-flex items-center gap-1 rounded-full font-semibold border ${
          compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
        } ${
          isTier2
            ? 'bg-emerald-50/90 text-[#059669] border-emerald-200/80'
            : 'bg-amber-50/90 text-[#D97706] border-amber-200/80'
        }`}
      >
        {isTier2 ? (
          <ShieldCheck className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden="true" />
        ) : (
          <Shield className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden="true" />
        )}
        <span>{isTier2 ? t('trust.tier2Badge') : t('trust.tier1Badge')}</span>
      </span>

      <span
        className={`inline-flex items-center rounded-full bg-white/80 border border-white text-[#6C6474] font-medium ${
          compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
        }`}
      >
        {resolved.vouch_count} {t('trust.vouchesCount')}
      </span>

      {!isTier2 && !compact && (
        <span className="text-[11px] font-medium text-[#D97706]">
          {t('trust.vouchesNeeded')}
        </span>
      )}

      {showVouchButton && (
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
