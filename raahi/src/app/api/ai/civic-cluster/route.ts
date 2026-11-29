import { NextRequest, NextResponse } from 'next/server';
import { clusterCivicHazards } from '@/lib/gemini';
import type {
  CivicClusterResponse,
  CivicTicket,
  CivicTicketSeverity,
  CivicTicketStatus,
  HazardCategory,
  HazardReport,
} from '@/types/raahi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VALID_HAZARD_CATEGORIES = new Set<HazardCategory>([
  'lighting',
  'harassment',
  'footpath',
  'transit',
  'crowd',
]);

const VALID_TICKET_STATUSES = new Set<CivicTicketStatus>([
  'open',
  'acknowledged',
  'in_progress',
  'resolved',
]);

const VALID_TICKET_SEVERITIES = new Set<CivicTicketSeverity>([
  'low',
  'medium',
  'high',
  'critical',
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  if (!isPlainObject(rawBody)) {
    return NextResponse.json(
      { error: 'Request body must be a JSON object.' },
      { status: 400 }
    );
  }

  if (!Array.isArray(rawBody.hazards)) {
    return NextResponse.json(
      { error: 'Field "hazards" is required and must be an array.' },
      { status: 400 }
    );
  }

  if (rawBody.existingTickets !== undefined && !Array.isArray(rawBody.existingTickets)) {
    return NextResponse.json(
      { error: 'Field "existingTickets" must be an array when provided.' },
      { status: 400 }
    );
  }

  const nowIso = new Date().toISOString();
  const defaultExpiryIso = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
  const sanitizedHazards: HazardReport[] = [];

  for (const item of rawBody.hazards) {
    if (!isPlainObject(item)) {
      return NextResponse.json(
        { error: 'Each hazard must be a JSON object.' },
        { status: 400 }
      );
    }
    if (
      typeof item.corridor !== 'string' ||
      item.corridor.trim().length === 0 ||
      typeof item.category !== 'string' ||
      item.category.trim().length === 0
    ) {
      return NextResponse.json(
        { error: 'Each hazard must include non-empty string "corridor" and "category".' },
        { status: 400 }
      );
    }

    const rawCat = item.category.trim().toLowerCase();
    const category: HazardCategory = VALID_HAZARD_CATEGORIES.has(rawCat as HazardCategory)
      ? (rawCat as HazardCategory)
      : 'lighting';

    const rawSev = Number(item.severity);
    const severity = Number.isFinite(rawSev)
      ? Math.min(5, Math.max(1, Math.round(rawSev)))
      : 3;

    const rawVerified = Number(item.verified_count);
    const verifiedCount = Number.isFinite(rawVerified)
      ? Math.max(1, Math.round(rawVerified))
      : 1;

    sanitizedHazards.push({
      id: typeof item.id === 'string' ? item.id : '',
      reporter_id: typeof item.reporter_id === 'string' ? item.reporter_id : null,
      corridor: item.corridor.trim(),
      lat: typeof item.lat === 'number' && Number.isFinite(item.lat) ? item.lat : 18.5293,
      lng: typeof item.lng === 'number' && Number.isFinite(item.lng) ? item.lng : 73.8565,
      category,
      severity,
      description: typeof item.description === 'string' ? item.description.trim() : '',
      verified_count: verifiedCount,
      expires_at: typeof item.expires_at === 'string' ? item.expires_at : defaultExpiryIso,
      created_at: typeof item.created_at === 'string' ? item.created_at : nowIso,
    });
  }

  const sanitizedTickets: CivicTicket[] = [];
  if (Array.isArray(rawBody.existingTickets)) {
    for (const item of rawBody.existingTickets) {
      if (!isPlainObject(item)) {
        return NextResponse.json(
          { error: 'Each existingTicket must be a JSON object.' },
          { status: 400 }
        );
      }
      if (typeof item.corridor !== 'string' || typeof item.category !== 'string') {
        return NextResponse.json(
          { error: 'Each existingTicket must include string "corridor" and "category".' },
          { status: 400 }
        );
      }
      const status: CivicTicketStatus =
        typeof item.status === 'string' && VALID_TICKET_STATUSES.has(item.status as CivicTicketStatus)
          ? (item.status as CivicTicketStatus)
          : 'open';

      const severity: CivicTicketSeverity =
        typeof item.severity === 'string' &&
        VALID_TICKET_SEVERITIES.has(item.severity as CivicTicketSeverity)
          ? (item.severity as CivicTicketSeverity)
          : 'high';

      const rawCount = Number(item.report_count);
      const reportCount = Number.isFinite(rawCount)
        ? Math.max(1, Math.round(rawCount))
        : 1;

      sanitizedTickets.push({
        id: typeof item.id === 'string' ? item.id : '',
        corridor: item.corridor.trim(),
        title: typeof item.title === 'string' ? item.title.trim() : '',
        category: item.category.trim(),
        report_count: reportCount,
        severity,
        status,
        assigned_org: typeof item.assigned_org === 'string' ? item.assigned_org.trim() : 'PMC Safety Cell',
        created_at: typeof item.created_at === 'string' ? item.created_at : nowIso,
        resolved_at: typeof item.resolved_at === 'string' ? item.resolved_at : null,
      });
    }
  }

  if (sanitizedHazards.length === 0) {
    const emptyResponse: CivicClusterResponse = { clusters: [] };
    return NextResponse.json(emptyResponse, { status: 200 });
  }

  try {
    const response = await clusterCivicHazards({
      hazards: sanitizedHazards,
      existingTickets: sanitizedTickets,
    });
    return NextResponse.json(response, { status: 200 });
  } catch {
    const fallback: CivicClusterResponse = { clusters: [] };
    return NextResponse.json(fallback, { status: 200 });
  }
}
