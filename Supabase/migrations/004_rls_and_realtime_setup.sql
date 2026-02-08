-- Row Level Security (RLS) and Real-time Setup Migration
-- This migration sets up RLS policies and enables real-time subscriptions

-- ============================================
-- 1. Drop foreign key constraints first
-- ============================================
-- Drop foreign key constraints that might exist
ALTER TABLE timeline DROP CONSTRAINT IF EXISTS fk_issue;

-- Update issues table: Change reported_by from VARCHAR to UUID
-- Note: For fresh databases, this will work. For existing data, ensure all reported_by values are valid UUIDs
DO $$
BEGIN
  -- Check if reported_by is already UUID type
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'issues' 
    AND column_name = 'reported_by' 
    AND data_type = 'uuid'
  ) THEN
    RAISE NOTICE 'reported_by is already UUID type';
  ELSE
    -- For fresh databases with no data, we can safely convert
    -- For databases with existing data, you may need to clean up first
    IF (SELECT COUNT(*) FROM issues) = 0 THEN
      -- No data, safe to convert
      ALTER TABLE issues 
      ALTER COLUMN reported_by TYPE UUID USING NULL;
      ALTER TABLE issues 
      ALTER COLUMN reported_by SET NOT NULL;
      RAISE NOTICE 'Converted reported_by to UUID type (empty table)';
    ELSE
      -- Has data - try to convert, will fail if data is invalid
      -- You may need to manually fix data first
      ALTER TABLE issues 
      ALTER COLUMN reported_by TYPE UUID USING reported_by::uuid;
      RAISE NOTICE 'Converted reported_by to UUID type (with existing data)';
    END IF;
  END IF;
END $$;

-- Update acknowledged_by, assigned_to to UUID as well
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'issues' 
    AND column_name = 'acknowledged_by' 
    AND data_type = 'uuid'
  ) THEN
    RAISE NOTICE 'acknowledged_by is already UUID type';
  ELSE
    ALTER TABLE issues 
    ALTER COLUMN acknowledged_by TYPE UUID USING NULLIF(acknowledged_by, '')::uuid;
    RAISE NOTICE 'Converted acknowledged_by to UUID type';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'issues' 
    AND column_name = 'assigned_to' 
    AND data_type = 'uuid'
  ) THEN
    RAISE NOTICE 'assigned_to is already UUID type';
  ELSE
    ALTER TABLE issues 
    ALTER COLUMN assigned_to TYPE UUID USING NULLIF(assigned_to, '')::uuid;
    RAISE NOTICE 'Converted assigned_to to UUID type';
  END IF;
END $$;

-- ============================================
-- 2. Update issues table id to UUID FIRST (before foreign keys)
-- ============================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'issues' 
    AND column_name = 'id' 
    AND data_type = 'uuid'
  ) THEN
    RAISE NOTICE 'issues.id is already UUID type';
  ELSE
    -- Check if table has data
    IF (SELECT COUNT(*) FROM issues) = 0 THEN
      -- No data, safe to convert
      ALTER TABLE issues 
      ALTER COLUMN id DROP DEFAULT;
      ALTER TABLE issues 
      ALTER COLUMN id TYPE UUID USING gen_random_uuid();
      ALTER TABLE issues 
      ALTER COLUMN id SET DEFAULT gen_random_uuid();
      RAISE NOTICE 'Converted issues.id to UUID type (empty table)';
    ELSE
      -- Has data - try to convert existing VARCHAR IDs to UUID
      -- This will work if the VARCHAR values are valid UUIDs
      ALTER TABLE issues 
      ALTER COLUMN id DROP DEFAULT;
      ALTER TABLE issues 
      ALTER COLUMN id TYPE UUID USING id::uuid;
      ALTER TABLE issues 
      ALTER COLUMN id SET DEFAULT gen_random_uuid();
      RAISE NOTICE 'Converted issues.id to UUID type (with existing data)';
    END IF;
  END IF;
END $$;

-- ============================================
-- 3. Update timeline table to use UUID for created_by and issue_id
-- ============================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'timeline' 
    AND column_name = 'created_by' 
    AND data_type = 'uuid'
  ) THEN
    RAISE NOTICE 'timeline.created_by is already UUID type';
  ELSE
    ALTER TABLE timeline 
    ALTER COLUMN created_by TYPE UUID USING NULLIF(created_by, '')::uuid;
    RAISE NOTICE 'Converted timeline.created_by to UUID type';
  END IF;
END $$;

-- Update issue_id in timeline to match issues.id type (now that issues.id is UUID)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'timeline' 
    AND column_name = 'issue_id' 
    AND data_type = 'uuid'
  ) THEN
    RAISE NOTICE 'timeline.issue_id is already UUID type';
  ELSE
    -- If timeline has data, we need to handle it carefully
    IF (SELECT COUNT(*) FROM timeline) = 0 THEN
      -- No data, safe to convert
      ALTER TABLE timeline 
      ALTER COLUMN issue_id TYPE UUID USING NULL;
      ALTER TABLE timeline 
      ALTER COLUMN issue_id SET NOT NULL;
      RAISE NOTICE 'Converted timeline.issue_id to UUID type (empty table)';
    ELSE
      -- Has data - try to convert existing VARCHAR IDs to UUID
      -- This will work if the VARCHAR values are valid UUIDs that match issues.id
      ALTER TABLE timeline 
      ALTER COLUMN issue_id TYPE UUID USING issue_id::uuid;
      RAISE NOTICE 'Converted timeline.issue_id to UUID type (with existing data)';
    END IF;
  END IF;
