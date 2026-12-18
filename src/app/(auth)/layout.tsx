import Link from 'next/link';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';
import { SkillRaahLogo } from '@/components/brand/skillraah-logo';
import { PublicFooter } from '@/components/layout/public-footer';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      <main className="relative flex flex-1 flex-col items-center justify-center px-4 pb-12 pt-16 sm:py-14">
        <div className="absolute right-4 top-4">
          <ThemeSwitcher compact className="sm:hidden" />
          <ThemeSwitcher className="hidden sm:inline-flex" />
        </div>
        <Link href="/" className="mb-6 max-w-full" aria-label="SkillRaah Home">
          <SkillRaahLogo size="lg" subtitle="Your Path to Skills and Success." />
        </Link>
        <div className="w-full max-w-md min-w-0">{children}</div>
        <p className="mt-6 max-w-md text-center text-xs leading-relaxed text-[var(--muted)]">
          SkillRaah is an independent, 100% free learning &amp; NSCT preparation platform &mdash; not affiliated with HEC Pakistan.
        </p>
      </main>
      <PublicFooter />
    </div>
  );
}
