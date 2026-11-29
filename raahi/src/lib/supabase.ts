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
  type CreatePostReplyInput,
  type CreateSosAlertInput,
  type HazardReport,
  type PeerVouch,
  type PodLocation,
  type PodType,
  type Post,
  type PostCategory,
  type PostReply,
  type PostSupport,
  type Profile,
  type RaahiTableName,
  type SafeHaven,
  type SosAlert,
  type SosAlertStatus,
  type SosResponder,
  type TrustTier,
  type UpdateSosAlertPatch,
  type UpsertPodLocationInput,
  type VerificationMethod,
  type VerificationStatus,
} from '@/types/raahi';

const LOCAL_STORE_KEY = 'raahi_demo_store_v1';
const LOCAL_ACTIONS_KEY = 'raahi_user_action_ledger_v1';
const LOCAL_PROFILE_META_KEY = 'raahi_profile_meta_overlay_v1';
const REALTIME_CHANNEL_NAME = 'raahi-realtime';
const REALTIME_WINDOW_EVENT = 'raahi-realtime';

interface LocalDemoStore {
  profiles: Profile[];
  peer_vouches: PeerVouch[];
  posts: Post[];
  post_supports: PostSupport[];
  post_replies: PostReply[];
  hazard_reports: HazardReport[];
  safe_havens: SafeHaven[];
  commute_pods: CommutePod[];
  pod_locations: PodLocation[];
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
        trust_tier: 3,
        verification_method: 'aadhaar',
        verification_status: 'approved',
        aadhaar_verified: true,
        aadhaar_last4: '4812',
        institution_name: 'COEP Technological University',
        moderator_note: null,
        vouch_count: 6,
        home_corridor: 'Shivajinagar / COEP',
        trusted_contact_phone: '+91-9822011111',
        created_at: isoOffsetFromNow(-720),
      },
      {
        id: '22222222-2222-2222-2222-222222222222',
        display_name: 'Meera Kulkarni',
        role: 'commuter',
        trust_tier: 2,
        verification_method: 'aadhaar',
        verification_status: 'approved',
        aadhaar_verified: true,
        aadhaar_last4: '3921',
        institution_name: 'FC Road Hostel Collective',
        moderator_note: null,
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
        verification_method: 'moderator',
        verification_status: 'approved',
        aadhaar_verified: false,
        aadhaar_last4: null,
        institution_name: null,
        moderator_note: 'Verified by Kothrud hostel warden circle',
        vouch_count: 1,
        home_corridor: 'Kothrud',
        trusted_contact_phone: '+91-9822033333',
        created_at: isoOffsetFromNow(-120),
      },
      {
        id: '44444444-4444-4444-4444-444444444444',
        display_name: 'Pune Campus & Civic Admin',
        role: 'admin',
        trust_tier: 3,
        verification_method: 'aadhaar',
        verification_status: 'approved',
        aadhaar_verified: true,
        aadhaar_last4: '1000',
        institution_name: 'PMC & University Safety Cell',
        moderator_note: null,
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
        verification_method: 'aadhaar',
        verification_status: 'approved',
        aadhaar_verified: true,
        aadhaar_last4: '7410',
        institution_name: 'Symbiosis Viman Nagar',
        moderator_note: null,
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
        verification_method: 'aadhaar',
        verification_status: 'approved',
        aadhaar_verified: true,
        aadhaar_last4: '5502',
        institution_name: 'Hinjewadi Women in Tech Guild',
        moderator_note: null,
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
        verification_method: 'moderator',
        verification_status: 'approved',
        aadhaar_verified: false,
        aadhaar_last4: null,
        institution_name: null,
        moderator_note: 'FC Road PG student member',
        vouch_count: 0,
        home_corridor: 'FC Road / Deccan',
        trusted_contact_phone: '+91-9822066666',
        created_at: isoOffsetFromNow(-72),
      },
      {
        id: '88888888-8888-8888-8888-888888888888',
        display_name: 'Dr. Aarti Bhosale',
        role: 'commuter',
        trust_tier: 3,
        verification_method: 'aadhaar',
        verification_status: 'approved',
        aadhaar_verified: true,
        aadhaar_last4: '6631',
        institution_name: 'MIT-WPU Kothrud Safety Circle',
        moderator_note: null,
        vouch_count: 8,
        home_corridor: 'Kothrud',
        trusted_contact_phone: '+91-9822077777',
        created_at: isoOffsetFromNow(-400),
      },
      {
        id: '99999999-9999-9999-9999-999999999999',
        display_name: 'Neha Kulkarni',
        role: 'commuter',
        trust_tier: 1,
        verification_method: 'moderator',
        verification_status: 'pending_moderator',
        aadhaar_verified: false,
        aadhaar_last4: null,
        institution_name: 'Symbiosis Viman Nagar PG Circle',
        moderator_note: 'New PG resident near Viman Nagar Gate 2 — requesting local moderator verification.',
        vouch_count: 0,
        home_corridor: 'Viman Nagar',
        trusted_contact_phone: '+91-9822088888',
        created_at: isoOffsetFromNow(-2),
      },
    ],
    peer_vouches: [
      {
        voucher_id: '22222222-2222-2222-2222-222222222222',
        candidate_id: '33333333-3333-3333-3333-333333333333',
        created_at: isoOffsetFromNow(-24),
      },
    ],
    post_supports: [],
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
      {
        id: '10000000-0000-0000-0000-000000000013',
        name: 'Goodluck 24h Night Cafe & Security Point',
        haven_type: 'cafe',
        lat: 18.5214,
        lng: 73.8414,
        corridor: 'FC Road / Deccan',
        open_24x7: true,
        phone: '+91-2025651100',
        verified: true,
      },
      {
        id: '10000000-0000-0000-0000-000000000014',
        name: 'Shivajinagar Metro Station Security Desk',
        haven_type: 'campus_security',
        lat: 18.5321,
        lng: 73.8518,
        corridor: 'Shivajinagar / COEP',
        open_24x7: true,
        phone: '+91-2025519900',
        verified: true,
      },
      {
        id: '10000000-0000-0000-0000-000000000015',
        name: 'Phoenix Marketcity 24x7 Security Hub',
        haven_type: 'campus_security',
        lat: 18.5622,
        lng: 73.9168,
        corridor: 'Viman Nagar',
        open_24x7: true,
        phone: '+91-2066890100',
        verified: true,
      },
      {
        id: '10000000-0000-0000-0000-000000000016',
        name: 'Vanaz Metro Girls Hostel & Security Post',
        haven_type: 'hostel',
        lat: 18.5101,
        lng: 73.8029,
        corridor: 'Kothrud',
        open_24x7: true,
        phone: '+91-2025467788',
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
      {
        id: '20000000-0000-0000-0000-000000000017',
        reporter_id: '11111111-1111-1111-1111-111111111111',
        corridor: 'Shivajinagar / COEP',
        lat: 18.5318,
        lng: 73.8532,
        category: 'transit',
        severity: 1,
        description: 'POSITIVE: Lit PMPML & Metro feeder shuttle bay with uniformed marshals until 11:30 PM.',
        verified_count: 8,
        expires_at: isoOffsetFromNow(48),
        created_at: isoOffsetFromNow(-0.2),
      },
      {
        id: '20000000-0000-0000-0000-000000000018',
        reporter_id: '55555555-5555-5555-5555-555555555555',
        corridor: 'Viman Nagar',
        lat: 18.5632,
        lng: 73.9154,
        category: 'lighting',
        severity: 4,
        description: 'NEGATIVE: Dark shortcut behind Phoenix back road near parking exit — use main Nagar Rd.',
        verified_count: 6,
        expires_at: isoOffsetFromNow(36),
        created_at: isoOffsetFromNow(-0.2),
      },
      {
        id: '20000000-0000-0000-0000-000000000019',
        reporter_id: '22222222-2222-2222-2222-222222222222',
        corridor: 'FC Road / Deccan',
        lat: 18.5179,
        lng: 73.8398,
        category: 'footpath',
        severity: 3,
        description: 'NEGATIVE: Uneven tree-root footpath tiles near BMCC road corner; walk inside lane.',
        verified_count: 4,
        expires_at: isoOffsetFromNow(24),
        created_at: isoOffsetFromNow(-0.15),
      },
      {
        id: '20000000-0000-0000-0000-000000000020',
        reporter_id: '88888888-8888-8888-8888-888888888888',
        corridor: 'Kothrud',
        lat: 18.5142,
        lng: 73.8138,
        category: 'crowd',
        severity: 1,
        description: 'POSITIVE: Active student eateries & bright streetlamps outside MIT-WPU main chowk.',
        verified_count: 9,
        expires_at: isoOffsetFromNow(48),
        created_at: isoOffsetFromNow(-0.1),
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
        pod_type: 'walking',
        meeting_point: 'COEP Main Gate Security Booth (Under LED Mast)',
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
        pod_type: 'four_wheeler',
        meeting_point: 'Goodluck Chowk Lit Cafe Frontage (Shared Verified Cab)',
        max_members: 4,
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
        pod_type: 'two_wheeler',
        meeting_point: 'Phase 1 Gate 2 Guard Cabin (Pillion Helmet Available)',
        max_members: 2,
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
        pod_type: 'walking',
        meeting_point: 'Symbiosis Gate 1 Security Desk',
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
        pod_type: 'four_wheeler',
        meeting_point: 'MIT-WPU Gate 1 Security Bay (Women Carpool)',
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
        pod_type: 'two_wheeler',
        meeting_point: 'FC Main Gate Guard Post (Scooty Tandem / Buddy Ride)',
        max_members: 2,
        member_ids: ['11111111-1111-1111-1111-111111111111'],
        status: 'open',
        created_at: isoOffsetFromNow(-0.5),
      },
      {
        id: '40000000-0000-0000-0000-000000000007',
        creator_id: '88888888-8888-8888-8888-888888888888',
        origin_label: 'Karve Statue Bus Stop',
        destination_label: 'Paud Road Hostel Lane',
        corridor: 'Kothrud',
        departure_time: '8:40 PM Today',
        pod_type: 'walking',
        meeting_point: 'Wellness Forever 24/7 Pharmacy Entrance',
        max_members: 4,
        member_ids: ['88888888-8888-8888-8888-888888888888'],
        status: 'open',
        created_at: isoOffsetFromNow(-0.3),
      },
    ],
    pod_locations: [
      {
        id: '60000000-0000-0000-0000-000000000001',
        pod_id: '40000000-0000-0000-0000-000000000002',
        user_id: '11111111-1111-1111-1111-111111111111',
        lat: 18.5215,
        lng: 73.8414,
        status_note: 'At Goodluck Chowk cafe frontage — cab booked (MH-12)',
        is_live: true,
        updated_at: isoOffsetFromNow(-0.02),
      },
      {
        id: '60000000-0000-0000-0000-000000000002',
        pod_id: '40000000-0000-0000-0000-000000000002',
        user_id: '22222222-2222-2222-2222-222222222222',
        lat: 18.5194,
        lng: 73.8409,
        status_note: 'Walking 2 mins north from FC Lane 4 toward Goodluck Chowk',
        is_live: true,
        updated_at: isoOffsetFromNow(-0.01),
      },
      {
        id: '60000000-0000-0000-0000-000000000003',
        pod_id: '40000000-0000-0000-0000-000000000001',
        user_id: '22222222-2222-2222-2222-222222222222',
        lat: 18.5293,
        lng: 73.8565,
        status_note: 'Waiting by COEP Main Gate security booth',
        is_live: true,
        updated_at: isoOffsetFromNow(-0.02),
      },
      {
        id: '60000000-0000-0000-0000-000000000004',
        pod_id: '40000000-0000-0000-0000-000000000004',
        user_id: '55555555-5555-5555-5555-555555555555',
        lat: 18.5664,
        lng: 73.9082,
        status_note: 'At Symbiosis Gate 1 — bright streetlamps',
        is_live: true,
        updated_at: isoOffsetFromNow(-0.03),
      },
      {
        id: '60000000-0000-0000-0000-000000000005',
        pod_id: '40000000-0000-0000-0000-000000000004',
        user_id: '11111111-1111-1111-1111-111111111111',
        lat: 18.5671,
        lng: 73.9110,
        status_note: 'En route from Viman Nagar library (3 mins away)',
        is_live: true,
        updated_at: isoOffsetFromNow(-0.01),
      },
    ],
    post_replies: [
      {
        id: '70000000-0000-0000-0000-000000000001',
        post_id: '30000000-0000-0000-0000-000000000004',
        author_id: '88888888-8888-8888-8888-888888888888',
        is_anonymous: false,
        content: 'Wellness Forever near Kothrud Stand stays open 24x7 and is tagged as a verified Safe Haven on the map! Noble Medical near MIT gate stays open till 12:30 AM too.',
        created_at: isoOffsetFromNow(-2.5),
      },
      {
        id: '70000000-0000-0000-0000-000000000002',
        post_id: '30000000-0000-0000-0000-000000000004',
        author_id: '22222222-2222-2222-2222-222222222222',
        is_anonymous: false,
        content: 'Confirming Wellness Forever — well-lit storefront and staff are super helpful if you need to wait inside for a cab.',
        created_at: isoOffsetFromNow(-2.1),
      },
      {
        id: '70000000-0000-0000-0000-000000000003',
        post_id: '30000000-0000-0000-0000-000000000003',
        author_id: '88888888-8888-8888-8888-888888888888',
        is_anonymous: false,
        content: 'Two students from MIT-WPU DSA circle are meeting at 4 PM at Karve Nagar Study Lounge — join us and we have an 8:40 PM walking pod back.',
        created_at: isoOffsetFromNow(-3.2),
      },
      {
        id: '70000000-0000-0000-0000-000000000004',
        post_id: '30000000-0000-0000-0000-000000000001',
        author_id: '22222222-2222-2222-2222-222222222222',
        is_anonymous: false,
        content: 'Thanks Ananya! Just pinned the Boat Club dark stretch on Safety Map and switched to the 8:15 PM COEP Main Gate walking pod.',
        created_at: isoOffsetFromNow(-5.2),
      },
      {
        id: '70000000-0000-0000-0000-000000000005',
        post_id: '30000000-0000-0000-0000-000000000002',
        author_id: '11111111-1111-1111-1111-111111111111',
        is_anonymous: false,
        content: 'Sending strength! My first month in Pune felt the exact same way — feel free to ping RAAHI-01 anytime for FC Road coffee or evening walk company.',
        created_at: isoOffsetFromNow(-4.3),
      },
      {
        id: '70000000-0000-0000-0000-000000000006',
        post_id: '30000000-0000-0000-0000-000000000010',
        author_id: '55555555-5555-5555-5555-555555555555',
        is_anonymous: false,
        content: 'Smart move stepping into Apollo 24x7! Glad you are safe — let us know if you want a peer vouch for Tier-2 Pods access.',
        created_at: isoOffsetFromNow(-0.4),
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
      peer_vouches: Array.isArray(parsed.peer_vouches) ? parsed.peer_vouches : seed.peer_vouches,
      posts: Array.isArray(parsed.posts) ? parsed.posts : seed.posts,
      post_supports: Array.isArray(parsed.post_supports) ? parsed.post_supports : seed.post_supports,
      post_replies: Array.isArray(parsed.post_replies) ? parsed.post_replies : seed.post_replies,
      hazard_reports: Array.isArray(parsed.hazard_reports) ? parsed.hazard_reports : seed.hazard_reports,
      safe_havens: Array.isArray(parsed.safe_havens) ? parsed.safe_havens : seed.safe_havens,
      commute_pods: Array.isArray(parsed.commute_pods) ? parsed.commute_pods : seed.commute_pods,
      pod_locations: Array.isArray(parsed.pod_locations) ? parsed.pod_locations : seed.pod_locations,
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
    'peer_vouches',
    'posts',
    'post_supports',
    'post_replies',
    'hazard_reports',
    'safe_havens',
    'commute_pods',
    'pod_locations',
    'sos_alerts',
    'sos_responders',
    'civic_tickets',
  ];
  window.localStorage.removeItem(LOCAL_ACTIONS_KEY);
  window.localStorage.removeItem(LOCAL_PROFILE_META_KEY);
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

const SEEDED_PROFILE_META: Record<
  string,
  Pick<
    Profile,
    'trust_tier' | 'verification_method' | 'verification_status' | 'aadhaar_verified' | 'aadhaar_last4' | 'moderator_note'
  >
> = {
  '11111111-1111-1111-1111-111111111111': {
    trust_tier: 3,
    verification_method: 'aadhaar',
    verification_status: 'approved',
    aadhaar_verified: true,
    aadhaar_last4: '4812',
    moderator_note: null,
  },
  '22222222-2222-2222-2222-222222222222': {
    trust_tier: 2,
    verification_method: 'aadhaar',
    verification_status: 'approved',
    aadhaar_verified: true,
    aadhaar_last4: '3921',
    moderator_note: null,
  },
  '33333333-3333-3333-3333-333333333333': {
    trust_tier: 1,
    verification_method: 'moderator',
    verification_status: 'approved',
    aadhaar_verified: false,
    aadhaar_last4: null,
    moderator_note: 'Verified by Kothrud hostel warden circle',
  },
  '44444444-4444-4444-4444-444444444444': {
    trust_tier: 3,
    verification_method: 'aadhaar',
    verification_status: 'approved',
    aadhaar_verified: true,
    aadhaar_last4: '1000',
    moderator_note: null,
  },
  '55555555-5555-5555-5555-555555555555': {
    trust_tier: 2,
    verification_method: 'aadhaar',
    verification_status: 'approved',
    aadhaar_verified: true,
    aadhaar_last4: '7410',
    moderator_note: null,
  },
  '66666666-6666-6666-6666-666666666666': {
    trust_tier: 2,
    verification_method: 'aadhaar',
    verification_status: 'approved',
    aadhaar_verified: true,
    aadhaar_last4: '5502',
    moderator_note: null,
  },
  '77777777-7777-7777-7777-777777777777': {
    trust_tier: 1,
    verification_method: 'moderator',
    verification_status: 'approved',
    aadhaar_verified: false,
    aadhaar_last4: null,
    moderator_note: 'FC Road PG student member',
  },
  '88888888-8888-8888-8888-888888888888': {
    trust_tier: 3,
    verification_method: 'aadhaar',
    verification_status: 'approved',
    aadhaar_verified: true,
    aadhaar_last4: '6631',
    moderator_note: null,
  },
  '99999999-9999-9999-9999-999999999999': {
    trust_tier: 1,
    verification_method: 'moderator',
    verification_status: 'pending_moderator',
    aadhaar_verified: false,
    aadhaar_last4: null,
    moderator_note: 'New PG resident near Viman Nagar Gate 2 — requesting local moderator verification.',
  },
};

function isMissingSchemaError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as { code?: string; message?: string };
  const code = e.code ?? '';
  const msg = (e.message ?? '').toLowerCase();
  return (
    code === '42P01' ||
    code === '42703' ||
    code === 'PGRST204' ||
    code === '23514' ||
    msg.includes('column') ||
    msg.includes('relation') ||
    msg.includes('constraint')
  );
}

