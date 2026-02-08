# Quick Setup Guide for Issue Reporting

If you're getting "Failed to submit issue" errors, follow these steps:

## Step 1: Run All Migrations

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Run migrations in this exact order:

   a. Copy and paste `migrations/001_initial_schema.sql` → Click **Run**
   
   b. Copy and paste `migrations/002_add_updated_at_trigger.sql` → Click **Run**
   
   c. Copy and paste `migrations/003_supabase_auth_integration.sql` → Click **Run**
   
   d. Copy and paste `migrations/004_rls_and_realtime_setup.sql` → Click **Run** ⚠️ **REQUIRED**

## Step 2: Enable Real-time

1. Go to **Database** → **Replication** in Supabase dashboard
2. Find `issues` table
3. Toggle the switch to **enable replication**

## Step 3: Verify Setup

1. Check that `issues` table has `reported_by` column as **UUID** type (not VARCHAR)
   - Go to **Table Editor** → **issues** → Check column types
   
2. Check that RLS policies exist:
   - Go to **Authentication** → **Policies**
   - You should see policies for `issues` table:
     - "Anyone can read issues"
     - "Authenticated users can create issues"
     - "Users can update own issues"

## Step 4: Test

1. Sign in to your application
2. Try reporting an issue
3. Check Supabase **Table Editor** → **issues** to see if the issue was created

## Troubleshooting

### Error: "Failed to submit issue"

**Most likely causes:**
1. Migration 004 not run → Run it now
2. `reported_by` is still VARCHAR → Check column type, re-run migration 004
3. Real-time not enabled → Enable it in Database → Replication
4. RLS policies missing → Check Authentication → Policies

### Migration 004 fails with type conversion error

**Error: "foreign key constraint cannot be implemented - incompatible types"**

This means `issues.id` is still VARCHAR but `timeline.issue_id` is UUID (or vice versa).

**Solution:**
1. If you have NO data (fresh database):
   - Delete all rows from `timeline` table: `DELETE FROM timeline;`
   - Delete all rows from `issues` table: `DELETE FROM issues;`
   - Re-run migration 004

2. If you have existing data:
   - The migration should handle this, but if it fails:
   - Check current types: Go to **Table Editor** → Check column types
   - If `issues.id` is VARCHAR, manually convert it first:
     ```sql
     ALTER TABLE issues ALTER COLUMN id TYPE UUID USING id::uuid;
     ```
   - Then re-run migration 004

### Still not working?

1. Check browser console for detailed error messages
2. Check Supabase logs: **Logs** → **Postgres Logs**
3. Verify your server is using the service_role key (it bypasses RLS)
4. Check that the location JSONB has `lat` and `lng` fields

## Important Notes

- The server API uses `service_role` key which **bypasses RLS**, so RLS shouldn't block server-side inserts
- If RLS is blocking, it means the client is trying to insert directly (which shouldn't happen)
- Always use the `/api/issues` endpoint, not direct Supabase client inserts from the frontend

