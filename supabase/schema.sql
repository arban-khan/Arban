-- ============================================================================
-- TutorConnect — Complete Supabase PostgreSQL Schema, Triggers & RLS Policies
-- Run this entire script inside the Supabase SQL Editor.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'tutor', 'admin')),
  avatar_url text,
  grade_level text,
  phone text,
  bio text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. TUTORS TABLE (Tuition Center Batches & Individual Tutors)
CREATE TABLE IF NOT EXISTS public.tutors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  name text NOT NULL,
  headline text NOT NULL,
  avatar_url text,
  subjects text[] NOT NULL DEFAULT '{}',
  grade_levels text[] NOT NULL DEFAULT '{}',
  modes text[] NOT NULL DEFAULT '{}',
  fee_amount numeric NOT NULL DEFAULT 0,
  fee_unit text NOT NULL DEFAULT 'month' CHECK (fee_unit IN ('month', 'hour')),
  timings text NOT NULL,
  location text,
  experience_years integer NOT NULL DEFAULT 1,
  bio text NOT NULL,
  is_verified boolean NOT NULL DEFAULT true,
  is_featured boolean NOT NULL DEFAULT false,
  rating_avg numeric(3,2) NOT NULL DEFAULT 0.00,
  reviews_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. DEMO REQUESTS TABLE
CREATE TABLE IF NOT EXISTS public.demo_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tutor_id uuid NOT NULL REFERENCES public.tutors(id) ON DELETE CASCADE,
  subject text NOT NULL,
  mode text NOT NULL CHECK (mode IN ('Tuition Center', 'Online', 'Home Tuition')),
  preferred_time text NOT NULL,
  note text,
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Scheduled', 'Completed', 'Declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. CONVERSATIONS TABLE
CREATE TABLE IF NOT EXISTS public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tutor_id uuid NOT NULL REFERENCES public.tutors(id) ON DELETE CASCADE,
  tutor_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  last_message text,
  last_message_at timestamptz NOT NULL DEFAULT now(),
  student_unread_count integer NOT NULL DEFAULT 0,
  tutor_unread_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, tutor_id)
);

-- 5. MESSAGES TABLE
CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_role text NOT NULL CHECK (sender_role IN ('student', 'tutor', 'admin')),
  body text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6. REVIEWS TABLE
CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_id uuid NOT NULL REFERENCES public.tutors(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tutor_id, student_id)
);

-- ============================================================================
-- INDEXES FOR FAST QUERIES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_tutors_featured ON public.tutors (is_featured, rating_avg DESC);
CREATE INDEX IF NOT EXISTS idx_demo_requests_student ON public.demo_requests (student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_demo_requests_tutor ON public.demo_requests (tutor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_student ON public.conversations (student_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_tutor ON public.conversations (tutor_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON public.messages (conversation_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_reviews_tutor ON public.reviews (tutor_id, created_at DESC);

-- ============================================================================
-- TRIGGERS: AUTO-PROFILE ON SIGNUP & DYNAMIC TUTOR RATINGS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role, grade_level)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(COALESCE(NEW.email, 'User'), '@', 1)),
    CASE
      WHEN (NEW.raw_user_meta_data->>'role') IN ('student', 'tutor', 'admin')
      THEN (NEW.raw_user_meta_data->>'role')
      ELSE 'student'
    END,
    NEW.raw_user_meta_data->>'grade_level'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.recalculate_tutor_rating()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_tutor_id uuid;
BEGIN
  target_tutor_id := COALESCE(NEW.tutor_id, OLD.tutor_id);

  UPDATE public.tutors
  SET
    rating_avg = COALESCE((SELECT ROUND(AVG(rating)::numeric, 2) FROM public.reviews WHERE tutor_id = target_tutor_id), 0.00),
    reviews_count = (SELECT COUNT(*)::int FROM public.reviews WHERE tutor_id = target_tutor_id)
  WHERE id = target_tutor_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS on_review_changed ON public.reviews;
CREATE TRIGGER on_review_changed
  AFTER INSERT OR UPDATE OR DELETE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.recalculate_tutor_rating();

CREATE OR REPLACE FUNCTION public.update_demo_request_timestamp()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_demo_request_updated ON public.demo_requests;
CREATE TRIGGER on_demo_request_updated
  BEFORE UPDATE ON public.demo_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_demo_request_timestamp();

-- ============================================================================
-- HELPER FUNCTION FOR ADMIN CHECK
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tutors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demo_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- PROFILES
DROP POLICY IF EXISTS "Profiles are publicly readable" ON public.profiles;
CREATE POLICY "Profiles are publicly readable"
  ON public.profiles FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Users can update own profile or admin" ON public.profiles;
CREATE POLICY "Users can update own profile or admin"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Admins can delete profiles" ON public.profiles;
CREATE POLICY "Admins can delete profiles"
  ON public.profiles FOR DELETE
  USING (public.is_admin());

-- TUTORS
DROP POLICY IF EXISTS "Tutors are publicly readable" ON public.tutors;
CREATE POLICY "Tutors are publicly readable"
  ON public.tutors FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins and tutors can insert tutors" ON public.tutors;
CREATE POLICY "Admins and tutors can insert tutors"
  ON public.tutors FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR (auth.uid() = user_id)
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'tutor')
  );

DROP POLICY IF EXISTS "Admins and owning tutors can update tutors" ON public.tutors;
CREATE POLICY "Admins and owning tutors can update tutors"
  ON public.tutors FOR UPDATE
  USING (public.is_admin() OR auth.uid() = user_id)
  WITH CHECK (public.is_admin() OR auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can delete tutors" ON public.tutors;
CREATE POLICY "Admins can delete tutors"
  ON public.tutors FOR DELETE
  USING (public.is_admin() OR auth.uid() = user_id);

-- DEMO REQUESTS
DROP POLICY IF EXISTS "Participants and admins can read demo requests" ON public.demo_requests;
CREATE POLICY "Participants and admins can read demo requests"
  ON public.demo_requests FOR SELECT
  USING (
    auth.uid() = student_id
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.tutors t
      WHERE t.id = demo_requests.tutor_id AND t.user_id = auth.uid()
    )
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'tutor')
  );