interface ActionLedger {
  vouches: PeerVouch[];
  supports: PostSupport[];
}

function readActionLedger(): ActionLedger {
  if (typeof window === 'undefined') return { vouches: [], supports: [] };
  try {
    const raw = window.localStorage.getItem(LOCAL_ACTIONS_KEY);
    if (!raw) return { vouches: [], supports: [] };
    const parsed = JSON.parse(raw) as Partial<ActionLedger>;
    return {
      vouches: Array.isArray(parsed.vouches) ? parsed.vouches : [],
      supports: Array.isArray(parsed.supports) ? parsed.supports : [],
    };
  } catch {
    return { vouches: [], supports: [] };
  }
}

function writeActionLedger(ledger: ActionLedger): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_ACTIONS_KEY, JSON.stringify(ledger));
  } catch {
    // ignore
  }
}

function readProfileMetaOverlay(): Record<string, Partial<Profile>> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_PROFILE_META_KEY);
    return raw ? (JSON.parse(raw) as Record<string, Partial<Profile>>) : {};
  } catch {
    return {};
  }
}

function saveProfileMetaOverlay(profileId: string, patch: Partial<Profile>): void {
  if (typeof window === 'undefined') return;
  const cur = readProfileMetaOverlay();
  cur[profileId] = { ...(cur[profileId] ?? {}), ...patch };
  try {
    window.localStorage.setItem(LOCAL_PROFILE_META_KEY, JSON.stringify(cur));
  } catch {
    // ignore
  }
}

