-- Migration: 004_admin_user_setup.sql
-- Description: Set 'authority' role for the specific admin email and unrelated restrictions.

-- 1. Update the specific user to be 'authority' if they exist
UPDATE public.users
SET role = 'authority'
WHERE email = 'tanmay365210mogabeera@gmail.com';

-- 2. Ensure all other users are 'citizen'
UPDATE public.users
SET role = 'citizen'
WHERE email != 'tanmay365210mogabeera@gmail.com';

-- 3. (Optional) Create a trigger to enforce this rule on insert/update?
--    For now, relying on the application logic and this one-time migration is safer 
--    than complex triggers that might break standard auth flows if requirements change.
