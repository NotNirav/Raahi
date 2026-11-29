'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const loadSeqRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    const seq = ++loadSeqRef.current;
    try {
      const data = await raahiDb.getCommutePods();
      if (!mountedRef.current || seq !== loadSeqRef.current) return;
      setPods(data);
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
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await action();
      await load();
    } catch (e) {
      if (mountedRef.current) {
        setError(e instanceof Error ? e.message : 'Something went wrong.');
      }
    } finally {
      if (mountedRef.current) {
        setBusy(false);
      }
    }
  };

  const create = (event: React.FormEvent) => {
    event.preventDefault();
    if (!activePersona || !isTier2 || busy) return;
    if (!origin.trim() || !destination.trim()) {
      setError('Please enter both a starting point and a destination.');
      return;
    }
    void run(async () => {
      await raahiDb.createCommutePod({
        creator_id: activePersona.id,
        origin_label: origin.trim(),
        destination_label: destination.trim(),
        corridor,
        departure_time: departure.trim() || 'Tonight',
        max_members: maxMembers,
      });
      if (mountedRef.current) {
        setOrigin('');
        setDestination('');
      }
    });
  };

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[#9D174D]">
          <Users className="h-6 w-6" aria-hidden="true" />
          {t('pods.title')}
        </h1>
        <p className="text-sm text-[#6B5B65]">{t('pods.subtitle')}</p>
      </header>

      {activePersona && !isTier2 && (
        <section
          className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50 p-4"
          data-testid="tier2-gate"
        >
          <h2 className="flex items-center gap-2 text-base font-bold text-amber-900">
            <Lock className="h-4 w-4" aria-hidden="true" />
            {t('pods.tier2GateHeading')}
          </h2>
          <p className="text-sm text-amber-900">{t('pods.tier2GateExplanation')}</p>
          <TrustBadge profile={activePersona} showVouchButton />
          <p className="text-xs font-semibold text-amber-800">{t('pods.tier2GateCta')}</p>
        </section>
      )}

      {isTier2 && (
        <form
          onSubmit={create}
          className="grid gap-3 rounded-2xl border border-[#F3E4DC] bg-white p-4 sm:grid-cols-2"
        >
          <h2 className="text-base font-bold sm:col-span-2">{t('pods.createHeading')}</h2>
          <label className="space-y-1 text-xs font-semibold text-[#6B5B65]">
            {t('pods.originLabel')}
            <input
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              className="w-full rounded-lg border border-[#F3E4DC] px-2 py-1.5 text-sm font-normal"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#6B5B65]">
            {t('pods.destinationLabel')}
            <input
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="w-full rounded-lg border border-[#F3E4DC] px-2 py-1.5 text-sm font-normal"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#6B5B65]">
            {t('pods.corridorLabel')}
            <select
              value={corridor}
              onChange={(e) => setCorridor(e.target.value)}
              className="w-full rounded-lg border border-[#F3E4DC] bg-white px-2 py-1.5 text-sm font-normal"
            >
              {PUNE_CORRIDORS.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#6B5B65]">
            {t('pods.departureLabel')}
            <input
              value={departure}
              onChange={(e) => setDeparture(e.target.value)}
              className="w-full rounded-lg border border-[#F3E4DC] px-2 py-1.5 text-sm font-normal"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#6B5B65]">
            {t('pods.maxMembersLabel')}
            <input
              type="number"
              min={2}
              max={8}
              value={maxMembers}
              onChange={(e) => setMaxMembers(Math.min(8, Math.max(2, Number(e.target.value) || 4)))}
              className="w-full rounded-lg border border-[#F3E4DC] px-2 py-1.5 text-sm font-normal"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="self-end rounded-xl bg-[#9D174D] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
          >
            {t('pods.createButton')}
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
          {error}
        </p>
      )}

      <ul className="grid gap-3 sm:grid-cols-2">
        {pods
          .filter((pod) => pod.status !== 'completed')
          .map((pod) => {
            const joined = !!activePersona && pod.member_ids.includes(activePersona.id);
            const full = pod.member_ids.length >= pod.max_members;
            return (
              <li
                key={pod.id}
                data-testid="pod-card"
                className="space-y-2 rounded-2xl border border-[#F3E4DC] bg-white p-4 shadow-xs"
              >
                <p className="text-sm font-bold">
                  {pod.origin_label} → {pod.destination_label}
                </p>
                <p className="text-xs text-[#6B5B65]">
                  {pod.corridor} • {pod.departure_time}
                </p>
                <p className="text-xs font-semibold text-[#059669]">
                  {pod.member_ids.length}/{pod.max_members} {t('pods.seatsLabel')}
                </p>
                <p className="text-xs text-[#6B5B65]">{pod.member_ids.map(nameOf).join(', ')}</p>
                {isTier2 && activePersona && (
                  <button
                    type="button"
                    disabled={busy || (!joined && full)}
                    onClick={() =>
                      void run(() =>
                        joined
                          ? raahiDb.leaveCommutePod(pod.id, activePersona.id)
                          : raahiDb.joinCommutePod(pod.id, activePersona.id)
                      )
                    }
                    className={`rounded-xl px-4 py-1.5 text-xs font-bold disabled:opacity-50 ${
                      joined ? 'border border-[#9D174D] text-[#9D174D]' : 'bg-[#059669] text-white'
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
