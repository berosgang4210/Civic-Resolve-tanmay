# Supabase Setup Guide

This folder contains all Supabase-related migration files and setup instructions.

## Migration Files

- `migrations/001_initial_schema.sql` - Creates all initial tables (users, issues, timeline, audit_log)
- `migrations/002_add_updated_at_trigger.sql` - Adds automatic timestamp updates
- `migrations/003_supabase_auth_integration.sql` - Links Supabase Auth with users table
- `migrations/004_rls_and_realtime_setup.sql` - Sets up Row Level Security and enables real-time subscriptions

## Setup Instructions

### 1. Create a Supabase Project

1. Go to [https://app.supabase.com](https://app.supabase.com)
2. Create a new project
3. Wait for the project to be provisioned (takes a few minutes)

### 2. Run Migrations

You can run the migrations in two ways:

#### Option A: Using Supabase Dashboard (Recommended)

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Copy and paste the contents of `001_initial_schema.sql`
4. Click **Run**
5. Repeat for `002_add_updated_at_trigger.sql`
6. Repeat for `003_supabase_auth_integration.sql`
7. Repeat for `004_rls_and_realtime_setup.sql` (IMPORTANT: Required for issue reporting to work)

#### Option B: Using Supabase CLI

```bash
# Install Supabase CLI
npm install -g supabase

# Login to Supabase
supabase login

# Link your project
supabase link --project-ref your-project-ref

# Run migrations
supabase db push
```

### 3. Get Your Credentials

1. Go to **Settings** → **API** in your Supabase dashboard
2. Copy the following:
   - **Project URL** (e.g., `https://xxxxx.supabase.co`)
   - **anon/public key** (safe to expose in client-side code)
   - **service_role key** (NEVER expose - server only)

### 4. Configure Environment Variables

#### For Local Development

Create a `.env` file in the project root (not committed to git):

```env
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
```

#### For Vercel Deployment

1. Go to your Vercel project settings
2. Navigate to **Environment Variables**
3. Add the following variables:
   - `SUPABASE_URL` = Your Supabase project URL
   - `SUPABASE_ANON_KEY` = Your Supabase anon key
   - `SUPABASE_SERVICE_ROLE_KEY` = Your Supabase service role key

### 5. Enable Authentication

1. Go to **Authentication** → **Providers** in Supabase dashboard
2. Enable **Email** provider (enabled by default)
3. Configure email templates if needed

### 6. Enable Real-time Subscriptions (Required for Live Updates)

1. Go to **Database** → **Replication** in your Supabase dashboard
2. Find the `issues` table in the list
3. Toggle the switch to **enable replication** for the `issues` table
4. This allows real-time updates when new issues are created

**Note:** Migration `004_rls_and_realtime_setup.sql` includes the SQL to enable real-time, but you must also enable it in the dashboard.

### 7. Row Level Security (RLS) - Already Configured

RLS policies are automatically set up by migration `004_rls_and_realtime_setup.sql`. The policies allow:
- Anyone to read issues (public access)
- Authenticated users to create issues
- Users to update their own issues
- Authority users to update/delete any issue

If you need to customize RLS policies, you can modify them in the Supabase dashboard under **Authentication** → **Policies**.

## Database Schema

### Tables

1. **users** - User accounts and profiles
2. **issues** - Reported civic issues/complaints
3. **timeline** - Status updates and timeline entries for issues
4. **audit_log** - Audit trail of all actions

See the migration files for detailed schema definitions.

## Testing

After setup, test the connection:

1. Start your development server: `npm run dev`
2. Try to sign up a new user
3. Check your Supabase dashboard → **Authentication** → **Users** to see if the user was created
4. Check **Table Editor** → **users** to see if the user profile was created

## Troubleshooting

### "Supabase not configured" error

- Check that environment variables are set correctly
- Verify the Supabase URL and keys are correct
- Restart your development server after changing environment variables

### Migration errors

- Make sure you're running migrations in order (001 → 002 → 003 → 004)
- Check that your Supabase project is fully provisioned
- Verify you have the correct database permissions
- If migration 004 fails with type conversion errors, you may have existing data. Consider:
  - Backing up your data first
  - Running on a fresh database, or
  - Manually converting existing VARCHAR IDs to UUIDs before running the migration

### "Failed to submit issue" error

- **Most Common Cause:** Migration 004 has not been run
- Run migration `004_rls_and_realtime_setup.sql` in Supabase SQL Editor
- Verify RLS policies are created (check Authentication → Policies in Supabase dashboard)
- Check that the `reported_by` column in issues table is UUID type (not VARCHAR)
- Ensure real-time is enabled for issues table (Database → Replication)

### Authentication not working

- Check that Email provider is enabled in Supabase dashboard
- Verify the Supabase client is loading correctly (check browser console)
- Ensure the config endpoint `/api/config/supabase` is accessible
