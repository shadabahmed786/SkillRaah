-- SkillRaah - Platform Feedback, Reviews & Suggestions Table
CREATE TABLE IF NOT EXISTS public.platform_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'feedback'
    CHECK (category IN ('feedback', 'review', 'suggestion')),
  message TEXT NOT NULL CHECK (char_length(trim(message)) >= 5),
  page_url TEXT,
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'reviewed', 'resolved', 'archived')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_platform_feedback_created_at
  ON public.platform_feedback (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_platform_feedback_status_category
  ON public.platform_feedback (status, category);

DROP TRIGGER IF EXISTS trg_set_updated_at ON public.platform_feedback;
CREATE TRIGGER trg_set_updated_at
  BEFORE UPDATE ON public.platform_feedback
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.platform_feedback ENABLE ROW LEVEL SECURITY;

-- Anyone (visitor or signed-in student) may submit feedback/review/suggestion
DROP POLICY IF EXISTS "Anyone can submit platform feedback" ON public.platform_feedback;
CREATE POLICY "Anyone can submit platform feedback"
  ON public.platform_feedback
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(trim(email)) >= 5
    AND char_length(trim(message)) >= 5
    AND (user_id IS NULL OR user_id = auth.uid())
  );

-- Only admins can view, triage, or delete submissions (keeps user emails private)
DROP POLICY IF EXISTS "Admins can view platform feedback" ON public.platform_feedback;
CREATE POLICY "Admins can view platform feedback"
  ON public.platform_feedback
  FOR SELECT
  TO authenticated
  USING (public.is_admin() OR public.has_role(auth.uid(), 'super_admin'));

DROP POLICY IF EXISTS "Admins can update platform feedback" ON public.platform_feedback;
CREATE POLICY "Admins can update platform feedback"
  ON public.platform_feedback
  FOR UPDATE
  TO authenticated
  USING (public.is_admin() OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.is_admin() OR public.has_role(auth.uid(), 'super_admin'));

DROP POLICY IF EXISTS "Admins can delete platform feedback" ON public.platform_feedback;
CREATE POLICY "Admins can delete platform feedback"
  ON public.platform_feedback
  FOR DELETE
  TO authenticated
  USING (public.is_admin() OR public.has_role(auth.uid(), 'super_admin'));