function enrichProfile(row: Profile): Profile {
  const seedMeta = SEEDED_PROFILE_META[row.id];
  const overlay = readProfileMetaOverlay()[row.id];
  return {
    ...row,
    trust_tier: overlay?.trust_tier ?? (row.verification_status ? row.trust_tier : seedMeta?.trust_tier ?? row.trust_tier),
    verification_method:
      overlay?.verification_method ??
      row.verification_method ??
      seedMeta?.verification_method ??
      (row.trust_tier >= 2 ? 'aadhaar' : 'moderator'),
    verification_status:
      overlay?.verification_status ??
      row.verification_status ??
      seedMeta?.verification_status ??
      'approved',
    aadhaar_verified:
      overlay?.aadhaar_verified ??
      row.aadhaar_verified ??
      seedMeta?.aadhaar_verified ??
      false,
    aadhaar_last4: overlay?.aadhaar_last4 ?? row.aadhaar_last4 ?? seedMeta?.aadhaar_last4 ?? null,
    moderator_note: overlay?.moderator_note ?? row.moderator_note ?? seedMeta?.moderator_note ?? null,
    promoted_by: overlay?.promoted_by ?? row.promoted_by ?? null,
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
    const rows = ((data ?? []) as Profile[]).map(enrichProfile);
    // Ensure pending demo profile is visible in stage mode if live DB wasn't seeded with Neha yet
    const seedPending = createSeedStore().profiles.find(
      (p) => p.id === '99999999-9999-9999-9999-999999999999'
    );
    if (seedPending && !rows.some((r) => r.id === seedPending.id)) {
      rows.push(enrichProfile(seedPending));
    }
    return rows;
  }
  return cloneData(readLocalStore().profiles.map(enrichProfile));
}

