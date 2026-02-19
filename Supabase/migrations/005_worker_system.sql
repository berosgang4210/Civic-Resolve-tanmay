-- Worker System Migration for Civic-Resolve
-- Adds worker authentication, work assignments, and extended issue tracking
-- UPDATED: Uses UUID types to match existing schema

-- =====================================================
-- 1. Workers Table (Predefined worker accounts)
-- =====================================================
CREATE TABLE IF NOT EXISTS workers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  phone TEXT,
  role VARCHAR(50) DEFAULT 'worker',
  status VARCHAR(50) DEFAULT 'active', -- active, inactive, on_leave
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Insert predefined worker accounts with explicit UUIDs
INSERT INTO workers (id, email, name, role) VALUES
  ('00000000-0000-0000-0000-000000000001'::uuid, 'worker1@gmail.com', 'Worker One', 'worker'),
  ('00000000-0000-0000-0000-000000000002'::uuid, 'worker2@gmail.com', 'Worker Two', 'worker'),
  ('00000000-0000-0000-0000-000000000003'::uuid, 'worker3@gmail.com', 'Worker Three', 'worker')
ON CONFLICT (email) DO NOTHING;

-- =====================================================
-- 2. Work Assignments Table
-- =====================================================
CREATE TABLE IF NOT EXISTS work_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID NOT NULL,
  worker_id UUID NOT NULL,
  assigned_by UUID, -- admin user id (nullable for now)
  assigned_at TIMESTAMP DEFAULT NOW() NOT NULL,
  accepted_at TIMESTAMP,
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  completion_notes TEXT,
  status VARCHAR(50) DEFAULT 'assigned' NOT NULL, -- assigned, accepted, in-progress, completed, cancelled
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL,
  CONSTRAINT fk_worker FOREIGN KEY (worker_id) REFERENCES workers(id) ON DELETE CASCADE,
  CONSTRAINT fk_assignment_issue FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE
);

-- =====================================================
-- 3. Extend Issues Table with Worker Fields
-- =====================================================
ALTER TABLE issues ADD COLUMN IF NOT EXISTS assigned_worker_id UUID;
ALTER TABLE issues ADD COLUMN IF NOT EXISTS worker_accepted_at TIMESTAMP;
ALTER TABLE issues ADD COLUMN IF NOT EXISTS worker_started_at TIMESTAMP;
ALTER TABLE issues ADD COLUMN IF NOT EXISTS worker_completed_at TIMESTAMP;
ALTER TABLE issues ADD COLUMN IF NOT EXISTS worker_completion_notes TEXT;

-- Add foreign key constraint
ALTER TABLE issues 
  DROP CONSTRAINT IF EXISTS fk_assigned_worker;
ALTER TABLE issues 
  ADD CONSTRAINT fk_assigned_worker 
  FOREIGN KEY (assigned_worker_id) 
  REFERENCES workers(id) 
  ON DELETE SET NULL;

-- =====================================================
-- 4. Create Indexes for Performance
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_workers_email ON workers(email);
CREATE INDEX IF NOT EXISTS idx_workers_status ON workers(status);
CREATE INDEX IF NOT EXISTS idx_work_assignments_issue_id ON work_assignments(issue_id);
CREATE INDEX IF NOT EXISTS idx_work_assignments_worker_id ON work_assignments(worker_id);
CREATE INDEX IF NOT EXISTS idx_work_assignments_status ON work_assignments(status);
CREATE INDEX IF NOT EXISTS idx_issues_assigned_worker_id ON issues(assigned_worker_id);

-- =====================================================
-- 5. Update Trigger for Workers Table
-- =====================================================
CREATE OR REPLACE FUNCTION update_workers_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_workers_updated_at ON workers;
CREATE TRIGGER trigger_update_workers_updated_at
  BEFORE UPDATE ON workers
  FOR EACH ROW
  EXECUTE FUNCTION update_workers_updated_at();

-- =====================================================
-- 6. Update Trigger for Work Assignments Table
-- =====================================================
CREATE OR REPLACE FUNCTION update_work_assignments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_work_assignments_updated_at ON work_assignments;
CREATE TRIGGER trigger_update_work_assignments_updated_at
  BEFORE UPDATE ON work_assignments
  FOR EACH ROW
  EXECUTE FUNCTION update_work_assignments_updated_at();

-- =====================================================
-- 7. Function to Sync Issue Status with Worker Assignment
-- =====================================================
CREATE OR REPLACE FUNCTION sync_issue_worker_status()
RETURNS TRIGGER AS $$
BEGIN
  -- Update issue worker-related timestamps based on work_assignments changes
  IF NEW.status = 'accepted' AND (OLD.status IS NULL OR OLD.status != 'accepted') THEN
    UPDATE issues 
    SET worker_accepted_at = NEW.accepted_at 
    WHERE id = NEW.issue_id;
  END IF;
  
  IF NEW.status = 'in-progress' AND (OLD.status IS NULL OR OLD.status != 'in-progress') THEN
    UPDATE issues 
    SET worker_started_at = NEW.started_at,
        status = 'in-progress'
    WHERE id = NEW.issue_id;
  END IF;
  
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    UPDATE issues 
    SET worker_completed_at = NEW.completed_at,
        worker_completion_notes = NEW.completion_notes,
        status = 'completed'
    WHERE id = NEW.issue_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_sync_issue_worker_status ON work_assignments;
CREATE TRIGGER trigger_sync_issue_worker_status
  AFTER UPDATE ON work_assignments
  FOR EACH ROW
  EXECUTE FUNCTION sync_issue_worker_status();

-- =====================================================
-- 8. Enable Realtime for Workers and Work Assignments
-- =====================================================
-- Note: These will need to be run in Supabase dashboard or via CLI
-- ALTER PUBLICATION supabase_realtime ADD TABLE workers;
-- ALTER PUBLICATION supabase_realtime ADD TABLE work_assignments;

-- =====================================================
-- COMMENTS
-- =====================================================
COMMENT ON TABLE workers IS 'Stores predefined worker accounts for issue resolution';
COMMENT ON TABLE work_assignments IS 'Tracks assignment of issues to workers with status progression';
COMMENT ON COLUMN issues.assigned_worker_id IS 'Reference to worker assigned to this issue';
COMMENT ON COLUMN issues.worker_accepted_at IS 'Timestamp when worker accepted the assignment';
COMMENT ON COLUMN issues.worker_started_at IS 'Timestamp when worker started working on the issue';
COMMENT ON COLUMN issues.worker_completed_at IS 'Timestamp when worker completed the work';
COMMENT ON COLUMN issues.worker_completion_notes IS 'Worker notes about task completion';
