-- ============================================================================
-- NSCT Prep - Database Functions, Triggers & Invariants
-- ============================================================================

-- 1. Automatic updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Apply updated_at trigger across all tables
DO $$
DECLARE
  t TEXT;
BEGIN
  FOR t IN
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_set_updated_at ON public.%I;', t);
    EXECUTE format(
      'CREATE TRIGGER trg_set_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      t
    );
  END LOOP;
END;
$$;

-- 2. RBAC helper functions (SECURITY DEFINER for safe use in RLS policies)
CREATE OR REPLACE FUNCTION public.has_role(p_user_id UUID, p_role_name TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    WHERE ur.user_id = p_user_id
      AND r.name = p_role_name
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin(p_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(p_user_id, 'admin');
$$;

CREATE OR REPLACE FUNCTION public.is_reviewer_or_admin(p_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(p_user_id, 'admin') OR public.has_role(p_user_id, 'reviewer');
$$;

-- 3. Automatically provision profile, student_profile, and student role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student_role_id UUID;
  v_programme_id UUID;
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  )
  ON CONFLICT (id) DO NOTHING;

  -- Safely parse programme_id if provided in signup metadata
  BEGIN
    v_programme_id := NULLIF(NEW.raw_user_meta_data->>'programme_id', '')::UUID;
  EXCEPTION WHEN invalid_text_representation THEN
    v_programme_id := NULL;
  END;

  INSERT INTO public.student_profiles (user_id, programme_id, university_name)
  VALUES (
    NEW.id,
    v_programme_id,
    NULLIF(NEW.raw_user_meta_data->>'university_name', '')
  )
  ON CONFLICT (user_id) DO NOTHING;

  SELECT id INTO v_student_role_id FROM public.roles WHERE name = 'student' LIMIT 1;
  IF v_student_role_id IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role_id)
    VALUES (NEW.id, v_student_role_id)
    ON CONFLICT (user_id, role_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Validate that published MCQs have EXACTLY 4 options and EXACTLY 1 correct answer
CREATE OR REPLACE FUNCTION public.validate_published_question()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_option_count INTEGER;
  v_correct_count INTEGER;
BEGIN
  IF NEW.publication_status = 'published' THEN
    SELECT COUNT(*), COUNT(*) FILTER (WHERE is_correct = TRUE)
    INTO v_option_count, v_correct_count
    FROM public.question_options
    WHERE question_id = NEW.id;

    IF v_option_count <> 4 THEN
      RAISE EXCEPTION 'Cannot publish MCQ %: expected exactly 4 options, found %.', NEW.id, v_option_count;
    END IF;

    IF v_correct_count <> 1 THEN
      RAISE EXCEPTION 'Cannot publish MCQ %: expected exactly 1 correct answer, found %.', NEW.id, v_correct_count;
    END IF;

    IF NEW.published_at IS NULL THEN
      NEW.published_at := NOW();
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_published_question ON public.questions;
CREATE TRIGGER trg_validate_published_question
  BEFORE INSERT OR UPDATE OF publication_status ON public.questions
  FOR EACH ROW EXECUTE FUNCTION public.validate_published_question();

-- Prevent deleting or invalidating options on an already-published question
CREATE OR REPLACE FUNCTION public.guard_published_question_options()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_qid UUID;
  v_pub_status TEXT;
  v_option_count INTEGER;
  v_correct_count INTEGER;
BEGIN
  v_qid := COALESCE(NEW.question_id, OLD.question_id);
  SELECT publication_status INTO v_pub_status FROM public.questions WHERE id = v_qid;

  IF v_pub_status = 'published' THEN
    SELECT COUNT(*), COUNT(*) FILTER (WHERE is_correct = TRUE)
    INTO v_option_count, v_correct_count
    FROM public.question_options
    WHERE question_id = v_qid;

    IF v_option_count <> 4 OR v_correct_count <> 1 THEN
      RAISE EXCEPTION 'Published MCQ % must maintain exactly 4 options and 1 correct answer. Unpublish before restructuring options.', v_qid;
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_published_question_options ON public.question_options;
CREATE CONSTRAINT TRIGGER trg_guard_published_question_options
  AFTER INSERT OR UPDATE OR DELETE ON public.question_options
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION public.guard_published_question_options();

-- Server-side publishing RPC with audit log
CREATE OR REPLACE FUNCTION public.publish_question(p_question_id UUID)
RETURNS public.questions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_question public.questions;
BEGIN
  IF NOT public.is_reviewer_or_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized: only reviewers or admins can publish questions.';
  END IF;

  UPDATE public.questions
  SET review_status = 'approved',
      publication_status = 'published',
      reviewed_by = auth.uid(),
      published_at = NOW()
  WHERE id = p_question_id
  RETURNING * INTO v_question;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Question % not found.', p_question_id;
  END IF;

  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, details)
  VALUES (auth.uid(), 'publish_question', 'questions', p_question_id, jsonb_build_object('published_at', v_question.published_at));

  RETURN v_question;
END;
$$;

-- 5. Immutability of submitted exam attempts & responses (except audited admin correction)
CREATE OR REPLACE FUNCTION public.guard_submitted_exam_attempt()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.status IN ('submitted', 'expired') THEN
    IF current_setting('app.allow_admin_correction', TRUE) IS DISTINCT FROM 'true' THEN
      RAISE EXCEPTION 'Submitted exam attempt % is immutable. Use audited administrative correction.', OLD.id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_submitted_exam_attempt ON public.exam_attempts;
CREATE TRIGGER trg_guard_submitted_exam_attempt
  BEFORE UPDATE OR DELETE ON public.exam_attempts
  FOR EACH ROW EXECUTE FUNCTION public.guard_submitted_exam_attempt();

CREATE OR REPLACE FUNCTION public.guard_submitted_attempt_response()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_status TEXT;
BEGIN
  SELECT status INTO v_status FROM public.exam_attempts WHERE id = COALESCE(OLD.attempt_id, NEW.attempt_id);
  IF v_status IN ('submitted', 'expired') THEN
    IF current_setting('app.allow_admin_correction', TRUE) IS DISTINCT FROM 'true' THEN
      RAISE EXCEPTION 'Responses for submitted exam attempt are immutable.';
    END IF;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_submitted_attempt_response ON public.attempt_responses;
CREATE TRIGGER trg_guard_submitted_attempt_response
  BEFORE UPDATE OR DELETE ON public.attempt_responses
  FOR EACH ROW EXECUTE FUNCTION public.guard_submitted_attempt_response();

-- Audited admin correction function for exam attempts
CREATE OR REPLACE FUNCTION public.admin_correct_attempt_score(
  p_attempt_id UUID,
  p_reason TEXT,
  p_new_correct_answers INTEGER,
  p_new_score_percentage NUMERIC
)
RETURNS public.exam_attempts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_attempt public.exam_attempts;
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized: admin role required.';
  END IF;

  PERFORM set_config('app.allow_admin_correction', 'true', TRUE);

  UPDATE public.exam_attempts
  SET correct_answers = p_new_correct_answers,
      score_percentage = p_new_score_percentage
  WHERE id = p_attempt_id
  RETURNING * INTO v_attempt;

  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, details)
  VALUES (
    auth.uid(),
    'admin_correct_attempt_score',
    'exam_attempts',
    p_attempt_id,
    jsonb_build_object(
      'reason', p_reason,
      'new_correct_answers', p_new_correct_answers,
      'new_score_percentage', p_new_score_percentage
    )
  );

  RETURN v_attempt;
END;
$$;

-- 6. Check if a user currently has an active mock exam attempt
CREATE OR REPLACE FUNCTION public.has_active_mock_exam(p_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.exam_attempts
    WHERE user_id = p_user_id
      AND attempt_mode = 'mock_exam'
      AND status = 'in_progress'
  );
$$;
