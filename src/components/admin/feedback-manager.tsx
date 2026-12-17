'use client';

import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Inbox,
  Mail,
  MessageSquare,
  Search,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export interface FeedbackEntry {
  id: string;
  email: string;
  category: 'feedback' | 'review' | 'suggestion';
  message: string;
  page_url: string | null;
  status: 'new' | 'reviewed' | 'resolved' | 'archived';
  admin_notes: string | null;
  created_at: string;
}

const CATEGORY_META = {
  feedback: { label: 'Feedback', icon: MessageSquare, badge: 'default' as const },
  review: { label: 'Review', icon: Star, badge: 'accent' as const },
  suggestion: { label: 'Suggestion', icon: Sparkles, badge: 'secondary' as const },
};

const STATUS_OPTIONS: { value: FeedbackEntry['status']; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'reviewed', label: 'Reviewed' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'archived', label: 'Archived' },
];

export function FeedbackManager({
  initialItems,
}: {
  initialItems: FeedbackEntry[];
}) {
  const [items, setItems] = useState<FeedbackEntry[]>(initialItems);
  const [categoryFilter, setCategoryFilter] = useState<'all' | FeedbackEntry['category']>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | FeedbackEntry['status']>('all');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const counts = useMemo(() => {
    return {
      total: items.length,
      newCount: items.filter((i) => i.status === 'new').length,
      feedback: items.filter((i) => i.category === 'feedback').length,
      review: items.filter((i) => i.category === 'review').length,
      suggestion: items.filter((i) => i.category === 'suggestion').length,
    };
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (
        q &&
        !item.email.toLowerCase().includes(q) &&
        !item.message.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, categoryFilter, statusFilter, query]);

  async function updateStatus(id: string, nextStatus: FeedbackEntry['status']) {
    setBusyId(id);
    setToast(null);
    try {
      const res = await fetch(`/api/admin/feedback/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error('Update failed');
      setItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: nextStatus } : item
        )
      );
      setToast(`Marked as ${nextStatus}.`);
    } catch {
      setToast('Could not update status. Please try again.');
    } finally {
      setBusyId(null);
    }
  }

  async function deleteEntry(id: string) {
    if (!window.confirm('Delete this submission permanently?')) return;
    setBusyId(id);
    setToast(null);
    try {
      const res = await fetch(`/api/admin/feedback/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      setItems((prev) => prev.filter((item) => item.id !== id));
      setToast('Submission deleted.');
    } catch {
      setToast('Could not delete submission. Please try again.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* KPI Summary */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[var(--muted)]">Total Submissions</p>
            <p className="mt-1 text-2xl font-extrabold text-[var(--text)]">{counts.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[var(--muted)]">New / Unread</p>
            <p className="mt-1 text-2xl font-extrabold text-[var(--primary)]">{counts.newCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[var(--muted)]">Feedback</p>
            <p className="mt-1 text-2xl font-extrabold text-[var(--text)]">{counts.feedback}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[var(--muted)]">Reviews</p>
            <p className="mt-1 text-2xl font-extrabold text-[var(--accent)]">{counts.review}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[var(--muted)]">Suggestions</p>
            <p className="mt-1 text-2xl font-extrabold text-[var(--text)]">{counts.suggestion}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'feedback', 'review', 'suggestion'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={cn(
                  'rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize transition-colors',
                  categoryFilter === cat
                    ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)]'
                    : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--text)]'
                )}
              >
                {cat === 'all' ? 'All Types' : `${cat}s`}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | FeedbackEntry['status'])
              }
              className="h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text)]"
            >
              <option value="all">All Statuses</option>
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search email or message..."
                className="h-9 pl-8 text-xs"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {toast && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-xs font-medium text-[var(--text)]"
        >
          <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
          {toast}
        </div>
      )}

      {/* Submissions List */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <Inbox className="h-10 w-10 text-[var(--muted)]" />
            <h3 className="mt-3 text-base font-semibold text-[var(--text)]">
              No submissions found
            </h3>
            <p className="mt-1 max-w-sm text-xs text-[var(--muted)]">
              Reviews, suggestions, and feedback submitted from the SkillRaah footer
              will appear here automatically.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const meta = CATEGORY_META[item.category];
            const Icon = meta.icon;
            const isBusy = busyId === item.id;

            return (
              <Card key={item.id}>
                <CardContent className="p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={meta.badge} className="inline-flex items-center gap-1">
                          <Icon className="h-3 w-3" />
                          {meta.label}
                        </Badge>
                        <Badge
                          variant={
                            item.status === 'new'
                              ? 'warning'
                              : item.status === 'resolved'
                              ? 'success'
                              : 'secondary'
                          }
                          className="capitalize"
                        >
                          {item.status}
                        </Badge>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text)]">
                          <Mail className="h-3.5 w-3.5 text-[var(--muted)]" />
                          {item.email}
                        </span>
                      </div>
                      <p className="flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
                        <Clock className="h-3 w-3" />
                        {new Date(item.created_at).toLocaleString()}
                        {item.page_url ? ` • Page: ${item.page_url}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Change status for ${item.email}`}
                        value={item.status}
                        disabled={isBusy}
                        onChange={(e) =>
                          updateStatus(
                            item.id,
                            e.target.value as FeedbackEntry['status']
                          )
                        }
                        className="h-8 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs font-medium text-[var(--text)]"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={isBusy}
                        onClick={() => deleteEntry(item.id)}
                        aria-label="Delete submission"
                        className="h-8 w-8 text-[var(--muted)] hover:text-[var(--error)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <p className="mt-3 whitespace-pre-wrap rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 text-sm leading-relaxed text-[var(--text)]">
                    {item.message}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
