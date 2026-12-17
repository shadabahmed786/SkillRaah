-- ============================================================================
-- NSCT Prep - Row Level Security (RLS) & Storage Policies
-- ============================================================================

-- Enable RLS on every public table
DO $$
DECLARE
  t TEXT;
BEGIN
  FOR t IN
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);
  END LOOP;
END;
$$;

-- ============================================================================
-- PROFILES, ROLES & STUDENT PROFILES
-- ============================================================================

CREATE POLICY "Users can read own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_reviewer_or_admin());

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

CREATE POLICY "Roles are readable by authenticated users"
  ON public.roles FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Admins manage roles"
  ON public.roles FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Users can read own user_roles"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Admins manage user_roles"
  ON public.user_roles FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Universities readable by everyone"
  ON public.universities FOR SELECT
  USING (TRUE);

CREATE POLICY "Admins manage universities"
  ON public.universities FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Users can read own student_profile"
  ON public.student_profiles FOR SELECT
  USING (auth.uid() = user_id OR public.is_reviewer_or_admin());

CREATE POLICY "Users can update own student_profile"
  ON public.student_profiles FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users can insert own student_profile"
  ON public.student_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- ============================================================================
-- CURRICULUM TABLES (PUBLIC READ, ADMIN WRITE)
-- ============================================================================

CREATE POLICY "Programmes readable by everyone"
  ON public.programmes FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage programmes"
  ON public.programmes FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Syllabus versions readable by everyone"
  ON public.syllabus_versions FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage syllabus versions"
  ON public.syllabus_versions FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Courses readable by everyone"
  ON public.courses FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage courses"
  ON public.courses FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Programme courses readable by everyone"
  ON public.programme_courses FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage programme courses"
  ON public.programme_courses FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Topics readable by everyone"
  ON public.topics FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage topics"
  ON public.topics FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Learning outcomes readable by everyone"
  ON public.learning_outcomes FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage learning outcomes"
  ON public.learning_outcomes FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Syllabus topics readable by everyone"
  ON public.syllabus_topics FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage syllabus topics"
  ON public.syllabus_topics FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============================================================================
-- QUESTION BANK (PUBLISHED QUESTIONS READABLE BY AUTHENTICATED STUDENTS;
-- CORRECTNESS PROTECTED DURING ACTIVE MOCK EXAMS VIA SERVER-SIDE API)
-- ============================================================================

CREATE POLICY "Students read published questions; reviewers/admins read all"
  ON public.questions FOR SELECT
  USING (
    (publication_status = 'published' AND auth.role() = 'authenticated')
    OR public.is_reviewer_or_admin()
  );

CREATE POLICY "Reviewers and admins manage questions"
  ON public.questions FOR ALL
  USING (public.is_reviewer_or_admin())
  WITH CHECK (public.is_reviewer_or_admin());

CREATE POLICY "Students read options of published questions when no active mock exam"
  ON public.question_options FOR SELECT
  USING (
    public.is_reviewer_or_admin()
    OR (
      auth.role() = 'authenticated'
      AND NOT public.has_active_mock_exam(auth.uid())
      AND EXISTS (
        SELECT 1 FROM public.questions q
        WHERE q.id = question_options.question_id
          AND q.publication_status = 'published'
      )
    )
  );

CREATE POLICY "Reviewers and admins manage question_options"
  ON public.question_options FOR ALL
  USING (public.is_reviewer_or_admin())
  WITH CHECK (public.is_reviewer_or_admin());

CREATE POLICY "Authenticated read question_tags"
  ON public.question_tags FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Reviewers and admins manage question_tags"
  ON public.question_tags FOR ALL USING (public.is_reviewer_or_admin()) WITH CHECK (public.is_reviewer_or_admin());

CREATE POLICY "Authenticated read question_topics"
  ON public.question_topics FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Reviewers and admins manage question_topics"
  ON public.question_topics FOR ALL USING (public.is_reviewer_or_admin()) WITH CHECK (public.is_reviewer_or_admin());

CREATE POLICY "Authenticated read question_sources"
  ON public.question_sources FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Reviewers and admins manage question_sources"
  ON public.question_sources FOR ALL USING (public.is_reviewer_or_admin()) WITH CHECK (public.is_reviewer_or_admin());

