-- Fixed deterministic UUIDs for 1-Click Demo Persona Switcher
INSERT INTO profiles (id, display_name, role, trust_tier, institution_name, vouch_count, home_corridor, trusted_contact_phone) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Ananya Deshmukh', 'commuter', 2, 'COEP Technological University', 4, 'Shivajinagar / COEP', '+91-9822011111'),
  ('22222222-2222-2222-2222-222222222222', 'Meera Kulkarni', 'commuter', 2, 'FC Road Hostel Collective', 5, 'FC Road / Deccan', '+91-9822022222'),
  ('33333333-3333-3333-3333-333333333333', 'Riya Patil', 'commuter', 1, NULL, 1, 'Kothrud', '+91-9822033333'),
  ('44444444-4444-4444-4444-444444444444', 'Pune Campus & Civic Admin', 'admin', 2, 'PMC & University Safety Cell', 10, 'All Pune Corridors', '+91-2025501000')
ON CONFLICT (id) DO NOTHING;

-- 6 Verified 24/7 Safe Havens across Pune corridors
INSERT INTO safe_havens (name, haven_type, lat, lng, corridor, open_24x7, phone, verified) VALUES
  ('COEP Main Gate Security Desk', 'campus_security', 18.5293, 73.8565, 'Shivajinagar / COEP', true, '+91-2025507000', true),
  ('Apollo 24x7 Pharmacy — JM Road', 'pharmacy', 18.5228, 73.8476, 'FC Road / Deccan', true, '+91-2025534411', true),
  ('Savitri Girls Hostel Reception', 'hostel', 18.5189, 73.8385, 'FC Road / Deccan', true, '+91-2025678822', true),
  ('Wellness Forever 24/7 — Kothrud Stand', 'pharmacy', 18.5074, 73.8077, 'Kothrud', true, '+91-2025439900', true),
  ('Irani 24h Night Cafe — Viman Nagar', 'cafe', 18.5679, 73.9143, 'Viman Nagar', true, '+91-2026632211', true),
  ('Hinjewadi Phase 1 Security Hub', 'campus_security', 18.5913, 73.7389, 'Hinjewadi IT Park', true, '+91-2022934455', true);

-- 8 Time-Expiring Hazard Reports across Pune
INSERT INTO hazard_reports (reporter_id, corridor, lat, lng, category, severity, description, verified_count, expires_at) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Shivajinagar / COEP', 18.5311, 73.8541, 'lighting', 4, 'Three consecutive streetlights out near COEP Boat Club back lane after 7:30 PM.', 6, NOW() + INTERVAL '48 hours'),
  ('22222222-2222-2222-2222-222222222222', 'Shivajinagar / COEP', 18.5324, 73.8512, 'footpath', 3, 'Broken footpath slab & open trench near Shivajinagar Metro feeder exit.', 4, NOW() + INTERVAL '72 hours'),
  ('22222222-2222-2222-2222-222222222222', 'FC Road / Deccan', 18.5204, 73.8415, 'harassment', 4, 'Repeated catcalling near Lane 4 corner post 9 PM; stick to main illuminated stretch.', 5, NOW() + INTERVAL '18 hours'),
  ('11111111-1111-1111-1111-111111111111', 'FC Road / Deccan', 18.5162, 73.8419, 'crowd', 2, 'High footfall & bright shopfronts near Deccan Bus Stop — active crowd vitality.', 3, NOW() + INTERVAL '12 hours'),
  ('33333333-3333-3333-3333-333333333333', 'Kothrud', 18.5048, 73.8124, 'lighting', 4, 'Dark 200m stretch connecting Karve Statue lane to PG row.', 7, NOW() + INTERVAL '36 hours'),
  ('11111111-1111-1111-1111-111111111111', 'Viman Nagar', 18.5655, 73.9112, 'transit', 3, 'Auto stand unlit after 10 PM; use Viman Nagar main chowk pickup instead.', 4, NOW() + INTERVAL '24 hours'),
  ('22222222-2222-2222-2222-222222222222', 'Hinjewadi IT Park', 18.5931, 73.7352, 'lighting', 5, 'Phase 1 service road dark between Infosys Circle and hostel shuttles.', 9, NOW() + INTERVAL '48 hours'),
  ('11111111-1111-1111-1111-111111111111', 'Hinjewadi IT Park', 18.5898, 73.7411, 'transit', 4, 'No sheltered waiting bay for late-shift cab/bus pickups after 9:30 PM.', 5, NOW() + INTERVAL '48 hours');

