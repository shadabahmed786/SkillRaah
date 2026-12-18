'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';
import { SkillRaahLogo } from '@/components/brand/skillraah-logo';

const NAV_LINKS = [
  { href: '/#top', label: 'Home' },
  { href: '/#programmes', label: 'Programmes' },
  { href: '/#nsct-prep', label: 'NSCT Preparation' },
  { href: '/#resources', label: 'Resources' },
  { href: '/#about', label: 'About' },
  { href: '/#faq', label: 'FAQ' },
];

export function PublicNavbar({ isAuthenticated = false }: { isAuthenticated?: boolean }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--surface)] shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
          <Link
            href="/"
            aria-label="SkillRaah Home"
            className="min-w-0 shrink-0 transition-opacity duration-150 hover:opacity-90 [&_p]:hidden xl:[&_p]:block"
          >
            <SkillRaahLogo subtitle="Your Path to Skills and Success" />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden min-w-0 items-center gap-0.5 text-[13px] font-medium text-[var(--muted)] lg:flex xl:gap-1 xl:text-[13.5px]"
          >
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-full px-2.5 py-1.5 transition-colors duration-150 hover:bg-[var(--surface-subtle)] hover:text-[var(--text)] xl:px-3"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeSwitcher compact />

            <div className="hidden items-center gap-1.5 md:flex">
              {isAuthenticated ? (
                <Button
                  asChild
                  size="sm"
                  className="group h-9 rounded-full px-4 text-xs font-semibold shadow-[0_1px_2px_rgba(37,99,235,0.2)] transition-all duration-150 hover:shadow-[0_4px_12px_rgba(37,99,235,0.25)] active:scale-[0.98]"
                >
                  <Link href="/dashboard">
                    Dashboard
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </Link>
                </Button>
              ) : (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-9 rounded-full px-3 text-[13px] font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
                    asChild
                  >
                    <Link href="/login">Log in</Link>
                  </Button>
                  <Button
                    size="sm"
                    className="group h-9 rounded-full px-3.5 text-[13px] font-semibold shadow-[0_1px_2px_rgba(37,99,235,0.2)] transition-all duration-150 hover:shadow-[0_4px_12px_rgba(37,99,235,0.25)] active:scale-[0.98] xl:px-4"
                    asChild
                  >
                    <Link href="/register">
                      Get Started
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </Link>
                  </Button>
                </>
              )}
            </div>

            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 rounded-full lg:hidden"
              onClick={() => setOpen((o) => !o)}
              aria-label="Toggle menu"
              aria-expanded={open}
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Overlay (does not shift page content) */}
      {open && (
        <div className="lg:hidden">
          <div
            className="fixed inset-0 top-16 z-40 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-label="Mobile navigation menu"
            className="fixed inset-x-0 top-16 z-50 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-[var(--border)] bg-[var(--surface)] shadow-xl"
          >
            <div className="mx-auto max-w-[1200px] px-4 py-5 sm:px-6">
              <nav
                aria-label="Mobile navigation"
                className="flex flex-col divide-y divide-[var(--border)]/60 text-sm font-medium text-[var(--text)]"
              >
                {NAV_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="py-3 transition-colors hover:text-[var(--primary)]"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
              <div className="mt-5 flex flex-col gap-2.5 border-t border-[var(--border)] pt-5 md:hidden">
                {isAuthenticated ? (
                  <Button asChild className="h-11 rounded-full">
                    <Link href="/dashboard" onClick={() => setOpen(false)}>
                      Go to Dashboard
                    </Link>
                  </Button>
                ) : (
                  <>
                    <Button variant="outline" asChild className="h-11 rounded-full">
                      <Link href="/login" onClick={() => setOpen(false)}>
                        Log in
                      </Link>
                    </Button>
                    <Button asChild className="h-11 rounded-full">
                      <Link href="/register" onClick={() => setOpen(false)}>
                        Get Started
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
