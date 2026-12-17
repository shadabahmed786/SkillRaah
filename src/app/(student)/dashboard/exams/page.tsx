import Link from 'next/link';
import { ArrowRight, Clock, FileCheck2, FilePenLine, ShieldAlert } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/utils';

export default async function DashboardExamsPage() {
  const session = await requireUser();
  const supabase = await createClient();

  const [{ data: exams }, { data: attempts }] = await Promise.all([
    supabase
      .from('exams')
      .select('*, exam_questions(count)')
      .eq('is_published', true)
      .eq('is_archived', false)
      .order('created_at', { ascending: false }),
    supabase
      .from('exam_attempts')
      .select('id, exam_id, title, status, started_at')
      .eq('user_id', session.userId)
      .order('created_at', { ascending: false }),
  ]);

  const activeAttempts = (attempts ?? []).filter((a) => a.status === 'in_progress');
  const attemptsByExam = new Map<string, number>();
  for (const a of attempts ?? []) {
    if (!a.exam_id) continue;
    attemptsByExam.set(a.exam_id, (attemptsByExam.get(a.exam_id) ?? 0) + 1);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">NSCT Mock Examinations</h1>
          <p className="mt-1 text-sm text-slate-600">
            Realistic timed simulations supporting Part A Only and Full NSCT Mock
            Examinations (Part A + Part B) with server-side scoring.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/dashboard/exam-history">View Examination History</Link>
        </Button>
      </div>

      {activeAttempts.length > 0 && (
        <Card className="border-amber-300 bg-amber-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-amber-900">
              <ShieldAlert className="h-5 w-5 text-amber-600" />
              Active Examination In Progress
            </CardTitle>
            <CardDescription className="text-amber-800">
              Your timer and saved responses are synchronized on the server.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {activeAttempts.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-white p-3.5"
              >
                <div>
                  <p className="font-semibold text-slate-900">{a.title}</p>
                  <p className="text-xs text-slate-500">
                    Started {formatDateTime(a.started_at)}
                  </p>
                </div>
                <Button size="sm" asChild>
                  <Link href={`/dashboard/exams/attempt/${a.id}`}>Resume Exam</Link>
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {(exams ?? []).length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-slate-500">
            No examinations are currently published. Check back soon!
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {(exams ?? []).map((exam) => {
            const used = attemptsByExam.get(exam.id) ?? 0;
            const max = exam.max_attempts ?? 3;
            const qCount =
              Array.isArray(exam.exam_questions) && exam.exam_questions[0]?.count
                ? exam.exam_questions[0].count
                : null;

            return (
              <Card key={exam.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={exam.includes_part_b ? 'default' : 'secondary'}>
                      {exam.includes_part_b ? 'Full Mock (Part A + B)' : 'Part A Only'}
                    </Badge>
                    <Badge variant="outline">
                      Attempts: {used}/{max}
                    </Badge>
                    {exam.is_demo_content && (
                      <Badge variant="warning">Sample Exam</Badge>
                    )}
                  </div>
                  <CardTitle className="mt-2">{exam.title}</CardTitle>
                  <CardDescription>{exam.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#2563EB]" />
                      {exam.duration_minutes} minutes
                    </span>
                    {qCount !== null && (
                      <span className="flex items-center gap-1">
                        <FileCheck2 className="h-3.5 w-3.5 text-[#14B8A6]" />
                        {qCount} Part A MCQs
                      </span>
                    )}
                    {exam.includes_part_b && (
                      <span className="flex items-center gap-1">
                        <FilePenLine className="h-3.5 w-3.5 text-[#16A34A]" />
                        Manual Part B Review
                      </span>
                    )}
                  </div>

                  <Button asChild className="w-full">
                    <Link href={`/dashboard/exams/${exam.id}`}>
                      View Instructions &amp; Start
                      <ArrowRight className="ml-auto h-4 w-4" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