CREATE POLICY "Reviewers and admins access question_reviews"
  ON public.question_reviews FOR ALL USING (public.is_reviewer_or_admin()) WITH CHECK (public.is_reviewer_or_admin());

CREATE POLICY "Reviewers and admins access question_revisions"
  ON public.question_revisions FOR ALL USING (public.is_reviewer_or_admin()) WITH CHECK (public.is_reviewer_or_admin());

-- ============================================================================
-- LEARNING MATERIALS
-- ============================================================================

CREATE POLICY "Authenticated read public documents"
  ON public.documents FOR SELECT USING (is_public = TRUE OR public.is_admin());
CREATE POLICY "Admins manage documents"
  ON public.documents FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Authenticated read published notes"
  ON public.learning_notes FOR SELECT USING (is_published = TRUE OR public.is_admin());
CREATE POLICY "Admins manage learning notes"
  ON public.learning_notes FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Authenticated read topic resources"
  ON public.topic_resources FOR SELECT USING (auth.role() = 'authenticated' OR TRUE);
CREATE POLICY "Admins manage topic resources"
  ON public.topic_resources FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============================================================================
-- EXAMS & ATTEMPTS
-- ============================================================================

CREATE POLICY "Authenticated read published exams"
  ON public.exams FOR SELECT USING (is_published = TRUE OR public.is_admin());
CREATE POLICY "Admins manage exams"
  ON public.exams FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Authenticated read exam sections"
  ON public.exam_sections FOR SELECT USING (auth.role() = 'authenticated' OR public.is_admin());
CREATE POLICY "Admins manage exam sections"
  ON public.exam_sections FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Authenticated read exam blueprints"
  ON public.exam_blueprints FOR SELECT USING (auth.role() = 'authenticated' OR public.is_admin());
CREATE POLICY "Admins manage exam blueprints"
  ON public.exam_blueprints FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admins manage exam questions"
  ON public.exam_questions FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Authenticated read exam questions of published exams"
  ON public.exam_questions FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.exams e WHERE e.id = exam_questions.exam_id AND e.is_published = TRUE)
    OR public.is_admin()
  );

CREATE POLICY "Users read own exam attempts"
  ON public.exam_attempts FOR SELECT
  USING (auth.uid() = user_id OR public.is_reviewer_or_admin());
CREATE POLICY "Users insert own exam attempts"
  ON public.exam_attempts FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own in-progress exam attempts"
  ON public.exam_attempts FOR UPDATE
  USING ((auth.uid() = user_id AND status = 'in_progress') OR public.is_admin());

CREATE POLICY "Users read own attempt responses"
  ON public.attempt_responses FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.exam_attempts a
      WHERE a.id = attempt_responses.attempt_id
        AND (a.user_id = auth.uid() OR public.is_reviewer_or_admin())
    )
  );
CREATE POLICY "Users manage responses on own in-progress attempts"
  ON public.attempt_responses FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.exam_attempts a
      WHERE a.id = attempt_responses.attempt_id
        AND a.user_id = auth.uid()
        AND a.status = 'in_progress'
    )
    OR public.is_admin()
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.exam_attempts a
      WHERE a.id = attempt_responses.attempt_id
        AND a.user_id = auth.uid()
        AND a.status = 'in_progress'
    )
    OR public.is_admin()
  );

CREATE POLICY "Users read own attempt marks"
  ON public.attempt_marks FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.exam_attempts a
      WHERE a.id = attempt_marks.attempt_id
        AND (a.user_id = auth.uid() OR public.is_reviewer_or_admin())
    )
  );
CREATE POLICY "Admins manage attempt marks"
  ON public.attempt_marks FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============================================================================
-- PART B SCENARIOS, RUBRICS, ATTEMPTS & MANUAL EVALUATIONS
-- ============================================================================

CREATE POLICY "Authenticated read published scenarios"
  ON public.scenarios FOR SELECT USING (is_published = TRUE OR public.is_reviewer_or_admin());
CREATE POLICY "Admins manage scenarios"
  ON public.scenarios FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Authenticated read scenario rubrics"
  ON public.scenario_rubrics FOR SELECT USING (auth.role() = 'authenticated' OR TRUE);
