-- ============================================================================
-- NSCT Prep - Phase 3 Migration: Examination Engine, Server Timers,
-- Availability/Attempt Limits, and Part B Rubric Bands & Draft Evaluations
-- Strictly Non-AI, Additive & Compatible with Phase 1 & Phase 2
-- ============================================================================

-- 1. Extend exams with availability, attempt limits, programme eligibility, archive & blueprint config
ALTER TABLE public.exams
  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS max_attempts INTEGER NOT NULL DEFAULT 3 CHECK (max_attempts >= 1),
  ADD COLUMN IF NOT EXISTS available_from TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS available_until TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS eligible_programme_ids UUID[] NOT NULL DEFAULT '{}'::uuid[],
  ADD COLUMN IF NOT EXISTS difficulty_distribution JSONB NOT NULL DEFAULT '{"Easy": 30, "Medium": 50, "Hard": 20}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_exams_published_archived
  ON public.exams(is_published, is_archived);

-- 2. Extend exam_attempts with authoritative server expiration timestamp
ALTER TABLE public.exam_attempts
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_saved_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_exam_attempts_user_exam
  ON public.exam_attempts(user_id, exam_id, status);

-- 3. Extend prompt_evaluations with rubric_version, evaluation_band, and draft support
ALTER TABLE public.prompt_evaluations
  ADD COLUMN IF NOT EXISTS rubric_version TEXT NOT NULL DEFAULT 'NSCT Official Rubric v1',
  ADD COLUMN IF NOT EXISTS evaluation_band TEXT CHECK (
    evaluation_band IS NULL OR evaluation_band IN (
      'Distinguished',
      'Proficient',
      'Competent',
      'Not Yet Competent'
    )
  ),
  ADD COLUMN IF NOT EXISTS is_draft BOOLEAN NOT NULL DEFAULT FALSE;

-- 4. Update RLS so students only see finalized Part B evaluations (not reviewer drafts)
DROP POLICY IF EXISTS "Users read evaluations of own prompt attempts; reviewers/admins manage" ON public.prompt_evaluations;
CREATE POLICY "Users read finalized evaluations of own prompt attempts; reviewers/admins read all"
  ON public.prompt_evaluations FOR SELECT
  USING (
    public.is_reviewer_or_admin()
    OR (
      is_draft = FALSE
      AND EXISTS (
        SELECT 1 FROM public.prompt_attempts pa
        WHERE pa.id = prompt_evaluations.prompt_attempt_id
          AND pa.user_id = auth.uid()
      )
    )
  );

-- 5. Tighten exams student SELECT policy to exclude archived exams
DROP POLICY IF EXISTS "Authenticated read published exams" ON public.exams;
CREATE POLICY "Authenticated read published non-archived exams"
  ON public.exams FOR SELECT
  USING ((is_published = TRUE AND is_archived = FALSE) OR public.is_admin());
