import Link from 'next/link';
import { SkillRaahLogo } from '@/components/brand/skillraah-logo';
import { FooterFeedbackForm } from '@/components/layout/footer-feedback-form';
import { BackToTopButton } from '@/components/layout/back-to-top';

export function PublicFooter() {
  return (
    <footer className="border-t border-[#1E293B] bg-[#0B1120] text-[#94A3B8]">
      <div className="container py-12">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SkillRaahLogo inverted subtitle="Your Path to Skills and Success." />
            <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
              SkillRaah is a free learning and competency preparation platform
              helping students build knowledge, practice effectively and prepare
              for skill-based assessments.
            </p>
            <p className="mt-4 rounded-xl border border-[#26334D] bg-[#131C31] p-3.5 text-xs leading-relaxed text-[#94A3B8]">
              <strong className="text-white">Independent Platform Notice:</strong>{' '}
              SkillRaah is an independent, 100% free student learning platform
              and is not affiliated with, sponsored by, or endorsed by the Higher
              Education Commission (HEC) of Pakistan. Zero AI, zero ads, zero paywalls.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 sm:gap-8 lg:col-span-4">
            <div>
              <h4 className="text-sm font-semibold text-white">
                NSCT Preparation
              </h4>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link href="/register" className="transition-colors hover:text-white">
                    Part A &mdash; MCQ Practice
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="transition-colors hover:text-white">
                    Part B &mdash; Prompt Writing
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="transition-colors hover:text-white">
                    Timed Mock Exams
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="transition-colors hover:text-white">
                    Learning Resources
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="transition-colors hover:text-white">
                    Progress Tracking
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-white">SkillRaah</h4>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <a href="#about" className="transition-colors hover:text-white">
                    About SkillRaah
                  </a>
                </li>
                <li>
                  <a href="#programmes" className="transition-colors hover:text-white">
                    Supported Programmes
                  </a>
                </li>
                <li>
                  <a href="#faq" className="transition-colors hover:text-white">
                    FAQ
                  </a>
                </li>
                <li>
                  <Link href="/register" className="transition-colors hover:text-white">
                    Create Free Account
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="transition-colors hover:text-white">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="transition-colors hover:text-white">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="transition-colors hover:text-white">
                    Log in
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="lg:col-span-4">
            <FooterFeedbackForm />
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[#1E293B] pt-6 text-xs text-[#94A3B8] sm:flex-row">
          <p>&copy; {new Date().getFullYear()} SkillRaah. All rights reserved.</p>
          <p>Learn. Practice. Prove Your Skills. &bull; Free Forever &bull; No Ads &bull; No AI</p>
        </div>
      </div>
      <BackToTopButton />
    </footer>
  );
}
