import Link from 'next/link';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Award,
  BarChart3,
  BookOpen,
  Braces,
  Check,
  CheckCircle2,
  Clock,
  FilePenLine,
  Infinity as InfinityIcon,
  Layers,
  PenLine,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import { PublicNavbar } from '@/components/layout/public-navbar';
import { PublicFooter } from '@/components/layout/public-footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { SampleQuestionCard } from '@/components/landing/sample-question-card';
import { FaqAccordion } from '@/components/landing/faq-accordion';
import { InteractiveProgrammes } from '@/components/landing/interactive-programmes';
import { ScrollReveal } from '@/components/landing/scroll-reveal';
import { OFFICIAL_PART_B_RUBRIC } from '@/types/database';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Choose your programme',
    desc: 'Select your computing degree during sign up to align the 10 shared Common Computing Core courses with your domain track.',
  },
  {
    step: '02',
    title: 'Learn and practice',
    desc: 'Study verified notes and PDFs, practice topic-wise MCQs with explanations, and draft Part B responses with the official rubric.',
  },
  {
    step: '03',
    title: 'Test your preparation',
    desc: 'Sit full-screen timed mock examinations, review course-wise accuracy analytics, and revise weak topics before exam day.',
  },
];

const COMMON_CORE_COURSES = [
  'Programming Fundamentals',
  'Object-Oriented Programming',
  'Database Systems',
  'Data Structures',
  'Information Security',
  'Artificial Intelligence',
  'Computer Networks',
  'Software Engineering',
  'Operating Systems',
  'Analysis of Algorithms',
];

const PLATFORM_HIGHLIGHTS = [
  { type: 'text' as const, badge: '10', label: 'Degree programmes' },
  { type: 'icon' as const, icon: Braces, label: 'Common Computing Core' },
  { type: 'icon' as const, icon: Check, label: 'MCQ practice' },
  { type: 'icon' as const, icon: Clock, label: 'Timed mock examinations' },
  { type: 'icon' as const, icon: PenLine, label: 'Part B prompt writing' },
  { type: 'icon' as const, icon: BookOpen, label: 'Learning resources' },
  { type: 'icon' as const, icon: ArrowUpRight, label: 'Progress tracking' },
  { type: 'icon' as const, icon: InfinityIcon, label: 'Completely free access' },
];

const FAQS = [
  {
    q: 'What is SkillRaah?',
    a: 'SkillRaah combines "Skill" with "Raah" (راہ), meaning path or journey. It is a completely free digital learning and competency preparation platform helping Pakistani students build knowledge, practice effectively, and prepare for skill-based assessments.',
  },
  {
    q: 'Is SkillRaah completely free?',
    a: 'Yes. Every student can access all learning resources, MCQ practice banks, timed mock examinations, Part B prompt writing scenarios, and progress analytics for free—forever. Zero ads, zero subscriptions, zero paywalls.',
  },
  {
    q: 'Is SkillRaah affiliated with HEC Pakistan?',
    a: 'No. SkillRaah is an independent student learning platform. Our NSCT Preparation module is structured around public computing competency areas and is not affiliated with or endorsed by HEC.',
  },
  {
    q: 'Does SkillRaah use AI to generate questions or grade Part B?',
    a: 'No. SkillRaah is strictly non-AI. Every MCQ, explanation, study guide, and Part B rubric evaluation is manually created, verified, and reviewed by human educators and authorized reviewers.',
  },
  {
    q: 'How is the NSCT Preparation module structured?',
    a: 'It supports all 10 computing degree programmes with Part A (75% Common Computing Core across 10 shared courses + 25% Programme Domain Core, zero negative marking) and Part B (300–600 word Prompt Writing with manual 100-mark rubric review).',
  },
];