export interface CreateProfileInput {
  display_name: string;
  home_corridor: string;
  institution_name?: string | null;
  trusted_contact_phone?: string;
  verification_method: VerificationMethod;
  aadhaar_verified?: boolean;
  aadhaar_last4?: string | null;
  moderator_note?: string | null;
}

export async function createProfile(input: CreateProfileInput): Promise<Profile> {
  const displayName = input.display_name.trim();
  if (!displayName) {
    throw new Error('Display name is required.');
  }

  const isAadhaarOk = input.verification_method === 'aadhaar' && Boolean(input.aadhaar_verified);
  if (input.verification_method === 'aadhaar' && !isAadhaarOk) {
    throw new Error('Aadhaar women verification must be completed before account creation.');
  }

  const initialTier: TrustTier = isAadhaarOk ? 2 : 1;
  const initialStatus: VerificationStatus = isAadhaarOk ? 'approved' : 'pending_moderator';
  const metaPatch: Partial<Profile> = {
    trust_tier: initialTier,
    verification_method: input.verification_method,
    verification_status: initialStatus,
    aadhaar_verified: isAadhaarOk,
    aadhaar_last4: isAadhaarOk ? input.aadhaar_last4 ?? null : null,
    moderator_note: input.moderator_note?.trim() || null,
  };

  const client = getSupabaseClient();
  if (client) {
    const fullInsert = {
      display_name: displayName,
      role: 'commuter',
      trust_tier: initialTier,
      verification_method: input.verification_method,
      verification_status: initialStatus,
      aadhaar_verified: isAadhaarOk,
      aadhaar_last4: isAadhaarOk ? input.aadhaar_last4 ?? null : null,
      moderator_note: input.moderator_note?.trim() || null,
      institution_name: input.institution_name?.trim() || null,
      vouch_count: 0,
      home_corridor: input.home_corridor || 'FC Road / Deccan',
      trusted_contact_phone: input.trusted_contact_phone?.trim() || '+91-9822000000',
    };
    const { data, error } = await client.from('profiles').insert(fullInsert).select('*').single();
    if (!error && data) {
      return enrichProfile(data as Profile);
    }
    if (error && !isMissingSchemaError(error)) {
      throw error;
    }

    // Fallback insert for pre-migration Supabase schema
    const { data: legacyData, error: legacyErr } = await client
      .from('profiles')
      .insert({
        display_name: displayName,
        role: 'commuter',
        trust_tier: initialTier,
        institution_name: input.institution_name?.trim() || null,
        vouch_count: 0,
        home_corridor: input.home_corridor || 'FC Road / Deccan',
        trusted_contact_phone: input.trusted_contact_phone?.trim() || '+91-9822000000',
      })
      .select('*')
      .single();
    if (legacyErr) throw legacyErr;
    const created = legacyData as Profile;
    saveProfileMetaOverlay(created.id, metaPatch);
    return enrichProfile(created);
  }

  const store = readLocalStore();
  const profile: Profile = {
    id: generateUuid(),
    display_name: displayName,
    role: 'commuter',
    trust_tier: initialTier,
    verification_method: input.verification_method,
    verification_status: initialStatus,
    aadhaar_verified: isAadhaarOk,
    aadhaar_last4: isAadhaarOk ? input.aadhaar_last4 ?? null : null,
    moderator_note: input.moderator_note?.trim() || null,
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

export async function getPeerVouches(): Promise<PeerVouch[]> {
  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client.from('peer_vouches').select('*');
    if (!error && data) {
      return data as PeerVouch[];
    }
    if (error && !isMissingSchemaError(error)) throw error;
    return readActionLedger().vouches;
  }
  return cloneData(readLocalStore().peer_vouches);
}

export async function getPostSupports(): Promise<PostSupport[]> {
  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client.from('post_supports').select('*');
    if (!error && data) {
      return data as PostSupport[];
    }
    if (error && !isMissingSchemaError(error)) throw error;
    return readActionLedger().supports;
  }
  return cloneData(readLocalStore().post_supports);
}

