export const PUNE_CORRIDOR_COORDS = {
  'Shivajinagar / COEP': { lat: 18.5293, lng: 73.8565 },
  'FC Road / Deccan': { lat: 18.5204, lng: 73.8415 },
  'Kothrud': { lat: 18.5074, lng: 73.8077 },
  'Viman Nagar': { lat: 18.5679, lng: 73.9143 },
  'Hinjewadi IT Park': { lat: 18.5913, lng: 73.7389 },
} as const;

export type CorridorName = keyof typeof PUNE_CORRIDOR_COORDS;

export const PUNE_CORRIDORS: ReadonlyArray<{
  name: CorridorName;
  lat: number;
  lng: number;
}> = [
  { name: 'Shivajinagar / COEP', lat: 18.5293, lng: 73.8565 },
  { name: 'FC Road / Deccan', lat: 18.5204, lng: 73.8415 },
  { name: 'Kothrud', lat: 18.5074, lng: 73.8077 },
  { name: 'Viman Nagar', lat: 18.5679, lng: 73.9143 },
  { name: 'Hinjewadi IT Park', lat: 18.5913, lng: 73.7389 },
];

export function getCorridorCoords(corridor: string): { lat: number; lng: number } {
  if (corridor in PUNE_CORRIDOR_COORDS) {
    return PUNE_CORRIDOR_COORDS[corridor as CorridorName];
  }
  return PUNE_CORRIDOR_COORDS['Shivajinagar / COEP'];
}

export type UserRole = 'commuter' | 'admin';
export type TrustTier = 1 | 2 | 3;
export type VerificationMethod = 'aadhaar' | 'moderator';
export type VerificationStatus = 'approved' | 'pending_moderator' | 'rejected';

export interface Profile {
  id: string;
  display_name: string;
  role: UserRole;
  trust_tier: TrustTier;
  verification_method?: VerificationMethod;
  verification_status?: VerificationStatus;
  aadhaar_verified?: boolean;
  aadhaar_last4?: string | null;
  moderator_note?: string | null;
  promoted_by?: string | null;
  institution_name: string | null;
  vouch_count: number;
  home_corridor: string;
  trusted_contact_phone: string;
  created_at: string;
}

export interface PeerVouch {
  voucher_id: string;
  candidate_id: string;
  created_at: string;
}

export interface PostSupport {
  post_id: string;
  user_id: string;
  created_at: string;
}

export type PostCategory = 'daily_life' | 'wellness' | 'hostel_career' | 'route_talk';

export interface Post {
  id: string;
  author_id: string | null;
  is_anonymous: boolean;
  category: PostCategory;
  corridor: string;
  content: string;
  upvotes: number;
  created_at: string;
}

export interface PostReply {
  id: string;
  post_id: string;
  author_id: string | null;
  is_anonymous: boolean;
  content: string;
  created_at: string;
}

export type HazardCategory = 'lighting' | 'harassment' | 'footpath' | 'transit' | 'crowd';
export type HazardExpiryHours = 6 | 24 | 48;

export interface HazardReport {
  id: string;
  reporter_id: string | null;
  corridor: string;
  lat: number;
  lng: number;
  category: HazardCategory;
  severity: number;
  description: string;
  verified_count: number;
  expires_at: string;
  created_at: string;
}

export type SafeHavenType = 'pharmacy' | 'cafe' | 'hostel' | 'campus_security';

export interface SafeHaven {
  id: string;
  name: string;
  haven_type: SafeHavenType;
  lat: number;
  lng: number;
  corridor: string;
  open_24x7: boolean;
  phone: string;
  verified: boolean;
}

export type PodStatus = 'open' | 'active' | 'completed';
export type PodType = 'walking' | 'two_wheeler' | 'four_wheeler';

export interface CommutePod {
  id: string;
  creator_id: string;
  origin_label: string;
  destination_label: string;
  corridor: string;
  departure_time: string;
  pod_type: PodType;
  meeting_point?: string | null;
  max_members: number;
  member_ids: string[];
  status: PodStatus;
  created_at: string;
}

export interface PodLocation {
  id: string;
  pod_id: string;
  user_id: string;
  lat: number;
  lng: number;
  status_note: string;
  is_live: boolean;
  updated_at: string;
}

export type SosAlertType = 'red_sos' | 'yellow_ping';
export type SosAlertStatus = 'active' | 'resolved' | 'cancelled';

export interface SosAlert {
  id: string;
  user_id: string;
  alert_type: SosAlertType;
  lat: number;
  lng: number;
  corridor: string;
  status: SosAlertStatus;
  police_dispatch_id: string | null;
  police_eta_mins: number | null;
  sms_fallback_text: string | null;
  created_at: string;
}

export type SosResponderStatus = 'en_route' | 'arrived';