export default async function LandingPage() {
  let isAuthenticated = false;
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data } = await supabase.auth.getUser();
      isAuthenticated = Boolean(data.user);
    } catch {
      isAuthenticated = false;
    }
  }

  return (
    <div id="top" className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      <PublicNavbar isAuthenticated={isAuthenticated} />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-[#F2F6FF] dark:bg-[var(--bg)] py-16 sm:py-24">
          <div className="container">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <div className="mb-6 inline-flex items-center rounded-full bg-[var(--primary)]/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--primary)]">
                  01 / BUILT FOR PAKISTANI COMPUTING STUDENTS
                </div>
                <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-[var(--text)] sm:text-5xl lg:text-[3.5rem]">
                  Your Path to Skills
                  <span className="block text-[var(--primary)]">
                    and Success.
                  </span>
                </h1>
                <p className="mt-5 text-base font-bold text-[var(--text)] sm:text-lg">
                  Learn, practice and prepare with confidence.
                </p>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-[var(--muted)] sm:text-[15px]">
                  A free learning and NSCT preparation platform for students
                  across 10 computing degree programmes in Pakistan.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Button size="lg" className="rounded-xl px-6 shadow-sm" asChild>
                    <Link href={isAuthenticated ? '/dashboard' : '/register'}>
                      Start Learning Free
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="rounded-xl bg-[var(--surface)] px-6 shadow-xs"
                    asChild
                  >
                    <a href="#nsct-prep">
                      Explore NSCT Preparation
                      <ArrowDown className="h-4 w-4" />
                    </a>
                  </Button>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-[var(--accent)]">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    100% free
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    Human-reviewed
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    Independent
                  </span>
                </div>
              </div>

              {/* Right Dark Field Guide Card */}
              <div className="lg:col-span-6">
                <div className="rounded-2xl border border-[#1E293B] bg-[#0B1120] p-6 text-[#E2E8F0] shadow-xl dark:border-[var(--border)] dark:bg-[#131C31]">
                  {/* Card Top Bar */}
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.12em]">
                    <span className="text-[#60A5FA]">SKILLRAAH / FIELD GUIDE</span>
                    <span className="font-mono font-medium text-[#94A3B8]">
                      NSCT &middot; 01&mdash;03
                    </span>
                  </div>

                  {/* Stepped Pathway Visual */}
                  <div
                    className="mt-4 overflow-hidden rounded-xl border border-[#1E293B] bg-[#0F172A] px-4 py-6"
                    style={{
                      backgroundImage:
                        'radial-gradient(rgba(148, 163, 184, 0.16) 1px, transparent 1px)',
                      backgroundSize: '18px 18px',
                    }}
                  >
                    <svg
                      viewBox="0 0 460 120"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-auto w-full"
                      role="img"
                      aria-label="SkillRaah 3-step learning pathway from core concepts to proving skills"
                    >
                      <defs>
                        <filter
                          id="pathway-orb-glow"
                          x="-60%"
                          y="-60%"
                          width="220%"
                          height="220%"
                        >
                          <feGaussianBlur stdDeviation="3.2" result="blur" />
                          <feMerge>
                            <feMergeNode in="blur" />
                            <feMergeNode in="SourceGraphic" />
                          </feMerge>
                        </filter>
                      </defs>

                      {/* Main thick blue stepped pathway */}
                      <path
                        d="M 24 88 H 134 Q 154 88 154 68 V 52 Q 154 32 174 32 H 276 Q 296 32 296 52 V 64 Q 296 84 316 84 H 436"
                        stroke="#2563EB"
                        strokeWidth="22"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {/* Animated flowing dashed centerline */}
                      <path
                        d="M 24 88 H 134 Q 154 88 154 68 V 52 Q 154 32 174 32 H 276 Q 296 32 296 52 V 64 Q 296 84 316 84 H 436"
                        stroke="#93C5FD"
                        strokeOpacity="0.72"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeDasharray="4 7"
                        className="pathway-dash-flow"
                      />

                      {/* Traveling glowing progress orb along the pathway */}
                      <circle
                        r="4.5"
                        fill="#E0F2FE"
                        filter="url(#pathway-orb-glow)"
                      >
                        <animateMotion
                          dur="5s"
                          repeatCount="indefinite"
                          keyPoints="0;1"
                          keyTimes="0;1"
                          calcMode="linear"
                          path="M 24 88 H 134 Q 154 88 154 68 V 52 Q 154 32 174 32 H 276 Q 296 32 296 52 V 64 Q 296 84 316 84 H 410"
                        />
                      </circle>

                      {/* Milestone 01 */}
                      <circle
                        cx="58"
                        cy="88"
                        r="8"
                        fill="#FFFFFF"
                        fillOpacity="0.28"
                        className="pathway-beacon"
                      />
                      <circle cx="58" cy="88" r="6" fill="#FFFFFF" />

                      {/* Milestone 02 */}
                      <circle
                        cx="228"
                        cy="32"
                        r="8"
                        fill="#FFFFFF"
                        fillOpacity="0.28"
                        className="pathway-beacon pathway-beacon-delay-1"
                      />
                      <circle cx="228" cy="32" r="6" fill="#FFFFFF" />

                      {/* Milestone 03 — Teal destination node with sonar pulse */}
                      <circle
                        cx="410"
                        cy="84"
                        r="10"
                        fill="#2DD4BF"
                        fillOpacity="0.38"
                        className="pathway-beacon pathway-beacon-delay-2"
                      />
                      <circle
                        cx="410"
                        cy="84"
                        r="9"
                        fill="#2DD4BF"
                        stroke="#0B1120"
                        strokeWidth="3"
                      />
                    </svg>
                  </div>

                  {/* 3-Step Mini Cards */}
                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {[
                      { num: '01', title: 'Learn the core' },
                      { num: '02', title: 'Practice both parts' },
                      { num: '03', title: 'Prove your skills' },
                    ].map((step) => (
                      <div
                        key={step.num}
                        className="rounded-xl border border-[#1E293B] bg-[#131C31] px-3.5 py-3 dark:bg-[#0B1120]/70"
                      >
                        <p className="font-mono text-[11px] font-bold text-[#60A5FA]">
                          {step.num}
                        </p>
                        <p className="mt-1 text-xs font-semibold text-[#F8FAFC]">
                          {step.title}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Bottom Metadata Row */}
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] font-medium text-[#94A3B8]">
                    <span>Part A &middot; MCQs</span>
                    <span>Part B &middot; Prompt writing</span>
                    <span>Timed mock exams</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Platform Highlights Section */}
        <section className="border-y border-[var(--border)] bg-[var(--surface)] py-14">
          <div className="container">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text)] sm:text-3xl">
                Everything you need to prepare.
              </h2>
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--primary)]">
                01 / THE PLATFORM
              </span>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {PLATFORM_HIGHLIGHTS.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-[var(--primary)]/40"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)]/10 text-[var(--primary)]">
                    {item.type === 'text' ? (
                      <span className="text-xs font-extrabold">{item.badge}</span>
                    ) : (
                      <item.icon className="h-4 w-4" />
                    )}
                  </div>
                  <span className="text-sm font-semibold text-[var(--text)]">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How SkillRaah Works — 3-Step Visual Journey */}
        <section className="py-16">
          <div className="container">
            <ScrollReveal>
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text)] sm:text-3xl">
                    How SkillRaah works.
                  </h2>
                  <p className="mt-1.5 text-sm text-[var(--muted)]">
                    A focused three-step journey from syllabus fundamentals to exam readiness.
                  </p>
                </div>
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--primary)]">
                  02 / HOW IT WORKS
                </span>
              </div>

              <div className="grid gap-5 md:grid-cols-3">
                {HOW_IT_WORKS_STEPS.map((item) => (
                  <div
                    key={item.step}
                    className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--primary)]/50 hover:shadow-sm"
                  >
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] font-mono text-sm font-extrabold text-[var(--primary)]">
                      {item.step}
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-[var(--text)]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* Supported 10 Programmes — Interactive Explorer */}
        <section
          id="programmes"
          className="border-y border-[var(--border)] bg-[var(--surface)] py-16"
        >
          <div className="container">
            <ScrollReveal>
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text)] sm:text-3xl">
                    Explore all 10 computing programmes.
                  </h2>
                  <p className="mt-1.5 text-sm text-[var(--muted)]">
                    Hover or select a programme to preview its focus and shared Common Computing Core.
                  </p>
                </div>
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--primary)]">
                  03 / PROGRAMMES
                </span>
              </div>

              <InteractiveProgrammes isAuthenticated={isAuthenticated} />
            </ScrollReveal>
          </div>
        </section>

        {/* Dedicated NSCT Preparation Section */}
        <section id="nsct-prep" className="py-16">
          <div className="container space-y-12">
            <ScrollReveal>
              <div className="mx-auto max-w-3xl text-center">
                <Badge variant="default" className="mb-3">
                  04 / NSCT Preparation Module
                </Badge>
                <h2 className="text-3xl font-bold tracking-tight text-[var(--text)] sm:text-4xl">
                  Prepare for NSCT with confidence.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[var(--muted)] sm:text-base">
                  Two focused preparation tracks &mdash; Part A objective MCQs and Part B
                  scenario-based prompt writing &mdash; built for clarity and mastery.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <Button asChild>
                    <Link href={isAuthenticated ? '/dashboard/exams' : '/register'}>
                      Explore NSCT Prep
                    </Link>
                  </Button>
                  <Button variant="outline" asChild>
                    <Link href={isAuthenticated ? '/dashboard/practice' : '/register'}>
                      Start Practicing
                    </Link>
                  </Button>
                </div>
              </div>
            </ScrollReveal>

            {/* Part A & 10 Common Core Courses */}
            <div className="grid items-start gap-10 lg:grid-cols-2">
              <div>
                <Badge variant="default" className="mb-3">
                  Part A &mdash; Multiple Choice Questions
                </Badge>
                <h3 className="text-2xl font-bold tracking-tight text-[var(--text)]">
                  75% Common Computing Core + 25% Domain Core
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                  Every MCQ is manually authored, reviewed, and published with
                  four options, one verified correct answer, explanations, and
                  zero negative marking.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-[var(--text)]">
                  {[
                    '10 shared Common Computing Core courses (10% weight each)',
                    'Programme-specific Domain Core course support',
                    'Interactive 1-by-1 practice mode & incorrect revision queue',
                    'Full-screen mock exams with server-synchronized timers',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Layers className="h-5 w-5 text-[var(--primary)]" />
                    The 10 Common Computing Core Courses
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid gap-2.5 sm:grid-cols-2">
                  {COMMON_CORE_COURSES.map((course, idx) => (
                    <div
                      key={course}
                      className="flex items-center gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-medium text-[var(--text)]"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--primary-soft)] text-xs font-bold text-[var(--primary)]">
                        {idx + 1}
                      </span>
                      <span className="truncate">{course}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            {/* Interactive Sample Question */}
            <div id="sample-question" className="space-y-4 pt-4">
              <div className="text-center">
                <h3 className="text-xl font-bold text-[var(--text)]">
                  Try a Sample NSCT Question
                </h3>
              </div>
              <SampleQuestionCard isAuthenticated={isAuthenticated} />
            </div>

            {/* Part B Prompt Writing */}
            <div className="grid items-start gap-10 pt-4 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Award className="h-5 w-5 text-[var(--accent)]" />
                    Official 5-Criterion Part B Rubric (100 Marks)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-hidden rounded-lg border border-[var(--border)]">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[var(--surface-subtle)] text-xs uppercase text-[var(--muted)]">
                        <tr>
                          <th className="px-4 py-2.5">Criterion</th>
                          <th className="px-4 py-2.5 text-right">Weight</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)]">
                        {OFFICIAL_PART_B_RUBRIC.map((c) => (
                          <tr key={c.key}>
                            <td className="px-4 py-3 font-medium text-[var(--text)]">
                              {c.title}
                            </td>
                            <td className="px-4 py-3 text-right font-bold text-[var(--primary)]">
                              {c.weight}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              <div>
                <Badge variant="accent" className="mb-3">
                  Part B &mdash; Prompt Writing
                </Badge>
                <h3 className="text-2xl font-bold tracking-tight text-[var(--text)]">
                  Scenario-Based Writing &amp; Human Rubric Review
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                  Draft 300&ndash;600 word structured technical prompts with a
                  built-in writing timer, draft autosave, unofficial rubric
                  self-assessment, and manual evaluation by authorized human
                  reviewers.
                </p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                    <FilePenLine className="h-5 w-5 text-[var(--primary)]" />
                    <h4 className="mt-2 text-sm font-semibold text-[var(--text)]">
                      Focused Workspace
                    </h4>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      Word counter, 7-step non-AI checklist, and PDF export.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                    <ShieldCheck className="h-5 w-5 text-[var(--accent)]" />
                    <h4 className="mt-2 text-sm font-semibold text-[var(--text)]">
                      Manual Evaluators
                    </h4>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      Criterion-wise marks and bands from human reviewers.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Learning Resources & About SkillRaah */}
        <section
          id="resources"
          className="border-t border-[var(--border)] bg-[var(--surface)] py-16"
        >
          <div className="container space-y-12">
            <div className="grid gap-6 md:grid-cols-3">
              <Card>
                <CardHeader>
                  <BookOpen className="h-6 w-6 text-[var(--primary)]" />
                  <CardTitle className="mt-2">Learning Resources</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-[var(--muted)]">
                  Structured syllabus hierarchy with study notes, downloadable
                  PDFs, textbook references, and 4-state topic progress tracking.
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <Timer className="h-6 w-6 text-[var(--accent)]" />
                  <CardTitle className="mt-2">Timed Mock Examinations</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-[var(--muted)]">
                  Full-screen exam runner with server-synchronized countdown
                  timers, question navigation palette, and secure server-side scoring.
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <BarChart3 className="h-6 w-6 text-[var(--success)]" />
                  <CardTitle className="mt-2">Student Progress Tracking</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-[var(--muted)]">
                  Course-wise accuracy, Bloom&apos;s cognitive breakdown, study
                  streaks, and automatic incorrect-answer revision queues.
                </CardContent>
              </Card>
            </div>

            <Card id="about" className="p-6 sm:p-8">
              <div className="mx-auto max-w-3xl text-center">
                <Badge variant="secondary" className="mb-3">
                  About SkillRaah
                </Badge>
                <h2 className="text-2xl font-bold text-[var(--text)]">
                  Why &ldquo;SkillRaah&rdquo;?
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[var(--muted)] sm:text-base">
                  SkillRaah combines <strong>Skill</strong> with{' '}
                  <strong>Raah (راہ)</strong>, meaning path or journey. It
                  represents every student&apos;s structured journey toward
                  building academic foundations, practicing rigorously, and
                  proving real-world competence&mdash;completely free of cost,
                  advertisements, or AI shortcuts.
                </p>
              </div>
            </Card>
          </div>
        </section>

        {/* FAQ */}
        <section
          id="faq"
          className="border-t border-[var(--border)] bg-[var(--surface)] py-16"
        >
          <div className="container">
            <div className="mx-auto max-w-3xl">
              <h2 className="text-center text-3xl font-bold tracking-tight text-[var(--text)]">
                Frequently Asked Questions
              </h2>
              <p className="mt-2 text-center text-sm text-[var(--muted)]">
                Click any question below to expand the answer.
              </p>
              <FaqAccordion items={FAQS} />
            </div>
          </div>
        </section>

        {/* Closing Section */}
        <section className="border-t border-[#1E293B] bg-[#0F172A] py-12 text-white">
          <div className="container flex flex-col items-center justify-between gap-6 text-center sm:flex-row sm:text-left">
            <div>
              <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
                Your journey starts here.
              </h2>
              <p className="mt-1.5 text-sm text-[#CBD5E1] sm:text-base">
                Build your knowledge, strengthen your skills and move forward with
                confidence.
              </p>
            </div>
            <Link
              href={isAuthenticated ? '/dashboard' : '/register'}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#FFFFFF] px-6 py-3 text-sm font-bold text-[#0B1120] shadow-sm transition-colors hover:bg-[#E2E8F0]"
            >
              {isAuthenticated ? 'Open Dashboard' : 'Create Your Free Account'}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
