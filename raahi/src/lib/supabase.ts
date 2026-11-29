import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  getCorridorCoords,
  type AddSosResponderInput,
  type CivicTicket,
  type CivicTicketStatus,
  type CommutePod,
  type CreateCivicTicketInput,
  type CreateCommutePodInput,
  type CreateHazardReportInput,
  type CreatePostInput,
  type CreateSosAlertInput,
  type HazardReport,
  type Post,
  type PostCategory,
  type Profile,
  type RaahiTableName,
  type SafeHaven,
  type SosAlert,
  type SosAlertStatus,
  type SosResponder,
  type UpdateSosAlertPatch,
} from '@/types/raahi';

const LOCAL_STORE_KEY = 'raahi_demo_store_v1';
const REALTIME_CHANNEL_NAME = 'raahi-realtime';
const REALTIME_WINDOW_EVENT = 'raahi-realtime';

interface LocalDemoStore {
  profiles: Profile[];
  posts: Post[];
  hazard_reports: HazardReport[];
  safe_havens: SafeHaven[];
  commute_pods: CommutePod[];
  sos_alerts: SosAlert[];
  sos_responders: SosResponder[];
  civic_tickets: CivicTicket[];
}

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? '';
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';

  if (!url || !key) return false;
  if (!url.startsWith('https://') && !url.startsWith('http://')) return false;
  if (url.includes('YOUR_PROJECT_REF')) return false;
  if (key.includes('YOUR_SUPABASE_ANON_KEY') || key.startsWith('YOUR_')) return false;

  return true;
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!.trim(),
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!.trim()
    );
  }
  return cachedClient;
}

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const s4 = () => Math.floor((1 + Math.random()) * 0x10000).toString(16).substring(1);
  return `${s4()}${s4()}-${s4()}-4${s4().slice(1)}-8${s4().slice(1)}-${s4()}${s4()}${s4()}`;
}

const TAB_SENDER_ID = generateUuid();

function cloneData<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function isoOffsetFromNow(hoursOffset: number): string {
  return new Date(Date.now() + hoursOffset * 3600 * 1000).toISOString();
}