DROP POLICY IF EXISTS "Students and admins can create demo requests" ON public.demo_requests;
CREATE POLICY "Students and admins can create demo requests"
  ON public.demo_requests FOR INSERT
  WITH CHECK (auth.uid() = student_id OR public.is_admin());

DROP POLICY IF EXISTS "Participants and admins can update demo requests" ON public.demo_requests;
CREATE POLICY "Participants and admins can update demo requests"
  ON public.demo_requests FOR UPDATE
  USING (
    auth.uid() = student_id
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.tutors t
      WHERE t.id = demo_requests.tutor_id AND t.user_id = auth.uid()
    )
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'tutor')
  );

DROP POLICY IF EXISTS "Students and admins can delete demo requests" ON public.demo_requests;
CREATE POLICY "Students and admins can delete demo requests"
  ON public.demo_requests FOR DELETE
  USING (auth.uid() = student_id OR public.is_admin());

-- CONVERSATIONS
DROP POLICY IF EXISTS "Participants and admins can read conversations" ON public.conversations;
CREATE POLICY "Participants and admins can read conversations"
  ON public.conversations FOR SELECT
  USING (
    auth.uid() = student_id
    OR auth.uid() = tutor_user_id
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.tutors t
      WHERE t.id = conversations.tutor_id AND t.user_id = auth.uid()
    )
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'tutor')
  );

DROP POLICY IF EXISTS "Authenticated users can create conversations" ON public.conversations;
CREATE POLICY "Authenticated users can create conversations"
  ON public.conversations FOR INSERT
  WITH CHECK (auth.uid() = student_id OR auth.uid() = tutor_user_id OR public.is_admin());

DROP POLICY IF EXISTS "Participants and admins can update conversations" ON public.conversations;
CREATE POLICY "Participants and admins can update conversations"
  ON public.conversations FOR UPDATE
  USING (
    auth.uid() = student_id
    OR auth.uid() = tutor_user_id
    OR public.is_admin()
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'tutor')
  );

DROP POLICY IF EXISTS "Admins can delete conversations" ON public.conversations;
CREATE POLICY "Admins can delete conversations"
  ON public.conversations FOR DELETE
  USING (public.is_admin());

-- MESSAGES
DROP POLICY IF EXISTS "Participants and admins can read messages" ON public.messages;
CREATE POLICY "Participants and admins can read messages"
  ON public.messages FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id
        AND (
          c.student_id = auth.uid()
          OR c.tutor_user_id = auth.uid()
          OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'tutor')
        )
    )
  );

DROP POLICY IF EXISTS "Participants and admins can send messages" ON public.messages;
CREATE POLICY "Participants and admins can send messages"
  ON public.messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.conversations c
        WHERE c.id = messages.conversation_id
          AND (
            c.student_id = auth.uid()
            OR c.tutor_user_id = auth.uid()
            OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'tutor')
          )
      )
    )
  );

DROP POLICY IF EXISTS "Participants and admins can update message read state" ON public.messages;
CREATE POLICY "Participants and admins can update message read state"
  ON public.messages FOR UPDATE
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id
        AND (
          c.student_id = auth.uid()
          OR c.tutor_user_id = auth.uid()
          OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'tutor')
        )
    )
  );

