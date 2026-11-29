-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Profiles (Tiered Web of Trust: Tier 1 Community, Tier 2 Verifier, Tier 3 Local Moderator)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('commuter', 'admin')) DEFAULT 'commuter',
  trust_tier INT NOT NULL CHECK (trust_tier IN (1, 2, 3)) DEFAULT 1,
  verification_method TEXT NOT NULL CHECK (verification_method IN ('aadhaar', 'moderator')) DEFAULT 'moderator',
  verification_status TEXT NOT NULL CHECK (verification_status IN ('approved', 'pending_moderator', 'rejected')) DEFAULT 'approved',
  aadhaar_verified BOOLEAN NOT NULL DEFAULT FALSE,
  aadhaar_last4 TEXT,
  moderator_note TEXT,
  promoted_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  institution_name TEXT,
  vouch_count INT NOT NULL DEFAULT 0,
  home_corridor TEXT NOT NULL DEFAULT 'Shivajinagar / COEP',
  trusted_contact_phone TEXT NOT NULL DEFAULT '+91-9876543210',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1b. Unique Peer Vouches (1 vouch per (voucher_id, candidate_id), no self-vouch)
CREATE TABLE IF NOT EXISTS peer_vouches (
  voucher_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (voucher_id, candidate_id),
  CHECK (voucher_id <> candidate_id)
);

-- 2. Solidarity Social Hub Posts
CREATE TABLE IF NOT EXISTS posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  is_anonymous BOOLEAN NOT NULL DEFAULT FALSE,
  category TEXT NOT NULL CHECK (category IN ('daily_life', 'wellness', 'hostel_career', 'route_talk')),
  corridor TEXT NOT NULL,
  content TEXT NOT NULL,
  upvotes INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2b. Unique Post Supports (1 support/upvote per (post_id, user_id))
CREATE TABLE IF NOT EXISTS post_supports (
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (post_id, user_id)
);

-- 2c. Solidarity Hub Q&A Replies
CREATE TABLE IF NOT EXISTS post_replies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  author_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  is_anonymous BOOLEAN NOT NULL DEFAULT FALSE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Time-Expiring Crowdsourced Hazard Reports
CREATE TABLE IF NOT EXISTS hazard_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  corridor TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('lighting', 'harassment', 'footpath', 'transit', 'crowd')),
  severity INT NOT NULL CHECK (severity BETWEEN 1 AND 5) DEFAULT 3,
  description TEXT NOT NULL,
  verified_count INT NOT NULL DEFAULT 1,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Verified Physical Safe Havens (24/7 Pharmacies, Cafes, Hostels, Security)
CREATE TABLE IF NOT EXISTS safe_havens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  haven_type TEXT NOT NULL CHECK (haven_type IN ('pharmacy', 'cafe', 'hostel', 'campus_security')),
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  corridor TEXT NOT NULL,
  open_24x7 BOOLEAN NOT NULL DEFAULT TRUE,
  phone TEXT NOT NULL,
  verified BOOLEAN NOT NULL DEFAULT TRUE
);

-- 5. Micro-Commute Pods (Walking, 2-Wheeler & 4-Wheeler Companions)
CREATE TABLE IF NOT EXISTS commute_pods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  origin_label TEXT NOT NULL,
  destination_label TEXT NOT NULL,
  corridor TEXT NOT NULL,
  departure_time TEXT NOT NULL,
  pod_type TEXT NOT NULL CHECK (pod_type IN ('walking', 'two_wheeler', 'four_wheeler')) DEFAULT 'walking',
  meeting_point TEXT,
  max_members INT NOT NULL DEFAULT 4,
  member_ids UUID[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL CHECK (status IN ('open', 'active', 'completed')) DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5b. Live Pod Member Locations (WhatsApp-style shared live location inside a joined pod)
CREATE TABLE IF NOT EXISTS pod_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pod_id UUID NOT NULL REFERENCES commute_pods(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  status_note TEXT NOT NULL DEFAULT 'Confirmed & sharing live location',
  is_live BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (pod_id, user_id)
);

-- 6. Golden-Minute Hybrid SOS & Yellow Pings
CREATE TABLE IF NOT EXISTS sos_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL CHECK (alert_type IN ('red_sos', 'yellow_ping')),
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  corridor TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'resolved', 'cancelled')) DEFAULT 'active',
  police_dispatch_id TEXT,
  police_eta_mins INT,
  sms_fallback_text TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Live Peer Responders ("I'm On My Way" Bridge Protocol)
CREATE TABLE IF NOT EXISTS sos_responders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id UUID REFERENCES sos_alerts(id) ON DELETE CASCADE,
  responder_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  responder_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('en_route', 'arrived')) DEFAULT 'en_route',
  eta_mins INT NOT NULL DEFAULT 3,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Civic & Campus Safety Pulse SLA Tickets (Anonymized SaaS)
CREATE TABLE IF NOT EXISTS civic_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  corridor TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  report_count INT NOT NULL DEFAULT 1,
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')) DEFAULT 'high',
  status TEXT NOT NULL CHECK (status IN ('open', 'acknowledged', 'in_progress', 'resolved')) DEFAULT 'open',
  assigned_org TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- Enable Realtime for live hackathon demo tables
ALTER PUBLICATION supabase_realtime ADD TABLE
  profiles, peer_vouches, posts, post_supports, post_replies, hazard_reports, commute_pods, pod_locations, sos_alerts, sos_responders, civic_tickets;

-- Hackathon-friendly permissive RLS policies
-- (Production note: replace with auth.uid() JWT claims & institutional RBAC)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE peer_vouches ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_supports ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE hazard_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE safe_havens ENABLE ROW LEVEL SECURITY;
ALTER TABLE commute_pods ENABLE ROW LEVEL SECURITY;
ALTER TABLE pod_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE sos_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE sos_responders ENABLE ROW LEVEL SECURITY;
ALTER TABLE civic_tickets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "demo_all_profiles" ON profiles FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "demo_all_peer_vouches" ON peer_vouches FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "demo_all_posts" ON posts FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "demo_all_post_supports" ON post_supports FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "demo_all_post_replies" ON post_replies FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "demo_all_hazards" ON hazard_reports FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "demo_all_havens" ON safe_havens FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "demo_all_pods" ON commute_pods FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "demo_all_pod_locations" ON pod_locations FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "demo_all_sos" ON sos_alerts FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "demo_all_responders" ON sos_responders FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "demo_all_tickets" ON civic_tickets FOR ALL USING (true) WITH CHECK (true);

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
