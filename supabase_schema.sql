-- Supabase Schema for Banayous Joint High School Portal
-- Idempotent version: can be run multiple times without error

-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Enums (ignore if exists)
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('admin', 'teacher', 'student');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 1. Profiles Table
CREATE TABLE IF NOT EXISTS profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT,
    full_name TEXT NOT NULL,
    role user_role DEFAULT 'student'::user_role NOT NULL,
    is_banned BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- 2. Security Functions
CREATE OR REPLACE FUNCTION is_admin() RETURNS BOOLEAN AS $$
DECLARE
  current_role TEXT;
BEGIN
  -- Fallback for developer/sysadmin email
  IF (auth.jwt() ->> 'email') = 'mohamed.a.a.fatah2010@gmail.com' THEN RETURN TRUE; END IF;

  -- Check profiles table (SECURITY DEFINER runs with elevated privileges)
  SELECT role::TEXT INTO current_role FROM public.profiles WHERE id = auth.uid();
  IF current_role = 'admin' THEN RETURN TRUE; END IF;

  -- Fallback to JWT metadata
  IF (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin' THEN RETURN TRUE; END IF;

  -- Fallback to email domain
  IF (auth.jwt() ->> 'email') LIKE 'admin@%' THEN RETURN TRUE; END IF;

  RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Profiles Policies
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
CREATE POLICY "Admins can view all profiles" ON profiles FOR SELECT USING ( is_admin() );

DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING ( auth.uid() = id );

DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK ( auth.uid() = id );

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING ( auth.uid() = id );

-- 4. Results Table
CREATE TABLE IF NOT EXISTS results (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    academic_year TEXT NOT NULL,
    term TEXT NOT NULL,
    student_name TEXT NOT NULL,
    seat_number TEXT NOT NULL UNIQUE,
    grade TEXT,
    total_score NUMERIC,
    percentage NUMERIC,
    subjects JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE results ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins and Teachers can view all results" ON results;
CREATE POLICY "Admins and Teachers can view all results" ON results FOR SELECT USING ( auth.uid() IN (SELECT id FROM profiles WHERE role IN ('admin', 'teacher')) OR is_admin() );

DROP POLICY IF EXISTS "Admins and Teachers can insert results" ON results;
CREATE POLICY "Admins and Teachers can insert results" ON results FOR INSERT WITH CHECK ( auth.uid() IN (SELECT id FROM profiles WHERE role IN ('admin', 'teacher')) OR is_admin() );

DROP POLICY IF EXISTS "Admins and Teachers can update results" ON results;
CREATE POLICY "Admins and Teachers can update results" ON results FOR UPDATE USING ( auth.uid() IN (SELECT id FROM profiles WHERE role IN ('admin', 'teacher')) OR is_admin() );

DROP POLICY IF EXISTS "Admins and Teachers can delete results" ON results;
CREATE POLICY "Admins and Teachers can delete results" ON results FOR DELETE USING ( auth.uid() IN (SELECT id FROM profiles WHERE role IN ('admin', 'teacher')) OR is_admin() );

DROP POLICY IF EXISTS "Public can view results" ON results;
CREATE POLICY "Public can view results" ON results FOR SELECT USING ( true ); 

-- 5. Subject Templates
CREATE TABLE IF NOT EXISTS subject_templates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    max_score INTEGER NOT NULL DEFAULT 100,
    order_index INTEGER NOT NULL DEFAULT 0,
    is_added_to_total BOOLEAN DEFAULT true,
    passing_percentage INTEGER DEFAULT 50,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE subject_templates ADD COLUMN IF NOT EXISTS is_added_to_total BOOLEAN DEFAULT true;
ALTER TABLE subject_templates ADD COLUMN IF NOT EXISTS passing_percentage INTEGER DEFAULT 50;

ALTER TABLE subject_templates ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Available to all" ON subject_templates;
CREATE POLICY "Available to all" ON subject_templates FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins can modify templates" ON subject_templates;
CREATE POLICY "Admins can modify templates" ON subject_templates FOR ALL USING ( is_admin() );

-- 6. Announcements
CREATE TABLE IF NOT EXISTS announcements (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view announcements" ON announcements;
CREATE POLICY "Anyone can view announcements" ON announcements FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins and Teachers can manage announcements" ON announcements;
CREATE POLICY "Admins and Teachers can manage announcements" ON announcements FOR ALL USING ( auth.uid() IN (SELECT id FROM profiles WHERE role IN ('admin', 'teacher')) OR is_admin() );

-- 7. Contact Messages
CREATE TABLE IF NOT EXISTS contact_messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    message TEXT NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    account_email TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Check and insert account_email safely if user modifies are done on the fly
ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS account_email TEXT;

ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can insert contact messages" ON contact_messages;
CREATE POLICY "Anyone can insert contact messages" ON contact_messages FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Admins can view contact messages" ON contact_messages;
CREATE POLICY "Admins can view contact messages" ON contact_messages FOR SELECT USING (
  is_admin() OR 
  (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')) OR 
  (auth.jwt() ->> 'email') = 'mohamed.a.a.fatah2010@gmail.com'
);

-- 8. Top Students
CREATE TABLE IF NOT EXISTS top_students (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    grade TEXT NOT NULL,
    score TEXT,
    photo_url TEXT,
    rank INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE top_students ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view top students" ON top_students;
CREATE POLICY "Anyone can view top students" ON top_students FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins can manage top students" ON top_students;
CREATE POLICY "Admins can manage top students" ON top_students FOR ALL USING (is_admin());

-- 9. Trigger: handle_new_user
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER AS $$
DECLARE
    final_role user_role;
    metadata_role TEXT;
BEGIN
  metadata_role := COALESCE(new.raw_user_meta_data->>'role', 'student');
  BEGIN
    final_role := metadata_role::user_role;
  EXCEPTION WHEN OTHERS THEN
    final_role := 'student'::user_role;
  END;

  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    new.id, 
    new.email, 
    COALESCE(new.raw_user_meta_data->>'full_name', new.email, 'User'), 
    final_role
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    role = EXCLUDED.role;
  
  RETURN new;
EXCEPTION WHEN OTHERS THEN
  RETURN new; -- Never block user creation
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 10. Admin RPC Functions
CREATE OR REPLACE FUNCTION admin_get_users()
RETURNS TABLE (id UUID, full_name TEXT, email TEXT, role user_role, is_banned BOOLEAN) AS $$
BEGIN
  IF is_admin() THEN
    RETURN QUERY 
    SELECT 
      p.id::UUID, 
      p.full_name::TEXT, 
      u.email::TEXT as email, 
      p.role::user_role, 
      COALESCE(p.is_banned, false)::BOOLEAN
    FROM profiles p
    JOIN auth.users u ON p.id = u.id;
  ELSE
    RAISE EXCEPTION 'Not authorized';
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION admin_ban_user(target_user_id UUID, ban_status BOOLEAN)
RETURNS void AS $$
BEGIN
  IF is_admin() THEN
    UPDATE profiles SET is_banned = ban_status WHERE id = target_user_id;
  ELSE
    RAISE EXCEPTION 'Not authorized';
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
