import { GoogleGenAI } from '@google/genai';
import type {
  CivicClusterItem,
  CivicClusterRequest,
  CivicClusterResponse,
  CivicTicketSeverity,
  CorridorBriefRequest,
  CorridorBriefResponse,
  ModeratePostResponse,
} from '@/types/raahi';

export const CORRIDOR_DISCLAIMER =
  'Community-informed context — no route is guaranteed safe.' as const;

const GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-3.7-flash',
] as const;

const GEMINI_TIMEOUT_MS = 12000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
  if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY' || apiKey.startsWith('YOUR_')) {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

function parseJsonResponse<T>(rawText: string | undefined): T | null {
  if (!rawText) return null;
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}

async function generateGeminiJson<T>(prompt: string): Promise<T | null> {
  const ai = getGeminiClient();
  if (!ai) return null;

  for (const model of GEMINI_MODELS) {
    try {
      const res = await Promise.race([
        ai.models.generateContent({
          model,
          contents: prompt,
          config: { responseMimeType: 'application/json' },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Gemini timeout')), GEMINI_TIMEOUT_MS)
        ),
      ]);
      const parsed = parseJsonResponse<T>(res.text);
      if (parsed) return parsed;
    } catch {
      // Try next Gemini model or fall back deterministically
    }
  }
  return null;
}

const INDIAN_PHONE_REGEX = /(?:\+?91[\s.-]?)?[6-9](?:[\s.-]?\d){9}\b/;
const GENERIC_PHONE_REGEX = /(?<!\d)(?:\d[\s.-]?){10,12}(?!\d)/;
const ISO_DATETIME_REGEX = /\b(?:19|20)\d{2}-\d{2}-\d{2}(?:[T\s]+\d{2}:\d{2}(?::\d{2})?)?\b/g;
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i;
const URL_REGEX = /https?:\/\/\S+|www\.\S+/i;
const DOXX_HARASSMENT_REGEX =
  /\b(home address|lives at|flat\s*(?:no\.?|number|#)?\s*[a-z]?\d+[a-z]?|room\s*(?:no\.?|number|#)?\s*[a-z]?\d+[a-z]?|hostel\s+room\s*(?:no\.?|number|#)?\s*[a-z]?\d+[a-z]?|doxx|leak her|blackmail|stalk|kill you|rape|(?:will|going to|let'?s|go)\s+harass|harass\s+(?:her|him|them|you)|whatsapp me|call me at)\b/i;

function runDeterministicModeration(content: string): ModeratePostResponse | null {
  if (typeof content !== 'string') {
    return { allowed: false, reason: 'Post content must be a string.' };
  }
  const trimmed = content.trim();
  if (!trimmed) {
    return { allowed: false, reason: 'Post content cannot be empty.' };
  }
  const withoutIsoTimestamps = trimmed.replace(ISO_DATETIME_REGEX, ' ');
  if (
    INDIAN_PHONE_REGEX.test(trimmed) ||
    GENERIC_PHONE_REGEX.test(withoutIsoTimestamps) ||
    EMAIL_REGEX.test(trimmed) ||
    URL_REGEX.test(trimmed) ||
    DOXX_HARASSMENT_REGEX.test(trimmed)
  ) {
    return {
      allowed: false,
      reason:
        'Blocked: contains phone number, email, link, or potential doxxing/harassment content.',
    };
  }
  return null;
}

export async function moderatePost(content: string): Promise<ModeratePostResponse> {
  const deterministicHit = runDeterministicModeration(content);
  if (deterministicHit) {
    return deterministicHit;
  }

  const prompt = [
    'You are a safety moderator for Raahi, a women-first daily commute & solidarity forum in Pune.',
    'Reject posts containing phone numbers, home/hostel room addresses, doxxing, threats, hate speech, sexual harassment, or spam links.',
    'Allow genuine safety questions, route conditions, hostel/career talk, and supportive wellness check-ins.',
    'Return strict JSON: { "allowed": boolean, "reason"?: string }.',
    `Post content: ${JSON.stringify(content)}`,
  ].join('\n');

  const parsed = await generateGeminiJson<{ allowed?: unknown; reason?: unknown }>(prompt);
  if (parsed && typeof parsed.allowed === 'boolean') {
    return {
      allowed: parsed.allowed,
      reason: typeof parsed.reason === 'string' ? parsed.reason : undefined,
    };
  }

  return { allowed: true };
}

function buildDeterministicCorridorBrief(
  input: CorridorBriefRequest
): CorridorBriefResponse {
  const corridor =
    typeof input.corridor === 'string' && input.corridor.trim()
      ? input.corridor.trim()
      : 'Shivajinagar / COEP';
  const nowMs = Date.now();

  const rawHazards = Array.isArray(input.hazards) ? input.hazards : [];
  const rawPosts = Array.isArray(input.posts) ? input.posts : [];

  const activeHazards = rawHazards.filter(
    (h) =>
      h &&
      typeof h === 'object' &&
      typeof h.category === 'string' &&
      typeof h.description === 'string' &&
      (corridor === 'All Pune Corridors' || h.corridor === corridor) &&
      (typeof h.expires_at !== 'string' || Date.parse(h.expires_at) > nowMs)
  );
  const corridorPosts = rawPosts.filter(
    (p) =>
      p &&
      typeof p === 'object' &&
      typeof p.content === 'string' &&
      (corridor === 'All Pune Corridors' || p.corridor === corridor)
  );

  const lightingHazards = activeHazards.filter((h) => h.category === 'lighting');
  const crowdReports = activeHazards.filter((h) => h.category === 'crowd');
  const transitHazards = activeHazards.filter((h) => h.category === 'transit');
  const harassmentHazards = activeHazards.filter((h) => h.category === 'harassment');

  const lightingStatus =
    lightingHazards.length > 0
      ? `${lightingHazards.length} active dark-stretch alert(s) reported in ${corridor}; stick to main arterial lighting.`
      : `No active streetlight outages reported in ${corridor} right now; still prefer main illuminated roads after dusk.`;

  const crowdVitality =
    crowdReports.length > 0 || corridorPosts.length > 0
      ? `${crowdReports.length} active footfall note(s) & ${corridorPosts.length} recent community update(s) along ${corridor}.`
      : `Moderate commuter presence reported along main transit junctions in ${corridor}.`;

  let preferenceGuidance = 'Prioritize main illuminated roads and verified 24/7 Safe Havens.';
  if (input.preference === 'well_lit') {
    preferenceGuidance =
      'Well-Lit Streets filter active: favor main arterial avenues and avoid flagged side lanes.';
  } else if (input.preference === 'active_crowd') {
    preferenceGuidance =
      'Active Public Areas filter active: stay near open shopfronts, hostels, and busy bus/metro stops.';
  } else if (input.preference === 'accessible_transit') {
    preferenceGuidance =
      'Accessible Transit filter active: use lit metro feeder gates and verified main chowk pickup bays.';
  }

  const topCautions = activeHazards
    .slice()
    .sort((a, b) => (Number(b.severity) || 0) - (Number(a.severity) || 0))
    .slice(0, 3)
    .map((h) => {
      const sev = Number.isFinite(Number(h.severity))
        ? Math.min(5, Math.max(1, Math.round(Number(h.severity))))
        : 3;
      return `[${String(h.category).toUpperCase()} • Sev ${sev}/5] ${h.description}`;
    });

  if (harassmentHazards.length > 0 && topCautions.length === 0) {
    topCautions.push('Recent harassment report near side lanes — travel in a pod when possible.');
  }
  if (transitHazards.length > 0 && topCautions.length < 3) {
    topCautions.push('Use well-lit main chowk pickups or campus security bays for late transit.');
  }
  if (topCautions.length === 0) {
    topCautions.push(
      `No active expiring hazards pinned in ${corridor}; keep a verified Safe Haven pin handy after 8 PM.`
    );
  }

  const summary =
    activeHazards.length > 0
      ? `${corridor} currently has ${activeHazards.length} active expiring community report(s) and ${corridorPosts.length} recent hub update(s). ${preferenceGuidance}`
      : `${corridor} has 0 active hazard pins and ${corridorPosts.length} recent community post(s). ${preferenceGuidance}`;

  return {
    summary,
    lightingStatus,
    crowdVitality,
    cautionPoints: topCautions,
    disclaimer: CORRIDOR_DISCLAIMER,
  };
}

export async function generateCorridorBrief(
  input: CorridorBriefRequest
): Promise<CorridorBriefResponse> {
  const fallback = buildDeterministicCorridorBrief(input);

  const prompt = [
    'You are Raahi AI Commute Co-Pilot for Pune women commuters.',
    'Summarize the provided corridor posts and non-expired hazard reports into a concise, calm, factual street-context brief.',
    'NEVER claim any route is guaranteed safe.',
    `Return strict JSON matching: { "summary": string, "lightingStatus": string, "crowdVitality": string, "cautionPoints": string[], "disclaimer": "${CORRIDOR_DISCLAIMER}" }`,
    `Input: ${JSON.stringify({
      corridor: input.corridor,
      preference: input.preference ?? 'well_lit',
      posts: (input.posts ?? []).slice(0, 10).map((p) => ({
        category: p.category,
        corridor: p.corridor,
        content: p.content,
      })),
      hazards: (input.hazards ?? []).slice(0, 15).map((h) => ({
        corridor: h.corridor,
        category: h.category,
        severity: h.severity,
        description: h.description,
      })),
    })}`,
  ].join('\n');

  const parsed = await generateGeminiJson<Partial<CorridorBriefResponse>>(prompt);
  if (
    parsed &&
    typeof parsed.summary === 'string' &&
    parsed.summary.trim() &&
    typeof parsed.lightingStatus === 'string' &&
    typeof parsed.crowdVitality === 'string' &&
    Array.isArray(parsed.cautionPoints)
  ) {
    const cautionPoints = parsed.cautionPoints
      .filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
      .slice(0, 5);
    return {
      summary: parsed.summary.trim(),
      lightingStatus: parsed.lightingStatus.trim() || fallback.lightingStatus,
      crowdVitality: parsed.crowdVitality.trim() || fallback.crowdVitality,
      cautionPoints: cautionPoints.length > 0 ? cautionPoints : fallback.cautionPoints,
      disclaimer: CORRIDOR_DISCLAIMER,
    };
  }

  return fallback;
}

const ORG_BY_CORRIDOR_CATEGORY: Record<string, string> = {
  'Shivajinagar / COEP::lighting': 'PMC Electrical Dept & COEP Estate',
  'Shivajinagar / COEP::footpath': 'Pune Metro & PMC Roads',
  'FC Road / Deccan::harassment': 'Deccan Police Beat & Ward',
  'FC Road / Deccan::lighting': 'PMC Electrical Dept (Deccan Ward)',
  'Kothrud::lighting': 'PMC Ward Office Kothrud',
  'Viman Nagar::transit': 'PMPML & Viman Nagar Traffic Cell',
  'Hinjewadi IT Park::lighting': 'MIDC & IT Park Facilities',
  'Hinjewadi IT Park::transit': 'Hinjewadi IT Park Mobility & PMPML',
};

function resolveAssignedOrg(corridor: string, category: string): string {
  const key = `${corridor}::${category}`;
  if (key in ORG_BY_CORRIDOR_CATEGORY) {
    return ORG_BY_CORRIDOR_CATEGORY[key];
  }
  if (category === 'harassment') return 'Pune Police Women Safety Cell';
  if (category === 'lighting') return 'PMC Streetlight Maintenance';
  if (category === 'transit') return 'PMPML & Traffic Police';
  if (category === 'footpath') return 'PMC Road Engineering Dept';
  return 'PMC & Campus Safety Cell';
}

function severityFromScore(maxSeverity: number): CivicTicketSeverity {
  if (maxSeverity >= 5) return 'critical';
  if (maxSeverity >= 4) return 'high';
  if (maxSeverity >= 3) return 'medium';
  return 'low';
}

function isAlreadyCoveredByExistingTicket(
  corridor: string,
  category: string,
  existingTickets: CivicClusterRequest['existingTickets']
): boolean {
  if (!Array.isArray(existingTickets) || existingTickets.length === 0) return false;
  const cNorm = typeof corridor === 'string' ? corridor.trim().toLowerCase() : '';
  const catNorm = typeof category === 'string' ? category.trim().toLowerCase() : '';
  return existingTickets.some(
    (t) =>
      t &&
      typeof t === 'object' &&
      t.status !== 'resolved' &&
      typeof t.corridor === 'string' &&
      typeof t.category === 'string' &&
      t.corridor.trim().toLowerCase() === cNorm &&
      t.category.trim().toLowerCase() === catNorm
  );
}

/** Excludes positive street confirmations so they never become municipal repair tickets. */
function isActionableHazard(
  hazard: CivicClusterRequest['hazards'][number] | null | undefined
): boolean {
  if (!hazard || typeof hazard !== 'object') return false;
  if (typeof hazard.corridor !== 'string' || typeof hazard.category !== 'string') {
    return false;
  }
  if (!hazard.corridor.trim() || !hazard.category.trim()) return false;
  const description = typeof hazard.description === 'string' ? hazard.description.trim() : '';
  return !/^positive\b/i.test(description);
}

function buildDeterministicClusters(input: CivicClusterRequest): CivicClusterResponse {
  const groups = new Map<
    string,
    { corridor: string; category: string; items: CivicClusterRequest['hazards'] }
  >();
  const hazards = Array.isArray(input.hazards) ? input.hazards.filter(isActionableHazard) : [];

  for (const hazard of hazards) {
    const cleanCorridor = hazard.corridor.trim();
    const cleanCategory = hazard.category.trim();
    if (isAlreadyCoveredByExistingTicket(cleanCorridor, cleanCategory, input.existingTickets)) {
      continue;
    }
    const key = `${cleanCorridor.toLowerCase()}\0${cleanCategory.toLowerCase()}`;
    const existing = groups.get(key);
    if (existing) {
      existing.items.push(hazard);
    } else {
      groups.set(key, {
        corridor: cleanCorridor,
        category: cleanCategory,
        items: [hazard],
      });
    }
  }

  const clusters: CivicClusterItem[] = [];
  for (const { corridor, category, items } of groups.values()) {
    const maxSeverity = Math.max(
      ...items.map((h) => (Number.isFinite(Number(h.severity)) ? Number(h.severity) : 3))
    );
    const sumVerified = items.reduce(
      (acc, h) =>
        acc + (Number.isFinite(Number(h.verified_count)) ? Math.max(1, Number(h.verified_count)) : 1),
      0
    );
    const reportCount = Math.max(items.length, sumVerified);
    const leadSnippet =
      typeof items[0]?.description === 'string' && items[0].description.trim()
        ? items[0].description.trim()
        : `${category} hazard`;
    const shortSnippet =
      leadSnippet.length > 56 ? `${leadSnippet.slice(0, 53).trim()}...` : leadSnippet;

    clusters.push({
      corridor,
      title: `${corridor}: Resolve ${category} hotspot (${shortSnippet})`,
      category,
      report_count: reportCount,
      severity: severityFromScore(maxSeverity),
      assigned_org: resolveAssignedOrg(corridor, category),
    });
  }

  return { clusters };
}

export async function clusterCivicHazards(
  input: CivicClusterRequest
): Promise<CivicClusterResponse> {
  const actionableHazards = Array.isArray(input.hazards)
    ? input.hazards.filter(isActionableHazard)
    : [];
  const filteredInput: CivicClusterRequest = {
    ...input,
    hazards: actionableHazards,
  };
  const fallback = buildDeterministicClusters(filteredInput);
  if (fallback.clusters.length === 0) {
    return { clusters: [] };
  }

  const prompt = [
    'You are an anonymized Civic Safety Pulse triage assistant for Pune.',
    'Group the given hazard reports by corridor and category into actionable municipal/campus SLA tickets. Never include any personal names or PII.',
    'Skip any (corridor, category) pair already covered by an active existing ticket.',
    'Return strict JSON: { "clusters": [{ "corridor": string, "title": string, "category": string, "report_count": number, "severity": "low"|"medium"|"high"|"critical", "assigned_org": string }] }',
    `Input: ${JSON.stringify({
      hazards: actionableHazards.map((h) => ({
        corridor: h.corridor,
        category: h.category,
        severity: h.severity,
        verified_count: h.verified_count,
        description: h.description,
      })),
      existingActiveTickets: (input.existingTickets ?? [])
        .filter((t) => t.status !== 'resolved')
        .map((t) => ({ corridor: t.corridor, category: t.category, title: t.title })),
    })}`,
  ].join('\n');

  const parsed = await generateGeminiJson<{ clusters?: unknown[] }>(prompt);
  if (parsed && Array.isArray(parsed.clusters)) {
    const validSeverities = new Set<CivicTicketSeverity>([
      'low',
      'medium',
      'high',
      'critical',
    ]);
    const valid: CivicClusterItem[] = [];
    for (const raw of parsed.clusters) {
      if (!raw || typeof raw !== 'object') continue;
      const item = raw as Partial<CivicClusterItem>;
      if (
        typeof item.corridor !== 'string' ||
        typeof item.title !== 'string' ||
        typeof item.category !== 'string' ||
        typeof item.assigned_org !== 'string'
      ) {
        continue;
      }
      if (
        isAlreadyCoveredByExistingTicket(
          item.corridor,
          item.category,
          input.existingTickets
        )
      ) {
        continue;
      }
      const severity: CivicTicketSeverity =
        item.severity && validSeverities.has(item.severity)
          ? item.severity
          : 'high';
      const reportCount =
        typeof item.report_count === 'number' && Number.isFinite(item.report_count)
          ? Math.max(1, Math.round(item.report_count))
          : 1;
      valid.push({
        corridor: item.corridor.trim(),
        title: item.title.trim(),
        category: item.category.trim(),
        report_count: reportCount,
        severity,
        assigned_org: item.assigned_org.trim(),
      });
    }
    if (valid.length > 0) {
      return { clusters: valid };
    }
  }

  return fallback;
}

/**
 * Speech-to-text fallback for browsers without the Web Speech API
 * (Firefox, Brave, some in-app browsers). Returns null when unavailable.
 */
export async function transcribeAudio(
  base64Audio: string,
  mimeType: string,
  languageHint: string
): Promise<string | null> {
  const ai = getGeminiClient();
  if (!ai) return null;

  const prompt =
    `Transcribe this short voice note exactly as spoken. The speaker most likely uses ${languageHint}. ` +
    'Return only the transcript text in the original language and script, with no commentary, quotes or labels. ' +
    'If there is no intelligible speech, return an empty string.';

  for (const model of GEMINI_MODELS) {
    try {
      const res = await Promise.race([
        ai.models.generateContent({
          model,
          contents: [
            {
              role: 'user',
              parts: [{ inlineData: { mimeType, data: base64Audio } }, { text: prompt }],
            },
          ],
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Gemini timeout')), 20000)
        ),
      ]);
      const text = (res.text ?? '').trim();
      return text;
    } catch {
      // try next model
    }
  }
  return null;
}