function createSeedStore(): LocalDemoStore {
  return {
    profiles: [
      {
        id: '11111111-1111-1111-1111-111111111111',
        display_name: 'Ananya Deshmukh',
        role: 'commuter',
        trust_tier: 2,
        institution_name: 'COEP Technological University',
        vouch_count: 4,
        home_corridor: 'Shivajinagar / COEP',
        trusted_contact_phone: '+91-9822011111',
        created_at: isoOffsetFromNow(-720),
      },
      {
        id: '22222222-2222-2222-2222-222222222222',
        display_name: 'Meera Kulkarni',
        role: 'commuter',
        trust_tier: 2,
        institution_name: 'FC Road Hostel Collective',
        vouch_count: 5,
        home_corridor: 'FC Road / Deccan',
        trusted_contact_phone: '+91-9822022222',
        created_at: isoOffsetFromNow(-600),
      },
      {
        id: '33333333-3333-3333-3333-333333333333',
        display_name: 'Riya Patil',
        role: 'commuter',
        trust_tier: 1,
        institution_name: null,
        vouch_count: 1,
        home_corridor: 'Kothrud',
        trusted_contact_phone: '+91-9822033333',
        created_at: isoOffsetFromNow(-120),
      },
      {
        id: '44444444-4444-4444-4444-444444444444',
        display_name: 'Pune Campus & Civic Admin',
        role: 'admin',
        trust_tier: 2,
        institution_name: 'PMC & University Safety Cell',
        vouch_count: 10,
        home_corridor: 'All Pune Corridors',
        trusted_contact_phone: '+91-2025501000',
        created_at: isoOffsetFromNow(-1000),
      },
      {
        id: '55555555-5555-5555-5555-555555555555',
        display_name: 'Kavya Joshi',
        role: 'commuter',
        trust_tier: 2,
        institution_name: 'Symbiosis Viman Nagar',
        vouch_count: 6,
        home_corridor: 'Viman Nagar',
        trusted_contact_phone: '+91-9822044444',
        created_at: isoOffsetFromNow(-500),
      },
      {
        id: '66666666-6666-6666-6666-666666666666',
        display_name: 'Sneha Gokhale',
        role: 'commuter',
        trust_tier: 2,
        institution_name: 'Hinjewadi Women in Tech Guild',
        vouch_count: 7,
        home_corridor: 'Hinjewadi IT Park',
        trusted_contact_phone: '+91-9822055555',
        created_at: isoOffsetFromNow(-480),
      },
      {
        id: '77777777-7777-7777-7777-777777777777',
        display_name: 'Tanvi Shinde',
        role: 'commuter',
        trust_tier: 1,
        institution_name: null,
        vouch_count: 0,
        home_corridor: 'FC Road / Deccan',
        trusted_contact_phone: '+91-9822066666',
        created_at: isoOffsetFromNow(-72),
      },
      {
        id: '88888888-8888-8888-8888-888888888888',
        display_name: 'Dr. Aarti Bhosale',
        role: 'commuter',
        trust_tier: 2,
        institution_name: 'MIT-WPU Kothrud Safety Circle',
        vouch_count: 8,
        home_corridor: 'Kothrud',
        trusted_contact_phone: '+91-9822077777',
        created_at: isoOffsetFromNow(-400),
      },
    ],
    safe_havens: [
      {
        id: '10000000-0000-0000-0000-000000000001',
        name: 'COEP Main Gate Security Desk',
        haven_type: 'campus_security',
        lat: 18.5293,
        lng: 73.8565,
        corridor: 'Shivajinagar / COEP',
        open_24x7: true,
        phone: '+91-2025507000',
        verified: true,
      },
      {
        id: '10000000-0000-0000-0000-000000000002',
        name: 'Apollo 24x7 Pharmacy — JM Road',
        haven_type: 'pharmacy',
        lat: 18.5228,
        lng: 73.8476,
        corridor: 'FC Road / Deccan',
        open_24x7: true,
        phone: '+91-2025534411',
        verified: true,
      },
      {
        id: '10000000-0000-0000-0000-000000000003',
        name: 'Savitri Girls Hostel Reception',
        haven_type: 'hostel',
        lat: 18.5189,
        lng: 73.8385,
        corridor: 'FC Road / Deccan',
        open_24x7: true,
        phone: '+91-2025678822',
        verified: true,
      },
      {
        id: '10000000-0000-0000-0000-000000000004',
        name: 'Wellness Forever 24/7 — Kothrud Stand',
        haven_type: 'pharmacy',
        lat: 18.5074,
        lng: 73.8077,
        corridor: 'Kothrud',
        open_24x7: true,
        phone: '+91-2025439900',
        verified: true,
      },
      {
        id: '10000000-0000-0000-0000-000000000005',
        name: 'Irani 24h Night Cafe — Viman Nagar',
        haven_type: 'cafe',
        lat: 18.5679,
        lng: 73.9143,
        corridor: 'Viman Nagar',
        open_24x7: true,
        phone: '+91-2026632211',
        verified: true,
      },
      {
        id: '10000000-0000-0000-0000-000000000006',
        name: 'Hinjewadi Phase 1 Security Hub',
        haven_type: 'campus_security',
        lat: 18.5913,
        lng: 73.7389,
        corridor: 'Hinjewadi IT Park',
        open_24x7: true,
        phone: '+91-2022934455',
        verified: true,
      },
      {
        id: '10000000-0000-0000-0000-000000000007',
        name: 'Sancheti Hospital 24x7 Emergency & Pharmacy',
        haven_type: 'pharmacy',
        lat: 18.5305,
        lng: 73.8529,
        corridor: 'Shivajinagar / COEP',
        open_24x7: true,
        phone: '+91-2025536666',
        verified: true,
      },
      {
        id: '10000000-0000-0000-0000-000000000008',
        name: 'COEP Girls Hostel Warden Desk',
        haven_type: 'hostel',
        lat: 18.5276,
        lng: 73.8548,
        corridor: 'Shivajinagar / COEP',
        open_24x7: true,
        phone: '+91-2025507111',
        verified: true,
      },
      {
        id: '10000000-0000-0000-0000-000000000009',
        name: 'Fergusson College Main Gate Security',
        haven_type: 'campus_security',
        lat: 18.5236,
        lng: 73.8396,
        corridor: 'FC Road / Deccan',
        open_24x7: true,
        phone: '+91-2067656000',
        verified: true,
      },
      {
        id: '10000000-0000-0000-0000-000000000010',
        name: 'MIT-WPU Kothrud Gate 1 Security Bay',
        haven_type: 'campus_security',
        lat: 18.5177,
        lng: 73.8152,
        corridor: 'Kothrud',
        open_24x7: true,
        phone: '+91-2071177100',
        verified: true,
      },
      {
        id: '10000000-0000-0000-0000-000000000011',
        name: 'Symbiosis Viman Nagar Campus Security',
        haven_type: 'campus_security',
        lat: 18.5664,
        lng: 73.9082,
        corridor: 'Viman Nagar',
        open_24x7: true,
        phone: '+91-2026521900',
        verified: true,
      },
      {
        id: '10000000-0000-0000-0000-000000000012',
        name: 'Infosys Circle 24h Night Cafe & Guard Post',
        haven_type: 'cafe',
        lat: 18.5939,
        lng: 73.7366,
        corridor: 'Hinjewadi IT Park',
        open_24x7: true,
        phone: '+91-2022938800',
        verified: true,
      },
    ],
    hazard_reports: [
      {
        id: '20000000-0000-0000-0000-000000000001',
        reporter_id: '11111111-1111-1111-1111-111111111111',
        corridor: 'Shivajinagar / COEP',
        lat: 18.5311,
        lng: 73.8541,
        category: 'lighting',
        severity: 4,
        description: 'NEGATIVE: Three consecutive streetlights out near COEP Boat Club back lane after 7:30 PM.',
        verified_count: 6,
        expires_at: isoOffsetFromNow(48),
        created_at: isoOffsetFromNow(-6),
      },
      {
        id: '20000000-0000-0000-0000-000000000002',
        reporter_id: '22222222-2222-2222-2222-222222222222',
        corridor: 'Shivajinagar / COEP',
        lat: 18.5324,
        lng: 73.8512,
        category: 'footpath',
        severity: 3,
        description: 'NEGATIVE: Broken footpath slab & open trench near Shivajinagar Metro feeder exit.',
        verified_count: 4,
        expires_at: isoOffsetFromNow(72),
        created_at: isoOffsetFromNow(-5),
      },
      {
        id: '20000000-0000-0000-0000-000000000003',
        reporter_id: '22222222-2222-2222-2222-222222222222',
        corridor: 'FC Road / Deccan',
        lat: 18.5204,
        lng: 73.8415,
        category: 'harassment',
        severity: 4,
        description: 'NEGATIVE: Repeated catcalling near Lane 4 corner post 9 PM; stick to main illuminated stretch.',
        verified_count: 5,
        expires_at: isoOffsetFromNow(18),
        created_at: isoOffsetFromNow(-4),
      },
      {
        id: '20000000-0000-0000-0000-000000000004',
        reporter_id: '11111111-1111-1111-1111-111111111111',
        corridor: 'FC Road / Deccan',
        lat: 18.5162,
        lng: 73.8419,
        category: 'crowd',
        severity: 1,
        description: 'POSITIVE: High footfall, bright shopfronts, and active police beat near Deccan Bus Stop.',
        verified_count: 8,
        expires_at: isoOffsetFromNow(24),
        created_at: isoOffsetFromNow(-3.5),
      },
      {
        id: '20000000-0000-0000-0000-000000000005',
        reporter_id: '33333333-3333-3333-3333-333333333333',
        corridor: 'Kothrud',
        lat: 18.5048,
        lng: 73.8124,
        category: 'lighting',
        severity: 4,
        description: 'NEGATIVE: Dark 200m stretch connecting Karve Statue lane to PG row.',
        verified_count: 7,
        expires_at: isoOffsetFromNow(36),
        created_at: isoOffsetFromNow(-3),
      },
      {
        id: '20000000-0000-0000-0000-000000000006',
        reporter_id: '55555555-5555-5555-5555-555555555555',
        corridor: 'Viman Nagar',
        lat: 18.5655,
        lng: 73.9112,
        category: 'transit',
        severity: 3,
        description: 'NEGATIVE: Back-gate auto stand unlit after 10 PM; use Viman Nagar main chowk pickup instead.',
        verified_count: 4,
        expires_at: isoOffsetFromNow(24),
        created_at: isoOffsetFromNow(-2.5),
      },
      {
        id: '20000000-0000-0000-0000-000000000007',
        reporter_id: '66666666-6666-6666-6666-666666666666',
        corridor: 'Hinjewadi IT Park',
        lat: 18.5931,
        lng: 73.7352,
        category: 'lighting',
        severity: 5,
        description: 'NEGATIVE: Phase 1 service road dark between Infosys Circle and hostel shuttles.',
        verified_count: 9,
        expires_at: isoOffsetFromNow(48),
        created_at: isoOffsetFromNow(-2),
      },
      {
        id: '20000000-0000-0000-0000-000000000008',
        reporter_id: '66666666-6666-6666-6666-666666666666',
        corridor: 'Hinjewadi IT Park',
        lat: 18.5898,
        lng: 73.7411,
        category: 'transit',
        severity: 4,
        description: 'NEGATIVE: No sheltered waiting bay for late-shift cab pickups near Phase 1 South Gate.',
        verified_count: 5,
        expires_at: isoOffsetFromNow(48),
        created_at: isoOffsetFromNow(-1.8),
      },
      {
        id: '20000000-0000-0000-0000-000000000009',
        reporter_id: '11111111-1111-1111-1111-111111111111',
        corridor: 'Shivajinagar / COEP',
        lat: 18.5299,
        lng: 73.8559,
        category: 'lighting',
        severity: 1,
        description: 'POSITIVE: Newly replaced LED floodlights along Wellesley Rd & COEP Main Gate are super bright.',
        verified_count: 7,
        expires_at: isoOffsetFromNow(48),
        created_at: isoOffsetFromNow(-1.5),
      },
      {
        id: '20000000-0000-0000-0000-000000000010',
        reporter_id: '22222222-2222-2222-2222-222222222222',
        corridor: 'FC Road / Deccan',
        lat: 18.5241,
        lng: 73.8408,
        category: 'crowd',
        severity: 1,
        description: 'POSITIVE: Lively student crowd & lit cafes outside Fergusson Main Gate until 11 PM.',
        verified_count: 6,
        expires_at: isoOffsetFromNow(36),
        created_at: isoOffsetFromNow(-1.2),
      },
      {
        id: '20000000-0000-0000-0000-000000000011',
        reporter_id: '88888888-8888-8888-8888-888888888888',
        corridor: 'Kothrud',
        lat: 18.5092,
        lng: 73.8101,
        category: 'footpath',
        severity: 1,
        description: 'POSITIVE: Wide paved & illuminated Metro feeder walkway open along Karve Road.',
        verified_count: 5,
        expires_at: isoOffsetFromNow(48),
        created_at: isoOffsetFromNow(-1.0),
      },
      {
        id: '20000000-0000-0000-0000-000000000012',
        reporter_id: '88888888-8888-8888-8888-888888888888',
        corridor: 'Kothrud',
        lat: 18.5029,
        lng: 73.8065,
        category: 'harassment',
        severity: 4,
        description: 'NEGATIVE: Loitering near isolated Paud Road canal shortcut after 9:30 PM — avoid solo walk.',
        verified_count: 6,
        expires_at: isoOffsetFromNow(24),
        created_at: isoOffsetFromNow(-0.8),
      },
      {
        id: '20000000-0000-0000-0000-000000000013',
        reporter_id: '55555555-5555-5555-5555-555555555555',
        corridor: 'Viman Nagar',
        lat: 18.5671,
        lng: 73.9129,
        category: 'crowd',
        severity: 1,
        description: 'POSITIVE: Dutta Mandir Chowk has bustling evening footfall, bright stores, and security marshals.',
        verified_count: 9,
        expires_at: isoOffsetFromNow(48),
        created_at: isoOffsetFromNow(-0.5),
      },
      {
        id: '20000000-0000-0000-0000-000000000014',
        reporter_id: '66666666-6666-6666-6666-666666666666',
        corridor: 'Hinjewadi IT Park',
        lat: 18.5920,
        lng: 73.7399,
        category: 'transit',
        severity: 2,
        description: 'POSITIVE: Guarded & floodlit women shuttle pickup bay operational at Phase 1 Main Gate.',
        verified_count: 8,
        expires_at: isoOffsetFromNow(48),
        created_at: isoOffsetFromNow(-0.3),
      },
    ],
    posts: [
      {
        id: '30000000-0000-0000-0000-000000000001',
        author_id: '11111111-1111-1111-1111-111111111111',
        is_anonymous: false,
        category: 'route_talk',
        corridor: 'Shivajinagar / COEP',
        content: 'Heads up: COEP Boat Club back lane lights are still out tonight. Main Wellesley Rd gate is bright and has guards.',
        upvotes: 14,
        created_at: isoOffsetFromNow(-6),
      },
      {
        id: '30000000-0000-0000-0000-000000000002',
        author_id: '22222222-2222-2222-2222-222222222222',
        is_anonymous: true,
        category: 'wellness',
        corridor: 'FC Road / Deccan',
        content: 'First month living away from home in a Pune PG and feeling overwhelmed balancing internship + late commutes. Grateful for this space.',
        upvotes: 23,
        created_at: isoOffsetFromNow(-5),
      },
      {
        id: '30000000-0000-0000-0000-000000000003',
        author_id: '11111111-1111-1111-1111-111111111111',
        is_anonymous: false,
        category: 'hostel_career',
        corridor: 'Kothrud',
        content: 'Anyone preparing for summer tech interviews near Karve Nagar/Kothrud? Looking for 2 study buddies at the library tomorrow!',
        upvotes: 11,
        created_at: isoOffsetFromNow(-4),
      },
      {
        id: '30000000-0000-0000-0000-000000000004',
        author_id: '33333333-3333-3333-3333-333333333333',
        is_anonymous: false,
        category: 'daily_life',
        corridor: 'Kothrud',
        content: 'Just moved to Kothrud — which 24/7 medical shops stay reliably open past midnight near Paud Road?',
        upvotes: 9,
        created_at: isoOffsetFromNow(-3),
      },
      {
        id: '30000000-0000-0000-0000-000000000005',
        author_id: '66666666-6666-6666-6666-666666666666',
        is_anonymous: false,
        category: 'route_talk',
        corridor: 'Hinjewadi IT Park',
        content: 'Shift ending at 9:15 PM at Phase 1? Starting a 3-person walking pod to the main shuttle bay so nobody waits alone.',
        upvotes: 19,
        created_at: isoOffsetFromNow(-2),
      },
      {
        id: '30000000-0000-0000-0000-000000000006',
        author_id: '11111111-1111-1111-1111-111111111111',
        is_anonymous: true,
        category: 'wellness',
        corridor: 'Viman Nagar',
        content: 'Gentle reminder: if you ever feel uneasy on an evening walk, drop a Yellow Ping — two of us hopped on a call with someone yesterday and it helped so much.',
        upvotes: 31,
        created_at: isoOffsetFromNow(-1),
      },
      {
        id: '30000000-0000-0000-0000-000000000007',
        author_id: '55555555-5555-5555-5555-555555555555',
        is_anonymous: false,
        category: 'daily_life',
        corridor: 'Viman Nagar',
        content: 'Positive update: Dutta Mandir Chowk streetlights and 24h chemist strip are super lively and well-patrolled tonight!',
        upvotes: 27,
        created_at: isoOffsetFromNow(-0.8),
      },
      {
        id: '30000000-0000-0000-0000-000000000008',
        author_id: '88888888-8888-8888-8888-888888888888',
        is_anonymous: false,
        category: 'wellness',
        corridor: 'Kothrud',
        content: 'Hosting a free peer-support chai & bystander confidence meetup at MIT-WPU lawn this Saturday 5 PM. All Tier-1 and Tier-2 members welcome!',
        upvotes: 34,
        created_at: isoOffsetFromNow(-0.7),
      },
      {
        id: '30000000-0000-0000-0000-000000000009',
        author_id: '22222222-2222-2222-2222-222222222222',
        is_anonymous: false,
        category: 'hostel_career',
        corridor: 'FC Road / Deccan',
        content: 'Shoutout to Savitri Girls Hostel warden didi who always waits by the gate until late-shift residents check in safely.',
        upvotes: 42,
        created_at: isoOffsetFromNow(-0.6),
      },
      {
        id: '30000000-0000-0000-0000-000000000010',
        author_id: '77777777-7777-7777-7777-777777777777',
        is_anonymous: true,
        category: 'route_talk',
        corridor: 'FC Road / Deccan',
        content: 'Caution: got followed briefly near FC Lane 4 around 9:20 PM yesterday. Crossed into Apollo 24x7 Pharmacy Safe Haven right away and felt safe.',
        upvotes: 29,
        created_at: isoOffsetFromNow(-0.5),
      },
      {
        id: '30000000-0000-0000-0000-000000000011',
        author_id: '66666666-6666-6666-6666-666666666666',
        is_anonymous: true,
        category: 'wellness',
        corridor: 'Hinjewadi IT Park',
        content: 'Honestly exhausted by 11 PM cab cancellations in Phase 1 — had to wait 25 mins in the dark today before two colleagues walked back with me.',
        upvotes: 21,
        created_at: isoOffsetFromNow(-0.4),
      },
      {
        id: '30000000-0000-0000-0000-000000000012',
        author_id: '11111111-1111-1111-1111-111111111111',
        is_anonymous: false,
        category: 'hostel_career',
        corridor: 'Shivajinagar / COEP',
        content: 'Finally landed my first software engineering internship! Thank you to the seniors here who reviewed my resume and walked back with me after evening lab hours.',
        upvotes: 48,
        created_at: isoOffsetFromNow(-0.3),
      },
    ],
    commute_pods: [
      {
        id: '40000000-0000-0000-0000-000000000001',
        creator_id: '22222222-2222-2222-2222-222222222222',
        origin_label: 'COEP Main Gate',
        destination_label: 'Shivajinagar Metro Station',
        corridor: 'Shivajinagar / COEP',
        departure_time: '8:15 PM Today',
        max_members: 4,
        member_ids: ['22222222-2222-2222-2222-222222222222'],
        status: 'open',
        created_at: isoOffsetFromNow(-3),
      },
      {
        id: '40000000-0000-0000-0000-000000000002',
        creator_id: '11111111-1111-1111-1111-111111111111',
        origin_label: 'FC Road Goodluck Chowk',
        destination_label: 'Deccan Bus Terminal',
        corridor: 'FC Road / Deccan',
        departure_time: '8:45 PM Today',
        max_members: 3,
        member_ids: [
          '11111111-1111-1111-1111-111111111111',
          '22222222-2222-2222-2222-222222222222',
        ],
        status: 'open',
        created_at: isoOffsetFromNow(-2.5),
      },
      {
        id: '40000000-0000-0000-0000-000000000003',
        creator_id: '66666666-6666-6666-6666-666666666666',
        origin_label: 'Hinjewadi Phase 1 Gate 2',
        destination_label: 'Wakad Bridge Shuttle Stop',
        corridor: 'Hinjewadi IT Park',
        departure_time: '9:30 PM Today',
        max_members: 4,
        member_ids: ['66666666-6666-6666-6666-666666666666'],
        status: 'open',
        created_at: isoOffsetFromNow(-2),
      },
      {
        id: '40000000-0000-0000-0000-000000000004',
        creator_id: '55555555-5555-5555-5555-555555555555',
        origin_label: 'Symbiosis Main Gate',
        destination_label: 'Viman Nagar Dutta Mandir Chowk',
        corridor: 'Viman Nagar',
        departure_time: '8:30 PM Today',
        max_members: 4,
        member_ids: [
          '55555555-5555-5555-5555-555555555555',
          '11111111-1111-1111-1111-111111111111',
        ],
        status: 'open',
        created_at: isoOffsetFromNow(-1.5),
      },
      {
        id: '40000000-0000-0000-0000-000000000005',
        creator_id: '88888888-8888-8888-8888-888888888888',
        origin_label: 'MIT-WPU Gate 1',
        destination_label: 'Vanaz Metro Station',
        corridor: 'Kothrud',
        departure_time: '7:50 PM Today',
        max_members: 3,
        member_ids: [
          '88888888-8888-8888-8888-888888888888',
          '22222222-2222-2222-2222-222222222222',
          '55555555-5555-5555-5555-555555555555',
        ],
        status: 'open',
        created_at: isoOffsetFromNow(-1),
      },
      {
        id: '40000000-0000-0000-0000-000000000006',
        creator_id: '11111111-1111-1111-1111-111111111111',
        origin_label: 'Fergusson Main Gate',
        destination_label: 'Savitri Girls Hostel',
        corridor: 'FC Road / Deccan',
        departure_time: '9:15 PM Today',
        max_members: 4,
        member_ids: ['11111111-1111-1111-1111-111111111111'],
        status: 'open',
        created_at: isoOffsetFromNow(-0.5),
      },
    ],
    sos_alerts: [],
    sos_responders: [],
    civic_tickets: [
      {
        id: '50000000-0000-0000-0000-000000000001',
        corridor: 'Hinjewadi IT Park',
        title: 'Install LED floodlights on Phase 1 service road',
        category: 'lighting',
        report_count: 9,
        severity: 'critical',
        status: 'in_progress',
        assigned_org: 'MIDC & IT Park Facilities',
        created_at: isoOffsetFromNow(-48),
        resolved_at: null,
      },
      {
        id: '50000000-0000-0000-0000-000000000002',
        corridor: 'Shivajinagar / COEP',
        title: 'Restore 3 dead streetlights behind COEP Boat Club lane',
        category: 'lighting',
        report_count: 6,
        severity: 'high',
        status: 'acknowledged',
        assigned_org: 'PMC Electrical Dept',
        created_at: isoOffsetFromNow(-30),
        resolved_at: null,
      },
      {
        id: '50000000-0000-0000-0000-000000000003',
        corridor: 'Kothrud',
        title: 'Illuminate 200m PG access lane near Karve Statue',
        category: 'lighting',
        report_count: 7,
        severity: 'high',
        status: 'open',
        assigned_org: 'PMC Ward Office Kothrud',
        created_at: isoOffsetFromNow(-24),
        resolved_at: null,
      },
      {
        id: '50000000-0000-0000-0000-000000000004',
        corridor: 'FC Road / Deccan',
        title: 'Increase evening beat patrol near Lane 4 junction',
        category: 'harassment',
        report_count: 5,
        severity: 'high',
        status: 'in_progress',
        assigned_org: 'Deccan Police Beat & Ward',
        created_at: isoOffsetFromNow(-20),
        resolved_at: null,
      },
      {
        id: '50000000-0000-0000-0000-000000000005',
        corridor: 'Shivajinagar / COEP',
        title: 'Repair broken footpath slab near Metro feeder gate',
        category: 'footpath',
        report_count: 4,
        severity: 'medium',
        status: 'resolved',
        assigned_org: 'Pune Metro & PMC Roads',
        created_at: isoOffsetFromNow(-36),
        resolved_at: isoOffsetFromNow(-18),
      },
      {
        id: '50000000-0000-0000-0000-000000000006',
        corridor: 'Viman Nagar',
        title: 'Add overhead lighting at Viman Nagar back-gate auto stand',
        category: 'transit',
        report_count: 5,
        severity: 'high',
        status: 'acknowledged',
        assigned_org: 'PMPML & Viman Nagar Traffic Cell',
        created_at: isoOffsetFromNow(-16),
        resolved_at: null,
      },
      {
        id: '50000000-0000-0000-0000-000000000007',
        corridor: 'Kothrud',
        title: 'Pave tactile walkway & LED poles along Karve Road Metro stretch',
        category: 'footpath',
        report_count: 8,
        severity: 'medium',
        status: 'resolved',
        assigned_org: 'Pune Metro & PMC Ward Kothrud',
        created_at: isoOffsetFromNow(-40),
        resolved_at: isoOffsetFromNow(-28),
      },
      {
        id: '50000000-0000-0000-0000-000000000008',
        corridor: 'FC Road / Deccan',
        title: 'Install high-mast solar lights outside Fergusson Main Gate',
        category: 'lighting',
        report_count: 6,
        severity: 'medium',
        status: 'resolved',
        assigned_org: 'PMC Electrical Dept (Deccan Ward)',
        created_at: isoOffsetFromNow(-26),
        resolved_at: isoOffsetFromNow(-17),
      },
      {
        id: '50000000-0000-0000-0000-000000000009',
        corridor: 'Hinjewadi IT Park',
        title: 'Construct sheltered lit cab waiting bay at Phase 1 South Gate',
        category: 'transit',
        report_count: 6,
        severity: 'critical',
        status: 'open',
        assigned_org: 'Hinjewadi IT Park Mobility & PMPML',
        created_at: isoOffsetFromNow(-14),
        resolved_at: null,
      },
    ],
  };
}

