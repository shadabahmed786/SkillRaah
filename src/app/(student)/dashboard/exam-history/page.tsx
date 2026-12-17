import Link from 'next/link';
import { History } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDateTime, formatDuration } from '@/lib/utils';

export default async function DashboardExamHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const { filter = 'all' } = await searchParams;
  const session = await requireUser();
  const supabase = await createClient();

  const [{ data: attempts }, { data: pendingPartB }] = await Promise.all([
    supabase
      .from('exam_attempts')
      .select('*, prompt_attempts(id, status)')
      .eq('user_id', session.userId)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('prompt_attempts')
      .select('id, status, word_count, submitted_at, scenarios(id, title)')
      .eq('user_id', session.userId)
      .in('status', ['submitted', 'under_review'])
      .order('submitted_at', { ascending: false }),
  ]);

  const rows = (attempts ?? []) as unknown as Array<{
    id: string;
    title: string;
    attempt_mode: string;
    status: string;
    score_percentage: number;
    correct_answers: number;
    total_questions: number;
    duration_seconds: number;
    started_at: string;
    submitted_at: string | null;
    prompt_attempts: Array<{ id: string; status: string }>;
  }>;

  const filtered = rows.filter((r) => {
    if (filter === 'mock_exam') return r.attempt_mode === 'mock_exam';
    if (filter === 'practice_test') return r.attempt_mode === 'practice_test';
    if (filter === 'active') return r.status === 'in_progress';
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-[#0F172A]">
            <History className="h-6 w-6 text-[#2563EB]" />
            Examination History
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review past mock examinations, resume active sessions, and track pending
            Part B evaluations.
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/exams">Take New Examination</Link>
        </Button>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { k: 'all', label: `All (${rows.length})` },
          { k: 'mock_exam', label: 'Mock Examinations' },
          { k: 'practice_test', label: 'Timed Practice Tests' },
          { k: 'active', label: 'Active / In Progress' },
        ].map((f) => (
          <Link
            key={f.k}
            href={`/dashboard/exam-history?filter=${f.k}`}
            className={`rounded-full border px-3 py-1 text-xs font-medium ${
              filter === f.k
                ? 'border-[#2563EB] bg-[#2563EB] text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {/* Pending Part B Evaluations */}
      {(pendingPartB ?? []).length > 0 && (
        <Card className="border-amber-200 bg-amber-50/40">
          <CardContent className="space-y-2 p-4">
            <p className="text-xs font-semibold uppercase text-amber-800">
              Pending Part B Manual Evaluations ({(pendingPartB ?? []).length})
            </p>
            {(
              pendingPartB as unknown as Array<{
                id: string;
                word_count: number;
                submitted_at: string | null;
                scenarios: { id: string; title: string } | null;
              }>
            ).map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs"
              >
                <span className="font-medium text-slate-900">
                  {p.scenarios?.title ?? 'Part B Scenario'} ({p.word_count} words)
                </span>
                <span className="text-slate-500">
                  Submitted {formatDateTime(p.submitted_at)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* History Table */}
      {filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-slate-500">
            No examination attempts match this filter.
          </CardContent>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Examination</th>
                  <th className="px-4 py-3">Type &amp; Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Part A Score</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {item.title}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        <Badge variant="secondary">
                          {item.attempt_mode === 'mock_exam' ? 'Mock Exam' : 'Practice'}
                        </Badge>
                        <Badge
                          variant={
                            item.status === 'in_progress' ? 'warning' : 'success'
                          }
                        >
                          {item.status === 'in_progress' ? 'Active' : 'Completed'}
                        </Badge>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDateTime(item.submitted_at || item.started_at)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#2563EB]">
                      {item.status === 'in_progress'
                        ? '—'
                        : `${Math.round(Number(item.score_percentage))}% (${item.correct_answers}/${item.total_questions})`}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {formatDuration(item.duration_seconds)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {item.status === 'in_progress' ? (
                        <Button size="sm" asChild>
                          <Link href={`/dashboard/exams/attempt/${item.id}`}>
                            Resume
                          </Link>
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" asChild>
                          <Link href={`/dashboard/exams/results/${item.id}`}>
                            View Results
                          </Link>
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
