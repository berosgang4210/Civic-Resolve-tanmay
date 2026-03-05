-- Migration 007: Issue Storage Bucket Policies + images column
-- Bucket "issue" was created manually in Supabase Dashboard
-- (Public bucket, 5 MB limit, image/jpeg,image/jpg,image/png,image/gif,image/webp)

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. Add images column to issues table (stores array of public URLs)
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE issues
  ADD COLUMN IF NOT EXISTS images TEXT[] DEFAULT '{}';

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. RLS Policies for the "issue" storage bucket
--    Files are stored under: issue/<user_id>/<timestamp>-<filename>
-- ─────────────────────────────────────────────────────────────────────────────

-- Allow anyone to read/view images (bucket is public)
CREATE POLICY "issue_bucket_public_read"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'issue');

-- Allow authenticated users to upload images to their own folder only
-- Path structure: issue/<userId>/<filename>
CREATE POLICY "issue_bucket_authenticated_upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'issue'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to update (replace) their own uploads
CREATE POLICY "issue_bucket_owner_update"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'issue'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to delete their own uploads
CREATE POLICY "issue_bucket_owner_delete"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'issue'
  AND auth.uid()::text = (storage.foldername(name))[1]
);