function readLocalStore(): LocalDemoStore {
  if (typeof window === 'undefined') {
    return createSeedStore();
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_STORE_KEY);
    if (!raw) {
      const seed = createSeedStore();
      window.localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<LocalDemoStore>;
    const seed = createSeedStore();
    return {
      profiles: Array.isArray(parsed.profiles) ? parsed.profiles : seed.profiles,
      posts: Array.isArray(parsed.posts) ? parsed.posts : seed.posts,
      hazard_reports: Array.isArray(parsed.hazard_reports) ? parsed.hazard_reports : seed.hazard_reports,
      safe_havens: Array.isArray(parsed.safe_havens) ? parsed.safe_havens : seed.safe_havens,
      commute_pods: Array.isArray(parsed.commute_pods) ? parsed.commute_pods : seed.commute_pods,
      sos_alerts: Array.isArray(parsed.sos_alerts) ? parsed.sos_alerts : seed.sos_alerts,
      sos_responders: Array.isArray(parsed.sos_responders) ? parsed.sos_responders : seed.sos_responders,
      civic_tickets: Array.isArray(parsed.civic_tickets) ? parsed.civic_tickets : seed.civic_tickets,
    };
  } catch {
    const seed = createSeedStore();
    try {
      window.localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(seed));
    } catch {
      // ignore storage quota errors
    }
    return seed;
  }
}

