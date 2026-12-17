import Link from 'next/link';
import {
  Activity,
  BookMarked,
  BookOpen,
  ClipboardCheck,
  HelpCircle,
  Layers,
} from 'lucide-react';
import { requireReviewerOrAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/utils';

export default async function AdminContentAnalyticsPage() {
  await requireReviewerOrAdmin();
  const admin = createAdminClient();

  const [
    { data: programmes },
    { data: programmeCourses },
    { data: courses },
    { data: topics },
    { data: questions },
    { count: resourcesCount },
    { count: practiceCount },
    { data: recentActivity },
  ] = await Promise.all([
    admin.from('programmes').select('id, code, name').order('display_order'),
    admin.from('programme_courses').select('programme_id, course_id'),
    admin.from('courses').select('id, code, title, category').order('display_order'),
    admin.from('topics').select('id, course_id'),
    admin
      .from('questions')
      .select('id, course_id, statement, review_status, publication_status, created_at, courses(code)')
      .order('created_at', { ascending: false }),
    admin.from('topic_resources').select('id', { count: 'exact', head: true }),
    admin.from('practice_attempts').select('id', { count: 'exact', head: true }),
    admin
      .from('audit_logs')
      .select('id, action, entity_type, created_at, profiles(full_name, email)')
      .order('created_at', { ascending: false })
      .limit(8),
  ]);

  const qList = (questions ?? []) as unknown as Array<{
    id: string;
    course_id: string;
    statement: string;
    review_status: string;
    publication_status: string;
    created_at: string;
    courses: { code: string } | null;
  }>;

  const publishedCount = qList.filter((q) => q.publication_status === 'published').length;
  const archivedCount = qList.filter((q) => q.publication_status === 'archived').length;
  const draftCount = qList.filter(
    (q) => q.publication_status === 'unpublished' && q.review_status === 'draft'
  ).length;
  const pendingReviewCount = qList.filter(
    (q) => q.publication_status === 'unpublished' && q.review_status === 'in_review'
  ).length;

  const qCountByCourse = new Map<string, number>();
  for (const q of qList) {
    if (q.publication_status === 'published') {
      qCountByCourse.set(q.course_id, (qCountByCourse.get(q.course_id) ?? 0) + 1);
    }
  }

  const topicCountByCourse = new Map<string, number>();
  for (const t of topics ?? []) {
    topicCountByCourse.set(
      t.course_id,
      (topicCountByCourse.get(t.course_id) ?? 0) + 1
    );
  }

  const coursesByProgramme = new Map<string, string[]>();
  for (const pc of programmeCourses ?? []) {
    const arr = coursesByProgramme.get(pc.programme_id) ?? [];
    arr.push(pc.course_id);
    coursesByProgramme.set(pc.programme_id, arr);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">
            Content Analytics &amp; Coverage
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track question bank status, learning materials, editorial queue, and
            programme/course coverage.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/reviews">
              Review Queue ({pendingReviewCount})
            </Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/admin/questions/import">Bulk Import MCQs</Link>
          </Button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">
                Courses &amp; Topics
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {(courses ?? []).length}{' '}
                <span className="text-sm font-normal text-slate-500">
                  / {(topics ?? []).length} topics
                </span>
              </p>
            </div>
            <Layers className="h-5 w-5 text-[#2563EB]" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">
                Total / Published MCQs
              </p>
              <p className="mt-1 text-2xl font-bold text-[#16A34A]">
                {publishedCount}{' '}
                <span className="text-sm font-normal text-slate-500">
                  / {qList.length} total
                </span>
              </p>
            </div>
            <HelpCircle className="h-5 w-5 text-[#16A34A]" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">
                Draft / Pending / Archived
              </p>
              <p className="mt-1 text-xl font-bold text-slate-900">
                {draftCount} / <span className="text-[#F59E0B]">{pendingReviewCount}</span> /{' '}
                <span className="text-slate-400">{archivedCount}</span>
              </p>
            </div>
            <Activity className="h-5 w-5 text-[#F59E0B]" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">
                Resources / Practice Runs
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {resourcesCount ?? 0}{' '}
                <span className="text-sm font-normal text-slate-500">
                  / {practiceCount ?? 0} runs
                </span>
              </p>
            </div>
            <BookMarked className="h-5 w-5 text-[#14B8A6]" />
          </CardContent>
        </Card>
      </div>

      {/* Coverage by Course & Programme */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpen className="h-4 w-4 text-[#2563EB]" />
              Content Coverage by Course
            </CardTitle>
            <CardDescription>Topics and published MCQs per course</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {(courses ?? []).map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs"
              >
                <span className="font-medium text-slate-800">
                  <span className="mr-2 font-mono text-[#2563EB]">{c.code}</span>
                  {c.title}
                </span>
                <div className="flex gap-1.5">
                  <Badge variant="outline">
                    {topicCountByCourse.get(c.id) ?? 0} topics
                  </Badge>
                  <Badge variant="default">
                    {qCountByCourse.get(c.id) ?? 0} MCQs
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ClipboardCheck className="h-4 w-4 text-[#14B8A6]" />
              Content Coverage by Programme
            </CardTitle>
            <CardDescription>
              Linked courses and available published MCQs per degree programme
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {(programmes ?? []).map((p) => {
              const linked = coursesByProgramme.get(p.id) ?? [];
              const mcqs = linked.reduce(
                (sum, cid) => sum + (qCountByCourse.get(cid) ?? 0),
                0
              );
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs"
                >
                  <span className="font-medium text-slate-800">
                    <span className="mr-2 font-mono text-[#14B8A6]">{p.code}</span>
                    {p.name}
                  </span>
                  <div className="flex gap-1.5">
                    <Badge variant="secondary">{linked.length} courses</Badge>
                    <Badge variant="default">{mcqs} MCQs</Badge>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Recently Created Questions & Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recently Created Questions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {qList.slice(0, 6).map((q) => (
              <Link
                key={q.id}
                href={`/admin/questions/${q.id}`}
                className="block rounded-lg border border-slate-100 p-3 text-xs hover:bg-slate-50"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary" className="font-mono">
                    {q.courses?.code ?? 'CORE'}
                  </Badge>
                  <Badge
                    variant={
                      q.publication_status === 'published' ? 'success' : 'warning'
                    }
                  >
                    {q.publication_status === 'published'
                      ? 'Published'
                      : q.review_status}
                  </Badge>
                </div>
                <p className="mt-1.5 line-clamp-2 text-slate-800">{q.statement}</p>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Content Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {(recentActivity ?? []).length === 0 ? (
              <p className="text-sm text-slate-500">No recent audit activity.</p>
            ) : (
              (
                recentActivity as unknown as Array<{
                  id: string;
                  action: string;
                  entity_type: string;
                  created_at: string;
                  profiles: { full_name: string; email: string } | null;
                }>
              ).map((a) => (
                <div
                  key={a.id}
                  className="rounded-lg border border-slate-100 p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="font-mono">
                      {a.action}
                    </Badge>
                    <span className="text-slate-400">
                      {formatDateTime(a.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600">
                    {a.entity_type} &bull;{' '}
                    {a.profiles?.full_name || a.profiles?.email || 'Admin'}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
