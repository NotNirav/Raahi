-- Migration v2: Hub Q&A Replies, 3 Pod Types (4-Wheeler / 2-Wheeler / Walking), & WhatsApp-Style Live Pod Locations

-- 1. Post Replies (Q&A threads on Hub posts)
CREATE TABLE IF NOT EXISTS post_replies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  author_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  is_anonymous BOOLEAN NOT NULL DEFAULT FALSE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Pod Types & Meeting Point on commute_pods
ALTER TABLE commute_pods
  ADD COLUMN IF NOT EXISTS pod_type TEXT CHECK (pod_type IN ('walking', 'two_wheeler', 'four_wheeler')) DEFAULT 'walking',
  ADD COLUMN IF NOT EXISTS meeting_point TEXT;

-- 3. Live Pod Locations (WhatsApp-style shared live location inside a joined pod)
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

ALTER TABLE post_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE pod_locations ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'post_replies' AND policyname = 'demo_all_post_replies') THEN
    CREATE POLICY "demo_all_post_replies" ON post_replies FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'pod_locations' AND policyname = 'demo_all_pod_locations') THEN
    CREATE POLICY "demo_all_pod_locations" ON pod_locations FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;

DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE post_replies, pod_locations;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE post_replies, pod_locations TO anon, authenticated, service_role;