function writeLocalStore(store: LocalDemoStore, changedTables: RaahiTableName[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(store));
  for (const table of changedTables) {
    notifyTableChange(table);
  }
}

let sharedBroadcastChannel: BroadcastChannel | null = null;

function getSenderBroadcastChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  if (!sharedBroadcastChannel) {
    try {
      sharedBroadcastChannel = new BroadcastChannel(REALTIME_CHANNEL_NAME);
    } catch {
      sharedBroadcastChannel = null;
    }
  }
  return sharedBroadcastChannel;
}

function notifyTableChange(table: RaahiTableName): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(REALTIME_WINDOW_EVENT, { detail: { table } }));
  try {
    getSenderBroadcastChannel()?.postMessage({ table, senderId: TAB_SENDER_ID });
  } catch {
    // ignore BroadcastChannel failures in restricted contexts
  }
}

export function resetLocalDemoStore(): void {
  if (typeof window === 'undefined') return;
  const seed = createSeedStore();
  const tables: RaahiTableName[] = [
    'profiles',
    'posts',
    'hazard_reports',
    'safe_havens',
    'commute_pods',
    'sos_alerts',
    'sos_responders',
    'civic_tickets',
  ];
  writeLocalStore(seed, tables);
}

export function subscribeTable(table: RaahiTableName, callback: () => void): () => void {
  const client = getSupabaseClient();
  if (client) {
    const channelName = `raahi-${table}-${Math.random().toString(36).slice(2, 10)}`;
    const channel = client
      .channel(channelName)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        () => {
          callback();
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }

  if (typeof window === 'undefined') {
    return () => {};
  }

  const onWindowEvent = (event: Event) => {
    const customEvent = event as CustomEvent<{ table?: RaahiTableName }>;
    if (customEvent.detail?.table === table) {
      callback();
    }
  };
  window.addEventListener(REALTIME_WINDOW_EVENT, onWindowEvent);

  let bc: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      bc = new BroadcastChannel(REALTIME_CHANNEL_NAME);
      bc.onmessage = (event: MessageEvent<{ table?: RaahiTableName; senderId?: string }>) => {
        if (event.data?.senderId === TAB_SENDER_ID) return;
        if (event.data?.table === table) {
          callback();
        }
      };
    } catch {
      bc = null;
    }
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key === LOCAL_STORE_KEY) {
      callback();
    }
  };
  window.addEventListener('storage', onStorage);

  return () => {
    window.removeEventListener(REALTIME_WINDOW_EVENT, onWindowEvent);
    window.removeEventListener('storage', onStorage);
    bc?.close();
  };
}

