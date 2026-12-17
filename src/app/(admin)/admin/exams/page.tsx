import Link from 'next/link';
import { BarChart3, ListChecks, Pencil, Plus } from 'lucide-react';
import { requireAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default async function AdminExamsPage() {
  await requireAdmin();
  const admin = createAdminClient();

  const { data: exams } = await admin
    .from('exams')
    .select(
      'id, title, duration_minutes, max_attempts, includes_part_b, is_published, is_archived, is_demo_content, exam_questions(count)'
    )
    .eq('exam_type', 'mock_exam')
    .order('created_at', { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">
            Mock Examination Management
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Configure Part A Only and Full NSCT Mock Examinations, assign verified
            questions, and monitor examination analytics.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/exams/analytics">
              <BarChart3 className="h-4 w-4" />
              Exam Analytics
            </Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/admin/exams/create">
              <Plus className="h-4 w-4" />
              Create Examination
            </Link>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Configured Examinations ({(exams ?? []).length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {(exams ?? []).length === 0 ? (
            <p className="text-sm text-slate-500">No examinations created yet.</p>
          ) : (
            (exams ?? []).map((exam) => {
              const qCount =
                Array.isArray(exam.exam_questions) && exam.exam_questions[0]?.count
                  ? exam.exam_questions[0].count
                  : 0;
              return (
                <div
                  key={exam.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-slate-900">{exam.title}</p>
                      <Badge
                        variant={
                          exam.is_archived
                            ? 'secondary'
                            : exam.is_published
                            ? 'success'
                            : 'warning'
                        }
                      >
                        {exam.is_archived
                          ? 'Archived'
                          : exam.is_published
                          ? 'Published'
                          : 'Draft'}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {exam.duration_minutes} min &bull; {qCount} assigned MCQs &bull;{' '}
                      {exam.includes_part_b ? 'Part A + Part B' : 'Part A Only'} &bull;
                      Max {exam.max_attempts ?? 3} attempts
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" asChild>
                      <Link href={`/admin/exams/${exam.id}/questions`}>
                        <ListChecks className="h-3.5 w-3.5" />
                        Questions
                      </Link>
                    </Button>
                    <Button size="sm" variant="outline" asChild>
                      <Link href={`/admin/exams/${exam.id}`}>
                        <Pencil className="h-3.5 w-3.5" />
                        Configure
                      </Link>
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
