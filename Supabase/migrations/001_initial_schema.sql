-- Initial Schema Migration for Civic-Resolve
-- Users Table
-- Note: This uses VARCHAR for id initially. Migration 003 will convert to UUID for Supabase Auth integration
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(255) PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  username TEXT,
  name TEXT,
  role VARCHAR(50) DEFAULT 'citizen',
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Issues Table
CREATE TABLE IF NOT EXISTS issues (
  id VARCHAR(255) PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(50) NOT NULL,
  status VARCHAR(50) DEFAULT 'submitted' NOT NULL,
  priority VARCHAR(50) DEFAULT 'medium' NOT NULL,
  area VARCHAR(100),
  location JSONB NOT NULL,
  reported_by VARCHAR(255) NOT NULL,
  reported_date TIMESTAMP DEFAULT NOW() NOT NULL,
  acknowledged_by VARCHAR(255),
  acknowledged_date TIMESTAMP,
  assigned_to VARCHAR(255),
  assigned_date TIMESTAMP,
  resolved_date TIMESTAMP,
  subscribers INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Timeline Table
CREATE TABLE IF NOT EXISTS timeline (
  id VARCHAR(255) PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id VARCHAR(255) NOT NULL,
  status VARCHAR(50) NOT NULL,
  note TEXT,
  created_by VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  CONSTRAINT fk_issue FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE
);

-- Audit Log Table
CREATE TABLE IF NOT EXISTS audit_log (
  id VARCHAR(255) PRIMARY KEY DEFAULT gen_random_uuid(),
  action VARCHAR(100) NOT NULL,
  issue_id VARCHAR(255),
  user_id VARCHAR(255) NOT NULL,
  note TEXT,
  metadata TEXT,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_issues_status ON issues(status);
CREATE INDEX IF NOT EXISTS idx_issues_category ON issues(category);
CREATE INDEX IF NOT EXISTS idx_issues_reported_by ON issues(reported_by);
CREATE INDEX IF NOT EXISTS idx_timeline_issue_id ON timeline(issue_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_issue_id ON audit_log(issue_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_user_id ON audit_log(user_id);
