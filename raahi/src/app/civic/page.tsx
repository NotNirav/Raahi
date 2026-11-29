'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Building2, ShieldCheck, Sparkles } from 'lucide-react';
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
  critical: 'bg-red-100 text-red-800',
  high: 'bg-orange-100 text-orange-800',
  medium: 'bg-amber-100 text-amber-800',
  low: 'bg-emerald-100 text-emerald-800',
};

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export default function CivicPage() {
  const { t } = usePersona();
  const [tickets, setTickets] = useState<CivicTicket[]>([]);
  const [hazards, setHazards] = useState<HazardReport[]>([]);
  const [corridorFilter, setCorridorFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<CivicTicketStatus | 'all'>('all');
  const [clustering, setClustering] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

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
      median: hours.length ? `${med.toFixed(1)}h` : 'Ã¢â‚¬â€',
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
          : 'No new hazard clusters to convert Ã¢â‚¬â€ all current hazards are already ticketed.'
      );
      await load();
    } catch {
      setMessage('Clustering failed. Please try again.');
    } finally {
      setClustering(false);
    }
  };

  const changeStatus = async (id: string, status: CivicTicketStatus) => {
    try {
      await raahiDb.updateCivicTicketStatus(id, status);
      await load();
    } catch {
      setMessage('Could not update ticket status.');
    }
  };

  const cards = [
    { label: t('civic.kpiResolved'), value: String(kpis.resolved), id: 'kpi-resolved' },
    { label: t('civic.kpiMedianTime'), value: kpis.median, id: 'kpi-median' },
    { label: t('civic.kpiActiveHotspots'), value: String(kpis.hotspots), id: 'kpi-hotspots' },
    { label: t('civic.kpiConfidence'), value: kpis.confidence, id: 'kpi-confidence' },
  ];

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[#9D174D]">
          <Building2 className="h-6 w-6" aria-hidden="true" />
          {t('civic.title')}
        </h1>
        <p className="text-sm text-[#6B5B65]">{t('civic.subtitle')}</p>
      </header>

      <div
        role="note"
        data-testid="zero-pii-banner"
        className="flex items-start gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900"
      >
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        {t('civic.zeroPiiBanner')}
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.id}
            data-testid={card.id}
            className="rounded-2xl border border-[#F3E4DC] bg-white p-4 shadow-xs"
          >
            <p className="text-xs font-semibold text-[#6B5B65]">{card.label}</p>
            <p className="mt-1 text-3xl font-extrabold text-[#9D174D]">{card.value}</p>
          </div>
        ))}
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void cluster()}
          disabled={clustering}
          className="inline-flex items-center gap-2 rounded-xl bg-[#9D174D] px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          {clustering ? 'Ã¢â‚¬Â¦' : t('civic.clusterButton')}
        </button>
        <select
          value={corridorFilter}
          onChange={(e) => setCorridorFilter(e.target.value)}
          className="ml-auto rounded-lg border border-[#F3E4DC] bg-white px-2 py-1.5 text-xs"
          aria-label="Corridor filter"
        >
          <option value="all">All corridors</option>
          {PUNE_CORRIDORS.map((c) => (
            <option key={c.name}>{c.name}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as CivicTicketStatus | 'all')}
          className="rounded-lg border border-[#F3E4DC] bg-white px-2 py-1.5 text-xs"
          aria-label="Status filter"
        >
          <option value="all">All statuses</option>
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

      <div className="overflow-x-auto rounded-2xl border border-[#F3E4DC] bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-[#FFF5EF] text-xs uppercase text-[#6B5B65]">
            <tr>
              <th className="px-3 py-2">Ticket</th>
              <th className="px-3 py-2">Corridor</th>
              <th className="px-3 py-2">Reports</th>
              <th className="px-3 py-2">Severity</th>
              <th className="px-3 py-2">Assigned to</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((tk) => (
              <tr key={tk.id} data-testid="ticket-row" className="border-t border-[#F3E4DC]">
                <td className="px-3 py-2 font-semibold">{tk.title}</td>
                <td className="px-3 py-2 text-xs">{tk.corridor}</td>
                <td className="px-3 py-2">{tk.report_count}</td>
                <td className="px-3 py-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${SEVERITY_STYLE[tk.severity] ?? ''}`}
                  >
                    {tk.severity}
                  </span>
                </td>
                <td className="px-3 py-2 text-xs">{tk.assigned_org}</td>
                <td className="px-3 py-2">
                  <select
                    value={tk.status}
                    onChange={(e) => void changeStatus(tk.id, e.target.value as CivicTicketStatus)}
                    aria-label={`Status for ${tk.title}`}
                    className="rounded-lg border border-[#F3E4DC] bg-white px-2 py-1 text-xs"
                  >
                    {STATUSES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {t(s.key)}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