CREATE POLICY "Admins manage scenario rubrics"
  ON public.scenario_rubrics FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Users read own prompt attempts; reviewers/admins read all"
  ON public.prompt_attempts FOR SELECT
  USING (auth.uid() = user_id OR public.is_reviewer_or_admin());
CREATE POLICY "Users insert own prompt attempts"
  ON public.prompt_attempts FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own draft prompt attempts; reviewers/admins update status"
  ON public.prompt_attempts FOR UPDATE
  USING ((auth.uid() = user_id AND status = 'draft') OR public.is_reviewer_or_admin());

CREATE POLICY "Users read evaluations of own prompt attempts; reviewers/admins manage"
  ON public.prompt_evaluations FOR SELECT
  USING (
    public.is_reviewer_or_admin()
    OR EXISTS (
      SELECT 1 FROM public.prompt_attempts pa
      WHERE pa.id = prompt_evaluations.prompt_attempt_id
        AND pa.user_id = auth.uid()
    )
  );
CREATE POLICY "Reviewers and admins manage prompt evaluations"
  ON public.prompt_evaluations FOR ALL
  USING (public.is_reviewer_or_admin())
  WITH CHECK (public.is_reviewer_or_admin());

CREATE POLICY "Users read own criterion scores; reviewers/admins manage"
  ON public.criterion_scores FOR SELECT
  USING (
    public.is_reviewer_or_admin()
    OR EXISTS (
      SELECT 1 FROM public.prompt_evaluations pe
      JOIN public.prompt_attempts pa ON pa.id = pe.prompt_attempt_id
      WHERE pe.id = criterion_scores.evaluation_id
        AND pa.user_id = auth.uid()
    )
  );
CREATE POLICY "Reviewers and admins manage criterion scores"
  ON public.criterion_scores FOR ALL
  USING (public.is_reviewer_or_admin())
  WITH CHECK (public.is_reviewer_or_admin());

CREATE POLICY "Users read own criterion evidence; reviewers/admins manage"
  ON public.criterion_evidence FOR SELECT
  USING (
    public.is_reviewer_or_admin()
    OR EXISTS (
      SELECT 1 FROM public.criterion_scores cs
      JOIN public.prompt_evaluations pe ON pe.id = cs.evaluation_id
      JOIN public.prompt_attempts pa ON pa.id = pe.prompt_attempt_id
      WHERE cs.id = criterion_evidence.criterion_score_id
        AND pa.user_id = auth.uid()
    )
  );
CREATE POLICY "Reviewers and admins manage criterion evidence"
  ON public.criterion_evidence FOR ALL
  USING (public.is_reviewer_or_admin())
  WITH CHECK (public.is_reviewer_or_admin());

-- ============================================================================
-- BOOKMARKS, STUDY SESSIONS, MASTERY, NOTIFICATIONS & GOVERNANCE
-- ============================================================================

CREATE POLICY "Users manage own bookmarks"
  ON public.bookmarks FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own study sessions"
  ON public.study_sessions FOR ALL
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users manage own topic mastery"
  ON public.topic_mastery FOR ALL
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users read and update own notifications"
  ON public.notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users mark own notifications read"
  ON public.notifications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins and reviewers create notifications"
  ON public.notifications FOR INSERT WITH CHECK (public.is_reviewer_or_admin());

CREATE POLICY "Admins read audit logs"
  ON public.audit_logs FOR SELECT USING (public.is_admin());
CREATE POLICY "Reviewers and admins insert audit logs"
  ON public.audit_logs FOR INSERT WITH CHECK (public.is_reviewer_or_admin());

CREATE POLICY "Platform settings readable by authenticated"
  ON public.platform_settings FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage platform settings"
  ON public.platform_settings FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============================================================================
-- STORAGE BUCKETS (AVATARS & LEARNING MATERIALS)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES
  ('avatars', 'avatars', TRUE),
  ('learning-materials', 'learning-materials', FALSE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Avatar images are publicly readable"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

CREATE POLICY "Users can upload own avatar"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'avatars' AND auth.role() = 'authenticated' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users can update own avatar"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Admins can upload learning materials"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'learning-materials' AND public.is_admin());

CREATE POLICY "Authenticated users can read learning materials via signed URLs"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'learning-materials' AND auth.role() = 'authenticated');
