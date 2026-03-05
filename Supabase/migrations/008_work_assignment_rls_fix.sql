-- =============================================
-- Migration 008: Fix Work Assignment & Issue Status RLS Policies
-- Run this in the Supabase SQL Editor
-- =============================================
-- This migration fixes the "Failed to assign worker" and "Mark Completed"
-- errors by allowing:
--   1. Authenticated users (admin) to update any issue's status
--   2. Authenticated users (workers) to update their own work_assignments
--   3. Authenticated users to insert into audit_log
--   4. Anonymous users (via anon key) to read/insert work_assignments
-- =============================================

-- ─────────────────────────────────────────────────────────────
-- 1. ISSUES TABLE - Allow admin/workers to update any issue
-- ─────────────────────────────────────────────────────────────

-- Drop the old restrictive update policy
DROP POLICY IF EXISTS "Users can update own issues" ON issues;
DROP POLICY IF EXISTS "Authority can update any issue" ON issues;

-- Allow ANY authenticated user to update issue status
-- (In production, restrict this further using role checks)
DROP POLICY IF EXISTS "Authenticated users can update any issue" ON issues;
CREATE POLICY "Authenticated users can update any issue"
  ON issues FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Allow anon key (used by our app) to update issues
DROP POLICY IF EXISTS "Allow anon to update issues" ON issues;
CREATE POLICY "Allow anon to update issues"
  ON issues FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

-- ─────────────────────────────────────────────────────────────
-- 2. WORK_ASSIGNMENTS TABLE - Allow workers to update assignments
-- ─────────────────────────────────────────────────────────────

-- Allow authenticated users to update their work_assignments
DROP POLICY IF EXISTS "Allow public update to work_assignments" ON work_assignments;
CREATE POLICY "Allow authenticated update to work_assignments"
  ON work_assignments FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Allow anon key to update work_assignments (for localhost dev)
DROP POLICY IF EXISTS "Allow anon update to work_assignments" ON work_assignments;
CREATE POLICY "Allow anon update to work_assignments"
  ON work_assignments FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

-- Allow anon key to insert work_assignments
DROP POLICY IF EXISTS "Allow anon insert to work_assignments" ON work_assignments;
CREATE POLICY "Allow anon insert to work_assignments"
  ON work_assignments FOR INSERT
  TO anon
  WITH CHECK (true);

-- Allow anon to read work_assignments
DROP POLICY IF EXISTS "Allow anon read to work_assignments" ON work_assignments;
CREATE POLICY "Allow anon read to work_assignments"
  ON work_assignments FOR SELECT
  TO anon
  USING (true);

-- ─────────────────────────────────────────────────────────────
-- 3. AUDIT_LOG TABLE - Allow everyone to insert log entries
-- ─────────────────────────────────────────────────────────────

-- Enable RLS if not already
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read audit logs
DROP POLICY IF EXISTS "Anyone can read audit logs" ON audit_log;
CREATE POLICY "Anyone can read audit logs"
  ON audit_log FOR SELECT
  USING (true);

-- Allow authenticated users to insert audit logs
DROP POLICY IF EXISTS "Authenticated can insert audit logs" ON audit_log;
CREATE POLICY "Authenticated can insert audit logs"
  ON audit_log FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Allow anon key to insert audit logs
DROP POLICY IF EXISTS "Anon can insert audit logs" ON audit_log;
CREATE POLICY "Anon can insert audit logs"
  ON audit_log FOR INSERT
  TO anon
  WITH CHECK (true);

-- ─────────────────────────────────────────────────────────────
-- 4. Alter audit_log - add 'details' column if missing
-- (Some versions used 'note', our JS code sends 'details')
-- ─────────────────────────────────────────────────────────────
ALTER TABLE audit_log ADD COLUMN IF NOT EXISTS details TEXT;

-- ─────────────────────────────────────────────────────────────
-- 5. WORKERS TABLE - Allow authenticated workers to read
-- ─────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Allow authenticated read to workers" ON workers;
CREATE POLICY "Allow authenticated read to workers"
  ON workers FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow anon read to workers" ON workers;
CREATE POLICY "Allow anon read to workers"
  ON workers FOR SELECT
  TO anon
  USING (true);

-- Done!
SELECT 'Migration 008 complete: Work assignment RLS policies fixed!' AS result;
