import Link from 'next/link';
import { Clock, FileCheck2, FilePenLine, History, ShieldAlert } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { StartMockExamButton } from '@/components/exam/start-mock-button';
import { formatDateTime } from '@/lib/utils';

export default async function MockExamsHubPage() {
  const session = await requireUser();
  const supabase = await createClient();

  const [{ data: exams }, { data: attempts }] = await Promise.all([
    supabase
      .from('exams')
      .select('*, exam_questions(count)')
      .eq('exam_type', 'mock_exam')
      .eq('is_published', true)
      .order('created_at', { ascending: false }),
    supabase
      .from('exam_attempts')
      .select('*')
      .eq('user_id', session.userId)
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  const inProgress = (attempts ?? []).filter((a) => a.status === 'in_progress');
  const history = (attempts ?? []).filter((a) => a.status !== 'in_progress');

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">Full Mock Examinations</h1>
        <p className="mt-1 text-sm text-slate-600">
          Simulate the full NSCT testing environment with countdown timers, autosave,
          secure server-side Part A scoring, and Part B prompt writing.
        </p>
      </div>

      {/* Resume In-Progress Attempts */}
      {inProgress.length > 0 && (
        <Card className="border-amber-300 bg-amber-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-amber-900">
              <ShieldAlert className="h-5 w-5 text-amber-600" />
              In-Progress Sessions
            </CardTitle>
            <CardDescription className="text-amber-800">
              You have an active examination attempt. Resume and submit it to view
              your official score report.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {inProgress.map((a) => (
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
                  <Link href={`/mock-exams/take/${a.id}`}>Resume Exam</Link>
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Available Mock Exams */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Available Mock Examinations
        </h2>

        {(exams ?? []).length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-8 text-center text-sm text-slate-500">
              No mock examinations are published yet. Administrators can create and
              publish mock exams from the Admin CMS.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {(exams ?? []).map((exam) => {
              const qCount =
                Array.isArray(exam.exam_questions) && exam.exam_questions[0]?.count
                  ? exam.exam_questions[0].count
                  : null;
              return (
                <Card key={exam.id} className="flex flex-col justify-between">
                  <CardHeader>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="default">Full Mock Exam</Badge>
                      {exam.includes_part_b && (
                        <Badge variant="accent">Includes Part B</Badge>
                      )}
                      {exam.is_demo_content && (
                        <Badge variant="warning">Demo Exam</Badge>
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
                          Part B Manual Review
                        </span>
                      )}
                    </div>

                    <StartMockExamButton examId={exam.id} />
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Examination History */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
          <History className="h-5 w-5 text-[#2563EB]" />
          Examination &amp; Practice History
        </h2>

        {history.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-6 text-center text-sm text-slate-500">
              Your submitted practice tests and mock examinations will appear here.
            </CardContent>
          </Card>
        ) : (
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Assessment</th>
                    <th className="px-4 py-3">Mode</th>
                    <th className="px-4 py-3">Submitted</th>
                    <th className="px-4 py-3">Part A Score</th>
                    <th className="px-4 py-3 text-right">Report</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {item.title}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            item.attempt_mode === 'mock_exam' ? 'default' : 'secondary'
                          }
                        >
                          {item.attempt_mode === 'mock_exam'
                            ? 'Mock Exam'
                            : 'Practice'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {formatDateTime(item.submitted_at || item.created_at)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#2563EB]">
                        {Math.round(Number(item.score_percentage))}% (
                        {item.correct_answers}/{item.total_questions})
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/mock-exams/results/${item.id}`}>
                            View Report
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </section>
    </div>
  );
}
