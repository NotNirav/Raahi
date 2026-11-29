import { NextRequest, NextResponse } from 'next/server';
import { CORRIDOR_DISCLAIMER, generateCorridorBrief } from '@/lib/gemini';
import type {
  CorridorBriefResponse,
  HazardCategory,
  HazardReport,
  Post,
  PostCategory,
} from '@/types/raahi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VALID_POST_CATEGORIES = new Set<PostCategory>([
  'daily_life',
  'wellness',
  'hostel_career',
  'route_talk',
]);

const VALID_HAZARD_CATEGORIES = new Set<HazardCategory>([
  'lighting',
  'harassment',
  'footpath',
  'transit',
  'crowd',
]);

function sanitizePosts(rawPosts: unknown[] | undefined, fallbackCorridor: string): Post[] {
  if (!Array.isArray(rawPosts)) return [];
  const nowIso = new Date().toISOString();
  const result: Post[] = [];

  for (const item of rawPosts) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const p = item as Record<string, unknown>;
    if (typeof p.content !== 'string' || !p.content.trim()) continue;

    const category: PostCategory =
      typeof p.category === 'string' && VALID_POST_CATEGORIES.has(p.category as PostCategory)
        ? (p.category as PostCategory)
        : 'route_talk';

    result.push({
      id: typeof p.id === 'string' ? p.id : '',
      author_id: typeof p.author_id === 'string' ? p.author_id : null,
      is_anonymous: Boolean(p.is_anonymous),
      category,
      corridor:
        typeof p.corridor === 'string' && p.corridor.trim()
          ? p.corridor.trim()
          : fallbackCorridor,
      content: p.content.trim(),
      upvotes:
        typeof p.upvotes === 'number' && Number.isFinite(p.upvotes)
          ? Math.max(0, Math.round(p.upvotes))
          : 0,
      created_at: typeof p.created_at === 'string' ? p.created_at : nowIso,
    });
  }

  return result;
}

function sanitizeHazards(
  rawHazards: unknown[] | undefined,
  fallbackCorridor: string
): HazardReport[] {
  if (!Array.isArray(rawHazards)) return [];
  const nowIso = new Date().toISOString();
  const defaultExpiryIso = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
  const result: HazardReport[] = [];

  for (const item of rawHazards) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const h = item as Record<string, unknown>;
    if (typeof h.description !== 'string' || !h.description.trim()) continue;

    const category: HazardCategory =
      typeof h.category === 'string' && VALID_HAZARD_CATEGORIES.has(h.category as HazardCategory)
        ? (h.category as HazardCategory)
        : 'lighting';

    const rawSev = Number(h.severity);
    const severity = Number.isFinite(rawSev)
      ? Math.min(5, Math.max(1, Math.round(rawSev)))
      : 3;

    const rawVerified = Number(h.verified_count);
    const verifiedCount = Number.isFinite(rawVerified)
      ? Math.max(1, Math.round(rawVerified))
      : 1;

    result.push({
      id: typeof h.id === 'string' ? h.id : '',
      reporter_id: typeof h.reporter_id === 'string' ? h.reporter_id : null,
      corridor:
        typeof h.corridor === 'string' && h.corridor.trim()
          ? h.corridor.trim()
          : fallbackCorridor,
      lat: typeof h.lat === 'number' && Number.isFinite(h.lat) ? h.lat : 18.5293,
      lng: typeof h.lng === 'number' && Number.isFinite(h.lng) ? h.lng : 73.8565,
      category,
      severity,
      description: h.description.trim(),
      verified_count: verifiedCount,
      expires_at: typeof h.expires_at === 'string' ? h.expires_at : defaultExpiryIso,
      created_at: typeof h.created_at === 'string' ? h.created_at : nowIso,
    });
  }

  return result;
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
  if (typeof body.corridor !== 'string' || body.corridor.trim().length === 0) {
    return NextResponse.json(
      { error: 'Field "corridor" must be a non-empty string.' },
      { status: 400 }
    );
  }

  if (body.preference !== undefined && typeof body.preference !== 'string') {
    return NextResponse.json(
      { error: 'Field "preference" must be a string when provided.' },
      { status: 400 }
    );
  }

  if (body.posts !== undefined && !Array.isArray(body.posts)) {
    return NextResponse.json(
      { error: 'Field "posts" must be an array when provided.' },
      { status: 400 }
    );
  }

  if (body.hazards !== undefined && !Array.isArray(body.hazards)) {
    return NextResponse.json(
      { error: 'Field "hazards" must be an array when provided.' },
      { status: 400 }
    );
  }

  const corridor = body.corridor.trim();
  const preference = typeof body.preference === 'string' ? body.preference.trim() : undefined;
  const posts = sanitizePosts(body.posts as unknown[] | undefined, corridor);
  const hazards = sanitizeHazards(body.hazards as unknown[] | undefined, corridor);

  try {
    const brief = await generateCorridorBrief({
      corridor,
      preference,
      posts,
      hazards,
    });
    const response: CorridorBriefResponse = {
      ...brief,
      disclaimer: CORRIDOR_DISCLAIMER,
    };
    return NextResponse.json(response, { status: 200 });
  } catch {
    const fallback: CorridorBriefResponse = {
      summary: `${corridor} community brief is currently showing local safety reminders.`,
      lightingStatus: `Prefer main illuminated stretches and verified 24/7 Safe Havens in ${corridor}.`,
      crowdVitality: `Stay near active transit junctions and open shopfronts along ${corridor}.`,
      cautionPoints: [
        `No automated analysis available right now — keep a verified Safe Haven pin handy in ${corridor}.`,
      ],
      disclaimer: CORRIDOR_DISCLAIMER,
    };
    return NextResponse.json(fallback, { status: 200 });
  }
}
