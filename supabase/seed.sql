-- =========================================================
-- TripSplit - Sample Demo Seed Data (Goa Beach Vacation)
-- =========================================================

-- Note: In real Supabase, user IDs come from auth.users.
-- This seed file can be run or used for reference.

-- Sample Group
INSERT INTO public.groups (id, name, cover_emoji, base_currency, invite_code, start_date, end_date)
VALUES (
  '11111111-1111-1111-1111-111111111111',
  'Goa Beach Sunset Trip 🏝️',
  '🌊',
  'INR',
  'GOABACH',
  '2026-10-15',
  '2026-10-20'
) ON CONFLICT DO NOTHING;

-- Sample expenses, settlements, activity entries can be inserted standardly.
