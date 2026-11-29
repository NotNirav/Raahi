-- Fixed deterministic UUIDs for Demo Login Accounts (Tier 3 Local Moderators, Tier 2 Aadhaar Verifiers, Tier 1 Community, & 1 Pending Applicant)
INSERT INTO profiles (id, display_name, role, trust_tier, verification_method, verification_status, aadhaar_verified, aadhaar_last4, institution_name, moderator_note, vouch_count, home_corridor, trusted_contact_phone) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Ananya Deshmukh', 'commuter', 3, 'aadhaar', 'approved', true, '4812', 'COEP Technological University', NULL, 6, 'Shivajinagar / COEP', '+91-9822011111'),
  ('22222222-2222-2222-2222-222222222222', 'Meera Kulkarni', 'commuter', 2, 'aadhaar', 'approved', true, '3921', 'FC Road Hostel Collective', NULL, 5, 'FC Road / Deccan', '+91-9822022222'),
  ('33333333-3333-3333-3333-333333333333', 'Riya Patil', 'commuter', 1, 'moderator', 'approved', false, NULL, NULL, 'Verified by Kothrud hostel warden circle', 1, 'Kothrud', '+91-9822033333'),
  ('44444444-4444-4444-4444-444444444444', 'Pune Campus & Civic Admin', 'admin', 3, 'aadhaar', 'approved', true, '1000', 'PMC & University Safety Cell', NULL, 10, 'All Pune Corridors', '+91-2025501000'),
  ('55555555-5555-5555-5555-555555555555', 'Kavya Joshi', 'commuter', 2, 'aadhaar', 'approved', true, '7410', 'Symbiosis Viman Nagar', NULL, 6, 'Viman Nagar', '+91-9822044444'),
  ('66666666-6666-6666-6666-666666666666', 'Sneha Gokhale', 'commuter', 2, 'aadhaar', 'approved', true, '5502', 'Hinjewadi Women in Tech Guild', NULL, 7, 'Hinjewadi IT Park', '+91-9822055555'),
  ('77777777-7777-7777-7777-777777777777', 'Tanvi Shinde', 'commuter', 1, 'moderator', 'approved', false, NULL, NULL, 'FC Road PG student member', 0, 'FC Road / Deccan', '+91-9822066666'),
  ('88888888-8888-8888-8888-888888888888', 'Dr. Aarti Bhosale', 'commuter', 3, 'aadhaar', 'approved', true, '6631', 'MIT-WPU Kothrud Safety Circle', NULL, 8, 'Kothrud', '+91-9822077777'),
  ('99999999-9999-9999-9999-999999999999', 'Neha Kulkarni', 'commuter', 1, 'moderator', 'pending_moderator', false, NULL, 'Symbiosis Viman Nagar PG Circle', 'New PG resident near Viman Nagar Gate 2 — requesting local moderator verification.', 0, 'Viman Nagar', '+91-9822088888')
ON CONFLICT (id) DO NOTHING;

