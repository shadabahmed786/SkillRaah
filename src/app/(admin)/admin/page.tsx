import Link from 'next/link';
import {
  Activity,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  FilePenLine,
  HelpCircle,
  MessageSquare,
  Sparkles,
  Users,
} from 'lucide-react';
import { requireReviewerOrAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatDateTime } from '@/lib/utils';

export default async function AdminOverviewPage() {
  await requireReviewerOrAdmin();
  const admin = createAdminClient();

  const [
    { count: totalStudents },
    { count: activeStudents },
    { count: totalQuestions },
    { count: publishedQuestions },
    { count: pendingQuestionReviews },
    { count: newFeedbackCount },
    { data: submittedAttempts },
    { count: pendingPartB },
    { data: programmes },
    { data: studentProgrammes },
    { data: recentAudits },
  ] = await Promise.all([
    admin.from('profiles').select('id', { count: 'exact', head: true }),
    admin
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true),
    admin.from('questions').select('id', { count: 'exact', head: true }),
    admin
      .from('questions')
      .select('id', { count: 'exact', head: true })
      .eq('publication_status', 'published'),
    admin
      .from('questions')
      .select('id', { count: 'exact', head: true })
      .eq('review_status', 'pending_review'),
    admin
      .from('platform_feedback')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'new'),
    admin
      .from('exam_attempts')
      .select('score_percentage, attempt_mode')
      .eq('status', 'submitted'),
    admin
      .from('prompt_attempts')
      .select('id', { count: 'exact', head: true })
      .in('status', ['submitted', 'under_review']),
    admin.from('programmes').select('id, code, name').order('display_order'),
    admin.from('student_profiles').select('programme_id'),
    admin
      .from('audit_logs')
      .select('id, action, entity_type, created_at, profiles(full_name, email)')
      .order('created_at', { ascending: false })
      .limit(10),
  ]);

  const attempts = submittedAttempts ?? [];
  const mockAttempts = attempts.filter((a) => a.attempt_mode === 'mock_exam').length;
  const avgScore =
    attempts.length > 0
      ? Math.round(
          attempts.reduce((s, a) => s + Number(a.score_percentage), 0) /
            attempts.length
        )
      : 0;

  const progCounts = new Map<string, number>();
  for (const sp of studentProgrammes ?? []) {
    if (!sp.programme_id) continue;
    progCounts.set(sp.programme_id, (progCounts.get(sp.programme_id) ?? 0) + 1);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text)]">
            Platform Control Center
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Live operational overview of students, verified question bank, pending
            reviews, mock examinations, and feedback.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" asChild>
            <Link href="/admin/studio">
              <Sparkles className="h-3.5 w-3.5" />
              Open Content Studio
            </Link>
          </Button>
          <Button size="sm" variant="outline" asChild>
            <Link href="/admin/reviews">
              <CheckSquare className="h-3.5 w-3.5" />
              Reviews ({pendingQuestionReviews ?? 0})
            </Link>
          </Button>
          <Button size="sm" variant="outline" asChild>
            <Link href="/admin/feedback">
              <MessageSquare className="h-3.5 w-3.5" />
              Feedback ({newFeedbackCount ?? 0})
            </Link>
          </Button>
        </div>
      </div>

      {/* Platform KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">
                Registered / Active Students
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {totalStudents ?? 0}{' '}
                <span className="text-sm font-normal text-slate-500">
                  ({activeStudents ?? 0} active)
                </span>
              </p>
            </div>
            <Users className="h-6 w-6 text-[#2563EB]" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">
                Questions (Published / Total)
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {publishedQuestions ?? 0}{' '}
                <span className="text-sm font-normal text-slate-500">
                  / {totalQuestions ?? 0}
                </span>
              </p>
            </div>
            <HelpCircle className="h-6 w-6 text-[#14B8A6]" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">
                Total Submitted Tests (Mocks)
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {attempts.length}{' '}
                <span className="text-sm font-normal text-slate-500">
                  ({mockAttempts} full mocks)
                </span>
              </p>
            </div>
            <ClipboardCheck className="h-6 w-6 text-[#16A34A]" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">
                Average Part A Score
              </p>
              <p className="mt-1 text-2xl font-bold text-[#2563EB]">{avgScore}%</p>
            </div>
            <Activity className="h-6 w-6 text-[#2563EB]" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">
                Pending Part B Reviews
              </p>
              <p className="mt-1 text-2xl font-bold text-[#F59E0B]">
                {pendingPartB ?? 0}
              </p>
            </div>
            <FilePenLine className="h-6 w-6 text-[#F59E0B]" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">
                Content Policy
              </p>
              <p className="mt-1 text-base font-bold text-[#16A34A]">
                100% Free &amp; Non-AI
              </p>
            </div>
            <CheckCircle2 className="h-6 w-6 text-[#16A34A]" />
          </CardContent>
        </Card>
      </div>

      {/* Programme-wise Enrollment & Audit Logs */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Programme-Wise Student Distribution</CardTitle>
            <CardDescription>Students registered across all 10 computing programmes</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {(programmes ?? []).map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-sm"
              >
                <span className="font-medium text-slate-800">
                  <span className="mr-2 font-mono text-xs text-[#2563EB]">{p.code}</span>
                  {p.name}
                </span>
                <Badge variant="secondary">{progCounts.get(p.id) ?? 0} students</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Admin Audit Logs</CardTitle>
            <CardDescription>Immutable log of administrative and review actions</CardDescription>
          </CardHeader>
          <CardContent>
            {(recentAudits ?? []).length === 0 ? (
              <p className="text-sm text-slate-500">No audit events recorded yet.</p>
            ) : (
              <div className="space-y-2.5">
                {(
                  recentAudits as unknown as Array<{
                    id: string;
                    action: string;
                    entity_type: string;
                    created_at: string;
                    profiles: { full_name: string; email: string } | null;
                  }>
                ).map((log) => (
                  <div
                    key={log.id}
                    className="rounded-lg border border-slate-100 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="font-mono text-[11px]">
                        {log.action}
                      </Badge>
                      <span className="text-slate-400">
                        {formatDateTime(log.created_at)}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600">
                      Entity: <strong>{log.entity_type}</strong> &bull; Actor:{' '}
                      {log.profiles?.full_name || log.profiles?.email || 'System'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
