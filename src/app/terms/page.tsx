import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft } from 'lucide-react';
import { PublicNavbar } from '@/components/layout/public-navbar';
import { PublicFooter } from '@/components/layout/public-footer';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Terms of use for the free, independent SkillRaah learning and NSCT preparation platform.',
};

export default function TermsOfServicePage() {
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
          Terms of Service
        </h1>
        <p className="mt-2 text-xs text-[var(--muted)]">
          Last updated: {new Date().getFullYear()} &bull; SkillRaah
        </p>

        <div className="mt-8 space-y-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-sm leading-relaxed text-[var(--muted)] sm:p-8">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-[var(--text)]">
              1. Independent Platform Disclaimer
            </h2>
            <p>
              SkillRaah is an independent, 100% free educational and competency
              preparation platform. SkillRaah is <strong>not</strong> affiliated
              with, sponsored by, or endorsed by the Higher Education Commission
              (HEC) of Pakistan. Practice questions, study materials, and mock exams
              are for educational preparation only.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[var(--text)]">
              2. Free Access Commitment
            </h2>
            <p>
              All student features on SkillRaah are provided free of charge, with no
              paid tiers, no subscriptions, and no advertisements.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[var(--text)]">
              3. Acceptable Use &amp; Academic Integrity
            </h2>
            <p>
              Users agree to provide accurate registration information, respect
              platform security controls, refrain from attempting to access other
              students&apos; data or unauthorized exam answer keys, and avoid uploading
              copyrighted third-party textbooks without permission.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[var(--text)]">
              4. Human-Reviewed Content
            </h2>
            <p>
              All published MCQs, study notes, and Part B evaluations are created
              and reviewed by human contributors and reviewers. No AI services are
              used to generate questions or grade student responses.
            </p>
          </section>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