-- 12 Verified 24/7 Safe Havens across all 5 Pune corridors
INSERT INTO safe_havens (id, name, haven_type, lat, lng, corridor, open_24x7, phone, verified) VALUES
  ('10000000-0000-0000-0000-000000000001', 'COEP Main Gate Security Desk', 'campus_security', 18.5293, 73.8565, 'Shivajinagar / COEP', true, '+91-2025507000', true),
  ('10000000-0000-0000-0000-000000000002', 'Apollo 24x7 Pharmacy — JM Road', 'pharmacy', 18.5228, 73.8476, 'FC Road / Deccan', true, '+91-2025534411', true),
  ('10000000-0000-0000-0000-000000000003', 'Savitri Girls Hostel Reception', 'hostel', 18.5189, 73.8385, 'FC Road / Deccan', true, '+91-2025678822', true),
  ('10000000-0000-0000-0000-000000000004', 'Wellness Forever 24/7 — Kothrud Stand', 'pharmacy', 18.5074, 73.8077, 'Kothrud', true, '+91-2025439900', true),
  ('10000000-0000-0000-0000-000000000005', 'Irani 24h Night Cafe — Viman Nagar', 'cafe', 18.5679, 73.9143, 'Viman Nagar', true, '+91-2026632211', true),
  ('10000000-0000-0000-0000-000000000006', 'Hinjewadi Phase 1 Security Hub', 'campus_security', 18.5913, 73.7389, 'Hinjewadi IT Park', true, '+91-2022934455', true),
  ('10000000-0000-0000-0000-000000000007', 'Sancheti Hospital 24x7 Emergency & Pharmacy', 'pharmacy', 18.5305, 73.8529, 'Shivajinagar / COEP', true, '+91-2025536666', true),
  ('10000000-0000-0000-0000-000000000008', 'COEP Girls Hostel Warden Desk', 'hostel', 18.5276, 73.8548, 'Shivajinagar / COEP', true, '+91-2025507111', true),
  ('10000000-0000-0000-0000-000000000009', 'Fergusson College Main Gate Security', 'campus_security', 18.5236, 73.8396, 'FC Road / Deccan', true, '+91-2067656000', true),
  ('10000000-0000-0000-0000-000000000010', 'MIT-WPU Kothrud Gate 1 Security Bay', 'campus_security', 18.5177, 73.8152, 'Kothrud', true, '+91-2071177100', true),
  ('10000000-0000-0000-0000-000000000011', 'Symbiosis Viman Nagar Campus Security', 'campus_security', 18.5664, 73.9082, 'Viman Nagar', true, '+91-2026521900', true),
  ('10000000-0000-0000-0000-000000000012', 'Infosys Circle 24h Night Cafe & Guard Post', 'cafe', 18.5939, 73.7366, 'Hinjewadi IT Park', true, '+91-2022938800', true),
  ('10000000-0000-0000-0000-000000000013', 'Goodluck 24h Night Cafe & Security Point', 'cafe', 18.5214, 73.8414, 'FC Road / Deccan', true, '+91-2025651100', true),
  ('10000000-0000-0000-0000-000000000014', 'Shivajinagar Metro Station Security Desk', 'campus_security', 18.5321, 73.8518, 'Shivajinagar / COEP', true, '+91-2025519900', true),
  ('10000000-0000-0000-0000-000000000015', 'Phoenix Marketcity 24x7 Security Hub', 'campus_security', 18.5622, 73.9168, 'Viman Nagar', true, '+91-2066890100', true),
  ('10000000-0000-0000-0000-000000000016', 'Vanaz Metro Girls Hostel & Security Post', 'hostel', 18.5101, 73.8029, 'Kothrud', true, '+91-2025467788', true)
ON CONFLICT (id) DO NOTHING;