export async function getProfiles(): Promise<Profile[]> {
  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: true });
    if (error) throw error;
    return (data ?? []) as Profile[];
  }
  return cloneData(readLocalStore().profiles);
}

export interface CreateProfileInput {
  display_name: string;
  home_corridor: string;
  institution_name?: string | null;
  trusted_contact_phone?: string;
}

export async function createProfile(input: CreateProfileInput): Promise<Profile> {
  const displayName = input.display_name.trim();
  if (!displayName) {
    throw new Error('Display name is required.');
  }

  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client
      .from('profiles')
      .insert({
        display_name: displayName,
        role: 'commuter',
        trust_tier: 1,
        institution_name: input.institution_name?.trim() || null,
        vouch_count: 0,
        home_corridor: input.home_corridor || 'FC Road / Deccan',
        trusted_contact_phone: input.trusted_contact_phone?.trim() || '+91-9822000000',
      })
      .select('*')
      .single();
    if (error) throw error;
    return data as Profile;
  }

  const store = readLocalStore();
  const profile: Profile = {
    id: generateUuid(),
    display_name: displayName,
    role: 'commuter',
    trust_tier: 1,
    institution_name: input.institution_name?.trim() || null,
    vouch_count: 0,
    home_corridor: input.home_corridor || 'FC Road / Deccan',
    trusted_contact_phone: input.trusted_contact_phone?.trim() || '+91-9822000000',
    created_at: new Date().toISOString(),
  };
  store.profiles.push(profile);
  writeLocalStore(store, ['profiles']);
  return cloneData(profile);
}

