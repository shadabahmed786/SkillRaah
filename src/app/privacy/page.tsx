import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft } from 'lucide-react';
import { PublicNavbar } from '@/components/layout/public-navbar';
import { PublicFooter } from '@/components/layout/public-footer';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How SkillRaah collects, uses, and protects student account and preparation data.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      <PublicNavbar />
      <main className="container max-w-3xl flex-1 py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to SkillRaah
        </Link>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[var(--text)]">
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs text-[var(--muted)]">
          Last updated: {new Date().getFullYear()} &bull; SkillRaah (Independent Free Educational Platform)
        </p>

        <div className="mt-8 space-y-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-sm leading-relaxed text-[var(--muted)] sm:p-8">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-[var(--text)]">
              1. What Information We Collect
            </h2>
            <p>
              When you create a free SkillRaah account, we store your email address,
              full name, selected university, degree programme, semester, graduation
              year, and optional profile avatar. As you study, we store your practice
              attempts, mock exam responses, Part B drafts/submissions, bookmarks,
              and topic progress so your dashboard and analytics stay accurate.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[var(--text)]">
              2. How We Use Your Data
            </h2>
            <p>
              Your data is used strictly to operate SkillRaah: authenticating your
              account, saving your exam and practice history, computing your
              performance analytics, delivering human reviewer feedback on Part B
              responses, and responding to feedback or bug reports you submit.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[var(--text)]">
              3. Zero Ads, Zero Data Selling &amp; Zero AI Processing
            </h2>
            <p>
              SkillRaah is 100% free and contains no advertisements, no third-party
              ad trackers, and no AI/LLM APIs. We never sell, rent, or share student
              data with advertisers or AI model providers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[var(--text)]">
              4. Data Security &amp; Access Controls
            </h2>
            <p>
              All records are stored in Supabase PostgreSQL with Row Level Security
              (RLS) enabled. Students can only access their own attempts, bookmarks,
              and profile records. Authorized human reviewers and administrators only
              access records required for grading Part B submissions, moderating
              content, or resolving reported issues.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[var(--text)]">
              5. Account Control &amp; Contact
            </h2>
            <p>
              You can update your profile at any time from your{' '}
              <Link href="/profile" className="text-[var(--primary)] hover:underline">
                Profile settings
              </Link>
              . To request account deletion or ask a privacy question, submit a
              request via the Feedback &amp; Reviews box in the footer below.
            </p>
          </section>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
