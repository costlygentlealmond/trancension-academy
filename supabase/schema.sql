-- ============================================================
-- TRANCENSION ACADEMY — SKEMA DATABASE SUPABASE
-- Jalankan seluruh skrip ini SEKALI di:
--   Supabase Dashboard -> SQL Editor -> New Query -> Run
--
-- Termasuk:
--   1. profiles       (identitas, Trancension ID, role learner/super_admin)
--   2. user_progress  (sync cloud penuh untuk pindah perangkat)
--   3. activity_logs  (datalog aktivitas dengan server timestamp)
--   4. Row Level Security (RLS) siap pakai untuk Super Admin
-- ============================================================

-- 1. TABEL PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    display_name TEXT NOT NULL DEFAULT 'Learner',
    email TEXT,
    is_linked BOOLEAN NOT NULL DEFAULT FALSE,
    role TEXT NOT NULL DEFAULT 'learner' CHECK (role IN ('learner', 'super_admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. TABEL USER_PROGRESS (Sync Cloud + Ringkasan untuk Super Admin)
CREATE TABLE IF NOT EXISTS public.user_progress (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    level INT NOT NULL DEFAULT 1,
    xp INT NOT NULL DEFAULT 0,
    total_xp INT NOT NULL DEFAULT 0,
    gems INT NOT NULL DEFAULT 0,
    streak INT NOT NULL DEFAULT 0,
    completed_count INT NOT NULL DEFAULT 0,
    save_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. TABEL ACTIVITY_LOGS (Datalog Aktivitas dengan Timestamp Server)
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    display_name TEXT,
    event_type TEXT NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index untuk query cepat Super Admin (urut waktu terbaru & per pengguna)
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at
    ON public.activity_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_created
    ON public.activity_logs (user_id, created_at DESC);

-- 4. FUNGSI HELPER: Cek apakah user saat ini adalah super_admin (tanpa rekursi RLS)
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid() AND role = 'super_admin'
    );
$$;

-- 5. TRIGGER KEAMANAN: Cegah learner menaikkan role sendiri jadi super_admin
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.role IS DISTINCT FROM OLD.role AND NOT public.is_super_admin() THEN
        NEW.role := OLD.role;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_escalation
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.prevent_role_escalation();

-- 6. AKTIFKAN ROW LEVEL SECURITY (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Policies: PROFILES
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id OR public.is_super_admin());

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
    ON public.profiles FOR INSERT
    WITH CHECK (auth.uid() = id AND role = 'learner');

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- Policies: USER_PROGRESS
DROP POLICY IF EXISTS "progress_select_own_or_admin" ON public.user_progress;
CREATE POLICY "progress_select_own_or_admin"
    ON public.user_progress FOR SELECT
    USING (auth.uid() = user_id OR public.is_super_admin());

DROP POLICY IF EXISTS "progress_insert_own" ON public.user_progress;
CREATE POLICY "progress_insert_own"
    ON public.user_progress FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "progress_update_own" ON public.user_progress;
CREATE POLICY "progress_update_own"
    ON public.user_progress FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Policies: ACTIVITY_LOGS (append-only untuk learner; full read untuk super_admin)
DROP POLICY IF EXISTS "logs_select_own_or_admin" ON public.activity_logs;
CREATE POLICY "logs_select_own_or_admin"
    ON public.activity_logs FOR SELECT
    USING (auth.uid() = user_id OR public.is_super_admin());

DROP POLICY IF EXISTS "logs_insert_own" ON public.activity_logs;
CREATE POLICY "logs_insert_own"
    ON public.activity_logs FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- CATATAN SUPER ADMIN (nanti setelah akunmu ditautkan):
-- Untuk menjadikan akunmu sebagai Super Admin, jalankan perintah ini
-- di SQL Editor Supabase (ganti email dengan email Trancension ID-mu):
--
--   UPDATE public.profiles
--   SET role = 'super_admin'
--   WHERE email = 'emailkamu@gmail.com';
-- ============================================================
