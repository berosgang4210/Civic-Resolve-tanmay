-- Migration: 006_enable_realtime.sql
-- Description: Enable Supabase real-time subscriptions for live data updates

-- Enable real-time for issues table (so dashboard and admin panel get live updates)
ALTER PUBLICATION supabase_realtime ADD TABLE issues;

-- Enable real-time for audit_log table (so admin panel gets live audit log updates)  
ALTER PUBLICATION supabase_realtime ADD TABLE audit_log;

-- Enable real-time for work_assignments table (so worker panel gets live task updates)
ALTER PUBLICATION supabase_realtime ADD TABLE work_assignments;

-- Note: If you get "relation already exists in publication" error, that table is already enabled.
-- Run this instead to avoid the error:
-- DO $$ BEGIN
--   ALTER PUBLICATION supabase_realtime ADD TABLE issues;
-- EXCEPTION WHEN duplicate_object THEN NULL;
-- END $$;
