'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  CheckSquare,
  ClipboardList,
  FilePenLine,
  FolderTree,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Layers,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  ScrollText,
  Settings,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';
import { SkillRaahLogo } from '@/components/brand/skillraah-logo';
import { PublicFooter } from '@/components/layout/public-footer';

interface AdminShellProps {
  children: React.ReactNode;
  userName: string;
  isAdmin: boolean;
  isContentManager?: boolean;
  isQuestionReviewer?: boolean;
  isPartBEvaluator?: boolean;
}

type RoleScope = 'all' | 'content' | 'reviewer' | 'evaluator' | 'admin';

interface NavGroup {
  title: string;
  items: {
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    scope: RoleScope;
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Control Center',
    items: [
      { href: '/admin', label: 'Overview', icon: LayoutDashboard, scope: 'all' },
      { href: '/admin/studio', label: 'Content Studio', icon: Sparkles, scope: 'content' },
      { href: '/admin/content-analytics', label: 'Content Analytics', icon: BarChart3, scope: 'content' },
    ],
  },
  {
    title: 'Academic Content',
    items: [
      { href: '/admin/programmes', label: 'Programmes', icon: GraduationCap, scope: 'admin' },
      { href: '/admin/courses', label: 'Courses', icon: Layers, scope: 'content' },
      { href: '/admin/topics', label: 'Topics & Objectives', icon: FolderTree, scope: 'content' },
      { href: '/admin/resources', label: 'Learning Resources', icon: BookOpen, scope: 'content' },
      { href: '/admin/questions', label: 'Question Bank', icon: HelpCircle, scope: 'all' },
      { href: '/admin/questions/import', label: 'Bulk CSV / XLSX', icon: Upload, scope: 'content' },
      { href: '/admin/quality', label: 'Quality & Duplicates', icon: ShieldCheck, scope: 'content' },
    ],
  },
  {
    title: 'Assessment',
    items: [
      { href: '/admin/exams', label: 'Mock Examinations', icon: ClipboardList, scope: 'admin' },
      { href: '/admin/exams/analytics', label: 'Exam Analytics', icon: BarChart3, scope: 'all' },
      { href: '/admin/reviews', label: 'Review Queue', icon: CheckSquare, scope: 'reviewer' },
      { href: '/admin/part-b', label: 'Part B Scenarios', icon: FilePenLine, scope: 'content' },
      { href: '/admin/part-b/reviews', label: 'Part B Evaluations', icon: CheckSquare, scope: 'evaluator' },
    ],
  },
  {
    title: 'People & Platform',
    items: [
      { href: '/admin/students', label: 'Students & Roles', icon: Users, scope: 'admin' },
      { href: '/admin/feedback', label: 'Feedback & Reviews', icon: MessageSquare, scope: 'admin' },
      { href: '/admin/audit-logs', label: 'Audit Logs', icon: ScrollText, scope: 'admin' },
      { href: '/admin/settings', label: 'Platform Settings', icon: Settings, scope: 'admin' },
    ],
  },
];

export function AdminShell({
  children,
  userName,
  isAdmin,
  isContentManager = false,
  isQuestionReviewer = false,
  isPartBEvaluator = false,
}: AdminShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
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

  function canSee(scope: RoleScope) {
    if (isAdmin) return true;
    if (scope === 'all') return true;
    if (scope === 'content') return isContentManager;
    if (scope === 'reviewer') return isQuestionReviewer;
    if (scope === 'evaluator') return isPartBEvaluator;
    return false;
  }

  const roleSubtitle = isAdmin
    ? 'Admin CMS'
    : isContentManager
    ? 'Content Studio'
    : 'Reviewer CMS';

  function renderNav(onNavigate?: () => void, isCompact = false) {
    return (
      <nav aria-label="Admin navigation" className="flex-1 space-y-5 overflow-y-auto p-3">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) => canSee(item.scope));
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.title} className="space-y-1">
              {!isCompact && (
                <p className="px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted)]">
                  {group.title}
                </p>
              )}
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === '/admin' ||
                  item.href === '/admin/questions' ||
                  item.href === '/admin/exams' ||
                  item.href === '/admin/part-b'
                    ? pathname === item.href
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    title={isCompact ? item.label : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      isCompact && 'justify-center px-2',
                      active
                        ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                        : 'text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!isCompact && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>
    );
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] transition-all duration-200 lg:flex',
          collapsed ? 'w-[72px]' : 'w-64'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-[var(--border)] px-4">
          {collapsed ? (
            <SkillRaahLogo variant="icon" size="sm" />
          ) : (
            <SkillRaahLogo size="sm" subtitle={roleSubtitle} />
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        {renderNav(undefined, collapsed)}

        <div className="space-y-2.5 border-t border-[var(--border)] p-3">
          {!collapsed && (
            <p className="truncate px-1 text-xs text-[var(--muted)]">
              Signed in as {userName}
            </p>
          )}
          <Link
            href="/dashboard"
            title="Return to Student Portal"
            className={cn(
              'flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-subtle)]',
              collapsed && 'justify-center px-2'
            )}
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            {!collapsed && 'Return to Student Portal'}
          </Link>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
              className="shrink-0 rounded-lg border border-[var(--border)] p-2 text-[var(--text)]"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0 [&_p]:hidden sm:[&_p]:block">
              <SkillRaahLogo size="sm" subtitle={roleSubtitle} />
            </div>
          </div>

          <div className="hidden text-xs font-medium text-[var(--muted)] lg:block">
            {roleSubtitle}
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
            <ThemeSwitcher compact className="sm:hidden" />
            <ThemeSwitcher className="hidden sm:inline-flex" />
            <Link
              href="/dashboard"
              className="hidden text-xs font-medium text-[var(--primary)] hover:underline sm:inline-block lg:hidden"
            >
              Student Portal
            </Link>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-[var(--surface)] shadow-xl">
              <div className="flex h-16 items-center justify-between border-b border-[var(--border)] px-4">
                <SkillRaahLogo size="sm" subtitle={roleSubtitle} />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close admin menu"
                  className="rounded-lg p-1.5 text-[var(--muted)] hover:text-[var(--text)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderNav(() => setMobileOpen(false), false)}
              <div className="border-t border-[var(--border)] p-3">
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                >
                  <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                  Return to Student Portal
                </Link>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">
          {children}
        </main>
        <PublicFooter />
      </div>
    </div>
  );
}
