-- Migration: Strict Single-Identity Onboarding, Aadhaar/Moderator Verification, Tier 1-3 Governance & Unique Action Locks
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_trust_tier_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_trust_tier_check CHECK (trust_tier IN (1, 2, 3));

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS verification_method TEXT CHECK (verification_method IN ('aadhaar', 'moderator')) DEFAULT 'moderator',
  ADD COLUMN IF NOT EXISTS verification_status TEXT CHECK (verification_status IN ('approved', 'pending_moderator', 'rejected')) DEFAULT 'approved',
  ADD COLUMN IF NOT EXISTS aadhaar_verified BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS aadhaar_last4 TEXT,
  ADD COLUMN IF NOT EXISTS moderator_note TEXT,
  ADD COLUMN IF NOT EXISTS promoted_by UUID REFERENCES profiles(id) ON DELETE SET NULL;

-- Unique Peer Vouches: 1 vouch per (voucher_id, candidate_id), no self-vouch
CREATE TABLE IF NOT EXISTS peer_vouches (
  voucher_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (voucher_id, candidate_id),
  CHECK (voucher_id <> candidate_id)
);

-- Unique Post Supports: 1 upvote/support per (post_id, user_id)
CREATE TABLE IF NOT EXISTS post_supports (
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (post_id, user_id)
);

-- Unique SOS Response per (alert_id, responder_id)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'sos_responders_unique_responder'
  ) THEN
    ALTER TABLE sos_responders
      ADD CONSTRAINT sos_responders_unique_responder UNIQUE (alert_id, responder_id);
  END IF;
END $$;

-- Update seeded profiles with Tier 3 Local Moderators (top Aadhaar-verified women), Tier 2 Verifiers, Tier 1 Community, and 1 Pending demo applicant
UPDATE profiles
SET trust_tier = 3, verification_method = 'aadhaar', verification_status = 'approved', aadhaar_verified = true, aadhaar_last4 = '4812'
WHERE id IN ('11111111-1111-1111-1111-111111111111', '88888888-8888-8888-8888-888888888888', '44444444-4444-4444-4444-444444444444');

UPDATE profiles
SET trust_tier = 2, verification_method = 'aadhaar', verification_status = 'approved', aadhaar_verified = true, aadhaar_last4 = '3921'
WHERE id IN ('22222222-2222-2222-2222-222222222222', '55555555-5555-5555-5555-555555555555', '66666666-6666-6666-6666-666666666666');

UPDATE profiles
SET trust_tier = 1, verification_method = 'moderator', verification_status = 'approved', aadhaar_verified = false
WHERE id IN ('33333333-3333-3333-3333-333333333333', '77777777-7777-7777-7777-777777777777');

INSERT INTO profiles (id, display_name, role, trust_tier, verification_method, verification_status, aadhaar_verified, institution_name, moderator_note, vouch_count, home_corridor, trusted_contact_phone)
VALUES (
  '99999999-9999-9999-9999-999999999999',
  'Neha Kulkarni',
  'commuter',
  1,
  'moderator',
  'pending_moderator',
  false,
  'Symbiosis Viman Nagar PG Circle',
  'New PG resident near Viman Nagar Gate 2 — requesting local moderator verification.',
  0,
  'Viman Nagar',
  '+91-9822088888'
)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE peer_vouches ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_supports ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'peer_vouches' AND policyname = 'demo_all_peer_vouches') THEN
    CREATE POLICY "demo_all_peer_vouches" ON peer_vouches FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'post_supports' AND policyname = 'demo_all_post_supports') THEN
    CREATE POLICY "demo_all_post_supports" ON post_supports FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;

DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE peer_vouches, post_supports;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE peer_vouches, post_supports TO anon, authenticated, service_role;
