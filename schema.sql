-- Fix for "infinite recursion" in profiles policies
-- 1. First, drops all existing policies to avoid conflicts
DROP POLICY IF EXISTS "Public profiles are viewable by everyone." ON profiles;
DROP POLICY IF EXISTS "Users can insert their own profile." ON profiles;
DROP POLICY IF EXISTS "Users can update own profile." ON profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;

-- 2. Make sure RLS is enabled
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- 3. Create correct, non-recursive policies
-- Users can read their own profile
CREATE POLICY "Users can view own profile" 
ON profiles FOR SELECT 
USING (auth.uid() = id);

-- Admins and teachers can read all profiles (Optional depending on your needs, but don't rely on the profile table to check admin status for reading the profile table itself to avoid recursion. Better use JWT claims or a separate admin table not secured by itself)
-- To prevent infinite recursion, if you MUST check role in profiles, it's safer to just let teachers/admins be defined via secure methods. 
-- Alternatively, allow all authenticated users to read profiles if it's safe:
-- CREATE POLICY "All authenticated users can view profiles" ON profiles FOR SELECT USING (auth.role() = 'authenticated');

-- Users can insert their own profile
CREATE POLICY "Users can insert their own profile." 
ON profiles FOR INSERT 
WITH CHECK (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile." 
ON profiles FOR UPDATE 
USING (auth.uid() = id);

-- Make sure the announcements table exists
CREATE TABLE IF NOT EXISTS announcements (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Announcements Policies
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Announcements are viewable by everyone" ON announcements;
DROP POLICY IF EXISTS "Admins can insert announcements" ON announcements;

CREATE POLICY "Announcements are viewable by everyone" 
ON announcements FOR SELECT 
USING (true);

CREATE POLICY "Admins can insert announcements" 
ON announcements FOR INSERT 
WITH CHECK (auth.role() = 'authenticated'); -- You can restrict this more later

-- Results table mapping
CREATE TABLE IF NOT EXISTS results (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    seat_number TEXT UNIQUE NOT NULL,
    student_name TEXT NOT NULL,
    academic_year TEXT NOT NULL,
    term TEXT NOT NULL,
    subjects JSONB NOT NULL DEFAULT '{}'::jsonb,
    total_score NUMERIC NOT NULL,
    percentage NUMERIC NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE results ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Results are viewable by everyone" ON results;
DROP POLICY IF EXISTS "Admins can insert results" ON results;
DROP POLICY IF EXISTS "Admins can update results" ON results;

CREATE POLICY "Results are viewable by everyone" ON results FOR SELECT USING (true);
CREATE POLICY "Admins can insert results" ON results FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admins can update results" ON results FOR UPDATE USING (auth.role() = 'authenticated');