END $$;

-- Recreate foreign key constraint (now that both columns are UUID)
ALTER TABLE timeline 
ADD CONSTRAINT fk_issue 
FOREIGN KEY (issue_id) 
REFERENCES issues(id) 
ON DELETE CASCADE;

-- ============================================
-- 4. Enable Row Level Security (RLS)
-- ============================================

-- Enable RLS on issues table
ALTER TABLE issues ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can read issues (public access)
DROP POLICY IF EXISTS "Anyone can read issues" ON issues;
CREATE POLICY "Anyone can read issues" ON issues
  FOR SELECT
  USING (true);

-- Policy: Authenticated users can create issues
DROP POLICY IF EXISTS "Authenticated users can create issues" ON issues;
CREATE POLICY "Authenticated users can create issues" ON issues
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = reported_by);

-- Policy: Users can update their own issues
DROP POLICY IF EXISTS "Users can update own issues" ON issues;
CREATE POLICY "Users can update own issues" ON issues
  FOR UPDATE
  USING (auth.uid() = reported_by)
  WITH CHECK (auth.uid() = reported_by);

-- Policy: Authority users can update any issue
DROP POLICY IF EXISTS "Authority can update any issue" ON issues;
CREATE POLICY "Authority can update any issue" ON issues
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'authority'
    )
  );

-- Policy: Authority users can delete issues
DROP POLICY IF EXISTS "Authority can delete issues" ON issues;
CREATE POLICY "Authority can delete issues" ON issues
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'authority'
    )
  );

-- Enable RLS on timeline table
ALTER TABLE timeline ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can read timeline entries
DROP POLICY IF EXISTS "Anyone can read timeline" ON timeline;
CREATE POLICY "Anyone can read timeline" ON timeline
  FOR SELECT
  USING (true);

-- Policy: Authenticated users can create timeline entries
DROP POLICY IF EXISTS "Authenticated users can create timeline" ON timeline;
CREATE POLICY "Authenticated users can create timeline" ON timeline
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- Enable RLS on users table
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Policy: Users can read their own profile
DROP POLICY IF EXISTS "Users can read own profile" ON users;
CREATE POLICY "Users can read own profile" ON users
  FOR SELECT
  USING (auth.uid() = id);

-- Policy: Users can read all profiles (for public display)
DROP POLICY IF EXISTS "Anyone can read user profiles" ON users;
CREATE POLICY "Anyone can read user profiles" ON users
  FOR SELECT
  USING (true);

-- Policy: Users can update their own profile
DROP POLICY IF EXISTS "Users can update own profile" ON users;
CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ============================================
-- 5. Enable Real-time Subscriptions
-- ============================================
-- Enable real-time for issues table
-- Note: This requires the Realtime extension to be enabled in Supabase
-- Go to Database → Replication in Supabase dashboard and enable it for the issues table

-- Grant necessary permissions for real-time
ALTER PUBLICATION supabase_realtime ADD TABLE issues;

-- ============================================
-- 6. Additional Grants for Service Role
-- ============================================
-- Ensure service role can bypass RLS when needed (for server-side operations)
-- This is already handled by using service_role key on the server

-- Grant execute on functions
GRANT EXECUTE ON FUNCTION update_updated_at_column() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION handle_new_user() TO service_role;
GRANT EXECUTE ON FUNCTION handle_user_update() TO service_role;
GRANT EXECUTE ON FUNCTION handle_user_delete() TO service_role;

-- ============================================
-- 7. Create Indexes for Better Performance
-- ============================================
CREATE INDEX IF NOT EXISTS idx_issues_reported_by_uuid ON issues(reported_by);
CREATE INDEX IF NOT EXISTS idx_issues_location_gin ON issues USING GIN(location);
CREATE INDEX IF NOT EXISTS idx_timeline_issue_id_uuid ON timeline(issue_id);
CREATE INDEX IF NOT EXISTS idx_timeline_created_by_uuid ON timeline(created_by);

-- ============================================
-- 8. Ensure location JSONB has proper structure
-- ============================================
-- Add a check constraint to ensure location has required fields
ALTER TABLE issues 
DROP CONSTRAINT IF EXISTS check_location_structure;
ALTER TABLE issues 
ADD CONSTRAINT check_location_structure 
CHECK (
  location IS NOT NULL 
  AND location ? 'lat' 
  AND location ? 'lng'
  AND (location->>'lat')::numeric IS NOT NULL
  AND (location->>'lng')::numeric IS NOT NULL
);