-- REVIEWS
DROP POLICY IF EXISTS "Reviews are publicly readable" ON public.reviews;
CREATE POLICY "Reviews are publicly readable"
  ON public.reviews FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Students can insert own reviews" ON public.reviews;
CREATE POLICY "Students can insert own reviews"
  ON public.reviews FOR INSERT
  WITH CHECK (auth.uid() = student_id OR public.is_admin());

DROP POLICY IF EXISTS "Students can update own reviews or admin" ON public.reviews;
CREATE POLICY "Students can update own reviews or admin"
  ON public.reviews FOR UPDATE
  USING (auth.uid() = student_id OR public.is_admin());

DROP POLICY IF EXISTS "Students and admins can delete reviews" ON public.reviews;
CREATE POLICY "Students and admins can delete reviews"
  ON public.reviews FOR DELETE
  USING (auth.uid() = student_id OR public.is_admin());

-- ============================================================================
-- ENABLE REALTIME FOR LIVE INBOX & REQUEST UPDATES
-- ============================================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'conversations'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'demo_requests'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.demo_requests;
  END IF;
END $$;

-- ============================================================================
-- OPTIONAL INITIAL SEED DATA (Runs safely once; admins can edit or delete permanently)
-- ============================================================================
INSERT INTO public.tutors (
  name, headline, avatar_url, subjects, grade_levels, modes,
  fee_amount, fee_unit, timings, location, experience_years, bio,
  is_verified, is_featured, rating_avg, reviews_count
)
SELECT * FROM (VALUES
  (
    'Dr. Aarav Mehta',
    'Senior Physics & Olympiad Mathematics Faculty',
    '/src/assets/images/tutor_portrait_physics_1797280301657.jpg',
    ARRAY['Physics', 'Mathematics', 'Calculus'],
    ARRAY['Grade 9-10', 'Grade 11-12', 'SAT / JEE'],
    ARRAY['Tuition Center', 'Online'],
    180,
    'month',
    'Mon–Fri · 4:30 PM – 7:30 PM',
    'North Campus Studio 2',
    11,
    'PhD in Applied Physics with 11+ years mentoring senior high-school cohorts and engineering aspirants through conceptual problem-solving and weekly diagnostic labs.',
    true,
    true,
    4.90,
    0
  ),
  (
    'Ms. Sana Mirza',
    'Organic Chemistry & Pre-Med Biology Specialist',
    '/src/assets/images/tutor_portrait_chemistry_1797280301712.jpg',
    ARRAY['Chemistry', 'Biology', 'Science'],
    ARRAY['Grade 9-10', 'Grade 11-12', 'O/A Levels'],
    ARRAY['Tuition Center', 'Online', 'Home Tuition'],
    160,
    'month',
    'Tue–Sat · 3:30 PM – 6:30 PM',
    'Central Learning Hall',
    8,
    'Structured small-batch science mentorship focused on visual reaction mechanisms, past-paper mastery, and personalized lab notebooks.',
    true,
    true,
    4.85,
    0
  ),
  (
    'Prof. Claire Bennett',
    'Academic Writing, English Literature & IELTS Coach',
    '/src/assets/images/tutor_portrait_english_1797280302502.jpg',
    ARRAY['English', 'Literature', 'IELTS'],
    ARRAY['Grade 6-8', 'Grade 9-10', 'Grade 11-12'],
    ARRAY['Online', 'Tuition Center'],
    45,
    'hour',
    'Mon, Wed, Fri · 5:00 PM – 8:00 PM',
    'Executive Seminar Room',
    13,
    'Former university composition lecturer helping students build persuasive essay architecture, critical reading precision, and Band 8+ IELTS readiness.',
    true,
    true,
    4.95,
    0
  ),
  (
    'Daniel Brooks',
    'Computer Science, Python & AP CS Instructor',
    '/src/assets/images/tutor_portrait_cs_1797280303104.jpg',
    ARRAY['Computer Science', 'Python', 'Mathematics'],
    ARRAY['Grade 6-8', 'Grade 9-10', 'Grade 11-12'],
    ARRAY['Online', 'Home Tuition'],
    55,
    'hour',
    'Tue, Thu, Sat · 6:00 PM – 9:00 PM',
    'Tech Lab & Live Remote',
    7,
    'Hands-on software engineer and CS educator guiding students through algorithms, AP Computer Science A, and real-world Python projects.',
    true,
    false,
    4.80,
    0
  )
) AS v(
  name, headline, avatar_url, subjects, grade_levels, modes,
  fee_amount, fee_unit, timings, location, experience_years, bio,
  is_verified, is_featured, rating_avg, reviews_count
)
WHERE NOT EXISTS (SELECT 1 FROM public.tutors LIMIT 1);