export async function vouchProfile(profileId: string): Promise<Profile> {
  const client = getSupabaseClient();
  if (client) {
    const { data: current, error: fetchError } = await client
      .from('profiles')
      .select('*')
      .eq('id', profileId)
      .single();
    if (fetchError) throw fetchError;
    const profile = current as Profile;
    const nextVouchCount = profile.vouch_count + 1;
    const nextTrustTier = nextVouchCount >= 2 ? 2 : profile.trust_tier;
    const { data: updated, error: updateError } = await client
      .from('profiles')
      .update({ vouch_count: nextVouchCount, trust_tier: nextTrustTier })
      .eq('id', profileId)
      .select('*')
      .single();
    if (updateError) throw updateError;
    return updated as Profile;
  }

  const store = readLocalStore();
  const idx = store.profiles.findIndex((p) => p.id === profileId);
  if (idx === -1) {
    throw new Error(`Profile not found: ${profileId}`);
  }
  const current = store.profiles[idx];
  const nextVouchCount = current.vouch_count + 1;
  const updated: Profile = {
    ...current,
    vouch_count: nextVouchCount,
    trust_tier: nextVouchCount >= 2 ? 2 : current.trust_tier,
  };
  store.profiles[idx] = updated;
  writeLocalStore(store, ['profiles']);
  return cloneData(updated);
}

export async function getPosts(filters?: {
  category?: PostCategory | 'all';
  corridor?: string;
}): Promise<Post[]> {
  const client = getSupabaseClient();
  if (client) {
    let query = client.from('posts').select('*').order('created_at', { ascending: false });
    if (filters?.category && filters.category !== 'all') {
      query = query.eq('category', filters.category);
    }
    if (filters?.corridor && filters.corridor !== 'All Pune Corridors') {
      query = query.eq('corridor', filters.corridor);
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as Post[];
  }

  let posts = readLocalStore().posts;
  if (filters?.category && filters.category !== 'all') {
    posts = posts.filter((p) => p.category === filters.category);
  }
  if (filters?.corridor && filters.corridor !== 'All Pune Corridors') {
    posts = posts.filter((p) => p.corridor === filters.corridor);
  }
  return cloneData(
    [...posts].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
  );
}

export async function createPost(input: CreatePostInput): Promise<Post> {
  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client
      .from('posts')
      .insert({
        author_id: input.author_id,
        is_anonymous: Boolean(input.is_anonymous),
        category: input.category,
        corridor: input.corridor,
        content: input.content,
        upvotes: 0,
      })
      .select('*')
      .single();
    if (error) throw error;
    return data as Post;
  }

  const store = readLocalStore();
  const post: Post = {
    id: generateUuid(),
    author_id: input.author_id,
    is_anonymous: Boolean(input.is_anonymous),
    category: input.category,
    corridor: input.corridor,
    content: input.content,
    upvotes: 0,
    created_at: new Date().toISOString(),
  };
  store.posts.unshift(post);
  writeLocalStore(store, ['posts']);
  return cloneData(post);
}

export async function upvotePost(postId: string): Promise<Post> {
  const client = getSupabaseClient();
  if (client) {
    const { data: current, error: fetchError } = await client
      .from('posts')
      .select('*')
      .eq('id', postId)
      .single();
    if (fetchError) throw fetchError;
    const post = current as Post;
    const { data: updated, error: updateError } = await client
      .from('posts')
      .update({ upvotes: post.upvotes + 1 })
      .eq('id', postId)
      .select('*')
      .single();
    if (updateError) throw updateError;
    return updated as Post;
  }

  const store = readLocalStore();
  const idx = store.posts.findIndex((p) => p.id === postId);
  if (idx === -1) {
    throw new Error(`Post not found: ${postId}`);
  }
  const updated: Post = {
    ...store.posts[idx],
    upvotes: store.posts[idx].upvotes + 1,
  };
  store.posts[idx] = updated;
  writeLocalStore(store, ['posts']);
  return cloneData(updated);
}

export async function getHazardReports(options?: {
  includeExpired?: boolean;
  corridor?: string;
}): Promise<HazardReport[]> {
  const includeExpired = options?.includeExpired ?? false;
  const nowIso = new Date().toISOString();

  const client = getSupabaseClient();
  if (client) {
    let query = client
      .from('hazard_reports')
      .select('*')
      .order('created_at', { ascending: false });
    if (!includeExpired) {
      query = query.gt('expires_at', nowIso);
    }
    if (options?.corridor && options.corridor !== 'All Pune Corridors') {
      query = query.eq('corridor', options.corridor);
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as HazardReport[];
  }

  const nowMs = Date.now();
  let reports = readLocalStore().hazard_reports;
  if (!includeExpired) {
    reports = reports.filter((r) => Date.parse(r.expires_at) > nowMs);
  }
  if (options?.corridor && options.corridor !== 'All Pune Corridors') {
    reports = reports.filter((r) => r.corridor === options.corridor);
  }
  return cloneData(
    [...reports].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
  );
}

export async function createHazardReport(input: CreateHazardReportInput): Promise<HazardReport> {
  const rawExpiry = Number(input.expiryHours);
  const expiryHours = Number.isFinite(rawExpiry) && rawExpiry > 0 ? rawExpiry : 24;
  const expiresAt = new Date(Date.now() + expiryHours * 3600 * 1000).toISOString();
  const rawSeverity = Number(input.severity);
  const severity = Number.isFinite(rawSeverity)
    ? Math.min(5, Math.max(1, Math.round(rawSeverity)))
    : 3;

  const fallbackCoords = getCorridorCoords(input.corridor);
  const lat =
    typeof input.lat === 'number' &&
    Number.isFinite(input.lat) &&
    input.lat >= -90 &&
    input.lat <= 90
      ? input.lat
      : fallbackCoords.lat;
  const lng =
    typeof input.lng === 'number' &&
    Number.isFinite(input.lng) &&
    input.lng >= -180 &&
    input.lng <= 180
      ? input.lng
      : fallbackCoords.lng;

  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client
      .from('hazard_reports')
      .insert({
        reporter_id: input.reporter_id,
        corridor: input.corridor,
        lat,
        lng,
        category: input.category,
        severity,
        description: input.description,
        verified_count: 1,
        expires_at: expiresAt,
      })
      .select('*')
      .single();
    if (error) throw error;
    return data as HazardReport;
  }

  const store = readLocalStore();
  const report: HazardReport = {
    id: generateUuid(),
    reporter_id: input.reporter_id,
    corridor: input.corridor,
    lat,
    lng,
    category: input.category,
    severity,
    description: input.description,
    verified_count: 1,
    expires_at: expiresAt,
    created_at: new Date().toISOString(),
  };
  store.hazard_reports.unshift(report);
  writeLocalStore(store, ['hazard_reports']);
  return cloneData(report);
}

