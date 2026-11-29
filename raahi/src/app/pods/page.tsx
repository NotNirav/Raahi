'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bike,
  Car,
  CheckCircle2,
  Clock,
  Footprints,
  Lock,
  MapPin,
  Navigation,
  Plus,
  Radio,
  Users,
} from 'lucide-react';
import { TrustBadge } from '@/components/TrustBadge';
import { usePersona } from '@/context/PersonaContext';
import { getMemberCode } from '@/lib/memberId';
import { raahiDb } from '@/lib/supabase';
import {
  getCorridorCoords,
  PUNE_CORRIDORS,
  type CommutePod,
  type PodLocation,
  type PodType,
  type Profile,
  type SafeHaven,
} from '@/types/raahi';

const PodLiveMapClient = dynamic(
  () => import('@/components/PodLiveMapClient').then((m) => m.PodLiveMapClient),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[340px] items-center justify-center rounded-[20px] bg-white/60 text-sm text-[#6C6474]">
        Loading live pod map…
      </div>
    ),
  }
);

const COMMITMENT_OPTIONS = [
  'Confirmed & ready to commute',
  'Heading to meeting point now',
  'Waiting at meeting point',
  'Boarded / Walking together',
] as const;

export default function PodsPage() {
  const { activePersona, t } = usePersona();

  const [pods, setPods] = useState<CommutePod[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [havens, setHavens] = useState<SafeHaven[]>([]);
  const [podLocations, setPodLocations] = useState<PodLocation[]>([]);

  const [typeFilter, setTypeFilter] = useState<'all' | PodType>('all');
  const [selectedPodId, setSelectedPodId] = useState<string | null>(null);

  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [corridor, setCorridor] = useState<string>(PUNE_CORRIDORS[0].name);
  const [departureTime, setDepartureTime] = useState('');
  const [podType, setPodType] = useState<PodType>('walking');
  const [meetingPoint, setMeetingPoint] = useState('');
  const [maxMembers, setMaxMembers] = useState(4);

  const [busyPodId, setBusyPodId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [liveStatusMsg, setLiveStatusMsg] = useState<string | null>(null);
  const [gpsWatching, setGpsWatching] = useState(false);
  const [stepCount, setStepCount] = useState(0);
  const watchIdRef = useRef<number | null>(null);

  const load = useCallback(async () => {
    try {
      const [p, profs, locs, hvs] = await Promise.all([
        raahiDb.getCommutePods(),
        raahiDb.getProfiles(),
        raahiDb.getPodLocations(),
        raahiDb.getSafeHavens(),
      ]);
      setPods(p);
      setProfiles(profs);
      setPodLocations(locs);
      setHavens(hvs);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load commute pods.');
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    const u1 = raahiDb.subscribeTable('commute_pods', () => void load());
    const u2 = raahiDb.subscribeTable('pod_locations', () => void load());
    return () => {
      window.clearTimeout(timer);
      u1();
      u2();
    };
  }, [load]);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, []);

  const stopGpsWatch = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setGpsWatching(false);
  }, []);

  const profileMap = useMemo(() => new Map(profiles.map((p) => [p.id, p])), [profiles]);

  const canUsePods = Boolean(activePersona && activePersona.trust_tier >= 2 && activePersona.role !== 'admin');

  const joinedPods = useMemo(() => {
    if (!activePersona) return [];
    return pods.filter((pod) => pod.member_ids.includes(activePersona.id));
  }, [pods, activePersona]);

  const activeRoomPod = useMemo(() => {
    if (joinedPods.length === 0) return null;
    if (selectedPodId) {
      const found = joinedPods.find((p) => p.id === selectedPodId);
      if (found) return found;
    }
    return joinedPods[0];
  }, [joinedPods, selectedPodId]);

  const activeRoomLocations = useMemo(() => {
    if (!activeRoomPod) return [];
    const memberSet = new Set(activeRoomPod.member_ids);
    return podLocations.filter((l) => l.pod_id === activeRoomPod.id && memberSet.has(l.user_id));
  }, [activeRoomPod, podLocations]);

  const myRoomLocation = useMemo(() => {
    if (!activePersona) return undefined;
    return activeRoomLocations.find((l) => l.user_id === activePersona.id);
  }, [activeRoomLocations, activePersona]);

  const filteredPods = useMemo(() => {
    if (typeFilter === 'all') return pods;
    return pods.filter((p) => p.pod_type === typeFilter);
  }, [pods, typeFilter]);

  function podTypeLabel(mode: PodType): string {
    if (mode === 'four_wheeler') return t('pods.typeFourWheeler');
    if (mode === 'two_wheeler') return t('pods.typeTwoWheeler');
    return t('pods.typeWalking');
  }

  function renderPodTypeIcon(mode: PodType) {
    if (mode === 'four_wheeler') return <Car className="h-3.5 w-3.5" />;
    if (mode === 'two_wheeler') return <Bike className="h-3.5 w-3.5" />;
    return <Footprints className="h-3.5 w-3.5" />;
  }

  async function seedMemberLiveLocation(pod: CommutePod, statusNote: string) {
    if (!activePersona) return;
    const base = getCorridorCoords(pod.corridor);
    const offset = ((pod.member_ids.length % 5) - 2) * 0.0014;
    await raahiDb.upsertPodLocation({
      pod_id: pod.id,
      user_id: activePersona.id,
      lat: Number((base.lat + offset).toFixed(5)),
      lng: Number((base.lng - offset * 0.8).toFixed(5)),
      status_note: statusNote,
      is_live: true,
    });
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!activePersona || !canUsePods) return;
    setError(null);
    setCreating(true);
    try {
      const created = await raahiDb.createCommutePod({
        creator_id: activePersona.id,
        origin_label: origin.trim(),
        destination_label: destination.trim(),
        corridor,
        departure_time: departureTime.trim(),
        pod_type: podType,
        meeting_point: meetingPoint.trim() || null,
        max_members: maxMembers,
      });
      await seedMemberLiveLocation(created, COMMITMENT_OPTIONS[0]);
      setOrigin('');
      setDestination('');
      setDepartureTime('');
      setMeetingPoint('');
      setSelectedPodId(created.id);
      await load();
      setLiveStatusMsg('Pod created and live location room activated.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to create pod.');
    } finally {
      setCreating(false);
    }
  }

  async function handleJoin(pod: CommutePod) {
    if (!activePersona || !canUsePods) return;
    setBusyPodId(pod.id);
    setError(null);
    setLiveStatusMsg(null);
    try {
      const updated = await raahiDb.joinCommutePod(pod.id, activePersona.id);
      await seedMemberLiveLocation(updated, COMMITMENT_OPTIONS[1]);
      setSelectedPodId(updated.id);
      await load();
      setLiveStatusMsg(
        `Joined ${podTypeLabel(updated.pod_type)} pod! Your initial live pin & meeting point commitment are now shared with ${updated.member_ids.length} members.`
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to join pod.');
    } finally {
      setBusyPodId(null);
    }
  }

  async function handleLeave(pod: CommutePod) {
    if (!activePersona) return;
    setBusyPodId(pod.id);
    setError(null);
    if (activeRoomPod?.id === pod.id) {
      stopGpsWatch();
    }
    try {
      await raahiDb.leaveCommutePod(pod.id, activePersona.id);
      if (selectedPodId === pod.id) {
        setSelectedPodId(null);
      }
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to leave pod.');
    } finally {
      setBusyPodId(null);
    }
  }

  async function handleUpdateCommitment(note: string) {
    if (!activePersona || !activeRoomPod) return;
    const base = getCorridorCoords(activeRoomPod.corridor);
    const lat = myRoomLocation?.lat ?? base.lat;
    const lng = myRoomLocation?.lng ?? base.lng;
    try {
      await raahiDb.upsertPodLocation({
        pod_id: activeRoomPod.id,
        user_id: activePersona.id,
        lat,
        lng,
        status_note: note,
        is_live: myRoomLocation?.is_live ?? true,
      });
      await load();
      setLiveStatusMsg(`Check-in status updated: "${note}"`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to update status.');
    }
  }

  async function handleSimulateMove() {
    if (!activePersona || !activeRoomPod) return;
    const base = getCorridorCoords(activeRoomPod.corridor);
    const nextStep = stepCount + 1;
    setStepCount(nextStep);
    const curLat = myRoomLocation?.lat ?? base.lat + 0.0025;
    const curLng = myRoomLocation?.lng ?? base.lng - 0.002;
    const nextLat = Number((curLat + (base.lat - curLat) * 0.35 + (nextStep % 2 === 0 ? 0.0004 : -0.0002)).toFixed(5));
    const nextLng = Number((curLng + (base.lng - curLng) * 0.35 + (nextStep % 2 === 0 ? -0.0003 : 0.0003)).toFixed(5));
    try {
      await raahiDb.upsertPodLocation({
        pod_id: activeRoomPod.id,
        user_id: activePersona.id,
        lat: nextLat,
        lng: nextLng,
        status_note: myRoomLocation?.status_note ?? COMMITMENT_OPTIONS[1],
        is_live: true,
      });
      await load();
      setLiveStatusMsg(`Live pin moved to ${nextLat.toFixed(4)}, ${nextLng.toFixed(4)} and synced with pod.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to update live coordinates.');
    }
  }

  async function handleToggleGpsWatch() {
    if (!activePersona || !activeRoomPod) return;
    if (gpsWatching) {
      stopGpsWatch();
      const base = getCorridorCoords(activeRoomPod.corridor);
      await raahiDb.upsertPodLocation({
        pod_id: activeRoomPod.id,
        user_id: activePersona.id,
        lat: myRoomLocation?.lat ?? base.lat,
        lng: myRoomLocation?.lng ?? base.lng,
        status_note: myRoomLocation?.status_note ?? COMMITMENT_OPTIONS[0],
        is_live: false,
      });
      await load();
      setLiveStatusMsg('Live GPS updates paused (pin kept visible for pod members).');
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      await handleSimulateMove();
      setLiveStatusMsg('Browser GPS unavailable; shared corridor coordinates in live mode.');
      return;
    }

    setGpsWatching(true);
    setLiveStatusMsg('Starting browser live GPS sharing with pod members…');
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        void (async () => {
          await raahiDb.upsertPodLocation({
            pod_id: activeRoomPod.id,
            user_id: activePersona.id,
            lat: Number(pos.coords.latitude.toFixed(5)),
            lng: Number(pos.coords.longitude.toFixed(5)),
            status_note: myRoomLocation?.status_note ?? COMMITMENT_OPTIONS[1],
            is_live: true,
          });
          await load();
          setLiveStatusMsg('Live browser GPS coordinates synced with pod.');
        })();
      },
      () => {
        stopGpsWatch();
        void handleSimulateMove();
        setLiveStatusMsg(
          'Browser location permission blocked — switched to demo corridor coordinates (use "Update Demo Step" to move pin).'
        );
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
  }

  return (
    <div className="space-y-6">
      <section className="glass-card p-7">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#1D1B20]">{t('pods.title')}</h1>
            <p className="mt-1 text-sm text-[#5C5563]">{t('pods.subtitle')}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', t('pods.typeAll')],
                ['four_wheeler', t('pods.typeFourWheeler')],
                ['two_wheeler', t('pods.typeTwoWheeler')],
                ['walking', t('pods.typeWalking')],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTypeFilter(mode)}
                className={`rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                  typeFilter === mode
                    ? 'bg-[#1D1B20] text-white'
                    : 'bg-white/75 text-[#3D3744] hover:bg-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]">
          {error}
        </div>
      )}

      {!canUsePods ? (
        <section data-testid="tier2-gate" className="glass-card border border-[#FDE68A] bg-white/80 p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FEF3C7] text-[#92400E]">
                <Lock className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[#1D1B20]">
                  {t('pods.tier2GateHeading')}
                </h2>
                <p className="mt-1 max-w-xl text-sm text-[#5C5563]">
                  {t('pods.tier2GateExplanation')}
                </p>
              </div>
            </div>
            <Link href="/hub" className="btn-plum shrink-0 px-5 py-3 text-sm">
              {t('pods.tier2GateCta')}
            </Link>
          </div>
        </section>
      ) : (
        <>
          {activeRoomPod && (
            <section
              data-testid="pod-live-room"
              className="glass-card border border-[#99F6E4] bg-white/85 p-6"
            >
              <div className="flex flex-col gap-3 border-b border-black/10 pb-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDFA] px-3 py-1 text-xs font-bold text-[#0F766E]">
                      <Radio className="h-3.5 w-3.5" />
                      LIVE
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF2F8] px-3 py-1 text-xs font-bold text-[#9D174D]">
                      {renderPodTypeIcon(activeRoomPod.pod_type)}
                      {podTypeLabel(activeRoomPod.pod_type)}
                    </span>
                    <span className="text-xs font-semibold text-[#5C5563]">
                      {activeRoomPod.departure_time}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-xl font-bold text-[#1D1B20]">
                    {t('pods.liveRoomTitle')}
                  </h2>
                  <p className="text-sm text-[#5C5563]">
                    {activeRoomPod.origin_label} → {activeRoomPod.destination_label}
                    {activeRoomPod.meeting_point ? ` • ${activeRoomPod.meeting_point}` : ''}
                  </p>
                </div>

                {joinedPods.length > 1 && (
                  <div className="flex flex-wrap items-center gap-2">
                    {joinedPods.map((jp) => (
                      <button
                        key={jp.id}
                        type="button"
                        onClick={() => {
                          stopGpsWatch();
                          setSelectedPodId(jp.id);
                        }}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                          activeRoomPod.id === jp.id
                            ? 'bg-[#0F766E] text-white'
                            : 'bg-white text-[#3D3744] ring-1 ring-black/10'
                        }`}
                      >
                        {jp.origin_label} ({jp.departure_time})
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {liveStatusMsg && (
                <div className="mt-4 rounded-xl bg-[#F0FDFA] px-3.5 py-2 text-xs font-semibold text-[#0F766E]">
                  {liveStatusMsg}
                </div>
              )}

              <div className="mt-5 grid gap-5 lg:grid-cols-[0.95fr_1.05fr]">
                <div className="space-y-4">
                  <div className="rounded-2xl bg-white/80 p-4 ring-1 ring-black/5">
                    <label className="block text-xs font-semibold text-[#5C5563]">
                      {t('pods.commitmentLabel')}
                      <select
                        value={myRoomLocation?.status_note ?? COMMITMENT_OPTIONS[0]}
                        onChange={(e) => void handleUpdateCommitment(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-sm text-[#1D1B20]"
                      >
                        {COMMITMENT_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void handleToggleGpsWatch()}
                        className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                          gpsWatching
                            ? 'bg-[#DC2626] text-white'
                            : 'bg-[#0F766E] text-white hover:bg-[#115E59]'
                        }`}
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        {gpsWatching ? t('pods.stopSharingBtn') : t('pods.shareLocationBtn')}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSimulateMove()}
                        className="btn-ghost-glass inline-flex items-center gap-1.5 px-4 py-2 text-xs"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        {t('pods.simulateMoveBtn')}
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white/80 p-4 ring-1 ring-black/5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#5C5563]">
                      {t('pods.coTravelersLabel')} ({activeRoomPod.member_ids.length}/{activeRoomPod.max_members})
                    </h3>
                    <div className="mt-3 space-y-2.5">
                      {activeRoomPod.member_ids.map((uid) => {
                        const prof = profileMap.get(uid);
                        const loc = activeRoomLocations.find((l) => l.user_id === uid);
                        const isSelf = uid === activePersona?.id;
                        return (
                          <div
                            key={uid}
                            className="flex items-start justify-between gap-3 rounded-xl bg-[#FAF8FA] p-3"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-bold text-[#1D1B20]">
                                  {prof?.display_name ?? 'Pod Commuter'}
                                  {isSelf ? ' (You)' : ''}
                                </span>
                                {prof && (
                                  <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-[#6B2D5C]">
                                    {getMemberCode(prof)}
                                  </span>
                                )}
                                {prof && <TrustBadge profile={prof} showVouchButton={false} />}
                              </div>
                              <p className="mt-1 flex items-center gap-1.5 text-xs text-[#5C5563]">
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                                {loc?.status_note ?? 'Confirmed member (location pending)'}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                loc?.is_live
                                  ? 'bg-[#ECFDF5] text-[#047857]'
                                  : 'bg-black/5 text-[#6C6474]'
                              }`}
                            >
                              {loc?.is_live ? 'LIVE PIN' : 'WAITING'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div>
                  <PodLiveMapClient
                    center={getCorridorCoords(activeRoomPod.corridor)}
                    locations={activeRoomLocations}
                    profiles={profiles}
                    havens={havens}
                    activeUserId={activePersona?.id}
                    meetingPoint={activeRoomPod.meeting_point}
                  />
                </div>
              </div>
            </section>
          )}

          <form onSubmit={handleCreate} className="glass-card p-6">
            <h2 className="font-display text-lg font-bold text-[#1D1B20]">{t('pods.createHeading')}</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="block text-xs font-semibold text-[#5C5563]">
                {t('pods.originLabel')}
                <input
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  required
                  placeholder="e.g. COEP Gate"
                  className="mt-1 w-full rounded-xl border border-black/10 bg-white/85 px-3 py-2 text-sm text-[#1D1B20]"
                />
              </label>
              <label className="block text-xs font-semibold text-[#5C5563]">
                {t('pods.destinationLabel')}
                <input
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  required
                  placeholder="e.g. Shivajinagar Metro"
                  className="mt-1 w-full rounded-xl border border-black/10 bg-white/85 px-3 py-2 text-sm text-[#1D1B20]"
                />
              </label>
              <label className="block text-xs font-semibold text-[#5C5563]">
                {t('pods.podTypeLabel')}
                <select
                  value={podType}
                  onChange={(e) => setPodType(e.target.value as PodType)}
                  className="mt-1 w-full rounded-xl border border-black/10 bg-white/85 px-3 py-2 text-sm text-[#1D1B20]"
                >
                  <option value="four_wheeler">{t('pods.typeFourWheeler')}</option>
                  <option value="two_wheeler">{t('pods.typeTwoWheeler')}</option>
                  <option value="walking">{t('pods.typeWalking')}</option>
                </select>
              </label>
              <label className="block text-xs font-semibold text-[#5C5563]">
                {t('pods.corridorLabel')}
                <select
                  value={corridor}
                  onChange={(e) => setCorridor(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-black/10 bg-white/85 px-3 py-2 text-sm text-[#1D1B20]"
                >
                  {PUNE_CORRIDORS.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-semibold text-[#5C5563]">
                {t('pods.departureLabel')}
                <input
                  value={departureTime}
                  onChange={(e) => setDepartureTime(e.target.value)}
                  required
                  placeholder="e.g. 21:15 Today"
                  className="mt-1 w-full rounded-xl border border-black/10 bg-white/85 px-3 py-2 text-sm text-[#1D1B20]"
                />
              </label>
              <label className="block text-xs font-semibold text-[#5C5563]">
                {t('pods.meetingPointLabel')}
                <input
                  value={meetingPoint}
                  onChange={(e) => setMeetingPoint(e.target.value)}
                  placeholder="e.g. Security Cabin Gate 2"
                  className="mt-1 w-full rounded-xl border border-black/10 bg-white/85 px-3 py-2 text-sm text-[#1D1B20]"
                />
              </label>
              <label className="block text-xs font-semibold text-[#5C5563]">
                {t('pods.maxMembersLabel')}
                <select
                  value={maxMembers}
                  onChange={(e) => setMaxMembers(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-black/10 bg-white/85 px-3 py-2 text-sm text-[#1D1B20]"
                >
                  {[2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n} seats
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={creating}
                  className="btn-plum inline-flex w-full items-center justify-center gap-2 py-2.5 text-sm"
                >
                  <Plus className="h-4 w-4" />
                  {t('pods.createButton')}
                </button>
              </div>
            </div>
          </form>
        </>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {filteredPods.map((pod) => {
          const joined = Boolean(activePersona && pod.member_ids.includes(activePersona.id));
          const isFull = pod.member_ids.length >= pod.max_members;
          const liveCount = podLocations.filter(
            (l) => l.pod_id === pod.id && pod.member_ids.includes(l.user_id) && l.is_live
          ).length;

          return (
            <article key={pod.id} data-testid="pod-card" className="glass-card p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF2F8] px-3 py-1 text-xs font-bold text-[#9D174D]">
                    {renderPodTypeIcon(pod.pod_type)}
                    {podTypeLabel(pod.pod_type)}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F3E8FF] px-3 py-1 text-xs font-semibold text-[#6B21A8]">
                    <Clock className="h-3.5 w-3.5" />
                    {pod.departure_time}
                  </span>
                </div>
                <span className="text-xs font-semibold text-[#5C5563]">
                  {pod.member_ids.length}/{pod.max_members} {t('pods.seatsLabel')}
                </span>
              </div>

              <h3 className="mt-3 font-display text-lg font-bold text-[#1D1B20]">
                {pod.origin_label} → {pod.destination_label}
              </h3>
              <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#5C5563]">
                <MapPin className="h-3.5 w-3.5 text-[#9D174D]" />
                {pod.corridor}
                {pod.meeting_point && <span>• {pod.meeting_point}</span>}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {pod.member_ids.map((id) => {
                  const prof = profileMap.get(id);
                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-1 text-xs font-medium text-[#1D1B20]"
                    >
                      <Users className="h-3 w-3 text-[#6B2D5C]" />
                      {prof ? `${prof.display_name} (${getMemberCode(prof)})` : 'Verified Member'}
                    </span>
                  );
                })}
              </div>

              {liveCount > 0 && (
                <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
                  <Radio className="h-3.5 w-3.5" />
                  {liveCount} member{liveCount > 1 ? 's' : ''} sharing live location
                </p>
              )}

              {canUsePods && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {joined ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setSelectedPodId(pod.id)}
                        className="rounded-full bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#115E59]"
                      >
                        {activeRoomPod?.id === pod.id ? 'Viewing Live Room' : 'Open Live Location Room'}
                      </button>
                      <button
                        type="button"
                        disabled={busyPodId === pod.id}
                        onClick={() => void handleLeave(pod)}
                        className="btn-ghost-glass px-4 py-2 text-xs font-semibold"
                      >
                        {t('pods.leaveButton')}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={isFull || busyPodId === pod.id}
                      onClick={() => void handleJoin(pod)}
                      className="btn-plum px-5 py-2 text-xs disabled:opacity-50"
                    >
                      {isFull ? t('pods.fullButton') : t('pods.joinButton')}
                    </button>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