export interface SosResponder {
  id: string;
  alert_id: string;
  responder_id: string;
  responder_name: string;
  status: SosResponderStatus;
  eta_mins: number;
  created_at: string;
}

export type CivicTicketSeverity = 'low' | 'medium' | 'high' | 'critical';
export type CivicTicketStatus = 'open' | 'acknowledged' | 'in_progress' | 'resolved';

export interface CivicTicket {
  id: string;
  corridor: string;
  title: string;
  category: string;
  report_count: number;
  severity: CivicTicketSeverity;
  status: CivicTicketStatus;
  assigned_org: string;
  created_at: string;
  resolved_at: string | null;
}

export type RoutePreference = 'well_lit' | 'active_crowd' | 'accessible_transit';
export type LanguageCode = 'en' | 'hi' | 'mr';

export type VaultExpiryHours = 24 | 168 | 720;
export type VaultSourceMode = 'mic' | 'synthetic';

export interface VaultPlaintextPayload {
  note: string;
  audioBase64?: string;
  mimeType?: string;
  lat: number;
  lng: number;
  corridor: string;
  sourceMode: VaultSourceMode;
  recordedAt: string;
}

export interface EncryptedVaultRecord {
  id: string;
  ivBase64: string;
  cipherBase64: string;
  corridor: string;
  lat: number;
  lng: number;
  sourceMode: VaultSourceMode;
  expiryHours: VaultExpiryHours;
  createdAt: string;
  expiresAt: string;
}

export interface ModeratePostRequest {
  content: string;
}

export interface ModeratePostResponse {
  allowed: boolean;
  reason?: string;
  sanitized?: string;
}

export interface CorridorBriefRequest {
  corridor: string;
  preference?: RoutePreference | string;
  posts?: Post[];
  hazards?: HazardReport[];
}

export interface CorridorBriefResponse {
  summary: string;
  lightingStatus: string;
  crowdVitality: string;
  cautionPoints: string[];
  disclaimer: 'Community-informed context — no route is guaranteed safe.';
}

export interface CivicClusterRequest {
  hazards: HazardReport[];
  existingTickets?: CivicTicket[];
}

export interface CivicClusterItem {
  corridor: string;
  title: string;
  category: string;
  report_count: number;
  severity: CivicTicketSeverity;
  assigned_org: string;
}

export interface CivicClusterResponse {
  clusters: CivicClusterItem[];
}

export interface SosDispatchRequest {
  alertId: string;
  userId: string;
  alertType: SosAlertType;
  corridor: string;
  lat: number;
  lng: number;
  trustedPhone?: string;
}

export interface SosDispatchResponse {
  policeStation: string;
  cadTicketId: string;
  policeEtaMins: number;
  smsFallbackText: string;
}

export type RaahiTableName =
  | 'profiles'
  | 'peer_vouches'
  | 'posts'
  | 'post_supports'
  | 'post_replies'
  | 'hazard_reports'
  | 'safe_havens'
  | 'commute_pods'
  | 'pod_locations'
  | 'sos_alerts'
  | 'sos_responders'
  | 'civic_tickets';

export interface CreatePostInput {
  author_id: string | null;
  is_anonymous?: boolean;
  category: PostCategory;
  corridor: string;
  content: string;
}

export interface CreatePostReplyInput {
  post_id: string;
  author_id: string | null;
  is_anonymous?: boolean;
  content: string;
}

export interface CreateHazardReportInput {
  reporter_id: string | null;
  corridor: string;
  lat: number;
  lng: number;
  category: HazardCategory;
  severity: number;
  description: string;
  expiryHours?: HazardExpiryHours | number;
}

export interface CreateCommutePodInput {
  creator_id: string;
  origin_label: string;
  destination_label: string;
  corridor: string;
  departure_time: string;
  pod_type?: PodType;
  meeting_point?: string | null;
  max_members?: number;
}

export interface UpsertPodLocationInput {
  pod_id: string;
  user_id: string;
  lat: number;
  lng: number;
  status_note?: string;
  is_live?: boolean;
}

export interface CreateSosAlertInput {
  id?: string;
  user_id: string;
  alert_type: SosAlertType;
  lat: number;
  lng: number;
  corridor: string;
  status?: SosAlertStatus;
  police_dispatch_id?: string | null;
  police_eta_mins?: number | null;
  sms_fallback_text?: string | null;
}

export interface UpdateSosAlertPatch {
  status?: SosAlertStatus;
  police_dispatch_id?: string | null;
  police_eta_mins?: number | null;
  sms_fallback_text?: string | null;
}

export interface AddSosResponderInput {
  alert_id: string;
  responder_id: string;
  responder_name: string;
  status?: SosResponderStatus;
  eta_mins?: number;
}

export interface CreateCivicTicketInput {
  corridor: string;
  title: string;
  category: string;
  report_count: number;
  severity: CivicTicketSeverity;
  status?: CivicTicketStatus;
  assigned_org: string;
}