export async function getSafeHavens(corridor?: string): Promise<SafeHaven[]> {
  const client = getSupabaseClient();
  if (client) {
    let query = client.from('safe_havens').select('*').order('name', { ascending: true });
    if (corridor && corridor !== 'All Pune Corridors') {
      query = query.eq('corridor', corridor);
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as SafeHaven[];
  }

  let havens = readLocalStore().safe_havens;
  if (corridor && corridor !== 'All Pune Corridors') {
    havens = havens.filter((h) => h.corridor === corridor);
  }
  return cloneData(havens);
}

export async function getCommutePods(corridor?: string): Promise<CommutePod[]> {
  const client = getSupabaseClient();
  if (client) {
    let query = client
      .from('commute_pods')
      .select('*')
      .order('created_at', { ascending: false });
    if (corridor && corridor !== 'All Pune Corridors') {
      query = query.eq('corridor', corridor);
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as CommutePod[];
  }

  let pods = readLocalStore().commute_pods;
  if (corridor && corridor !== 'All Pune Corridors') {
    pods = pods.filter((p) => p.corridor === corridor);
  }
  return cloneData(
    [...pods].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
  );
}

export async function createCommutePod(input: CreateCommutePodInput): Promise<CommutePod> {
  const maxMembers = Math.max(2, Math.min(8, input.max_members ?? 4));
  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client
      .from('commute_pods')
      .insert({
        creator_id: input.creator_id,
        origin_label: input.origin_label,
        destination_label: input.destination_label,
        corridor: input.corridor,
        departure_time: input.departure_time,
        max_members: maxMembers,
        member_ids: [input.creator_id],
        status: 'open',
      })
      .select('*')
      .single();
    if (error) throw error;
    return data as CommutePod;
  }

  const store = readLocalStore();
  const pod: CommutePod = {
    id: generateUuid(),
    creator_id: input.creator_id,
    origin_label: input.origin_label,
    destination_label: input.destination_label,
    corridor: input.corridor,
    departure_time: input.departure_time,
    max_members: maxMembers,
    member_ids: [input.creator_id],
    status: 'open',
    created_at: new Date().toISOString(),
  };
  store.commute_pods.unshift(pod);
  writeLocalStore(store, ['commute_pods']);
  return cloneData(pod);
}

export async function joinCommutePod(podId: string, userId: string): Promise<CommutePod> {
  const client = getSupabaseClient();
  if (client) {
    const { data: current, error: fetchError } = await client
      .from('commute_pods')
      .select('*')
      .eq('id', podId)
      .single();
    if (fetchError) throw fetchError;
    const pod = current as CommutePod;
    if (pod.member_ids.includes(userId)) {
      return pod;
    }
    if (pod.member_ids.length >= pod.max_members) {
      throw new Error('Pod is full');
    }
    const { data: updated, error: updateError } = await client
      .from('commute_pods')
      .update({ member_ids: [...pod.member_ids, userId] })
      .eq('id', podId)
      .select('*')
      .single();
    if (updateError) throw updateError;
    return updated as CommutePod;
  }

  const store = readLocalStore();
  const idx = store.commute_pods.findIndex((p) => p.id === podId);
  if (idx === -1) {
    throw new Error(`Commute pod not found: ${podId}`);
  }
  const pod = store.commute_pods[idx];
  if (pod.member_ids.includes(userId)) {
    return cloneData(pod);
  }
  if (pod.member_ids.length >= pod.max_members) {
    throw new Error('Pod is full');
  }
  const updated: CommutePod = {
    ...pod,
    member_ids: [...pod.member_ids, userId],
  };
  store.commute_pods[idx] = updated;
  writeLocalStore(store, ['commute_pods']);
  return cloneData(updated);
}

export async function leaveCommutePod(podId: string, userId: string): Promise<CommutePod> {
  const client = getSupabaseClient();
  if (client) {
    const { data: current, error: fetchError } = await client
      .from('commute_pods')
      .select('*')
      .eq('id', podId)
      .single();
    if (fetchError) throw fetchError;
    const pod = current as CommutePod;
    const { data: updated, error: updateError } = await client
      .from('commute_pods')
      .update({ member_ids: pod.member_ids.filter((id) => id !== userId) })
      .eq('id', podId)
      .select('*')
      .single();
    if (updateError) throw updateError;
    return updated as CommutePod;
  }

  const store = readLocalStore();
  const idx = store.commute_pods.findIndex((p) => p.id === podId);
  if (idx === -1) {
    throw new Error(`Commute pod not found: ${podId}`);
  }
  const pod = store.commute_pods[idx];
  const updated: CommutePod = {
    ...pod,
    member_ids: pod.member_ids.filter((id) => id !== userId),
  };
  store.commute_pods[idx] = updated;
  writeLocalStore(store, ['commute_pods']);
  return cloneData(updated);
}

export async function getSosAlerts(options?: {
  status?: SosAlertStatus;
  corridor?: string;
}): Promise<SosAlert[]> {
  const client = getSupabaseClient();
  if (client) {
    let query = client.from('sos_alerts').select('*').order('created_at', { ascending: false });
    if (options?.status) {
      query = query.eq('status', options.status);
    }
    if (options?.corridor && options.corridor !== 'All Pune Corridors') {
      query = query.eq('corridor', options.corridor);
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as SosAlert[];
  }

  let alerts = readLocalStore().sos_alerts;
  if (options?.status) {
    alerts = alerts.filter((a) => a.status === options.status);
  }
  if (options?.corridor && options.corridor !== 'All Pune Corridors') {
    alerts = alerts.filter((a) => a.corridor === options.corridor);
  }
  return cloneData(
    [...alerts].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
  );
}

export async function createSosAlert(input: CreateSosAlertInput): Promise<SosAlert> {
  const alertId = input.id ?? generateUuid();
  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client
      .from('sos_alerts')
      .insert({
        id: alertId,
        user_id: input.user_id,
        alert_type: input.alert_type,
        lat: input.lat,
        lng: input.lng,
        corridor: input.corridor,
        status: input.status ?? 'active',
        police_dispatch_id: input.police_dispatch_id ?? null,
        police_eta_mins: input.police_eta_mins ?? null,
        sms_fallback_text: input.sms_fallback_text ?? null,
      })
      .select('*')
      .single();
    if (error) throw error;
    return data as SosAlert;
  }

  const store = readLocalStore();
  const alert: SosAlert = {
    id: alertId,
    user_id: input.user_id,
    alert_type: input.alert_type,
    lat: input.lat,
    lng: input.lng,
    corridor: input.corridor,
    status: input.status ?? 'active',
    police_dispatch_id: input.police_dispatch_id ?? null,
    police_eta_mins: input.police_eta_mins ?? null,
    sms_fallback_text: input.sms_fallback_text ?? null,
    created_at: new Date().toISOString(),
  };
  store.sos_alerts.unshift(alert);
  writeLocalStore(store, ['sos_alerts']);
  return cloneData(alert);
}

export async function updateSosAlert(
  alertId: string,
  patch: UpdateSosAlertPatch
): Promise<SosAlert> {
  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client
      .from('sos_alerts')
      .update(patch)
      .eq('id', alertId)
      .select('*')
      .single();
    if (error) throw error;
    return data as SosAlert;
  }

  const store = readLocalStore();
  const idx = store.sos_alerts.findIndex((a) => a.id === alertId);
  if (idx === -1) {
    throw new Error(`SOS alert not found: ${alertId}`);
  }
  const updated: SosAlert = {
    ...store.sos_alerts[idx],
    ...patch,
  };
  store.sos_alerts[idx] = updated;
  writeLocalStore(store, ['sos_alerts']);
  return cloneData(updated);
}

