'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  BarChart3,
  Bookmark,
  BookMarked,
  BookOpen,
  ClipboardCheck,
  FilePenLine,
  HelpCircle,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  RotateCcw,
  ShieldCheck,
  Timer,
  User,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { NotificationBellLink } from '@/components/layout/notification-bell';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';
import { SkillRaahLogo } from '@/components/brand/skillraah-logo';
import { PublicFooter } from '@/components/layout/public-footer';

interface AppShellProps {
  children: React.ReactNode;
  userName: string;
  userEmail: string;
  isAdminOrReviewer: boolean;
}

const STUDENT_NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/programmes', label: 'Programmes', icon: Layers },
  { href: '/dashboard/courses', label: 'Courses & Topics', icon: BookOpen },
  { href: '/dashboard/resources', label: 'Resources', icon: BookMarked },
  { href: '/dashboard/question-bank', label: 'Question Bank', icon: HelpCircle },
  { href: '/dashboard/practice', label: 'Practice Mode', icon: ClipboardCheck },
  { href: '/dashboard/revision', label: 'Revision Queue', icon: RotateCcw },
  { href: '/dashboard/bookmarks', label: 'Bookmarks', icon: Bookmark },
  { href: '/dashboard/exams', label: 'Mock Exams', icon: Timer },
  { href: '/dashboard/exam-history', label: 'Exam History', icon: ClipboardCheck },
  { href: '/dashboard/part-b', label: 'Part B Writing', icon: FilePenLine },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/profile', label: 'Profile', icon: User },
];

export function AppShell({
  children,
  userName,
  userEmail,
  isAdminOrReviewer,
}: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  return (
    <div className="flex min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-[var(--border)] px-5">
          <Link href="/dashboard" aria-label="SkillRaah Dashboard">
            <SkillRaahLogo size="sm" subtitle="NSCT Prep & Skills" />
          </Link>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {STUDENT_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/dashboard'
                ? pathname === '/dashboard'
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-[var(--primary-soft)] text-[var(--primary)]'
                    : 'text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}

          <NotificationBellLink active={pathname.startsWith('/dashboard/notifications')} />

          {isAdminOrReviewer && (
            <div className="pt-3">
              <div className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                Staff
              </div>
              <Link
                href="/admin"
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  pathname.startsWith('/admin')
                    ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                    : 'text-[var(--text)] hover:bg-[var(--surface-subtle)]'
                )}
              >
                <ShieldCheck className="h-4 w-4 shrink-0" />
                Admin &amp; Review CMS
              </Link>
            </div>
          )}
        </nav>

        <div className="space-y-3 border-t border-[var(--border)] p-4">
          <div className="flex justify-center">
            <ThemeSwitcher />
          </div>
          <div className="truncate">
            <p className="truncate text-sm font-semibold text-[var(--text)]">
              {userName || 'Student'}
            </p>
            <p className="truncate text-xs text-[var(--muted)]">{userEmail}</p>
          </div>
          <form action="/api/auth/logout" method="POST">
            <Button
              type="submit"
              variant="outline"
              size="sm"
              className="w-full justify-start gap-2"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </form>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="sticky top-0 z-50 flex h-14 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 sm:px-4 lg:hidden">
          <Link href="/dashboard" aria-label="SkillRaah Dashboard" className="min-w-0 shrink-0">
            <SkillRaahLogo size="sm" />
          </Link>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeSwitcher compact />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </header>

        {/* Mobile Drawer Overlay (does not shift page content) */}
        {mobileOpen && (
          <div className="lg:hidden">
            <div
              className="fixed inset-0 top-14 z-40 bg-black/40 backdrop-blur-[1px]"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <div
              role="dialog"
              aria-label="Student navigation menu"
              className="fixed inset-x-0 top-14 z-50 max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-b border-[var(--border)] bg-[var(--surface)] p-3 shadow-xl"
            >
              <nav className="grid grid-cols-1 gap-1.5 min-[400px]:grid-cols-2">
                {STUDENT_NAV.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === '/dashboard'
                      ? pathname === '/dashboard'
                      : pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        'flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium',
                        active
                          ? 'bg-[var(--primary-soft)] text-[var(--primary)]'
                          : 'text-[var(--muted)] hover:bg-[var(--surface-subtle)]'
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
                <div onClick={() => setMobileOpen(false)}>
                  <NotificationBellLink active={pathname.startsWith('/dashboard/notifications')} />
                </div>
                {isAdminOrReviewer && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg bg-[var(--primary)] px-3 py-2.5 text-sm font-medium text-[var(--on-primary)]"
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    Admin CMS
                  </Link>
                )}
              </nav>
              <form action="/api/auth/logout" method="POST" className="mt-3">
                <Button type="submit" variant="outline" size="sm" className="w-full">
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </Button>
              </form>
            </div>
          </div>
        )}

        <main className="flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">{children}</main>
        <PublicFooter />
      </div>
    </div>
  );
}