-- 6 Everyday Solidarity Social Hub Posts
INSERT INTO posts (author_id, is_anonymous, category, corridor, content, upvotes) VALUES
  ('11111111-1111-1111-1111-111111111111', false, 'route_talk', 'Shivajinagar / COEP', 'Heads up: COEP Boat Club back lane lights are still out tonight. Main Wellesley Rd gate is bright and has guards.', 14),
  ('22222222-2222-2222-2222-222222222222', true, 'wellness', 'FC Road / Deccan', 'First month living away from home in a Pune PG and feeling overwhelmed balancing internship + late commutes. Grateful for this space.', 23),
  ('11111111-1111-1111-1111-111111111111', false, 'hostel_career', 'Kothrud', 'Anyone preparing for summer tech interviews near Karve Nagar/Kothrud? Looking for 2 study buddies at the library tomorrow!', 11),
  ('33333333-3333-3333-3333-333333333333', false, 'daily_life', 'Kothrud', 'Just moved to Kothrud — which 24/7 medical shops stay reliably open past midnight near Paud Road?', 9),
  ('22222222-2222-2222-2222-222222222222', false, 'route_talk', 'Hinjewadi IT Park', 'Shift ending at 9:15 PM at Phase 1? Starting a 3-person walking pod to the main shuttle bay so nobody waits alone.', 19),
  ('11111111-1111-1111-1111-111111111111', true, 'wellness', 'Viman Nagar', 'Gentle reminder: if you ever feel uneasy on an evening walk, drop a Yellow Ping — two of us hopped on a call with someone yesterday and it helped so much.', 31);

-- 3 Active Micro-Commute Pods
INSERT INTO commute_pods (creator_id, origin_label, destination_label, corridor, departure_time, max_members, member_ids, status) VALUES
  ('22222222-2222-2222-2222-222222222222', 'COEP Main Gate', 'Shivajinagar Metro Station', 'Shivajinagar / COEP', '8:15 PM Today', 4, ARRAY['22222222-2222-2222-2222-222222222222'::UUID], 'open'),
  ('11111111-1111-1111-1111-111111111111', 'FC Road Goodluck Chowk', 'Deccan Bus Terminal', 'FC Road / Deccan', '8:45 PM Today', 3, ARRAY['11111111-1111-1111-1111-111111111111'::UUID, '22222222-2222-2222-2222-222222222222'::UUID], 'open'),
  ('22222222-2222-2222-2222-222222222222', 'Hinjewadi Phase 1 Gate 2', 'Wakad Bridge Shuttle Stop', 'Hinjewadi IT Park', '9:30 PM Today', 4, ARRAY['22222222-2222-2222-2222-222222222222'::UUID], 'open');

-- 5 Anonymized Civic & Campus Pulse SLA Tickets
INSERT INTO civic_tickets (corridor, title, category, report_count, severity, status, assigned_org, resolved_at) VALUES
  ('Hinjewadi IT Park', 'Install LED floodlights on Phase 1 service road', 'lighting', 9, 'critical', 'in_progress', 'MIDC & IT Park Facilities', NULL),
  ('Shivajinagar / COEP', 'Restore 3 dead streetlights behind COEP Boat Club lane', 'lighting', 6, 'high', 'acknowledged', 'PMC Electrical Dept', NULL),
  ('Kothrud', 'Illuminate 200m PG access lane near Karve Statue', 'lighting', 7, 'high', 'open', 'PMC Ward Office Kothrud', NULL),
  ('FC Road / Deccan', 'Increase evening beat patrol near Lane 4 junction', 'harassment', 5, 'high', 'in_progress', 'Deccan Police Beat & Ward', NULL),
  ('Shivajinagar / COEP', 'Repair broken footpath slab near Metro feeder gate', 'footpath', 4, 'medium', 'resolved', 'Pune Metro & PMC Roads', NOW() - INTERVAL '18 hours');