export async function getSosResponders(alertId?: string): Promise<SosResponder[]> {
  const client = getSupabaseClient();
  if (client) {
    let query = client
      .from('sos_responders')
      .select('*')
      .order('created_at', { ascending: true });
    if (alertId) {
      query = query.eq('alert_id', alertId);
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as SosResponder[];
  }

  let responders = readLocalStore().sos_responders;
  if (alertId) {
    responders = responders.filter((r) => r.alert_id === alertId);
  }
  return cloneData(
    [...responders].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
  );
}

export async function addSosResponder(input: AddSosResponderInput): Promise<SosResponder> {
  const client = getSupabaseClient();
  if (client) {
    const { data: existing, error: fetchError } = await client
      .from('sos_responders')
      .select('*')
      .eq('alert_id', input.alert_id)
      .eq('responder_id', input.responder_id)
      .maybeSingle();
    if (fetchError) throw fetchError;
    if (existing) {
      return existing as SosResponder;
    }

    const { data, error } = await client
      .from('sos_responders')
      .insert({
        alert_id: input.alert_id,
        responder_id: input.responder_id,
        responder_name: input.responder_name,
        status: input.status ?? 'en_route',
        eta_mins: input.eta_mins ?? 3,
      })
      .select('*')
      .single();
    if (error) throw error;
    return data as SosResponder;
  }

  const store = readLocalStore();
  const existing = store.sos_responders.find(
    (r) => r.alert_id === input.alert_id && r.responder_id === input.responder_id
  );
  if (existing) {
    return cloneData(existing);
  }
  const responder: SosResponder = {
    id: generateUuid(),
    alert_id: input.alert_id,
    responder_id: input.responder_id,
    responder_name: input.responder_name,
    status: input.status ?? 'en_route',
    eta_mins: input.eta_mins ?? 3,
    created_at: new Date().toISOString(),
  };
  store.sos_responders.push(responder);
  writeLocalStore(store, ['sos_responders']);
  return cloneData(responder);
}

export async function getCivicTickets(filters?: {
  corridor?: string;
  status?: CivicTicketStatus | 'all';
}): Promise<CivicTicket[]> {
  const client = getSupabaseClient();
  if (client) {
    let query = client
      .from('civic_tickets')
      .select('*')
      .order('created_at', { ascending: false });
    if (filters?.corridor && filters.corridor !== 'All Pune Corridors') {
      query = query.eq('corridor', filters.corridor);
    }
    if (filters?.status && filters.status !== 'all') {
      query = query.eq('status', filters.status);
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as CivicTicket[];
  }

  let tickets = readLocalStore().civic_tickets;
  if (filters?.corridor && filters.corridor !== 'All Pune Corridors') {
    tickets = tickets.filter((t) => t.corridor === filters.corridor);
  }
  if (filters?.status && filters.status !== 'all') {
    tickets = tickets.filter((t) => t.status === filters.status);
  }
  return cloneData(
    [...tickets].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
  );
}

function normalizeTicketKey(value: string): string {
  return value.trim().toLowerCase();
}

function isTicketDuplicate(
  candidate: CreateCivicTicketInput,
  existing: Array<Pick<CivicTicket, 'corridor' | 'category' | 'title' | 'status'>>
): boolean {
  const candCorridor = normalizeTicketKey(candidate.corridor);
  const candCat = normalizeTicketKey(candidate.category);
  const candTitle = normalizeTicketKey(candidate.title);
  return existing.some((t) => {
    if (t.status === 'resolved') return false;
    const tCorridor = normalizeTicketKey(t.corridor);
    if (tCorridor !== candCorridor) return false;
    return (
      normalizeTicketKey(t.category) === candCat || normalizeTicketKey(t.title) === candTitle
    );
  });
}

export async function createCivicTickets(
  inputs: CreateCivicTicketInput[]
): Promise<CivicTicket[]> {
  if (inputs.length === 0) return [];

  const client = getSupabaseClient();
  if (client) {
    const existing = await getCivicTickets();
    const pending: CreateCivicTicketInput[] = [];
    for (const input of inputs) {
      const combined = [
        ...existing,
        ...pending.map((p) => ({
          corridor: p.corridor,
          category: p.category,
          title: p.title,
          status: (p.status ?? 'open') as CivicTicketStatus,
        })),
      ];
      if (!isTicketDuplicate(input, combined)) {
        pending.push(input);
      }
    }
    if (pending.length === 0) return [];

    const rows = pending.map((p) => ({
      corridor: p.corridor,
      title: p.title,
      category: p.category,
      report_count: p.report_count,
      severity: p.severity,
      status: p.status ?? 'open',
      assigned_org: p.assigned_org,
      resolved_at: null,
    }));
    const { data, error } = await client.from('civic_tickets').insert(rows).select('*');
    if (error) throw error;
    return (data ?? []) as CivicTicket[];
  }

  const store = readLocalStore();
  const created: CivicTicket[] = [];
  for (const input of inputs) {
    if (isTicketDuplicate(input, store.civic_tickets)) {
      continue;
    }
    const ticket: CivicTicket = {
      id: generateUuid(),
      corridor: input.corridor,
      title: input.title,
      category: input.category,
      report_count: input.report_count,
      severity: input.severity,
      status: input.status ?? 'open',
      assigned_org: input.assigned_org,
      created_at: new Date().toISOString(),
      resolved_at: null,
    };
    store.civic_tickets.unshift(ticket);
    created.push(ticket);
  }
  if (created.length > 0) {
    writeLocalStore(store, ['civic_tickets']);
  }
  return cloneData(created);
}

export async function updateCivicTicketStatus(
  ticketId: string,
  status: CivicTicketStatus
): Promise<CivicTicket> {
  const resolvedAt = status === 'resolved' ? new Date().toISOString() : null;

  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client
      .from('civic_tickets')
      .update({ status, resolved_at: resolvedAt })
      .eq('id', ticketId)
      .select('*')
      .single();
    if (error) throw error;
    return data as CivicTicket;
  }

  const store = readLocalStore();
  const idx = store.civic_tickets.findIndex((t) => t.id === ticketId);
  if (idx === -1) {
    throw new Error(`Civic ticket not found: ${ticketId}`);
  }
  const updated: CivicTicket = {
    ...store.civic_tickets[idx],
    status,
    resolved_at: resolvedAt,
  };
  store.civic_tickets[idx] = updated;
  writeLocalStore(store, ['civic_tickets']);
  return cloneData(updated);
}

export const raahiDb = {
  isSupabaseConfigured,
  getSupabaseClient,
  subscribeTable,
  resetLocalDemoStore,
  getProfiles,
  createProfile,
  vouchProfile,
  getPosts,
  createPost,
  upvotePost,
  getHazardReports,
  createHazardReport,
  getSafeHavens,
  getCommutePods,
  createCommutePod,
  joinCommutePod,
  leaveCommutePod,
  getSosAlerts,
  createSosAlert,
  updateSosAlert,
  getSosResponders,
  addSosResponder,
  getCivicTickets,
  createCivicTickets,
  updateCivicTicketStatus,
};
