'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Building2, Lock, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import { usePersona } from '@/context/PersonaContext';
import { raahiDb, subscribeTable } from '@/lib/supabase';
import type { TranslationKey } from '@/lib/i18n';
import {
  PUNE_CORRIDORS,
  type CivicClusterResponse,
  type CivicTicket,
  type CivicTicketStatus,
  type HazardReport,
} from '@/types/raahi';

const STATUSES: Array<{ id: CivicTicketStatus; key: TranslationKey }> = [
  { id: 'open', key: 'civic.statusOpen' },
  { id: 'acknowledged', key: 'civic.statusAcknowledged' },
  { id: 'in_progress', key: 'civic.statusInProgress' },
  { id: 'resolved', key: 'civic.statusResolved' },
];

const SEVERITY_STYLE: Record<string, string> = {
  critical: 'bg-red-100/90 text-red-800',
  high: 'bg-orange-100/90 text-orange-800',
  medium: 'bg-amber-100/90 text-amber-800',
  low: 'bg-emerald-100/90 text-emerald-800',
};

const STATUS_BADGE_STYLE: Record<CivicTicketStatus, string> = {
  open: 'bg-red-50 text-red-700 border-red-200',
  acknowledged: 'bg-amber-50 text-amber-800 border-amber-200',
  in_progress: 'bg-sky-50 text-sky-800 border-sky-200',
  resolved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export default function CivicPage() {
  const { activePersona, t } = usePersona();
  const [tickets, setTickets] = useState<CivicTicket[]>([]);
  const [hazards, setHazards] = useState<HazardReport[]>([]);
  const [corridorFilter, setCorridorFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<CivicTicketStatus | 'all'>('all');
  const [clustering, setClustering] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const isCivicAdmin = activePersona?.role === 'admin';

  const load = useCallback(async () => {
    try {
      const [tk, hz] = await Promise.all([raahiDb.getCivicTickets(), raahiDb.getHazardReports()]);
      setTickets(tk);
      setHazards(hz);
    } catch {
      // keep previous
    }
  }, []);

  useEffect(() => {
    const kick = window.setTimeout(() => void load(), 0);
    const offT = subscribeTable('civic_tickets', () => void load());
    const offH = subscribeTable('hazard_reports', () => void load());
    return () => {
      window.clearTimeout(kick);
      offT();
      offH();
    };
  }, [load]);

  const kpis = useMemo(() => {
    const resolved = tickets.filter((tk) => tk.status === 'resolved');
    const hours = resolved
      .filter((tk) => tk.resolved_at)
      .map((tk) => (Date.parse(tk.resolved_at as string) - Date.parse(tk.created_at)) / 3600000)
      .filter((h) => h >= 0);
    const reportsResolved = resolved.reduce((sum, tk) => sum + tk.report_count, 0);
    const hotspots = new Set(hazards.filter((h) => h.severity >= 3).map((h) => h.corridor)).size;
    const progress = tickets.filter((tk) => tk.status !== 'open').length;
    const confidence = tickets.length
      ? Math.round(((resolved.length * 1 + (progress - resolved.length) * 0.5) / tickets.length) * 100)
      : 0;
    const med = median(hours);
    return {
      resolved: reportsResolved,
      median: hours.length ? `${med.toFixed(1)}h` : '—',
      hotspots,
      confidence: `${confidence}%`,
    };
  }, [tickets, hazards]);

  const visible = tickets.filter(
    (tk) =>
      (corridorFilter === 'all' || tk.corridor === corridorFilter) &&
      (statusFilter === 'all' || tk.status === statusFilter)
  );

  const cluster = async () => {
    if (!isCivicAdmin) return;
    setClustering(true);
    setMessage(null);
    try {
      const res = await fetch('/api/ai/civic-cluster', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hazards, existingTickets: tickets }),
      });
      const data = (await res.json()) as CivicClusterResponse;
      const created = await raahiDb.createCivicTickets(
        (data.clusters ?? []).map((c) => ({ ...c, status: 'open' as const }))
      );
      setMessage(
        created.length
          ? `Created ${created.length} new ticket${created.length > 1 ? 's' : ''} from hazard clusters.`
          : 'No new hazard clusters to convert — all current hazards are already ticketed.'
      );
      await load();
    } catch {
      setMessage('Clustering failed. Please try again.');
    } finally {
      setClustering(false);
    }
  };

  const changeStatus = async (id: string, status: CivicTicketStatus) => {
    if (!isCivicAdmin) return;
    try {
      await raahiDb.updateCivicTicketStatus(id, status);
      await load();
    } catch {
      setMessage('Could not update ticket status.');
    }
  };

  const statusLabel = (status: CivicTicketStatus): string => {
    const match = STATUSES.find((s) => s.id === status);
    return match ? t(match.key) : status;
  };

  const cards = [
    { label: t('civic.kpiResolved'), value: String(kpis.resolved), id: 'kpi-resolved' },
    { label: t('civic.kpiMedianTime'), value: kpis.median, id: 'kpi-median' },
    { label: t('civic.kpiActiveHotspots'), value: String(kpis.hotspots), id: 'kpi-hotspots' },
    { label: t('civic.kpiConfidence'), value: kpis.confidence, id: 'kpi-confidence' },
  ];

  return (
    <div className="space-y-5">
      <header className="sense-glass sense-art-sage rounded-[28px] p-6 space-y-1.5">
        <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-[#1F1B24]">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-[#9D174D] shadow-2xs">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          {t('civic.title')}
        </h1>
        <p className="text-sm text-[#5C5563]">{t('civic.subtitle')}</p>
      </header>

      <div
        role="note"
        data-testid="zero-pii-banner"
        className="sense-glass flex items-start gap-2 rounded-2xl border border-emerald-300/80 bg-emerald-50/75 px-4 py-2.5 text-xs font-semibold text-emerald-950"
      >
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
        {t('civic.zeroPiiBanner')}
      </div>

      {!isCivicAdmin && (
        <div
          role="note"
          data-testid="civic-readonly-banner"
          className="sense-glass flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/80 bg-amber-50/75 px-4 py-2.5 text-xs font-semibold text-amber-950"
        >
          <span className="flex items-center gap-2">
            <Lock className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            {t('civic.adminOnlyNotice')}
          </span>
          <Link
            href="/map"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#9D174D] px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-[#831843]"
          >
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            {t('civic.reportStreetIssueBtn')}
          </Link>
        </div>
      )}

      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.id}
            data-testid={card.id}
            className="sense-glass-strong rounded-[24px] p-4"
          >
            <p className="text-xs font-semibold text-[#6C6474]">{card.label}</p>
            <p className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#1F1B24]">{card.value}</p>
          </div>
        ))}
      </section>

      <div className="flex flex-wrap items-center gap-2">
        {isCivicAdmin && (
          <button
            type="button"
            onClick={() => void cluster()}
            disabled={clustering}
            className="inline-flex items-center gap-2 rounded-full bg-[#9D174D] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#831843] disabled:opacity-60 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {clustering ? '…' : t('civic.clusterButton')}
          </button>
        )}
        <select
          value={corridorFilter}
          onChange={(e) => setCorridorFilter(e.target.value)}
          className="ml-auto rounded-full border border-white bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#1F1B24] outline-none"
          aria-label="Corridor filter"
        >
          <option value="all">{t('civic.allCorridors')}</option>
          {PUNE_CORRIDORS.map((c) => (
            <option key={c.name}>{c.name}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as CivicTicketStatus | 'all')}
          className="rounded-full border border-white bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#1F1B24] outline-none"
          aria-label="Status filter"
        >
          <option value="all">{t('civic.allStatuses')}</option>
          {STATUSES.map((s) => (
            <option key={s.id} value={s.id}>
              {t(s.key)}
            </option>
          ))}
        </select>
      </div>
      {message && (
        <p role="status" className="text-xs font-semibold text-[#059669]">
          {message}
        </p>
      )}

      <div className="sense-glass-strong overflow-x-auto rounded-[28px]">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-white/80 bg-white/50 text-xs uppercase text-[#6C6474]">
            <tr>
              <th className="px-4 py-3">{t('civic.tableTicket')}</th>
              <th className="px-4 py-3">{t('civic.tableCorridor')}</th>
              <th className="px-4 py-3">{t('civic.tableReports')}</th>
              <th className="px-4 py-3">{t('civic.tableSeverity')}</th>
              <th className="px-4 py-3">{t('civic.tableAssigned')}</th>
              <th className="px-4 py-3">{t('civic.tableStatus')}</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm font-medium text-[#6C6474]">
                  No civic tickets match the current corridor and status filters.
                </td>
              </tr>
            ) : (
              visible.map((tk) => (
                <tr key={tk.id} data-testid="ticket-row" className="border-t border-white/70">
                  <td className="px-4 py-3 font-semibold text-[#1F1B24]">{tk.title}</td>
                  <td className="px-4 py-3 text-xs text-[#5C5563]">{tk.corridor}</td>
                  <td className="px-4 py-3 font-semibold">{tk.report_count}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${SEVERITY_STYLE[tk.severity] ?? ''}`}
                    >
                      {tk.severity}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#5C5563]">{tk.assigned_org}</td>
                  <td className="px-4 py-3">
                    {isCivicAdmin ? (
                      <select
                        value={tk.status}
                        onChange={(e) => void changeStatus(tk.id, e.target.value as CivicTicketStatus)}
                        aria-label={`Status for ${tk.title}`}
                        className="rounded-full border border-white bg-white/85 px-3 py-1 text-xs font-semibold text-[#1F1B24] outline-none cursor-pointer"
                      >
                        {STATUSES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {t(s.key)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span
                        data-testid="readonly-ticket-status"
                        className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${STATUS_BADGE_STYLE[tk.status]}`}
                      >
                        {statusLabel(tk.status)}
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
