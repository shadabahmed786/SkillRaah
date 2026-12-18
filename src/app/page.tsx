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
        <section className="py-12 sm:py-20 lg:py-28">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="min-w-0 lg:col-span-6">
                <div className="mb-5 inline-flex max-w-full items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--primary)] shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:mb-6 sm:px-3.5 sm:text-[11px] sm:tracking-[0.1em]">
                  01 / BUILT FOR PAKISTANI COMPUTING STUDENTS
                </div>
                <h1 className="font-heading text-[clamp(2rem,7vw,3.5rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-[var(--text)]">
                  Your Path to Skills
                  <span className="block text-[var(--primary)]">
                    and Success.
                  </span>
                </h1>
                <p className="mt-6 text-base font-semibold tracking-tight text-[var(--text)] sm:text-lg">
                  Learn, practice and prepare with confidence.
                </p>
                <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-[var(--muted)] sm:text-base">
                  A free learning and NSCT preparation platform for students
                  across 10 computing degree programmes in Pakistan.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Button
                    size="lg"
                    className="group h-12 rounded-full px-6 text-sm font-semibold shadow-[0_2px_6px_rgba(37,99,235,0.22),0_8px_20px_-6px_rgba(37,99,235,0.3)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_4px_10px_rgba(37,99,235,0.28),0_12px_24px_-6px_rgba(37,99,235,0.35)] active:translate-y-0 active:scale-[0.98]"
                    asChild
                  >
                    <Link href={isAuthenticated ? '/dashboard' : '/register'}>
                      Start Learning Free
                      <ArrowUpRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </Link>
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="group h-12 rounded-full border-[var(--border)] bg-[var(--surface)] px-6 text-sm font-semibold shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--primary)]/40 hover:bg-[var(--surface)] hover:shadow-[0_6px_16px_-8px_rgba(15,23,42,0.12)] active:translate-y-0 active:scale-[0.98]"
                    asChild
                  >
                    <a href="#nsct-prep">
                      Explore NSCT Preparation
                      <ArrowDown className="h-4 w-4 transition-transform duration-150 group-hover:translate-y-0.5" />
                    </a>
                  </Button>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--border)]/80 pt-6 text-xs font-semibold text-[var(--muted)]">
                  <span className="inline-flex items-center gap-1.5 text-[var(--text)]">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                    100% free
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[var(--text)]">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                    Human-reviewed
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[var(--text)]">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                    Independent
                  </span>
                </div>
              </div>

              {/* Right Dark Field Guide Showcase Card */}
              <div className="min-w-0 lg:col-span-6">
                <div className="rounded-2xl border border-[#1E293B] bg-[#0B1120] p-6 text-[#E2E8F0] shadow-[0_24px_60px_-24px_rgba(15,23,42,0.5)] ring-1 ring-inset ring-white/10 dark:border-[var(--border)] dark:bg-[#111827] sm:p-7">
                  {/* Card Top Bar */}
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em]">
                    <span className="inline-flex items-center gap-2 text-[#60A5FA]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#2DD4BF]" />
                      SKILLRAAH / FIELD GUIDE
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#94A3B8]">
                      NSCT &middot; 01&mdash;03
                    </span>
                  </div>

                  {/* Stepped Pathway Visual */}
                  <div
                    className="mt-5 overflow-hidden rounded-xl border border-white/10 bg-[#0F172A] px-4 py-6"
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
                        className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3 transition-colors duration-150 hover:border-white/20 hover:bg-white/[0.07]"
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
                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-white/10 pt-4 text-[11px] font-medium text-[#94A3B8]">
                    <span>Part A &middot; MCQs</span>
                    <span>Part B &middot; Prompt writing</span>
                    <span>Timed mock exams</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Platform Highlights Section — Minimal Icon-Tile Cards */}
        <section className="border-y border-[var(--border)] bg-[var(--surface)] py-20 sm:py-24">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <h2 className="font-heading text-2xl font-extrabold tracking-[-0.025em] text-[var(--text)] sm:text-3xl lg:text-[2rem]">
                Everything you need to prepare.
              </h2>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--primary)]">
                01 / THE PLATFORM
              </span>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {PLATFORM_HIGHLIGHTS.map((item) => (
                <div
                  key={item.label}
                  className="group flex h-full items-center gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--bg)]/55 px-4 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--primary)]/40 hover:bg-[var(--surface)] hover:shadow-[0_10px_24px_-14px_rgba(15,23,42,0.14)]"
                >
                  <div
                    className={
                      item.type === 'text'
                        ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)] text-[var(--on-primary)] shadow-[0_2px_8px_rgba(37,99,235,0.25)]'
                        : 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--primary)] transition-colors duration-200 group-hover:border-transparent group-hover:bg-[var(--primary-soft)]'
                    }
                  >
                    {item.type === 'text' ? (
                      <span className="font-mono text-xs font-extrabold">{item.badge}</span>
                    ) : (
                      <item.icon className="h-[18px] w-[18px] transition-transform duration-200 group-hover:scale-105" />
                    )}
                  </div>
                  <span className="text-sm font-semibold leading-snug text-[var(--text)]">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How SkillRaah Works — Tonal Trio Journey Cards */}
        <section className="py-20 sm:py-24">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="font-heading text-2xl font-extrabold tracking-[-0.025em] text-[var(--text)] sm:text-3xl lg:text-[2rem]">
                    How SkillRaah works.
                  </h2>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--muted)] sm:text-[15px]">
                    A focused three-step journey from syllabus fundamentals to exam readiness.
                  </p>
                </div>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--primary)]">
                  02 / HOW IT WORKS
                </span>
              </div>

              <div className="grid gap-5 md:grid-cols-3">
                {HOW_IT_WORKS_STEPS.map((item, idx) => {
                  const isDarkFeatured = idx === 1;
                  const isAccentTinted = idx === 2;
                  const progressWidth = idx === 0 ? 'w-1/3' : idx === 1 ? 'w-2/3' : 'w-full';

                  return (
                    <div
                      key={item.step}
                      className={
                        isDarkFeatured
                          ? 'flex h-full flex-col justify-between rounded-2xl border border-[#1E293B] bg-[#0B1120] p-7 text-white shadow-[0_18px_40px_-22px_rgba(15,23,42,0.55)] ring-1 ring-inset ring-white/10 transition-transform duration-200 hover:-translate-y-1 dark:border-[var(--primary)]/40 dark:bg-[#131C31]'
                          : isAccentTinted
                          ? 'flex h-full flex-col justify-between rounded-2xl border border-[var(--accent)]/25 bg-[var(--accent-soft)] p-7 shadow-[0_4px_16px_-10px_rgba(15,118,110,0.14)] transition-all duration-200 hover:-translate-y-1 hover:border-[var(--accent)]/45 hover:shadow-[0_12px_28px_-14px_rgba(15,118,110,0.2)]'
                          : 'flex h-full flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-7 shadow-[0_4px_16px_-10px_rgba(15,23,42,0.08)] transition-all duration-200 hover:-translate-y-1 hover:border-[var(--primary)]/40 hover:shadow-[0_12px_28px_-14px_rgba(15,23,42,0.14)]'
                      }
                    >
                      <div>
                        <span
                          className={
                            isDarkFeatured
                              ? 'inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 font-mono text-xs font-bold text-[#60A5FA]'
                              : isAccentTinted
                              ? 'inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface)] font-mono text-xs font-bold text-[var(--accent)] shadow-[0_1px_2px_rgba(15,23,42,0.05)]'
                              : 'inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] font-mono text-xs font-bold text-[var(--primary)]'
                          }
                        >
                          {item.step}
                        </span>
                        <h3
                          className={
                            isDarkFeatured
                              ? 'mt-5 font-heading text-lg font-bold tracking-tight text-white'
                              : 'mt-5 font-heading text-lg font-bold tracking-tight text-[var(--text)]'
                          }
                        >
                          {item.title}
                        </h3>
                        <p
                          className={
                            isDarkFeatured
                              ? 'mt-2.5 text-sm leading-relaxed text-[#CBD5E1]'
                              : 'mt-2.5 text-sm leading-relaxed text-[var(--muted)]'
                          }
                        >
                          {item.desc}
                        </p>
                      </div>

                      {/* Subtle step progression bar */}
                      <div
                        className={
                          isDarkFeatured
                            ? 'mt-7 h-1 w-full overflow-hidden rounded-full bg-white/10'
                            : isAccentTinted
                            ? 'mt-7 h-1 w-full overflow-hidden rounded-full bg-[var(--accent)]/15'
                            : 'mt-7 h-1 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]'
                        }
                      >
                        <div
                          className={
                            isDarkFeatured
                              ? `h-full rounded-full bg-[#60A5FA] ${progressWidth}`
                              : isAccentTinted
                              ? `h-full rounded-full bg-[var(--accent)] ${progressWidth}`
                              : `h-full rounded-full bg-[var(--primary)] ${progressWidth}`
                          }
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* Supported 10 Programmes — Interactive Explorer */}
        <section
          id="programmes"
          className="border-y border-[var(--border)] bg-[var(--surface)] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="font-heading text-2xl font-extrabold tracking-[-0.025em] text-[var(--text)] sm:text-3xl lg:text-[2rem]">
                    Explore all 10 computing programmes.
                  </h2>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--muted)] sm:text-[15px]">
                    Hover or select a programme to preview its focus and shared Common Computing Core.
                  </p>
                </div>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--primary)]">
                  03 / PROGRAMMES
                </span>
              </div>

              <InteractiveProgrammes isAuthenticated={isAuthenticated} />
            </ScrollReveal>
          </div>
        </section>

        {/* Dedicated NSCT Preparation Section */}
        <section id="nsct-prep" className="py-20 sm:py-24 lg:py-28">
          <div className="mx-auto max-w-[1200px] space-y-16 px-5 sm:px-6 lg:space-y-20 lg:px-8">
            <ScrollReveal>
              <div className="mx-auto max-w-2xl text-center">
                <span className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--primary)] shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                  04 / NSCT Preparation Module
                </span>
                <h2 className="mt-4 font-heading text-3xl font-extrabold tracking-[-0.03em] text-[var(--text)] sm:text-4xl">
                  Prepare for NSCT with confidence.
                </h2>
                <p className="mt-3.5 text-sm leading-relaxed text-[var(--muted)] sm:text-base">
                  Two focused preparation tracks &mdash; Part A objective MCQs and Part B
                  scenario-based prompt writing &mdash; built for clarity and mastery.
                </p>
                <div className="mt-7 flex flex-wrap justify-center gap-3">
                  <Button
                    asChild
                    className="h-11 rounded-full px-6 text-sm font-semibold shadow-[0_2px_8px_rgba(37,99,235,0.2)] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_6px_16px_rgba(37,99,235,0.28)] active:translate-y-0 active:scale-[0.98]"
                  >
                    <Link href={isAuthenticated ? '/dashboard/exams' : '/register'}>
                      Explore NSCT Prep
                    </Link>
                  </Button>
                  <Button
                    variant="outline"
                    asChild
                    className="h-11 rounded-full border-[var(--border)] bg-[var(--surface)] px-6 text-sm font-semibold shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--primary)]/40 hover:shadow-[0_6px_16px_-8px_rgba(15,23,42,0.12)] active:translate-y-0 active:scale-[0.98]"
                  >
                    <Link href={isAuthenticated ? '/dashboard/practice' : '/register'}>
                      Start Practicing
                    </Link>
                  </Button>
                </div>
              </div>
            </ScrollReveal>

            {/* Part A & 10 Common Core Courses */}
            <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="min-w-0 lg:col-span-5">
                <span className="inline-flex items-center rounded-full bg-[var(--primary-soft)] px-3 py-1 text-xs font-semibold text-[var(--primary)]">
                  Part A &mdash; Multiple Choice Questions
                </span>
                <h3 className="mt-4 font-heading text-2xl font-bold leading-snug tracking-[-0.02em] text-[var(--text)]">
                  75% Common Computing Core + 25% Domain Core
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                  Every MCQ is manually authored, reviewed, and published with
                  four options, one verified correct answer, explanations, and
                  zero negative marking.
                </p>

                {/* Metrics Split Card */}
                <div className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[0_4px_16px_-10px_rgba(15,23,42,0.08)]">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="inline-flex items-center gap-1.5 text-[var(--primary)]">
                      <span className="h-2 w-2 rounded-full bg-[var(--primary)]" />
                      75% Common Core
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[var(--accent)]">
                      <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                      25% Domain Core
                    </span>
                  </div>
                  <div className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                    <div className="h-full w-3/4 bg-[var(--primary)]" />
                    <div className="h-full w-1/4 bg-[var(--accent)]" />
                  </div>
                </div>

                <ul className="mt-6 space-y-3 text-sm text-[var(--text)]">
                  {[
                    '10 shared Common Computing Core courses (10% weight each)',
                    'Programme-specific Domain Core course support',
                    'Interactive 1-by-1 practice mode & incorrect revision queue',
                    'Full-screen mock exams with server-synchronized timers',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" />
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_10px_30px_-16px_rgba(15,23,42,0.1)] sm:p-7 lg:col-span-7">
                <div className="flex items-center gap-3 border-b border-[var(--border)] pb-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
                    <Layers className="h-[18px] w-[18px]" />
                  </div>
                  <h4 className="font-heading text-base font-bold tracking-tight text-[var(--text)]">
                    The 10 Common Computing Core Courses
                  </h4>
                </div>
                <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                  {COMMON_CORE_COURSES.map((course, idx) => (
                    <div
                      key={course}
                      className="group flex min-w-0 items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)]/60 px-3.5 py-2.5 text-sm font-medium text-[var(--text)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--primary)]/40 hover:bg-[var(--surface)] hover:shadow-[0_4px_12px_-6px_rgba(15,23,42,0.1)]"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] font-mono text-[11px] font-bold tabular-nums text-[var(--primary)] transition-colors duration-150 group-hover:border-transparent group-hover:bg-[var(--primary)] group-hover:text-[var(--on-primary)]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="min-w-0 truncate">{course}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Interactive Sample Question */}
            <div id="sample-question" className="space-y-6 pt-2">
              <div className="text-center">
                <h3 className="font-heading text-2xl font-bold tracking-[-0.02em] text-[var(--text)]">
                  Try a Sample NSCT Question
                </h3>
              </div>
              <SampleQuestionCard isAuthenticated={isAuthenticated} />
            </div>

            {/* Part B Prompt Writing */}
            <div className="grid items-start gap-10 pt-2 lg:grid-cols-12 lg:gap-12">
              <div className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_10px_30px_-16px_rgba(15,23,42,0.1)] sm:p-7 lg:col-span-6">
                <div className="flex items-center gap-3 pb-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Award className="h-[18px] w-[18px]" />
                  </div>
                  <h4 className="font-heading text-base font-bold tracking-tight text-[var(--text)]">
                    Official 5-Criterion Part B Rubric (100 Marks)
                  </h4>
                </div>

                <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[var(--surface-subtle)]/75 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      <tr>
                        <th className="px-4 py-3">Criterion</th>
                        <th className="px-4 py-3 text-right">Weight</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] bg-[var(--surface)]">
                      {OFFICIAL_PART_B_RUBRIC.map((c) => (
                        <tr
                          key={c.key}
                          className="transition-colors hover:bg-[var(--bg)]/65"
                        >
                          <td className="px-4 py-3.5 font-medium text-[var(--text)]">
                            {c.title}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="inline-flex items-center justify-end gap-2.5">
                              <span className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-[var(--surface-subtle)] sm:inline-block">
                                <span
                                  className="block h-full rounded-full bg-[var(--primary)]"
                                  style={{ width: `${Math.min(100, c.weight * 3)}%` }}
                                />
                              </span>
                              <span className="font-mono font-bold tabular-nums text-[var(--primary)]">
                                {c.weight}
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="min-w-0 lg:col-span-6">
                <span className="inline-flex items-center rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
                  Part B &mdash; Prompt Writing
                </span>
                <h3 className="mt-4 font-heading text-2xl font-bold leading-snug tracking-[-0.02em] text-[var(--text)]">
                  Scenario-Based Writing &amp; Human Rubric Review
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                  Draft 300&ndash;600 word structured technical prompts with a
                  built-in writing timer, draft autosave, unofficial rubric
                  self-assessment, and manual evaluation by authorized human
                  reviewers.
                </p>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="group flex h-full flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_4px_16px_-10px_rgba(15,23,42,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--primary)]/40 hover:shadow-[0_10px_24px_-12px_rgba(15,23,42,0.14)]">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] transition-colors duration-200 group-hover:bg-[var(--primary)] group-hover:text-[var(--on-primary)]">
                      <FilePenLine className="h-[18px] w-[18px]" />
                    </div>
                    <h4 className="mt-4 text-sm font-bold text-[var(--text)]">
                      Focused Workspace
                    </h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)]">
                      Word counter, 7-step non-AI checklist, and PDF export.
                    </p>
                  </div>
                  <div className="group flex h-full flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_4px_16px_-10px_rgba(15,23,42,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent)]/45 hover:shadow-[0_10px_24px_-12px_rgba(15,23,42,0.14)]">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] transition-colors duration-200 group-hover:bg-[var(--accent)] group-hover:text-white">
                      <ShieldCheck className="h-[18px] w-[18px]" />
                    </div>
                    <h4 className="mt-4 text-sm font-bold text-[var(--text)]">
                      Manual Evaluators
                    </h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)]">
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
          className="border-t border-[var(--border)] bg-[var(--surface)] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-[1200px] space-y-12 px-5 sm:px-6 lg:px-8">
            <div className="grid gap-5 md:grid-cols-3">
              <div className="group flex h-full flex-col rounded-2xl border border-[var(--border)] bg-[var(--bg)]/55 p-7 shadow-[0_4px_16px_-10px_rgba(15,23,42,0.07)] transition-all duration-200 hover:-translate-y-1 hover:border-[var(--primary)]/40 hover:bg-[var(--surface)] hover:shadow-[0_14px_30px_-14px_rgba(15,23,42,0.14)]">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] transition-colors duration-200 group-hover:bg-[var(--primary)] group-hover:text-[var(--on-primary)]">
                  <BookOpen className="h-5 w-5" />
                </div>
                <h3 className="mt-5 font-heading text-lg font-bold tracking-tight text-[var(--text)]">
                  Learning Resources
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
                  Structured syllabus hierarchy with study notes, downloadable
                  PDFs, textbook references, and 4-state topic progress tracking.
                </p>
              </div>

              <div className="group flex h-full flex-col rounded-2xl border border-[var(--border)] bg-[var(--bg)]/55 p-7 shadow-[0_4px_16px_-10px_rgba(15,23,42,0.07)] transition-all duration-200 hover:-translate-y-1 hover:border-[var(--accent)]/45 hover:bg-[var(--surface)] hover:shadow-[0_14px_30px_-14px_rgba(15,23,42,0.14)]">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] transition-colors duration-200 group-hover:bg-[var(--accent)] group-hover:text-white">
                  <Timer className="h-5 w-5" />
                </div>
                <h3 className="mt-5 font-heading text-lg font-bold tracking-tight text-[var(--text)]">
                  Timed Mock Examinations
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
                  Full-screen exam runner with server-synchronized countdown
                  timers, question navigation palette, and secure server-side scoring.
                </p>
              </div>

              <div className="group flex h-full flex-col rounded-2xl border border-[var(--border)] bg-[var(--bg)]/55 p-7 shadow-[0_4px_16px_-10px_rgba(15,23,42,0.07)] transition-all duration-200 hover:-translate-y-1 hover:border-[var(--success)]/45 hover:bg-[var(--surface)] hover:shadow-[0_14px_30px_-14px_rgba(15,23,42,0.14)]">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--success-soft)] text-[var(--success)] transition-colors duration-200 group-hover:bg-[var(--success)] group-hover:text-white">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <h3 className="mt-5 font-heading text-lg font-bold tracking-tight text-[var(--text)]">
                  Student Progress Tracking
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
                  Course-wise accuracy, Bloom&apos;s cognitive breakdown, study
                  streaks, and automatic incorrect-answer revision queues.
                </p>
              </div>
            </div>

            {/* Editorial Highlight Card */}
            <div
              id="about"
              className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-8 shadow-[0_6px_24px_-14px_rgba(15,23,42,0.08)] sm:p-12"
            >
              <div className="mx-auto max-w-2xl text-center">
                <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-[var(--primary)]" />
                <span className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1 text-xs font-semibold text-[var(--muted)]">
                  About SkillRaah
                </span>
                <h2 className="mt-4 font-heading text-2xl font-extrabold tracking-[-0.025em] text-[var(--text)] sm:text-3xl">
                  Why &ldquo;SkillRaah&rdquo;?
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-[var(--muted)] sm:text-base">
                  SkillRaah combines <strong className="font-semibold text-[var(--text)]">Skill</strong> with{' '}
                  <strong className="font-semibold text-[var(--text)]">Raah (راہ)</strong>, meaning path or journey. It
                  represents every student&apos;s structured journey toward
                  building academic foundations, practicing rigorously, and
                  proving real-world competence&mdash;completely free of cost,
                  advertisements, or AI shortcuts.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section
          id="faq"
          className="border-t border-[var(--border)] bg-[var(--bg)] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl">
              <div className="text-center">
                <h2 className="font-heading text-3xl font-extrabold tracking-[-0.025em] text-[var(--text)] sm:text-4xl">
                  Frequently Asked Questions
                </h2>
                <p className="mt-2.5 text-sm text-[var(--muted)] sm:text-[15px]">
                  Click any question below to expand the answer.
                </p>
              </div>
              <FaqAccordion items={FAQS} />
            </div>
          </div>
        </section>

        {/* Contained Premium Closing CTA Card */}
        <section className="bg-[var(--bg)] pb-20 pt-4 sm:pb-24">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
            <div
              className="flex flex-col items-center justify-between gap-6 rounded-3xl border border-[#1E293B] bg-[#0B1120] px-6 py-12 text-center text-white shadow-[0_24px_60px_-24px_rgba(15,23,42,0.5)] ring-1 ring-inset ring-white/10 sm:flex-row sm:px-10 sm:py-14 sm:text-left lg:px-14"
              style={{
                backgroundImage:
                  'radial-gradient(rgba(148, 163, 184, 0.12) 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }}
            >
              <div className="max-w-xl">
                <h2 className="font-heading text-2xl font-extrabold tracking-[-0.025em] text-white sm:text-3xl">
                  Your journey starts here.
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
                  Build your knowledge, strengthen your skills and move forward with
                  confidence.
                </p>
              </div>
              <Link
                href={isAuthenticated ? '/dashboard' : '/register'}
                className="group inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-[#FFFFFF] px-7 text-sm font-semibold text-[#0B1120] shadow-[0_4px_16px_rgba(0,0,0,0.2)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F1F5F9] active:translate-y-0 active:scale-[0.98]"
              >
                {isAuthenticated ? 'Open Dashboard' : 'Create Your Free Account'}
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
