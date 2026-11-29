'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Lock, Users } from 'lucide-react';
import TrustBadge from '@/components/TrustBadge';
import { usePersona } from '@/context/PersonaContext';
import { raahiDb, subscribeTable } from '@/lib/supabase';
import { PUNE_CORRIDORS, type CommutePod } from '@/types/raahi';

export default function PodsPage() {
  const { activePersona, personas, t } = usePersona();
  const [pods, setPods] = useState<CommutePod[]>([]);
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [corridor, setCorridor] = useState<string>(PUNE_CORRIDORS[0].name);
  const [departure, setDeparture] = useState('8:30 PM Today');
  const [maxMembers, setMaxMembers] = useState(4);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setPods(await raahiDb.getCommutePods());
    } catch {
      // keep previous state
    }
  }, []);

  useEffect(() => {
    const kick = window.setTimeout(() => void load(), 0);
    const off = subscribeTable('commute_pods', () => {
      void load();
    });
    return () => {
      window.clearTimeout(kick);
      off();
    };
  }, [load]);

  const isTier2 = (activePersona?.trust_tier ?? 1) >= 2;
  const nameOf = (id: string) => personas.find((p) => p.id === id)?.display_name ?? 'Member';

  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    }
  };

  const create = (event: React.FormEvent) => {
    event.preventDefault();
    if (!activePersona || !isTier2 || !origin.trim() || !destination.trim()) return;
    void run(async () => {
      await raahiDb.createCommutePod({
        creator_id: activePersona.id,
        origin_label: origin.trim(),
        destination_label: destination.trim(),
        corridor,
        departure_time: departure.trim() || 'Tonight',
        max_members: maxMembers,
      });
      setOrigin('');
      setDestination('');
    });
  };

  return (
    <div className="space-y-5">
      <header className="sense-glass sense-art-sage rounded-[28px] p-6 space-y-1.5">
        <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-[#1F1B24]">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-[#059669] shadow-2xs">
            <Users className="h-5 w-5" aria-hidden="true" />
          </span>
          {t('pods.title')}
        </h1>
        <p className="text-sm text-[#5C5563]">{t('pods.subtitle')}</p>
      </header>

      {activePersona && !isTier2 && (
        <section
          className="sense-glass-strong space-y-3 rounded-[28px] border-2 border-amber-300/80 bg-amber-50/75 p-5"
          data-testid="tier2-gate"
        >
          <h2 className="flex items-center gap-2 text-base font-bold text-amber-950">
            <Lock className="h-4 w-4" aria-hidden="true" />
            {t('pods.tier2GateHeading')}
          </h2>
          <p className="text-sm text-amber-900">{t('pods.tier2GateExplanation')}</p>
          <TrustBadge profile={activePersona} showVouchButton={false} />
          <p className="text-xs font-semibold text-amber-800">{t('pods.tier2GateCta')}</p>
        </section>
      )}

      {isTier2 && (
        <form
          onSubmit={create}
          className="sense-glass-strong grid gap-3.5 rounded-[28px] p-5 sm:grid-cols-2"
        >
          <h2 className="text-base font-bold text-[#1F1B24] sm:col-span-2">{t('pods.createHeading')}</h2>
          <label className="space-y-1 text-xs font-semibold text-[#6C6474]">
            {t('pods.originLabel')}
            <input
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              className="w-full rounded-2xl border border-white bg-white/80 px-3.5 py-2 text-sm font-normal text-[#1F1B24] outline-none focus:border-[#E06A5A]"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#6C6474]">
            {t('pods.destinationLabel')}
            <input
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="w-full rounded-2xl border border-white bg-white/80 px-3.5 py-2 text-sm font-normal text-[#1F1B24] outline-none focus:border-[#E06A5A]"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#6C6474]">
            {t('pods.corridorLabel')}
            <select
              value={corridor}
              onChange={(e) => setCorridor(e.target.value)}
              className="w-full rounded-2xl border border-white bg-white/80 px-3.5 py-2 text-sm font-normal text-[#1F1B24] outline-none"
            >
              {PUNE_CORRIDORS.map((c) => (
                <option key={c.name}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#6C6474]">
            {t('pods.departureLabel')}
            <input
              value={departure}
              onChange={(e) => setDeparture(e.target.value)}
              className="w-full rounded-2xl border border-white bg-white/80 px-3.5 py-2 text-sm font-normal text-[#1F1B24] outline-none"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#6C6474]">
            {t('pods.maxMembersLabel')}
            <input
              type="number"
              min={2}
              max={8}
              value={maxMembers}
              onChange={(e) => setMaxMembers(Math.min(8, Math.max(2, Number(e.target.value) || 4)))}
              className="w-full rounded-2xl border border-white bg-white/80 px-3.5 py-2 text-sm font-normal text-[#1F1B24] outline-none"
            />
          </label>
          <button
            type="submit"
            className="self-end rounded-full bg-[#9D174D] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#831843] transition-colors cursor-pointer"
          >
            {t('pods.createButton')}
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="rounded-2xl bg-red-50/90 px-4 py-2.5 text-xs font-semibold text-red-700">
          {error}
        </p>
      )}

      <ul className="grid gap-3.5 sm:grid-cols-2">
        {pods
          .filter((pod) => pod.status !== 'completed')
          .map((pod) => {
            const joined = !!activePersona && pod.member_ids.includes(activePersona.id);
            const full = pod.member_ids.length >= pod.max_members;
            return (
              <li
                key={pod.id}
                data-testid="pod-card"
                className="sense-glass space-y-2.5 rounded-[24px] p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-[#1F1B24]">
                    {pod.origin_label} → {pod.destination_label}
                  </p>
                  <span className="shrink-0 rounded-full bg-emerald-50/90 border border-emerald-200/80 px-2.5 py-0.5 text-[11px] font-bold text-[#059669]">
                    {pod.member_ids.length}/{pod.max_members} {t('pods.seatsLabel')}
                  </span>
                </div>
                <p className="text-xs text-[#6C6474]">
                  {pod.corridor} • {pod.departure_time}
                </p>
                <p className="text-xs text-[#5C5563]">{pod.member_ids.map(nameOf).join(', ')}</p>
                {isTier2 && activePersona && (
                  <button
                    type="button"
                    disabled={!joined && full}
                    onClick={() =>
                      void run(() =>
                        joined
                          ? raahiDb.leaveCommutePod(pod.id, activePersona.id)
                          : raahiDb.joinCommutePod(pod.id, activePersona.id)
                      )
                    }
                    className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer ${
                      joined
                        ? 'border border-[#9D174D]/40 bg-white text-[#9D174D] hover:bg-rose-50'
                        : 'bg-[#059669] text-white hover:bg-emerald-700'
                    }`}
                  >
                    {joined ? t('pods.leaveButton') : full ? t('pods.fullButton') : t('pods.joinButton')}
                  </button>
                )}
              </li>
            );
          })}
      </ul>
    </div>
  );
}