export async function vouchProfile(candidateId: string, voucherId?: string): Promise<Profile> {
  if (voucherId && voucherId === candidateId) {
    throw new Error('You cannot vouch for yourself.');
  }

  const client = getSupabaseClient();
  if (client) {
    if (voucherId) {
      const profiles = await getProfiles();
      const voucher = profiles.find((p) => p.id === voucherId);
      if (!voucher || (voucher.trust_tier < 2 && voucher.role !== 'admin')) {
        throw new Error('Only Tier-2 Verifiers or Tier-3 Local Moderators can vouch for peers.');
      }
      if (voucher.verification_status === 'pending_moderator' || voucher.verification_status === 'rejected') {
        throw new Error('Pending accounts cannot vouch for members.');
      }

      const ledger = readActionLedger();
      if (ledger.vouches.some((v) => v.voucher_id === voucherId && v.candidate_id === candidateId)) {
        throw new Error('You have already vouched for this member.');
      }

      const { data: existingVouch, error: checkErr } = await client
        .from('peer_vouches')
        .select('*')
        .eq('voucher_id', voucherId)
        .eq('candidate_id', candidateId)
        .maybeSingle();

      if (!checkErr && existingVouch) {
        throw new Error('You have already vouched for this member.');
      }

      if (!checkErr) {
        const { error: insertErr } = await client
          .from('peer_vouches')
          .insert({ voucher_id: voucherId, candidate_id: candidateId });
        if (insertErr) {
          if (insertErr.code === '23505') {
            throw new Error('You have already vouched for this member.');
          }
          if (!isMissingSchemaError(insertErr)) throw insertErr;
        }
      } else if (!isMissingSchemaError(checkErr)) {
        throw checkErr;
      }

      ledger.vouches.push({
        voucher_id: voucherId,
        candidate_id: candidateId,
        created_at: new Date().toISOString(),
      });
      writeActionLedger(ledger);
    }

    const { data: current, error: fetchError } = await client
      .from('profiles')
      .select('*')
      .eq('id', candidateId)
      .single();
    if (fetchError) throw fetchError;
    const profile = enrichProfile(current as Profile);
    const nextVouchCount = profile.vouch_count + 1;
    const nextTrustTier: TrustTier =
      profile.trust_tier === 3 ? 3 : nextVouchCount >= 2 ? 2 : profile.trust_tier;
    const { data: updated, error: updateError } = await client
      .from('profiles')
      .update({ vouch_count: nextVouchCount, trust_tier: nextTrustTier })
      .eq('id', candidateId)
      .select('*')
      .single();
    if (updateError) throw updateError;
    return enrichProfile(updated as Profile);
  }

  const store = readLocalStore();
  const idx = store.profiles.findIndex((p) => p.id === candidateId);
  if (idx === -1) {
    throw new Error(`Profile not found: ${candidateId}`);
  }
  if (voucherId) {
    const voucher = store.profiles.find((p) => p.id === voucherId);
    if (!voucher || (voucher.trust_tier < 2 && voucher.role !== 'admin')) {
      throw new Error('Only Tier-2 Verifiers or Tier-3 Local Moderators can vouch for peers.');
    }
    const already = store.peer_vouches.some(
      (v) => v.voucher_id === voucherId && v.candidate_id === candidateId
    );
    if (already) {
      throw new Error('You have already vouched for this member.');
    }
    store.peer_vouches.push({
      voucher_id: voucherId,
      candidate_id: candidateId,
      created_at: new Date().toISOString(),
    });
  }
  const current = store.profiles[idx];
  const nextVouchCount = current.vouch_count + 1;
  const updated: Profile = {
    ...current,
    vouch_count: nextVouchCount,
    trust_tier: current.trust_tier === 3 ? 3 : nextVouchCount >= 2 ? 2 : current.trust_tier,
  };
  store.profiles[idx] = updated;
  writeLocalStore(store, ['profiles', 'peer_vouches']);
  return cloneData(updated);
}