-- 16 Mixed Street Condition Reports (negative hazard cautions + positive bright/vitality confirmations + 2 expired)
INSERT INTO hazard_reports (id, reporter_id, corridor, lat, lng, category, severity, description, verified_count, expires_at) VALUES
  ('20000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Shivajinagar / COEP', 18.5311, 73.8541, 'lighting', 4, 'NEGATIVE: Three consecutive streetlights out near COEP Boat Club back lane after 7:30 PM.', 6, NOW() + INTERVAL '48 hours'),
  ('20000000-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', 'Shivajinagar / COEP', 18.5324, 73.8512, 'footpath', 3, 'NEGATIVE: Broken footpath slab & open trench near Shivajinagar Metro feeder exit.', 4, NOW() + INTERVAL '72 hours'),
  ('20000000-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222', 'FC Road / Deccan', 18.5204, 73.8415, 'harassment', 4, 'NEGATIVE: Repeated catcalling near Lane 4 corner post 9 PM; stick to main illuminated stretch.', 5, NOW() + INTERVAL '18 hours'),
  ('20000000-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'FC Road / Deccan', 18.5162, 73.8419, 'crowd', 1, 'POSITIVE: High footfall, bright shopfronts, and active police beat near Deccan Bus Stop.', 8, NOW() + INTERVAL '24 hours'),
  ('20000000-0000-0000-0000-000000000005', '33333333-3333-3333-3333-333333333333', 'Kothrud', 18.5048, 73.8124, 'lighting', 4, 'NEGATIVE: Dark 200m stretch connecting Karve Statue lane to PG row.', 7, NOW() + INTERVAL '36 hours'),
  ('20000000-0000-0000-0000-000000000006', '55555555-5555-5555-5555-555555555555', 'Viman Nagar', 18.5655, 73.9112, 'transit', 3, 'NEGATIVE: Back-gate auto stand unlit after 10 PM; use Viman Nagar main chowk pickup instead.', 4, NOW() + INTERVAL '24 hours'),
  ('20000000-0000-0000-0000-000000000007', '66666666-6666-6666-6666-666666666666', 'Hinjewadi IT Park', 18.5931, 73.7352, 'lighting', 5, 'NEGATIVE: Phase 1 service road dark between Infosys Circle and hostel shuttles.', 9, NOW() + INTERVAL '48 hours'),
  ('20000000-0000-0000-0000-000000000008', '66666666-6666-6666-6666-666666666666', 'Hinjewadi IT Park', 18.5898, 73.7411, 'transit', 4, 'NEGATIVE: No sheltered waiting bay for late-shift cab pickups near Phase 1 South Gate.', 5, NOW() + INTERVAL '48 hours'),
  ('20000000-0000-0000-0000-000000000009', '11111111-1111-1111-1111-111111111111', 'Shivajinagar / COEP', 18.5299, 73.8559, 'lighting', 1, 'POSITIVE: Newly replaced LED floodlights along Wellesley Rd & COEP Main Gate are super bright.', 7, NOW() + INTERVAL '48 hours'),
  ('20000000-0000-0000-0000-000000000010', '22222222-2222-2222-2222-222222222222', 'FC Road / Deccan', 18.5241, 73.8408, 'crowd', 1, 'POSITIVE: Lively student crowd & lit cafes outside Fergusson Main Gate until 11 PM.', 6, NOW() + INTERVAL '36 hours'),
  ('20000000-0000-0000-0000-000000000011', '88888888-8888-8888-8888-888888888888', 'Kothrud', 18.5092, 73.8101, 'footpath', 1, 'POSITIVE: Wide paved & illuminated Metro feeder walkway open along Karve Road.', 5, NOW() + INTERVAL '48 hours'),
  ('20000000-0000-0000-0000-000000000012', '88888888-8888-8888-8888-888888888888', 'Kothrud', 18.5029, 73.8065, 'harassment', 4, 'NEGATIVE: Loitering near isolated Paud Road canal shortcut after 9:30 PM — avoid solo walk.', 6, NOW() + INTERVAL '24 hours'),
  ('20000000-0000-0000-0000-000000000013', '55555555-5555-5555-5555-555555555555', 'Viman Nagar', 18.5671, 73.9129, 'crowd', 1, 'POSITIVE: Dutta Mandir Chowk has bustling evening footfall, bright stores, and security marshals.', 9, NOW() + INTERVAL '48 hours'),
  ('20000000-0000-0000-0000-000000000014', '66666666-6666-6666-6666-666666666666', 'Hinjewadi IT Park', 18.5920, 73.7399, 'transit', 2, 'POSITIVE: Guarded & floodlit women shuttle pickup bay operational at Phase 1 Main Gate.', 8, NOW() + INTERVAL '48 hours'),
  ('20000000-0000-0000-0000-000000000015', '11111111-1111-1111-1111-111111111111', 'Shivajinagar / COEP', 18.5330, 73.8535, 'footpath', 3, 'NEGATIVE: Waterlogged construction detour near Engineering College Chowk (resolved soon).', 2, NOW() - INTERVAL '3 hours'),
  ('20000000-0000-0000-0000-000000000016', '22222222-2222-2222-2222-222222222222', 'FC Road / Deccan', 18.5175, 73.8442, 'lighting', 3, 'EXPIRED: Temporary power outage near Garware Bridge (power restored).', 3, NOW() - INTERVAL '6 hours'),
  ('20000000-0000-0000-0000-000000000017', '11111111-1111-1111-1111-111111111111', 'Shivajinagar / COEP', 18.5318, 73.8532, 'transit', 1, 'POSITIVE: Lit PMPML & Metro feeder shuttle bay with uniformed marshals until 11:30 PM.', 8, NOW() + INTERVAL '48 hours'),
  ('20000000-0000-0000-0000-000000000018', '55555555-5555-5555-5555-555555555555', 'Viman Nagar', 18.5632, 73.9154, 'lighting', 4, 'NEGATIVE: Dark shortcut behind Phoenix back road near parking exit — use main Nagar Rd.', 6, NOW() + INTERVAL '36 hours'),
  ('20000000-0000-0000-0000-000000000019', '22222222-2222-2222-2222-222222222222', 'FC Road / Deccan', 18.5179, 73.8398, 'footpath', 3, 'NEGATIVE: Uneven tree-root footpath tiles near BMCC road corner; walk inside lane.', 4, NOW() + INTERVAL '24 hours'),
  ('20000000-0000-0000-0000-000000000020', '88888888-8888-8888-8888-888888888888', 'Kothrud', 18.5142, 73.8138, 'crowd', 1, 'POSITIVE: Active student eateries & bright streetlamps outside MIT-WPU main chowk.', 9, NOW() + INTERVAL '48 hours')
ON CONFLICT (id) DO NOTHING;

-- 16 Diverse Solidarity Social Hub Posts (positive wins + support + cautionary alerts, named & anonymous)
INSERT INTO posts (id, author_id, is_anonymous, category, corridor, content, upvotes, created_at) VALUES
  ('30000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', false, 'route_talk', 'Shivajinagar / COEP', 'Heads up: COEP Boat Club back lane lights are still out tonight. Main Wellesley Rd gate is bright and has guards.', 14, NOW() - INTERVAL '6 hours'),
  ('30000000-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', true, 'wellness', 'FC Road / Deccan', 'First month living away from home in a Pune PG and feeling overwhelmed balancing internship + late commutes. Grateful for this space.', 23, NOW() - INTERVAL '5 hours'),
  ('30000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', false, 'hostel_career', 'Kothrud', 'Anyone preparing for summer tech interviews near Karve Nagar/Kothrud? Looking for 2 study buddies at the library tomorrow!', 11, NOW() - INTERVAL '4 hours'),
  ('30000000-0000-0000-0000-000000000004', '33333333-3333-3333-3333-333333333333', false, 'daily_life', 'Kothrud', 'Just moved to Kothrud — which 24/7 medical shops stay reliably open past midnight near Paud Road?', 9, NOW() - INTERVAL '3 hours'),
  ('30000000-0000-0000-0000-000000000005', '66666666-6666-6666-6666-666666666666', false, 'route_talk', 'Hinjewadi IT Park', 'Shift ending at 9:15 PM at Phase 1? Starting a 3-person walking pod to the main shuttle bay so nobody waits alone.', 19, NOW() - INTERVAL '2 hours'),
  ('30000000-0000-0000-0000-000000000006', '11111111-1111-1111-1111-111111111111', true, 'wellness', 'Viman Nagar', 'Gentle reminder: if you ever feel uneasy on an evening walk, drop a Yellow Ping — two of us hopped on a call with someone yesterday and it helped so much.', 31, NOW() - INTERVAL '1 hour'),
  ('30000000-0000-0000-0000-000000000007', '55555555-5555-5555-5555-555555555555', false, 'daily_life', 'Viman Nagar', 'Positive update: Dutta Mandir Chowk streetlights and 24h chemist strip are super lively and well-patrolled tonight!', 27, NOW() - INTERVAL '50 minutes'),
  ('30000000-0000-0000-0000-000000000008', '88888888-8888-8888-8888-888888888888', false, 'wellness', 'Kothrud', 'Hosting a free peer-support chai & bystander confidence meetup at MIT-WPU lawn this Saturday 5 PM. All Tier-1 and Tier-2 members welcome!', 34, NOW() - INTERVAL '45 minutes'),
  ('30000000-0000-0000-0000-000000000009', '22222222-2222-2222-2222-222222222222', false, 'hostel_career', 'FC Road / Deccan', 'Shoutout to Savitri Girls Hostel warden didi who always waits by the gate until late-shift residents check in safely.', 42, NOW() - INTERVAL '40 minutes'),
  ('30000000-0000-0000-0000-000000000010', '77777777-7777-7777-7777-777777777777', true, 'route_talk', 'FC Road / Deccan', 'Caution: got followed briefly near FC Lane 4 around 9:20 PM yesterday. Crossed into Apollo 24x7 Pharmacy Safe Haven right away and felt safe.', 29, NOW() - INTERVAL '35 minutes'),
  ('30000000-0000-0000-0000-000000000011', '66666666-6666-6666-6666-666666666666', true, 'wellness', 'Hinjewadi IT Park', 'Honestly exhausted by 11 PM cab cancellations in Phase 1 — had to wait 25 mins in the dark today before two colleagues walked back with me.', 21, NOW() - INTERVAL '30 minutes'),
  ('30000000-0000-0000-0000-000000000012', '11111111-1111-1111-1111-111111111111', false, 'hostel_career', 'Shivajinagar / COEP', 'Finally landed my first software engineering internship! Thank you to the seniors here who reviewed my resume and walked back with me after evening lab hours.', 48, NOW() - INTERVAL '25 minutes'),
  ('30000000-0000-0000-0000-000000000013', '55555555-5555-5555-5555-555555555555', false, 'route_talk', 'Viman Nagar', 'Warning: auto stand behind the mall has zero lighting after 10 PM and drivers overcharge. Walk 2 mins to the lit main chowk instead.', 16, NOW() - INTERVAL '20 minutes'),
  ('30000000-0000-0000-0000-000000000014', '88888888-8888-8888-8888-888888888888', false, 'daily_life', 'Kothrud', 'Good news: the broken slab near Shivajinagar Metro feeder was repaired this morning after Civic Pulse escalation!', 36, NOW() - INTERVAL '15 minutes'),
  ('30000000-0000-0000-0000-000000000015', '33333333-3333-3333-3333-333333333333', false, 'daily_life', 'Kothrud', 'A bit nervous walking to the PG alone after 8 PM until I finish getting my 2nd Tier-2 peer vouch — grateful how welcoming this hub feels.', 15, NOW() - INTERVAL '10 minutes'),
  ('30000000-0000-0000-0000-000000000016', '22222222-2222-2222-2222-222222222222', false, 'hostel_career', 'FC Road / Deccan', 'Sharing a verified checklist of affordable women PGs near Deccan/JM Road with 24x7 biometric entry and lit street frontage.', 39, NOW() - INTERVAL '5 minutes')
ON CONFLICT (id) DO NOTHING;

-- 7 Active Micro-Commute Pods across Pune (4-wheeler, 2-wheeler, walking)
INSERT INTO commute_pods (id, creator_id, origin_label, destination_label, corridor, departure_time, pod_type, meeting_point, max_members, member_ids, status) VALUES
  ('40000000-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'COEP Main Gate', 'Shivajinagar Metro Station', 'Shivajinagar / COEP', '8:15 PM Today', 'walking', 'COEP Main Gate Security Booth (Under LED Mast)', 4, ARRAY['22222222-2222-2222-2222-222222222222'::UUID], 'open'),
  ('40000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'FC Road Goodluck Chowk', 'Deccan Bus Terminal', 'FC Road / Deccan', '8:45 PM Today', 'four_wheeler', 'Goodluck Chowk Lit Cafe Frontage (Shared Verified Cab)', 4, ARRAY['11111111-1111-1111-1111-111111111111'::UUID, '22222222-2222-2222-2222-222222222222'::UUID], 'open'),
  ('40000000-0000-0000-0000-000000000003', '66666666-6666-6666-6666-666666666666', 'Hinjewadi Phase 1 Gate 2', 'Wakad Bridge Shuttle Stop', 'Hinjewadi IT Park', '9:30 PM Today', 'two_wheeler', 'Phase 1 Gate 2 Guard Cabin (Pillion Helmet Available)', 2, ARRAY['66666666-6666-6666-6666-666666666666'::UUID], 'open'),
  ('40000000-0000-0000-0000-000000000004', '55555555-5555-5555-5555-555555555555', 'Symbiosis Main Gate', 'Viman Nagar Dutta Mandir Chowk', 'Viman Nagar', '8:30 PM Today', 'walking', 'Symbiosis Gate 1 Security Desk', 4, ARRAY['55555555-5555-5555-5555-555555555555'::UUID, '11111111-1111-1111-1111-111111111111'::UUID], 'open'),
  ('40000000-0000-0000-0000-000000000005', '88888888-8888-8888-8888-888888888888', 'MIT-WPU Gate 1', 'Vanaz Metro Station', 'Kothrud', '7:50 PM Today', 'four_wheeler', 'MIT-WPU Gate 1 Security Bay (Women Carpool)', 3, ARRAY['88888888-8888-8888-8888-888888888888'::UUID, '22222222-2222-2222-2222-222222222222'::UUID, '55555555-5555-5555-5555-555555555555'::UUID], 'open'),
  ('40000000-0000-0000-0000-000000000006', '11111111-1111-1111-1111-111111111111', 'Fergusson Main Gate', 'Savitri Girls Hostel', 'FC Road / Deccan', '9:15 PM Today', 'two_wheeler', 'FC Main Gate Guard Post (Scooty Tandem / Buddy Ride)', 2, ARRAY['11111111-1111-1111-1111-111111111111'::UUID], 'open'),
  ('40000000-0000-0000-0000-000000000007', '88888888-8888-8888-8888-888888888888', 'Karve Statue Bus Stop', 'Paud Road Hostel Lane', 'Kothrud', '8:40 PM Today', 'walking', 'Wellness Forever 24/7 Pharmacy Entrance', 4, ARRAY['88888888-8888-8888-8888-888888888888'::UUID], 'open')
ON CONFLICT (id) DO NOTHING;

-- Initial Live Pod Member Locations
INSERT INTO pod_locations (id, pod_id, user_id, lat, lng, status_note, is_live) VALUES
  ('60000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 18.5215, 73.8414, 'At Goodluck Chowk cafe frontage — cab booked (MH-12)', true),
  ('60000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', 18.5194, 73.8409, 'Walking 2 mins north from FC Lane 4 toward Goodluck Chowk', true),
  ('60000000-0000-0000-0000-000000000003', '40000000-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 18.5293, 73.8565, 'Waiting by COEP Main Gate security booth', true),
  ('60000000-0000-0000-0000-000000000004', '40000000-0000-0000-0000-000000000004', '55555555-5555-5555-5555-555555555555', 18.5664, 73.9082, 'At Symbiosis Gate 1 — bright streetlamps', true),
  ('60000000-0000-0000-0000-000000000005', '40000000-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 18.5671, 73.9110, 'En route from Viman Nagar library (3 mins away)', true)
ON CONFLICT (pod_id, user_id) DO NOTHING;

-- Q&A Replies on Hub Posts
INSERT INTO post_replies (id, post_id, author_id, is_anonymous, content, created_at) VALUES
  ('70000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000004', '88888888-8888-8888-8888-888888888888', false, 'Wellness Forever near Kothrud Stand stays open 24x7 and is tagged as a verified Safe Haven on the map! Noble Medical near MIT gate stays open till 12:30 AM too.', NOW() - INTERVAL '150 minutes'),
  ('70000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000004', '22222222-2222-2222-2222-222222222222', false, 'Confirming Wellness Forever — well-lit storefront and staff are super helpful if you need to wait inside for a cab.', NOW() - INTERVAL '126 minutes'),
  ('70000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000003', '88888888-8888-8888-8888-888888888888', false, 'Two students from MIT-WPU DSA circle are meeting at 4 PM at Karve Nagar Study Lounge — join us and we have an 8:40 PM walking pod back.', NOW() - INTERVAL '190 minutes'),
  ('70000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', false, 'Thanks Ananya! Just pinned the Boat Club dark stretch on Safety Map and switched to the 8:15 PM COEP Main Gate walking pod.', NOW() - INTERVAL '310 minutes'),
  ('70000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', false, 'Sending strength! My first month in Pune felt the exact same way — feel free to ping RAAHI-01 anytime for FC Road coffee or evening walk company.', NOW() - INTERVAL '258 minutes'),
  ('70000000-0000-0000-0000-000000000006', '30000000-0000-0000-0000-000000000010', '55555555-5555-5555-5555-555555555555', false, 'Smart move stepping into Apollo 24x7! Glad you are safe — let us know if you want a peer vouch for Tier-2 Pods access.', NOW() - INTERVAL '24 minutes')
ON CONFLICT (id) DO NOTHING;

-- 9 Anonymized Civic & Campus Pulse SLA Tickets (resolved wins + active in_progress/acknowledged/open)
INSERT INTO civic_tickets (id, corridor, title, category, report_count, severity, status, assigned_org, created_at, resolved_at) VALUES
  ('50000000-0000-0000-0000-000000000001', 'Hinjewadi IT Park', 'Install LED floodlights on Phase 1 service road', 'lighting', 9, 'critical', 'in_progress', 'MIDC & IT Park Facilities', NOW() - INTERVAL '48 hours', NULL),
  ('50000000-0000-0000-0000-000000000002', 'Shivajinagar / COEP', 'Restore 3 dead streetlights behind COEP Boat Club lane', 'lighting', 6, 'high', 'acknowledged', 'PMC Electrical Dept', NOW() - INTERVAL '30 hours', NULL),
  ('50000000-0000-0000-0000-000000000003', 'Kothrud', 'Illuminate 200m PG access lane near Karve Statue', 'lighting', 7, 'high', 'open', 'PMC Ward Office Kothrud', NOW() - INTERVAL '24 hours', NULL),
  ('50000000-0000-0000-0000-000000000004', 'FC Road / Deccan', 'Increase evening beat patrol near Lane 4 junction', 'harassment', 5, 'high', 'in_progress', 'Deccan Police Beat & Ward', NOW() - INTERVAL '20 hours', NULL),
  ('50000000-0000-0000-0000-000000000005', 'Shivajinagar / COEP', 'Repair broken footpath slab near Metro feeder gate', 'footpath', 4, 'medium', 'resolved', 'Pune Metro & PMC Roads', NOW() - INTERVAL '36 hours', NOW() - INTERVAL '18 hours'),
  ('50000000-0000-0000-0000-000000000006', 'Viman Nagar', 'Add overhead lighting at Viman Nagar back-gate auto stand', 'transit', 5, 'high', 'acknowledged', 'PMPML & Viman Nagar Traffic Cell', NOW() - INTERVAL '16 hours', NULL),
  ('50000000-0000-0000-0000-000000000007', 'Kothrud', 'Pave tactile walkway & LED poles along Karve Road Metro stretch', 'footpath', 8, 'medium', 'resolved', 'Pune Metro & PMC Ward Kothrud', NOW() - INTERVAL '40 hours', NOW() - INTERVAL '28 hours'),
  ('50000000-0000-0000-0000-000000000008', 'FC Road / Deccan', 'Install high-mast solar lights outside Fergusson Main Gate', 'lighting', 6, 'medium', 'resolved', 'PMC Electrical Dept (Deccan Ward)', NOW() - INTERVAL '26 hours', NOW() - INTERVAL '17 hours'),
  ('50000000-0000-0000-0000-000000000009', 'Hinjewadi IT Park', 'Construct sheltered lit cab waiting bay at Phase 1 South Gate', 'transit', 6, 'critical', 'open', 'Hinjewadi IT Park Mobility & PMPML', NOW() - INTERVAL '14 hours', NULL)
ON CONFLICT (id) DO NOTHING;
