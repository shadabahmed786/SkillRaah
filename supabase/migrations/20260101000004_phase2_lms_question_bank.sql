-- ============================================================================
-- NSCT Prep - Phase 2 Migration: Enhanced LMS, Question Bank, Practice Mode,
-- Unified Bookmarks, Revision Tracking & Editorial Review Workflow
-- Strictly Non-AI, Additive & Compatible with Phase 1
-- ============================================================================

-- 1. Extend questions with graduate_attribute and competency metadata
ALTER TABLE public.questions
  ADD COLUMN IF NOT EXISTS graduate_attribute TEXT,
  ADD COLUMN IF NOT EXISTS competency TEXT;

CREATE INDEX IF NOT EXISTS idx_questions_graduate_attr ON public.questions(graduate_attribute);
CREATE INDEX IF NOT EXISTS idx_questions_created_at ON public.questions(created_at DESC);

-- 2. Extend topic_resources for publishing, archiving, and download permissions
ALTER TABLE public.topic_resources
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS allow_download BOOLEAN NOT NULL DEFAULT TRUE;

-- 3. Extend bookmarks to support Questions, Learning Materials, and Topics
--    with database-level duplicate prevention across all three categories
ALTER TABLE public.bookmarks
  ALTER COLUMN question_id DROP NOT NULL;

ALTER TABLE public.bookmarks
  ADD COLUMN IF NOT EXISTS entity_type TEXT NOT NULL DEFAULT 'question'
    CHECK (entity_type IN ('question', 'resource', 'topic')),
  ADD COLUMN IF NOT EXISTS resource_id UUID REFERENCES public.topic_resources(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS topic_id UUID REFERENCES public.topics(id) ON DELETE CASCADE;

CREATE UNIQUE INDEX IF NOT EXISTS uq_bookmarks_user_question
  ON public.bookmarks(user_id, question_id)
  WHERE question_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_bookmarks_user_resource
  ON public.bookmarks(user_id, resource_id)
  WHERE resource_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_bookmarks_user_topic
  ON public.bookmarks(user_id, topic_id)
  WHERE topic_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_bookmarks_user_entity ON public.bookmarks(user_id, entity_type);

-- 4. Track student progress & recently accessed materials / topics
CREATE TABLE IF NOT EXISTS public.resource_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resource_id UUID NOT NULL REFERENCES public.topic_resources(id) ON DELETE CASCADE,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  last_accessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, resource_id)
);

CREATE INDEX IF NOT EXISTS idx_resource_progress_user_recent
  ON public.resource_progress(user_id, last_accessed_at DESC);

-- Track recently visited topics for "Resume previously visited topics"
ALTER TABLE public.topic_mastery
  ADD COLUMN IF NOT EXISTS last_visited_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_topic_mastery_user_visited
  ON public.topic_mastery(user_id, last_visited_at DESC NULLS LAST);

-- 5. Dedicated Practice Mode tables (server-side answer checking & revision)
CREATE TABLE IF NOT EXISTS public.practice_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  programme_id UUID REFERENCES public.programmes(id) ON DELETE SET NULL,
  course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
  topic_id UUID REFERENCES public.topics(id) ON DELETE SET NULL,
  difficulty TEXT CHECK (difficulty IS NULL OR difficulty IN ('Easy', 'Medium', 'Hard')),
  mode TEXT NOT NULL DEFAULT 'standard' CHECK (mode IN ('standard', 'random', 'revision_incorrect')),
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
  total_questions INTEGER NOT NULL DEFAULT 0 CHECK (total_questions >= 0),
  answered_questions INTEGER NOT NULL DEFAULT 0 CHECK (answered_questions >= 0),
  correct_answers INTEGER NOT NULL DEFAULT 0 CHECK (correct_answers >= 0),
  incorrect_answers INTEGER NOT NULL DEFAULT 0 CHECK (incorrect_answers >= 0),
  accuracy_percentage NUMERIC(5,2) NOT NULL DEFAULT 0.00 CHECK (accuracy_percentage BETWEEN 0 AND 100),
  duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.practice_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES public.practice_attempts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  selected_option_id UUID REFERENCES public.question_options(id) ON DELETE SET NULL,
  is_correct BOOLEAN,
  is_checked BOOLEAN NOT NULL DEFAULT FALSE,
  is_revised BOOLEAN NOT NULL DEFAULT FALSE,
  revised_at TIMESTAMPTZ,
  display_order INTEGER NOT NULL DEFAULT 1,
  checked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (attempt_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_practice_attempts_user ON public.practice_attempts(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_practice_responses_attempt ON public.practice_responses(attempt_id, display_order);
CREATE INDEX IF NOT EXISTS idx_practice_responses_user_incorrect
  ON public.practice_responses(user_id, is_correct, is_revised)
  WHERE is_checked = TRUE;

-- 6. Apply updated_at triggers on new tables
DROP TRIGGER IF EXISTS trg_set_updated_at ON public.resource_progress;
CREATE TRIGGER trg_set_updated_at BEFORE UPDATE ON public.resource_progress
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_set_updated_at ON public.practice_attempts;
CREATE TRIGGER trg_set_updated_at BEFORE UPDATE ON public.practice_attempts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_set_updated_at ON public.practice_responses;
CREATE TRIGGER trg_set_updated_at BEFORE UPDATE ON public.practice_responses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. Enable RLS on new tables & lock down student access to own records only
ALTER TABLE public.resource_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_responses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own resource progress" ON public.resource_progress;
CREATE POLICY "Users manage own resource progress"
  ON public.resource_progress FOR ALL
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users manage own practice attempts" ON public.practice_attempts;
CREATE POLICY "Users manage own practice attempts"
  ON public.practice_attempts FOR ALL
  USING (auth.uid() = user_id OR public.is_reviewer_or_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users read own practice responses" ON public.practice_responses;
CREATE POLICY "Users read own practice responses"
  ON public.practice_responses FOR SELECT
  USING (auth.uid() = user_id OR public.is_reviewer_or_admin());

DROP POLICY IF EXISTS "Users mark own incorrect practice responses revised" ON public.practice_responses;
CREATE POLICY "Users mark own incorrect practice responses revised"
  ON public.practice_responses FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- 8. Tighten topic_resources student visibility to published & non-archived
DROP POLICY IF EXISTS "Authenticated read topic resources" ON public.topic_resources;
CREATE POLICY "Students read published non-archived resources; admins read all"
  ON public.topic_resources FOR SELECT
  USING ((is_published = TRUE AND is_archived = FALSE) OR public.is_admin());