export async function reviewPendingMember(
  profileId: string,
  moderatorId: string,
  decision: 'approved' | 'rejected'
): Promise<Profile> {
  const profiles = await getProfiles();
  const moderator = profiles.find((p) => p.id === moderatorId);
  if (!moderator || (moderator.trust_tier < 3 && moderator.role !== 'admin')) {
    throw new Error('Only Tier-3 Local Moderators can approve or reject pending members.');
  }

  const target = profiles.find((p) => p.id === profileId);
  if (!target) throw new Error('Applicant profile not found.');

  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client
      .from('profiles')
      .update({ verification_status: decision })
      .eq('id', profileId)
      .select('*')
      .single();
    if (!error && data) {
      saveProfileMetaOverlay(profileId, { verification_status: decision });
      return enrichProfile(data as Profile);
    }
    if (error && !isMissingSchemaError(error) && error.code !== 'PGRST116') {
      throw error;
    }
    saveProfileMetaOverlay(profileId, { verification_status: decision });
    return enrichProfile({ ...target, verification_status: decision });
  }

  const store = readLocalStore();
  const idx = store.profiles.findIndex((p) => p.id === profileId);
  if (idx === -1) throw new Error('Applicant profile not found.');
  const updated: Profile = {
    ...store.profiles[idx],
    verification_status: decision,
  };
  store.profiles[idx] = updated;
  writeLocalStore(store, ['profiles']);
  return cloneData(updated);
}

