import Link from 'next/link';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';
import { SkillRaahLogo } from '@/components/brand/skillraah-logo';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-4 py-10">
      <div className="absolute right-4 top-4">
        <ThemeSwitcher />
      </div>
      <Link href="/" className="mb-6" aria-label="SkillRaah Home">
        <SkillRaahLogo size="lg" subtitle="Your Path to Skills and Success." />
      </Link>
      <div className="w-full max-w-md">{children}</div>
      <p className="mt-6 max-w-md text-center text-xs text-[var(--muted)]">
        SkillRaah is an independent, 100% free learning &amp; NSCT preparation platform &mdash; not affiliated with HEC Pakistan.
      </p>
    </div>
  );
}
