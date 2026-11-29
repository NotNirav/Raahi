'use client';

import React, { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { LocateFixed, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import VoiceInputButton from '@/components/VoiceInputButton';
import { usePersona } from '@/context/PersonaContext';
import { raahiDb, subscribeTable } from '@/lib/supabase';
import {
  PUNE_CORRIDORS,
  getCorridorCoords,
  type CorridorBriefResponse,
  type HazardCategory,
  type HazardReport,
  type Post,
  type RoutePreference,
  type SafeHaven,
} from '@/types/raahi';

const SafetyMap = dynamic(() => import('@/components/SafetyMapClient'), {
  ssr: false,
  loading: () => <div className="h-[65vh] animate-pulse rounded-[28px] bg-white/50" />,
});

const CATEGORIES: HazardCategory[] = ['lighting', 'harassment', 'footpath', 'transit', 'crowd'];
const EXPIRIES = [6, 24, 48] as const;

export default function MapPage() {
  const { activePersona, t } = usePersona();
  const [corridor, setCorridor] = useState<string>(PUNE_CORRIDORS[0].name);
  const [preference, setPreference] = useState<RoutePreference | null>(null);
  const [havens, setHavens] = useState<SafeHaven[]>([]);
  const [hazards, setHazards] = useState<HazardReport[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);

  const [brief, setBrief] = useState<CorridorBriefResponse | null>(null);
  const [briefLoading, setBriefLoading] = useState(false);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [picked, setPicked] = useState<{ lat: number; lng: number } | null>(null);
  const [category, setCategory] = useState<HazardCategory>('lighting');
  const [severity, setSeverity] = useState(3);
  const [expiry, setExpiry] = useState<(typeof EXPIRIES)[number]>(24);
  const [description, setDescription] = useState('');
  const [reportError, setReportError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [h, hz, p] = await Promise.all([
        raahiDb.getSafeHavens(),
        raahiDb.getHazardReports(),
        raahiDb.getPosts({ category: 'route_talk' }),
      ]);
      setHavens(h);
      setHazards(hz);
      setPosts(p);
    } catch {
      // keep previous state
    }
  }, []);

  useEffect(() => {
    const kick = window.setTimeout(() => void load(), 0);
    const offHazards = subscribeTable('hazard_reports', () => void load());
    const offHavens = subscribeTable('safe_havens', () => void load());
    return () => {
      window.clearTimeout(kick);
      offHazards();
      offHavens();
    };
  }, [load]);

  const fetchBrief = useCallback(async () => {
    setBriefLoading(true);
    try {
      const res = await fetch('/api/ai/corridor-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          corridor,
          preference: preference ?? undefined,
          posts: posts.filter((p) => p.corridor === corridor).slice(0, 8),
          hazards: hazards.filter((h) => h.corridor === corridor),
        }),
      });
      setBrief((await res.json()) as CorridorBriefResponse);
    } catch {
      setBrief(null);
    } finally {
      setBriefLoading(false);
    }
  }, [corridor, preference, posts, hazards]);

  const useGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPicked({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setDrawerOpen(true);
      },
      () => setReportError('GPS unavailable — tap the map to drop a pin instead.')
    );
  };

  const submitReport = async (event: React.FormEvent) => {
    event.preventDefault();
    setReportError(null);
    const point = picked ?? getCorridorCoords(corridor);
    if (!description.trim()) {
      setReportError('Please describe what you are observing.');
      return;
    }
    try {
      await raahiDb.createHazardReport({
        reporter_id: activePersona?.id ?? null,
        corridor,
        lat: point.lat,
        lng: point.lng,
        category,
        severity,
        description: description.trim(),
        expiryHours: expiry,
      });
      setDescription('');
      setPicked(null);
      setDrawerOpen(false);
      await load();
    } catch {
      setReportError('Could not save the report. Please try again.');
    }
  };

  const prefs: Array<{ id: RoutePreference; label: string }> = [
    { id: 'well_lit', label: t('map.prefWellLit') },
    { id: 'active_crowd', label: t('map.prefActiveCrowd') },
    { id: 'accessible_transit', label: t('map.prefAccessibleTransit') },
  ];
  const expiryLabel = { 6: t('map.expiry6h'), 24: t('map.expiry24h'), 48: t('map.expiry48h') };

  return (
    <div className="space-y-4">
      <header className="sense-glass sense-art-rose rounded-[28px] p-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-[#1F1B24]">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-[#9D174D] shadow-2xs">
            <MapPin className="h-5 w-5" aria-hidden="true" />
          </span>
          {t('map.title')}
        </h1>
        <select
          value={corridor}
          onChange={(e) => setCorridor(e.target.value)}
          className="rounded-full border border-white bg-white/85 px-4 py-1.5 text-xs font-bold text-[#1F1B24] shadow-2xs outline-none"
          aria-label="Corridor"
        >
          {PUNE_CORRIDORS.map((c) => (
            <option key={c.name}>{c.name}</option>
          ))}
        </select>
      </header>

      <div
        role="note"
        data-testid="guardrail-banner"
        className="sense-glass flex items-start gap-2 rounded-2xl border border-amber-300/80 bg-amber-50/75 px-4 py-2.5 text-xs font-semibold text-amber-950"
      >
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        {t('map.guardrailBanner')}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {prefs.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={preference === p.id}
            onClick={() => setPreference((cur) => (cur === p.id ? null : p.id))}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              preference === p.id
                ? 'bg-white text-[#1F1B24] shadow-sm'
                : 'bg-white/45 border border-white/75 text-[#5C5563] hover:bg-white/70'
            }`}
          >
            {p.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          className="ml-auto rounded-full bg-[#9D174D] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#831843] transition-colors cursor-pointer"
        >
          {t('map.reportButton')}
        </button>
      </div>

      <div className="sense-glass rounded-[28px] p-2">
        <SafetyMap
          havens={havens}
          hazards={hazards}
          center={getCorridorCoords(corridor)}
          preference={preference}
          picked={picked}
          onPick={(pt) => {
            setPicked(pt);
            setDrawerOpen(true);
          }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3 px-2 text-xs font-semibold text-[#5C5563]">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/65 px-3 py-1">
          <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
          {t('map.legendHavens')} ({havens.length})
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/65 px-3 py-1">
          <span className="h-2.5 w-2.5 rounded-full bg-[#0284C7]" />
          {t('map.legendPositive')} ({hazards.filter((h) => h.severity <= 2 || /^positive\b/i.test(h.description)).length})
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/65 px-3 py-1">
          <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />
          {t('map.legendHazards')} ({hazards.filter((h) => !(h.severity <= 2 || /^positive\b/i.test(h.description))).length})
        </span>
      </div>

      {drawerOpen && (
        <form
          onSubmit={submitReport}
          data-testid="report-drawer"
          className="sense-glass-strong grid gap-3.5 rounded-[28px] p-5 sm:grid-cols-2"
        >
          <h2 className="text-base font-bold text-[#1F1B24] sm:col-span-2">{t('map.reportTitle')}</h2>
          <label className="space-y-1 text-xs font-semibold text-[#6C6474]">
            {t('map.reportCategory')}
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as HazardCategory)}
              className="w-full rounded-2xl border border-white bg-white/85 px-3 py-2 text-sm font-normal text-[#1F1B24] outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#6C6474]">
            {t('map.reportSeverity')}: {severity}
            <input
              type="range"
              min={1}
              max={5}
              value={severity}
              onChange={(e) => setSeverity(Number(e.target.value))}
              className="w-full accent-[#9D174D]"
            />
          </label>
          <fieldset className="space-y-1 sm:col-span-2">
            <legend className="text-xs font-semibold text-[#6C6474]">{t('map.reportExpiry')}</legend>
            <div className="flex gap-2">
              {EXPIRIES.map((h) => (
                <button
                  key={h}
                  type="button"
                  aria-pressed={expiry === h}
                  onClick={() => setExpiry(h)}
                  className={`rounded-full px-3.5 py-1 text-xs font-bold cursor-pointer ${
                    expiry === h
                      ? 'bg-[#9D174D] text-white shadow-xs'
                      : 'bg-white/75 border border-white text-[#5C5563]'
                  }`}
                >
                  {expiryLabel[h]}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="space-y-1 sm:col-span-2">
            <label className="text-xs font-semibold text-[#6C6474]">{t('map.reportDescription')}</label>
            <div className="flex gap-2">
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                className="w-full rounded-2xl border border-white bg-white/85 p-3 text-sm text-[#1F1B24] outline-none"
              />
              <VoiceInputButton
                onTranscript={(text) => setDescription((prev) => `${prev}${prev ? ' ' : ''}${text}`)}
              />
            </div>
          </div>
          <p className="text-xs text-[#6C6474] sm:col-span-2">
            {picked
              ? `Pin: ${picked.lat.toFixed(4)}, ${picked.lng.toFixed(4)}`
              : t('map.gpsHint')}
          </p>
          {reportError && (
            <p role="alert" className="text-xs font-semibold text-red-700 sm:col-span-2">
              {reportError}
            </p>
          )}
          <div className="flex gap-2 sm:col-span-2">
            <button
              type="button"
              onClick={useGps}
              className="inline-flex items-center gap-1 rounded-full border border-white bg-white/80 px-4 py-2 text-xs font-bold text-[#5C5563] cursor-pointer"
            >
              <LocateFixed className="h-4 w-4" aria-hidden="true" /> GPS
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#9D174D] px-5 py-2 text-xs font-bold text-white shadow-sm cursor-pointer"
            >
              {t('map.reportSubmit')}
            </button>
          </div>
        </form>
      )}

      {/* Sense AI Companion Brief Card */}
      <section className="sense-glass sense-dots space-y-3 rounded-[28px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="sense-orb h-7 w-7 rounded-full shrink-0" aria-hidden="true" />
            <h2 className="flex items-center gap-1.5 text-base font-bold text-[#1F1B24]">
              <Sparkles className="h-4 w-4 text-[#E06A5A]" aria-hidden="true" />
              {t('map.aiBriefTitle')} — {corridor}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => void fetchBrief()}
            disabled={briefLoading}
            className="rounded-full bg-white px-4 py-2 text-xs font-bold text-[#1F1B24] shadow-sm hover:bg-rose-50 disabled:opacity-60 cursor-pointer"
          >
            {briefLoading ? '…' : t('map.aiBriefButton')}
          </button>
        </div>
        {brief && (
          <div data-testid="corridor-brief" className="space-y-2 rounded-2xl bg-white/75 p-4 text-sm text-[#1F1B24]">
            <p className="leading-relaxed">{brief.summary}</p>
            <p>
              <strong>{t('map.lightingLabel')}:</strong> {brief.lightingStatus}
            </p>
            <p>
              <strong>{t('map.crowdLabel')}:</strong> {brief.crowdVitality}
            </p>
            {brief.cautionPoints.length > 0 && (
              <ul className="list-disc pl-5 text-xs text-[#5C5563]">
                {brief.cautionPoints.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            )}
            <p className="text-xs font-semibold text-[#6C6474]">{brief.disclaimer}</p>
          </div>
        )}
      </section>
    </div>
  );
}