export async function promoteToModerator(
  candidateId: string,
  moderatorId: string
): Promise<Profile> {
  const profiles = await getProfiles();
  const moderator = profiles.find((p) => p.id === moderatorId);
  if (!moderator || (moderator.trust_tier < 3 && moderator.role !== 'admin')) {
    throw new Error('Only Tier-3 Local Moderators or Admin can promote members to Tier 3.');
  }
  const candidate = profiles.find((p) => p.id === candidateId);
  if (!candidate) throw new Error('Candidate not found.');
  if (!candidate.aadhaar_verified || candidate.trust_tier < 2) {
    throw new Error('Only Aadhaar-verified Tier-2 women can be promoted to Tier-3 Local Moderator.');
  }
  if (candidate.trust_tier === 3) {
    return candidate;
  }

  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client
      .from('profiles')
      .update({ trust_tier: 3, promoted_by: moderatorId })
      .eq('id', candidateId)
      .select('*')
      .single();
    if (!error && data) {
      saveProfileMetaOverlay(candidateId, { trust_tier: 3, promoted_by: moderatorId });
      return enrichProfile(data as Profile);
    }
    if (error && !isMissingSchemaError(error)) {
      throw error;
    }
    saveProfileMetaOverlay(candidateId, { trust_tier: 3, promoted_by: moderatorId });
    return enrichProfile({ ...candidate, trust_tier: 3, promoted_by: moderatorId });
  }

  const store = readLocalStore();
  const idx = store.profiles.findIndex((p) => p.id === candidateId);
  if (idx === -1) throw new Error('Candidate not found.');
  const updated: Profile = {
    ...store.profiles[idx],
    trust_tier: 3,
    promoted_by: moderatorId,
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

export async function upvotePost(postId: string, userId?: string): Promise<Post> {
  const client = getSupabaseClient();
  if (client) {
    if (userId) {
      const ledger = readActionLedger();
      if (ledger.supports.some((s) => s.post_id === postId && s.user_id === userId)) {
        throw new Error('You have already supported this post.');
      }

      const { data: existing, error: checkErr } = await client
        .from('post_supports')
        .select('*')
        .eq('post_id', postId)
        .eq('user_id', userId)
        .maybeSingle();
      if (!checkErr && existing) {
        throw new Error('You have already supported this post.');
      }
      if (!checkErr) {
        const { error: insertErr } = await client
          .from('post_supports')
          .insert({ post_id: postId, user_id: userId });
        if (insertErr) {
          if (insertErr.code === '23505') {
            throw new Error('You have already supported this post.');
          }
          if (!isMissingSchemaError(insertErr)) throw insertErr;
        }
      } else if (!isMissingSchemaError(checkErr)) {
        throw checkErr;
      }

      ledger.supports.push({
        post_id: postId,
        user_id: userId,
        created_at: new Date().toISOString(),
      });
      writeActionLedger(ledger);
    }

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
  if (userId) {
    const already = store.post_supports.some(
      (s) => s.post_id === postId && s.user_id === userId
    );
    if (already) {
      throw new Error('You have already supported this post.');
    }
    store.post_supports.push({
      post_id: postId,
      user_id: userId,
      created_at: new Date().toISOString(),
    });
  }
  const updated: Post = {
    ...store.posts[idx],
    upvotes: store.posts[idx].upvotes + 1,
  };
  store.posts[idx] = updated;
  writeLocalStore(store, ['posts', 'post_supports']);
  return cloneData(updated);
}

export async function getPostReplies(postId?: string): Promise<PostReply[]> {
  const client = getSupabaseClient();
  if (client) {
    let query = client.from('post_replies').select('*').order('created_at', { ascending: true });
    if (postId) {
      query = query.eq('post_id', postId);
    }
    const { data, error } = await query;
    if (error && !isMissingSchemaError(error)) throw error;
    if (!error) return (data ?? []) as PostReply[];
  }

  let replies = readLocalStore().post_replies;
  if (postId) {
    replies = replies.filter((r) => r.post_id === postId);
  }
  return cloneData(
    [...replies].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
  );
}

export async function createPostReply(input: CreatePostReplyInput): Promise<PostReply> {
  const content = input.content.trim();
  if (!content) {
    throw new Error('Reply cannot be empty.');
  }

  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client
      .from('post_replies')
      .insert({
        post_id: input.post_id,
        author_id: input.author_id,
        is_anonymous: Boolean(input.is_anonymous),
        content,
      })
      .select('*')
      .single();
    if (error && !isMissingSchemaError(error)) throw error;
    if (!error) return data as PostReply;
  }

  const store = readLocalStore();
  const reply: PostReply = {
    id: generateUuid(),
    post_id: input.post_id,
    author_id: input.author_id,
    is_anonymous: Boolean(input.is_anonymous),
    content,
    created_at: new Date().toISOString(),
  };
  store.post_replies.push(reply);
  writeLocalStore(store, ['post_replies']);
  return cloneData(reply);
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

function normalizePod(raw: Partial<CommutePod> & { id: string }): CommutePod {
  const validTypes = new Set<PodType>(['walking', 'two_wheeler', 'four_wheeler']);
  const podType: PodType =
    raw.pod_type && validTypes.has(raw.pod_type) ? raw.pod_type : 'walking';
  return {
    id: raw.id,
    creator_id: raw.creator_id ?? '',
    origin_label: raw.origin_label ?? '',
    destination_label: raw.destination_label ?? '',
    corridor: raw.corridor ?? 'Shivajinagar / COEP',
    departure_time: raw.departure_time ?? 'Tonight',
    pod_type: podType,
    meeting_point: raw.meeting_point ?? null,
    max_members: raw.max_members ?? 4,
    member_ids: Array.isArray(raw.member_ids) ? raw.member_ids : [],
    status: raw.status ?? 'open',
    created_at: raw.created_at ?? new Date().toISOString(),
  };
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
    return ((data ?? []) as CommutePod[]).map(normalizePod);
  }

  let pods = readLocalStore().commute_pods;
  if (corridor && corridor !== 'All Pune Corridors') {
    pods = pods.filter((p) => p.corridor === corridor);
  }
  return cloneData(
    [...pods]
      .map(normalizePod)
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
  );
}

export async function createCommutePod(input: CreateCommutePodInput): Promise<CommutePod> {
  const maxMembers = Math.max(2, Math.min(8, input.max_members ?? 4));
  const podType: PodType = input.pod_type ?? 'walking';
  const meetingPoint = input.meeting_point?.trim() || null;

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
        pod_type: podType,
        meeting_point: meetingPoint,
        max_members: maxMembers,
        member_ids: [input.creator_id],
        status: 'open',
      })
      .select('*')
      .single();
    if (error) throw error;
    return normalizePod(data as CommutePod);
  }

  const store = readLocalStore();
  const pod: CommutePod = {
    id: generateUuid(),
    creator_id: input.creator_id,
    origin_label: input.origin_label,
    destination_label: input.destination_label,
    corridor: input.corridor,
    departure_time: input.departure_time,
    pod_type: podType,
    meeting_point: meetingPoint,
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

export async function getPodLocations(podId?: string): Promise<PodLocation[]> {
  const client = getSupabaseClient();
  if (client) {
    let query = client.from('pod_locations').select('*').order('updated_at', { ascending: false });
    if (podId) {
      query = query.eq('pod_id', podId);
    }
    const { data, error } = await query;
    if (error && !isMissingSchemaError(error)) throw error;
    if (!error) return (data ?? []) as PodLocation[];
  }

  let locs = readLocalStore().pod_locations;
  if (podId) {
    locs = locs.filter((l) => l.pod_id === podId);
  }
  return cloneData(
    [...locs].sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))
  );
}

