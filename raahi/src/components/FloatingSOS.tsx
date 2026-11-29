'use client';

import React, { useState } from 'react';
import { BellRing, ShieldAlert, X } from 'lucide-react';
import { usePersona } from '@/context/PersonaContext';

export function FloatingSOS() {
  const { t, activePersona } = usePersona();
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <div className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-40 flex flex-col items-end gap-2">
      {notice && (
        <div
          role="status"
          className="max-w-xs rounded-2xl border border-[#F3E4DC] bg-[#FFFBF7] px-3.5 py-2.5 text-xs text-[#1F1720] shadow-lg flex items-start gap-2"
        >
          <span className="flex-1 leading-relaxed">{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Close SOS notice"
            className="rounded-md p-0.5 text-[#6B5B65] hover:bg-[#FFF5EF] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() =>
            setNotice(
              `Yellow Ping ready for ${activePersona?.display_name ?? 'commuter'} — live peer responder bridge activates in Pillar 2B.`
            )
          }
          className="inline-flex items-center gap-1.5 rounded-full bg-[#D97706] px-4 py-3 text-xs sm:text-sm font-bold text-white shadow-lg hover:bg-amber-700 transition-colors cursor-pointer min-h-[44px]"
        >
          <BellRing className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t('sos.yellowButton')}</span>
        </button>

        <button
          type="button"
          onClick={() =>
            setNotice(
              'Red SOS (5s cancel countdown + Police CAD dispatch + 2G SMS fallback) ready via /api/sos/dispatch.'
            )
          }
          className="inline-flex items-center gap-1.5 rounded-full bg-[#DC2626] px-4 py-3 text-xs sm:text-sm font-bold text-white shadow-lg hover:bg-red-700 transition-colors cursor-pointer min-h-[44px]"
        >
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t('sos.redButton')}</span>
        </button>
      </div>
    </div>
  );
}

export default FloatingSOS;
