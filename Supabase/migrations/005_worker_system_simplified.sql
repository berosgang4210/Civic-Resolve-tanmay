-- =============================================
-- SIMPLIFIED Worker System Migration
-- Run this in Supabase SQL Editor
-- =============================================

-- 1. Create workers table
CREATE TABLE IF NOT EXISTS public.workers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    phone TEXT,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create work_assignments table
CREATE TABLE IF NOT EXISTS public.work_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    issue_id UUID NOT NULL REFERENCES public.issues(id) ON DELETE CASCADE,
    worker_id UUID NOT NULL REFERENCES public.workers(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES public.users(id),
    status TEXT DEFAULT 'assigned' CHECK (status IN ('assigned', 'accepted', 'in-progress', 'completed', 'cancelled')),
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    accepted_at TIMESTAMPTZ,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    completion_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Add worker columns to issues table (if they don't exist)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='issues' AND column_name='assigned_worker_id') THEN
        ALTER TABLE public.issues ADD COLUMN assigned_worker_id UUID REFERENCES public.workers(id);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='issues' AND column_name='worker_accepted_at') THEN
        ALTER TABLE public.issues ADD COLUMN worker_accepted_at TIMESTAMPTZ;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='issues' AND column_name='worker_started_at') THEN
        ALTER TABLE public.issues ADD COLUMN worker_started_at TIMESTAMPTZ;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='issues' AND column_name='worker_completed_at') THEN
        ALTER TABLE public.issues ADD COLUMN worker_completed_at TIMESTAMPTZ;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='issues' AND column_name='worker_completion_notes') THEN
        ALTER TABLE public.issues ADD COLUMN worker_completion_notes TEXT;
    END IF;
END $$;

-- 4. Insert predefined workers
INSERT INTO public.workers (email, name, phone, status) VALUES
    ('worker1@gmail.com', 'Rajesh Kumar', '+91-9876543210', 'active'),
    ('worker2@gmail.com', 'Priya Sharma', '+91-9876543211', 'active'),
    ('worker3@gmail.com', 'Amit Patel', '+91-9876543212', 'active')
ON CONFLICT (email) DO NOTHING;

-- 5. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_work_assignments_worker_id ON public.work_assignments(worker_id);
CREATE INDEX IF NOT EXISTS idx_work_assignments_issue_id ON public.work_assignments(issue_id);
CREATE INDEX IF NOT EXISTS idx_work_assignments_status ON public.work_assignments(status);
CREATE INDEX IF NOT EXISTS idx_issues_assigned_worker_id ON public.issues(assigned_worker_id);

-- 6. Enable Row Level Security (RLS)
ALTER TABLE public.workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_assignments ENABLE ROW LEVEL SECURITY;

-- 7. Create RLS policies (allow all for now - you can restrict later)
DROP POLICY IF EXISTS "Allow public read access to workers" ON public.workers;
CREATE POLICY "Allow public read access to workers"
    ON public.workers FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Allow public read access to work_assignments" ON public.work_assignments;
CREATE POLICY "Allow public read access to work_assignments"
    ON public.work_assignments FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Allow public insert to work_assignments" ON public.work_assignments;
CREATE POLICY "Allow public insert to work_assignments"
    ON public.work_assignments FOR INSERT
    WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public update to work_assignments" ON public.work_assignments;
CREATE POLICY "Allow public update to work_assignments"
    ON public.work_assignments FOR UPDATE
    USING (true);

-- Done! Check the output below for any errors.
SELECT 'Migration completed successfully!' AS result;
