-- ============================================================================
-- NSCT Prep - Phase 4 Migration: Part B Preparation Centre, Self-Assessment,
-- 4-State Preparation Progress, 6-Role Granular RBAC & Quality Metadata
-- Strictly Non-AI, Additive & Compatible with Phases 1-3
-- ============================================================================

-- 1. Expand roles to support all 6 granular platform roles (keeping 'reviewer' for compatibility)
ALTER TABLE public.roles DROP CONSTRAINT IF EXISTS roles_name_check;
ALTER TABLE public.roles ADD CONSTRAINT roles_name_check CHECK (
  name IN (
    'super_admin',
    'admin',
    'content_manager',
    'question_reviewer',
    'part_b_evaluator',
    'reviewer',
    'student'
  )
);

INSERT INTO public.roles (name, description) VALUES
  ('super_admin', 'Full system governance, security, and role administration'),
  ('content_manager', 'Manages courses, topics, learning resources, and scenarios'),
  ('question_reviewer', 'Reviews, approves, rejects, and publishes Part A MCQs'),
  ('part_b_evaluator', 'Manually evaluates Part B prompt writing submissions')
ON CONFLICT (name) DO NOTHING;

-- Upgrade RBAC helper functions for granular permissions
CREATE OR REPLACE FUNCTION public.is_admin(p_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(p_user_id, 'super_admin') OR public.has_role(p_user_id, 'admin');
$$;

CREATE OR REPLACE FUNCTION public.is_reviewer_or_admin(p_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(p_user_id, 'super_admin')
      OR public.has_role(p_user_id, 'admin')
      OR public.has_role(p_user_id, 'content_manager')
      OR public.has_role(p_user_id, 'question_reviewer')
      OR public.has_role(p_user_id, 'part_b_evaluator')
      OR public.has_role(p_user_id, 'reviewer');
$$;

-- 2. Extend scenarios with rich academic structure
ALTER TABLE public.scenarios
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'Systems Design',
  ADD COLUMN IF NOT EXISTS stakeholders TEXT,
  ADD COLUMN IF NOT EXISTS constraints_text TEXT,
  ADD COLUMN IF NOT EXISTS expected_deliverables TEXT,
  ADD COLUMN IF NOT EXISTS competencies TEXT[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS estimated_minutes INTEGER NOT NULL DEFAULT 45 CHECK (estimated_minutes > 0),
  ADD COLUMN IF NOT EXISTS reference_material TEXT;

CREATE INDEX IF NOT EXISTS idx_scenarios_category_diff
  ON public.scenarios(category, difficulty, is_published);

-- 3. Saved Scenarios for students
CREATE TABLE IF NOT EXISTS public.saved_scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  scenario_id UUID NOT NULL REFERENCES public.scenarios(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, scenario_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_scenarios_user ON public.saved_scenarios(user_id);

-- 4. Unofficial Student Rubric Self-Assessment (strictly separate from official prompt_evaluations)
CREATE TABLE IF NOT EXISTS public.prompt_self_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prompt_attempt_id UUID NOT NULL UNIQUE REFERENCES public.prompt_attempts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  knowledge_application NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (knowledge_application BETWEEN 0 AND 20),
  problem_identification NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (problem_identification BETWEEN 0 AND 25),
  design_evaluation NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (design_evaluation BETWEEN 0 AND 25),
  tools_techniques_limitations NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (tools_techniques_limitations BETWEEN 0 AND 20),
  prompt_craft_verifiability NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (prompt_craft_verifiability BETWEEN 0 AND 10),
  total_score NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (total_score BETWEEN 0 AND 100),
  reflection_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_prompt_self_assessments_user ON public.prompt_self_assessments(user_id);

-- 5. Part B Dedicated Learning Guides & Resources
CREATE TABLE IF NOT EXISTS public.part_b_guides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT,
  content_markdown TEXT NOT NULL,
  document_id UUID REFERENCES public.documents(id) ON DELETE SET NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo_content BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Extend topic_mastery with 4-state preparation status
ALTER TABLE public.topic_mastery
  ADD COLUMN IF NOT EXISTS progress_status TEXT NOT NULL DEFAULT 'not_started'
    CHECK (progress_status IN ('not_started', 'in_progress', 'completed', 'needs_revision'));

UPDATE public.topic_mastery
SET progress_status = 'completed'
WHERE is_completed = TRUE AND progress_status = 'not_started';

-- 7. Triggers & RLS for new tables
DROP TRIGGER IF EXISTS trg_set_updated_at ON public.saved_scenarios;
CREATE TRIGGER trg_set_updated_at BEFORE UPDATE ON public.saved_scenarios
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_set_updated_at ON public.prompt_self_assessments;
CREATE TRIGGER trg_set_updated_at BEFORE UPDATE ON public.prompt_self_assessments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_set_updated_at ON public.part_b_guides;
CREATE TRIGGER trg_set_updated_at BEFORE UPDATE ON public.part_b_guides
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.saved_scenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prompt_self_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.part_b_guides ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own saved scenarios" ON public.saved_scenarios;
CREATE POLICY "Users manage own saved scenarios"
  ON public.saved_scenarios FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own self assessments; reviewers read" ON public.prompt_self_assessments;
CREATE POLICY "Users manage own self assessments; reviewers read"
  ON public.prompt_self_assessments FOR SELECT
  USING (auth.uid() = user_id OR public.is_reviewer_or_admin());

DROP POLICY IF EXISTS "Users insert/update own self assessments" ON public.prompt_self_assessments;
CREATE POLICY "Users insert/update own self assessments"
  ON public.prompt_self_assessments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own self assessments" ON public.prompt_self_assessments;
CREATE POLICY "Users update own self assessments"
  ON public.prompt_self_assessments FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated read published part_b_guides" ON public.part_b_guides;
CREATE POLICY "Authenticated read published part_b_guides"
  ON public.part_b_guides FOR SELECT
  USING (is_published = TRUE OR public.is_reviewer_or_admin());

DROP POLICY IF EXISTS "Admins manage part_b_guides" ON public.part_b_guides;
CREATE POLICY "Admins manage part_b_guides"
  ON public.part_b_guides FOR ALL
  USING (public.is_admin() OR public.has_role(auth.uid(), 'content_manager'))
  WITH CHECK (public.is_admin() OR public.has_role(auth.uid(), 'content_manager'));

-- 8. Enrich demo scenarios & seed Part B guides (clearly labeled as sample content)
UPDATE public.scenarios
SET category = 'Database Systems',
    stakeholders = 'Undergraduate students (25,000), Academic Registrar, Course Advisors, University IT Operations',
    constraints_text = 'Peak 30-minute registration burst, strict seat-capacity invariants (zero overselling), single-campus budget, zero downtime migration.',
    expected_deliverables = 'Structured 300–600 word technical specification covering bottleneck diagnosis, concurrency architecture, trade-offs, and verifiable acceptance tests.',
    competencies = ARRAY['Concurrency Control', 'Database Isolation', 'Scalable Architecture', 'Prompt Verifiability'],
    estimated_minutes = 40
WHERE slug = 'demo-university-registration-peak-load';

UPDATE public.scenarios
SET category = 'Cybersecurity',
    stakeholders = 'Patients, District Clinic Doctors, Reception Staff, Provincial Health Compliance Officers',
    constraints_text = 'Intermittent 3G/DSL connectivity across 15 clinics, strict patient confidentiality, tamper-evident audit logging, low-spec clinic hardware.',
    expected_deliverables = 'Structured 300–600 word prompt defining data privacy boundaries, RBAC, offline sync conflict resolution, limitations, and security verification tests.',
    competencies = ARRAY['Access Control', 'Encryption', 'Offline Sync', 'Auditability'],
    estimated_minutes = 45
WHERE slug = 'demo-healthcare-appointment-audit-trail';

INSERT INTO public.part_b_guides (category, title, summary, content_markdown, display_order, is_published, is_demo_content)
SELECT v.category, v.title, v.summary, v.content_markdown, v.display_order, TRUE, TRUE
FROM (VALUES
  ('Problem Formulation', '[Sample Guide] Breaking Down Complex NSCT Scenarios', 'How to extract stakeholders, hard constraints, and measurable objectives in 5 minutes.', E'## Step-by-Step Scenario Decomposition\n\n1. **Identify the Core Failure or Goal:** Distinguish symptoms (slow pages) from root causes (lock contention, unindexed joins).\n2. **List Stakeholders & Roles:** Note who interacts with the system and what conflicting priorities they have.\n3. **Extract Hard vs. Soft Constraints:** Separate non-negotiable invariants (security, data integrity, budget) from desirable optimizations.\n4. **State Explicit Assumptions:** Never leave ambiguous requirements unspoken; declare reasonable assumptions clearly.', 1),
  ('Design Trade-offs', '[Sample Guide] Evaluating Architecture, Tools & Limitations', 'Demonstrating mature engineering judgment by comparing alternatives and naming risks.', E'## Writing Strong Design & Limitations Sections\n\n- **Compare at least two approaches** (e.g., optimistic locking vs. queue-based reservation) and justify your choice.\n- **Name concrete failure modes:** What happens during network partitions, spike loads, or stale caches?\n- **Acknowledge limitations honestly:** Every tool or technique introduces operational complexity, latency, or cost trade-offs.', 2),
  ('Prompt Clarity', '[Sample Guide] Prompt Craft & Verifiability Checklist', 'Structuring your 300–600 word response so outputs can be objectively verified.', E'## Making Prompts Unambiguous & Verifiable\n\n- Use **numbered sections** matching the scenario requirements.\n- Specify **concrete output formats** (schema tables, API contracts, latency budgets, acceptance test cases).\n- Define **pass/fail acceptance criteria** (e.g., "Under 500 concurrent requests for 10 remaining seats, exactly 10 succeed and 490 receive HTTP 409 without duplicate bookings").\n- Stay within **300–600 words**—concise, dense technical precision beats filler prose.', 3)
) AS v(category, title, summary, content_markdown, display_order)
WHERE NOT EXISTS (SELECT 1 FROM public.part_b_guides WHERE title = v.title);
