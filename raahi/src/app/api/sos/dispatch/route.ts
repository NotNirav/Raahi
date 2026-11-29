import { NextRequest, NextResponse } from 'next/server';
import type { SosDispatchResponse } from '@/types/raahi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const STATION_BY_CORRIDOR: Record<
  string,
  { station: string; eta: number; shortTag: string }
> = {
  'shivajinagar / coep': {
    station: 'Shivajinagar Police Station',
    eta: 4,
    shortTag: 'COEP',
  },
  'fc road / deccan': {
    station: 'Deccan Gymkhana Police Station',
    eta: 5,
    shortTag: 'FC/Deccan',
  },
  kothrud: {
    station: 'Kothrud Police Station',
    eta: 6,
    shortTag: 'Kothrud',
  },
  'viman nagar': {
    station: 'Vimantal Police Station',
    eta: 5,
    shortTag: 'VimanNgr',
  },
  'hinjewadi it park': {
    station: 'Hinjewadi Police Station',
    eta: 7,
    shortTag: 'Hinjewadi',
  },
};

const FALLBACK_STATION = {
  station: 'Pune City Police Control Room (112)',
  eta: 6,
  shortTag: 'Pune',
};

function computeDeterministicCadCode(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return 1000 + ((hash >>> 0) % 9000);
}

function buildCompactSms(params: {
  shortTag: string;
  lat: number;
  lng: number;
  cadTicketId: string;
  policeStation: string;
  policeEtaMins: number;
  trustedPhone?: string;
}): string {
  const coordStr = `${params.lat.toFixed(4)},${params.lng.toFixed(4)}`;
  const core = `SOS RAAHI | ${params.shortTag} ${coordStr} | CAD #${params.cadTicketId} | ${params.policeStation} ETA ${params.policeEtaMins}m`;
  const phone = params.trustedPhone?.trim();
  if (phone) {
    const withPhone = `${core} | CC ${phone}`;
    if (withPhone.length <= 160) {
      return withPhone;
    }
  }
  return core.length <= 160 ? core : core.slice(0, 160);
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

  if (typeof rawBody !== 'object' || rawBody === null || Array.isArray(rawBody)) {
    return NextResponse.json(
      { error: 'Request body must be a JSON object.' },
      { status: 400 }
    );
  }

  const body = rawBody as Record<string, unknown>;

  if (typeof body.alertId !== 'string' || body.alertId.trim().length === 0) {
    return NextResponse.json(
      { error: 'Field "alertId" must be a non-empty string.' },
      { status: 400 }
    );
  }

  if (typeof body.userId !== 'string' || body.userId.trim().length === 0) {
    return NextResponse.json(
      { error: 'Field "userId" must be a non-empty string.' },
      { status: 400 }
    );
  }

  if (body.alertType !== 'red_sos' && body.alertType !== 'yellow_ping') {
    return NextResponse.json(
      { error: 'Field "alertType" must be "red_sos" or "yellow_ping".' },
      { status: 400 }
    );
  }

  if (typeof body.corridor !== 'string' || body.corridor.trim().length === 0) {
    return NextResponse.json(
      { error: 'Field "corridor" must be a non-empty string.' },
      { status: 400 }
    );
  }

  if (
    typeof body.lat !== 'number' ||
    !Number.isFinite(body.lat) ||
    body.lat < -90 ||
    body.lat > 90
  ) {
    return NextResponse.json(
      { error: 'Field "lat" must be a finite number between -90 and 90.' },
      { status: 400 }
    );
  }

  if (
    typeof body.lng !== 'number' ||
    !Number.isFinite(body.lng) ||
    body.lng < -180 ||
    body.lng > 180
  ) {
    return NextResponse.json(
      { error: 'Field "lng" must be a finite number between -180 and 180.' },
      { status: 400 }
    );
  }

  if (
    body.trustedPhone !== undefined &&
    body.trustedPhone !== null &&
    typeof body.trustedPhone !== 'string'
  ) {
    return NextResponse.json(
      { error: 'Field "trustedPhone" must be a string when provided.' },
      { status: 400 }
    );
  }

  const alertId = body.alertId.trim();
  const userId = body.userId.trim();
  const corridor = body.corridor.trim();
  const trustedPhone =
    typeof body.trustedPhone === 'string' ? body.trustedPhone.trim() : undefined;

  const matched =
    STATION_BY_CORRIDOR[corridor.toLowerCase()] ?? FALLBACK_STATION;

  const cadDigits = computeDeterministicCadCode(`${alertId}:${userId}:${corridor}`);
  const cadTicketId = `PUN-CAD-${cadDigits}`;
  const policeStation = matched.station;
  const policeEtaMins = matched.eta;
  const smsFallbackText = buildCompactSms({
    shortTag: matched.shortTag,
    lat: body.lat,
    lng: body.lng,
    cadTicketId,
    policeStation,
    policeEtaMins,
    trustedPhone,
  });

  const response: SosDispatchResponse = {
    policeStation,
    cadTicketId,
    policeEtaMins,
    smsFallbackText,
  };

  return NextResponse.json(response, { status: 200 });
}