export async function upsertPodLocation(input: UpsertPodLocationInput): Promise<PodLocation> {
  const nowIso = new Date().toISOString();
  const statusNote = input.status_note?.trim() || 'Confirmed & sharing live location';
  const isLive = input.is_live ?? true;

  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client
      .from('pod_locations')
      .upsert(
        {
          pod_id: input.pod_id,
          user_id: input.user_id,
          lat: input.lat,
          lng: input.lng,
          status_note: statusNote,
          is_live: isLive,
          updated_at: nowIso,
        },
        { onConflict: 'pod_id,user_id' }
      )
      .select('*')
      .single();
    if (error && !isMissingSchemaError(error)) throw error;
    if (!error) return data as PodLocation;
  }

  const store = readLocalStore();
  const idx = store.pod_locations.findIndex(
    (l) => l.pod_id === input.pod_id && l.user_id === input.user_id
  );
  const record: PodLocation = {
    id: idx >= 0 ? store.pod_locations[idx].id : generateUuid(),
    pod_id: input.pod_id,
    user_id: input.user_id,
    lat: input.lat,
    lng: input.lng,
    status_note: statusNote,
    is_live: isLive,
    updated_at: nowIso,
  };
  if (idx >= 0) {
    store.pod_locations[idx] = record;
  } else {
    store.pod_locations.push(record);
  }
  writeLocalStore(store, ['pod_locations']);
  return cloneData(record);
}

export async function removePodLocation(podId: string, userId: string): Promise<void> {
  const client = getSupabaseClient();
  if (client) {
    const { error } = await client
      .from('pod_locations')
      .delete()
      .eq('pod_id', podId)
      .eq('user_id', userId);
    if (error && !isMissingSchemaError(error)) throw error;
    if (!error) return;
  }

  const store = readLocalStore();
  store.pod_locations = store.pod_locations.filter(
    (l) => !(l.pod_id === podId && l.user_id === userId)
  );
  writeLocalStore(store, ['pod_locations']);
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
    await removePodLocation(podId, userId).catch(() => {});
    return normalizePod(updated as CommutePod);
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
  store.pod_locations = store.pod_locations.filter(
    (l) => !(l.pod_id === podId && l.user_id === userId)
  );
  writeLocalStore(store, ['commute_pods', 'pod_locations']);
  return cloneData(normalizePod(updated));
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
  getPeerVouches,
  vouchProfile,
  reviewPendingMember,
  promoteToModerator,
  getPosts,
  getPostSupports,
  getPostReplies,
  createPost,
  createPostReply,
  upvotePost,
  getHazardReports,
  createHazardReport,
  getSafeHavens,
  getCommutePods,
  createCommutePod,
  joinCommutePod,
  leaveCommutePod,
  getPodLocations,
  upsertPodLocation,
  removePodLocation,
  getSosAlerts,
  createSosAlert,
  updateSosAlert,
  getSosResponders,
  addSosResponder,
  getCivicTickets,
  createCivicTickets,
  updateCivicTicketStatus,
};
