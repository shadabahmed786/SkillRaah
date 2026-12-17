# SkillRaah — Your Path to Skills and Success

**Learn. Practice. Prove Your Skills.**  
*SkillRaah ("Skill" + "Raah" / راہ, meaning path or journey) is a 100% free learning and competency preparation platform helping Pakistani computing students build knowledge, practice effectively, and prepare for skill-based assessments — featuring a dedicated **NSCT Preparation** module across all 10 computing degree programmes.*

> **Independent Platform Notice:** SkillRaah is an independent, 100% free educational platform and is **not** affiliated with, sponsored by, or endorsed by the Higher Education Commission (HEC) of Pakistan.
>
> **Strictly Non-AI & 100% Free Policy:** SkillRaah contains **zero AI APIs**, zero AI-generated questions or explanations, zero automated AI evaluation, zero advertisements, and zero paid plans or subscriptions. All MCQs, study notes, scenarios, and Part B evaluations are manually authored, verified, and graded by human administrators and authorized reviewers.

---

## Table of Contents

1. [Brand Identity & Design System](#brand-identity--design-system)
2. [Landing Page Architecture](#landing-page-architecture)
3. [UI/UX & Accessibility Excellence](#uiux--accessibility-excellence)
4. [Student Portal Features](#student-portal-features)
5. [Admin & Reviewer CMS Features](#admin--reviewer-cms-features)
6. [Supported Degree Programmes & NSCT Structure](#supported-degree-programmes--nsct-structure)
7. [Application Route Map](#application-route-map)
8. [Database Architecture & Security](#database-architecture--security)
9. [Tech Stack](#tech-stack)
10. [Local Setup Instructions](#local-setup-instructions)
11. [Bulk MCQ Import Format (CSV & Excel)](#bulk-mcq-import-format-csv--excel)
12. [Deployment to Vercel](#deployment-to-vercel)

---

## Brand Identity & Design System

### Logo & Visual Marks
- **S-Pathway Brand Mark (`src/components/brand/skillraah-logo.tsx`):** A custom rounded S-shaped road with a dashed centerline and a teal destination milestone dot, symbolizing a student's structured path toward competence.
- **Variants:** `primary` (open S-pathway + `SkillRaah` wordmark), `icon` (mark only), `badge` (rounded `#2563EB` app icon), and `monochrome`.
- **Assets:** Custom SVG favicon (`src/app/icon.svg`) and dynamic Open Graph social preview card (`src/app/opengraph-image.tsx`, `1200×630`).

### Exact Color Palette (Light & Dark Themes)
Centralized via semantic CSS variables in `src/app/globals.css` and mapped to Tailwind CSS & shadcn/ui tokens.

| Role | CSS Token | Light Theme | Dark Theme |
|---|---|---:|---:|
| Page background | `--bg` | `#F8FAFC` | `#0B1120` |
| Card surface | `--surface` | `#FFFFFF` | `#131C31` |
| Border | `--border` | `#E2E8F0` | `#26334D` |
| Main text | `--text` | `#0F172A` | `#E2E8F0` |
| Secondary text | `--muted` | `#475569` | `#94A3B8` |
| Primary blue | `--primary` | `#2563EB` | `#60A5FA` |
| Text on primary | `--on-primary` | `#FFFFFF` | `#0B1120` |
| Accent teal | `--accent` | `#0F766E` | `#2DD4BF` |
| Success | `--success` | `#15803D` | `#4ADE80` |
| Warning | `--warning` | `#B45309` | `#FBBF24` |
| Error | `--error` | `#B91C1C` | `#F87171` |

### Theme Switcher
- Supports **Light**, **Dark**, and **System** appearance modes from the public navbar, student dashboard, and admin panel.
- Defaults to the user's operating system preference, persists in `localStorage`, and uses an inline pre-hydration script to prevent flash of unstyled content (FOUC).

---

## Landing Page Architecture

The public landing page (`src/app/page.tsx`) is structured as a clean, academic, conversion-focused introduction to SkillRaah and its NSCT Preparation module:

1. **Sticky Navigation Bar (`PublicNavbar`):** SkillRaah logo, `Home | Programmes | NSCT Preparation | Resources | About | FAQ | Log in | Get Started`, Light/Dark/System theme switcher, and a responsive mobile navigation drawer with Escape-key dismissal.
2. **Hero Section:**
   - Heading: **Your Path to Skills and Success.**
   - Subheading: *Learn, practice and prepare with confidence.*
   - Primary CTA: **Start Learning Free** (`/register`) and Secondary CTA: **Explore NSCT Preparation** (`#nsct-prep`).
   - Clean visual overview card highlighting SkillRaah's core pillars (NSCT Preparation, Part A MCQs, Part B Prompt Writing, Timed Mock Exams).
3. **Platform Highlights:** 8 real platform capabilities — *10 Degree Programmes*, *Common Computing Core*, *MCQ Practice*, *Timed Mock Examinations*, *Part B Prompt Writing*, *Learning Resources*, *Student Progress Tracking*, and *Completely Free Access* (zero fabricated statistics).
4. **Dedicated NSCT Preparation Section (`#nsct-prep`):**
   - Heading: **Prepare for NSCT with confidence.** with **Explore NSCT Prep** and **Start Practicing** CTAs.
   - **Part A Overview:** 75% Common Computing Core (all 10 core courses, 10% each) + 25% Programme Domain Core, 4 options, 1 verified correct answer, zero negative marking.
   - **Interactive Sample Question (`SampleQuestionCard`):** Visitors can select an option and immediately check the verified explanation right on the landing page.
   - **Part B Overview:** Realistic problem-solving scenarios (300–600 words) with the official 5-criterion manual evaluation rubric (20 / 25 / 25 / 20 / 10 = 100 marks).
5. **Supported Degree Programmes (`#programmes`):** All 10 computing degree programmes (BSCS, BSSE, BSAI, BSDS, BSCYS, BSBI, BSIS, BSMG, BSIT, BSCE).
6. **Resources, Mock Exams & Progress Tracking (`#resources`):** Structured Programme → Course → Topic learning hub, timed exam simulation, and data-driven analytics overview.
7. **About SkillRaah (`#about`):** Explains the meaning of "SkillRaah", the 100% free mission, the strictly non-AI commitment, and independent status.
8. **Frequently Asked Questions (`#faq`):** Clear answers on pricing, HEC independence, NSCT structure, manual Part B evaluation, and non-AI content verification.
9. **Closing Section:** **Your journey starts here.** with **Create Your Free Account** CTA.
10. **Footer (`PublicFooter`):** SkillRaah logo, platform description, quick links, NSCT Preparation module links, and independent non-HEC notice.

---

## UI/UX & Accessibility Excellence

### Polished Authentication Suite
All authentication screens (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`) include:
- **Consistent Top-Left Back Button (`AuthBackButton`):** Safely returns to the previous meaningful page or falls back to `/`, preventing users from getting trapped on auth screens.
- **Show/Hide Password Controls (`PasswordInput`):** Accessible `Eye` / `EyeOff` icon toggle on every password and confirm-password input without clearing typed input (`aria-label="Show password"` / `"Hide password"`).
- **Transparent Password Strength Meter (`PasswordStrength`):** Real-time rule checklist (8+ characters, uppercase, lowercase, number, special character) on Sign Up and Reset Password.
- **Validation & Safety:** Field-level inline error messages, duplicate-submit prevention, loading spinners, Terms of Use & Privacy Policy checkbox on Sign Up, and resend cooldown timers on Forgot Password and Email Verification.

### Platform-Wide Interaction & Accessibility Patterns
- **Navigation:** Breadcrumbs on nested student and admin routes, active sidebar indicators, responsive mobile drawers with close button and `Escape` key handling.
- **Standardized Components:** Unified button variants (`primary`, `secondary`, `outline`, `ghost`, `destructive`, `link`), form inputs, badges, and cards.
- **State Coverage:** Dedicated skeleton loaders (`loading.tsx`), helpful empty states with next actions, human-readable error states (never exposing raw database errors to students), and accessible toast notifications.
- **WCAG 2.2 AA & Responsive Design:** Semantic HTML, visible focus rings, screen-reader labels on icon buttons, status indicators paired with labels/icons (never color alone), and verified zero horizontal overflow across **375px**, **768px**, **1024px**, **1280px**, and **1440px** viewports.

---

## Student Portal Features

- **Student Dashboard (`/dashboard`):** Welcome banner, overall preparation progress, total questions attempted, correct/incorrect counts, accuracy %, study streak, recent mock exams, course-wise performance, weak topics, bookmarks, notifications, and quick actions.
- **Learning Management System (`/dashboard/courses`, `/dashboard/courses/[courseId]`, `/dashboard/topics/[topicId]`, `/dashboard/resources`):**
  - Hierarchy: `Programme → Course → Topic → Subtopic → Learning Resources`.
  - Shared Common Computing Core courses (not duplicated per programme) plus programme-specific domain courses.
  - Study notes, downloadable PDFs (served securely via Supabase Storage signed URLs), book references, external links, learning objectives, and 4-state topic mastery (`Not Started`, `In Progress`, `Completed`, `Needs Revision`).
- **Question Bank (`/dashboard/question-bank`):** Paginated, searchable MCQ browser with filters for programme, common/domain course, topic, difficulty (`Easy`, `Medium`, `Hard`), and Bloom's cognitive level (`Understand`, `Apply`, `Analyze`, `Evaluate`). Answers are verified server-side only after submission.
- **Interactive Practice Mode (`/dashboard/practice`, `/dashboard/practice/[attemptId]`):** Custom session configurator (programme, course, topic, difficulty, question count), one-question-at-a-time interface, instant server-checked feedback with explanation, bookmarking, and persisted topic-wise results.
- **Incorrect Answer Revision (`/dashboard/revision`):** Automatically surfaces previously missed questions with filters (course, topic, difficulty), repeated-mistake tracking, one-click revision practice, and mark-as-revised workflow.
- **Unified Bookmarks (`/dashboard/bookmarks`):** Save and organize questions, learning resources, and topics into custom revision lists with database-level duplicate prevention.
- **Full Mock Examinations (`/dashboard/exams`, `/dashboard/exams/[examId]`, `/dashboard/exams/attempt/[attemptId]`, `/dashboard/exams/results/[attemptId]`, `/dashboard/exam-history`):**
  - Supports **Part A Only** and **Full NSCT Mock (Part A + Part B)** exams.
  - Full-screen exam interface with server-authoritative countdown timer (`expires_at`), question palette (answered / unanswered / marked for review), clear selection, debounced autosave, refresh/reconnect recovery, automatic expiry submission, and **idempotent server-side scoring**.
  - Correct answers and explanations are strictly withheld until after submission.
- **Part B Preparation Centre (`/dashboard/part-b`, `/part-b/[scenarioId]`):**
  - Scenario library with difficulty/category filters, saved scenarios, and structured Part B learning guides.
  - Writing workspace with live word counter (recommended 300–600 words), writing timer, autosaved drafts, copy/print-to-PDF export, official 5-criterion rubric sidebar, and non-AI writing checklist.
  - **Unofficial Self-Assessment:** Students can self-score practice drafts against the 5 criteria (stored separately from official human reviewer evaluations) and compare against finalized reviewer marks once graded.
- **Advanced Performance Analytics (`/analytics`):** Recharts visualizations computed strictly from database records — accuracy over time, course-wise comparison, cognitive-level breakdown, topic mastery, mock exam history, study time, and weak/unattempted topics.
- **In-App Notifications (`/dashboard/notifications`):** Event-driven notifications (published materials, question sets, mock exams, completed Part B evaluations, reviewer feedback) with read/unread status and mark-all-as-read.
- **Profile Management (`/profile`):** Manage full name, university, degree programme, semester, graduation year, and profile avatar.

---

## Admin & Reviewer CMS Features

Protected by server-side authorization and 6-role granular RBAC (`super_admin`, `admin`, `content_manager`, `question_reviewer`, `part_b_evaluator`, `student`):

- **Admin Overview (`/admin`):** Platform-wide KPIs (registered students, active students, published questions, learning resources, mock exams, practice & exam attempts, pending Part B evaluations) and recent activity.
- **Student & Role Management (`/admin/students`):** Search/filter students by programme and assign/revoke administrative and reviewer roles with audit logging.
- **Programme, Course & Topic Management (`/admin/programmes`, `/admin/courses`, `/admin/topics`):** Manage all 10 programmes, syllabus versions, shared common-core courses, official domain courses, topics, subtopics, and learning outcomes.
- **Learning Resource Management (`/admin/resources`, `/admin/materials`):** Upload PDFs to Supabase Storage, author study notes, add book references and external links, assign to courses/topics, and control publish/visibility status.
- **Question Management & Review Workflow (`/admin/questions`, `/admin/questions/create`, `/admin/questions/[questionId]`, `/admin/reviews`):**
  - Full CRUD for MCQs (4 options, 1 correct answer, explanation, difficulty, cognitive level, graduate attribute, competency tags, source reference).
  - Enforced lifecycle: `Draft → Pending Review → Approved → Published → Archived`, with reviewer comments on rejections and server-side validation guaranteeing published MCQs have exactly 4 options and 1 correct answer.
- **Bulk Import & Export (`/admin/questions/import`, `/api/admin/questions/export`):** Upload `.csv` or `.xlsx` files with downloadable template, live preview, row-level validation errors (never silently discarding invalid rows), and Draft import summary.
- **Content Analytics & Quality Control (`/admin/content-analytics`, `/admin/quality`):** Programme/course/topic coverage gaps, pending review queues, missing explanations/references, and **non-AI duplicate question detection** using text normalization and token-similarity matching.
- **Mock Examination Builder & Analytics (`/admin/exams`, `/admin/exams/create`, `/admin/exams/[examId]`, `/admin/exams/[examId]/questions`, `/admin/exams/analytics`):** Configure duration, availability windows, attempt limits, eligible programmes, Part A/Part B sections, question assignment, publishing, and Recharts exam analytics (most-missed questions, programme/course averages).
- **Part B Scenario & Reviewer Grading Queue (`/admin/part-b`, `/admin/part-b/reviews`, `/admin/part-b/reviews/[attemptId]`):** Create/edit Part B scenarios, manage rubric versions, save draft evaluations, assign criterion-wise marks (20 / 25 / 25 / 20 / 10), select evaluation bands (`Distinguished`, `Proficient`, `Competent`, `Not Yet Competent`), and finalize feedback to notify students.

---

## Supported Degree Programmes & NSCT Structure

SkillRaah seeds all **10 computing degree programmes**:
1. BS Computer Science (`BSCS`)
2. BS Software Engineering (`BSSE`)
3. BS Artificial Intelligence (`BSAI`)
4. BS Data Science (`BSDS`)
5. BS Cyber Security (`BSCYS`)
6. BS Bioinformatics (`BSBI`)
7. BS Information Systems (`BSIS`)
8. BS Multimedia and Gaming (`BSMG`)
9. BS Information Technology (`BSIT`)
10. BS Computer Engineering (`BSCE`)

### Part A — Common Computing Core (75% of Part A, 10% per course)
1. Programming Fundamentals
2. Object-Oriented Programming
3. Database Systems
4. Data Structures
5. Information Security
6. Artificial Intelligence
7. Computer Networks
8. Software Engineering
9. Operating Systems
10. Analysis of Algorithms

*(Programme-specific Domain Core courses — 25% of Part A — are never invented and are imported directly by administrators from the official framework via the Admin CMS.)*

### Part B — Prompt Writing Rubric (100 Marks, Manual Human Evaluation Only)

| Evaluation Criterion | Max Marks |
|---|---:|
| Knowledge Application and Abstraction | 20 |
| Problem Identification and Formulation | 25 |
| Design and Evaluation | 25 |
| Tools, Techniques and Limitations | 20 |
| Prompt Craft and Verifiability | 10 |
| **Total** | **100** |

---

## Application Route Map

- **Public & Auth:** `/`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/auth/callback`
- **Student Portal:** `/dashboard`, `/programmes`, `/dashboard/courses`, `/dashboard/courses/[courseId]`, `/dashboard/topics/[topicId]`, `/dashboard/resources`, `/dashboard/question-bank`, `/dashboard/practice`, `/dashboard/practice/[attemptId]`, `/dashboard/revision`, `/dashboard/bookmarks`, `/dashboard/exams`, `/dashboard/exams/[examId]`, `/dashboard/exams/attempt/[attemptId]`, `/dashboard/exams/results/[attemptId]`, `/dashboard/exam-history`, `/dashboard/part-b`, `/part-b/[scenarioId]`, `/analytics`, `/dashboard/notifications`, `/profile`
- **Admin & Reviewer CMS:** `/admin`, `/admin/content-analytics`, `/admin/quality`, `/admin/students`, `/admin/programmes`, `/admin/courses`, `/admin/topics`, `/admin/resources`, `/admin/questions`, `/admin/questions/create`, `/admin/questions/[questionId]`, `/admin/questions/import`, `/admin/reviews`, `/admin/exams`, `/admin/exams/create`, `/admin/exams/[examId]`, `/admin/exams/[examId]/questions`, `/admin/exams/analytics`, `/admin/part-b`, `/admin/part-b/reviews`, `/admin/part-b/reviews/[attemptId]`
- **Key API Routes:** `/api/question-bank`, `/api/question-bank/check`, `/api/practice/start`, `/api/practice/[attemptId]`, `/api/practice/[attemptId]/check`, `/api/practice/[attemptId]/complete`, `/api/bookmarks/toggle`, `/api/exams/start`, `/api/exams/[attemptId]`, `/api/exams/[attemptId]/autosave`, `/api/exams/[attemptId]/submit`, `/api/storage/signed-url`, `/api/admin/questions/import`, `/api/admin/questions/export`, `/api/auth/logout`

---

## Database Architecture & Security

- **41+ Normalized PostgreSQL Tables** with UUID primary keys, foreign keys, indexes, `created_at`/`updated_at` timestamps, and unique constraints (including duplicate bookmark prevention).
- **Row Level Security (RLS):** Enabled across all tables — students can only read/write their own attempts, responses, drafts, self-assessments, bookmarks, and notifications; unpublished content and active exam answer keys are inaccessible to students.
- **Database Triggers & Hardening:**
  - Server-side publishing trigger enforces exactly 4 options and 1 correct answer per published MCQ.
  - Submitted exam attempts are immutable except via audited administrative actions.
  - Hardened `search_path` on trigger functions and revoked `anon`/`PUBLIC` execute grants on `SECURITY DEFINER` RPCs.
- **Zero Secrets in Client Code:** `SUPABASE_SERVICE_ROLE_KEY` is strictly server-only.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router, Server Components, Route Handlers, Middleware)
- **Language:** Strict TypeScript
- **Styling & UI:** Tailwind CSS, shadcn/ui (Radix UI + CVA), Lucide React
- **Charts:** Recharts
- **Parsing:** PapaParse (CSV) & SheetJS `xlsx` (Excel)
- **Validation:** Zod
- **Database, Auth & Storage:** Supabase PostgreSQL, Supabase Auth (`@supabase/ssr`), Supabase Storage
- **Deployment:** Vercel

---

## Local Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your Supabase project credentials:
```bash
cp .env.example .env.local
```
Required variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` *(server-only — never expose to client code)*
- `NEXT_PUBLIC_APP_URL` *(e.g. `http://localhost:3000`)*

### 3. Run Database Migrations & Seed Data
In your Supabase project's **SQL Editor** (or via Supabase CLI `supabase db push`), execute the SQL files in order:
1. `supabase/migrations/20260101000001_core_schema.sql` — Core 41 normalized tables and performance indexes.
2. `supabase/migrations/20260101000002_functions_triggers.sql` — `handle_new_user`, RBAC helpers, 4-option/1-correct MCQ publishing validation triggers, and submitted exam immutability triggers.
3. `supabase/migrations/20260101000003_rls_policies.sql` — Row Level Security policies and `avatars` / `learning-materials` storage buckets.
4. `supabase/migrations/20260101000004_phase2_lms_question_bank.sql` — Graduate attributes/competencies, resource publishing/visibility, unified bookmarks (`question`, `resource`, `topic`), `resource_progress`, `practice_attempts`, and `practice_responses`.
5. `supabase/migrations/20260101000005_phase3_exam_engine.sql` — Exam availability windows, attempt limits, programme eligibility, server-authoritative `expires_at`, Part B rubric versions, evaluation bands, and draft reviewer evaluations.
6. `supabase/migrations/20260101000006_phase4_part_b_analytics_rbac.sql` — 6-role granular RBAC, rich scenario metadata, `saved_scenarios`, `prompt_self_assessments`, `part_b_guides`, and 4-state `topic_mastery.progress_status`.
7. `supabase/migrations/20260101000007_security_hardening.sql` — Explicit `search_path` hardening on trigger functions and tightened `SECURITY DEFINER` RPC privileges.
8. `supabase/seed.sql` — Seeds roles, sample Pakistani universities, all 10 programmes, all 10 Common Computing Core courses, the official 5-criterion Part B rubric, SkillRaah platform identity settings, and clearly labeled `[Demo]` topics, notes, MCQs, Part B scenarios, and a diagnostic mock exam.

### 4. Promote Your First Admin Account
1. Register a normal account through `/register` and verify your email.
2. Run the following SQL in Supabase SQL Editor (replace with your email):
```sql
INSERT INTO public.user_roles (user_id, role_id)
SELECT p.id, r.id
FROM public.profiles p
JOIN public.roles r ON r.name IN ('super_admin', 'admin')
WHERE p.email = 'your-admin-email@example.com'
ON CONFLICT (user_id, role_id) DO NOTHING;
```

### 5. Run Locally
```bash
npm run dev
```
Open `http://localhost:3000`.

---

## Bulk MCQ Import Format (CSV & Excel)

Admins and content managers can download the template and bulk-import MCQs (`.csv` or `.xlsx`) at `/admin/questions/import` with live preview, row-level validation, and automatic `Draft` status:
```csv
question_text,option_a,option_b,option_c,option_d,correct_option,explanation,programme_code,course_code,topic_name,difficulty,cognitive_level,graduate_attribute,competency,source_reference
```

---

## Deployment to Vercel

1. Push the repository to GitHub.
2. Import the repository into [Vercel](https://vercel.com).
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `NEXT_PUBLIC_APP_URL` in Vercel Project Settings → Environment Variables.
4. In Supabase Dashboard → Authentication → URL Configuration, add your Vercel production domain and `https://your-domain.vercel.app/auth/callback` to Redirect URLs.
5. Deploy.
