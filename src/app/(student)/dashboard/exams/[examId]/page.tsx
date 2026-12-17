import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Clock, FileCheck2, ShieldCheck } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert } from '@/components/ui/alert';
import { StartMockExamButton } from '@/components/exam/start-mock-button';
import { formatDateTime } from '@/lib/utils';

export default async function ExamBriefingPage({
  params,
}: {
  params: Promise<{ examId: string }>;
}) {
  const { examId } = await params;
  const session = await requireUser();
  const supabase = await createClient();

  const [{ data: exam }, { data: attempts }] = await Promise.all([
    supabase
      .from('exams')
      .select('*, exam_questions(count)')
      .eq('id', examId)
      .eq('is_published', true)
      .eq('is_archived', false)
      .maybeSingle(),
    supabase
      .from('exam_attempts')
      .select('id, status')
      .eq('exam_id', examId)
      .eq('user_id', session.userId),
  ]);

  if (!exam) notFound();

  const active = (attempts ?? []).find((a) => a.status === 'in_progress');
  const used = (attempts ?? []).length;
  const max = exam.max_attempts ?? 3;
  const limitReached = !active && used >= max;

  const eligibleIds: string[] = Array.isArray(exam.eligible_programme_ids)
    ? exam.eligible_programme_ids
    : [];
  const programmeEligible =
    eligibleIds.length === 0 ||
    (Boolean(session.studentProfile?.programme_id) &&
      eligibleIds.includes(session.studentProfile!.programme_id!));

  const now = Date.now();
  const windowClosed =
    (exam.available_from && new Date(exam.available_from).getTime() > now) ||
    (exam.available_until && new Date(exam.available_until).getTime() < now);

  const qCount =
    Array.isArray(exam.exam_questions) && exam.exam_questions[0]?.count
      ? exam.exam_questions[0].count
      : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/dashboard/exams"
          className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#2563EB]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Examinations
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={exam.includes_part_b ? 'default' : 'secondary'}>
            {exam.includes_part_b ? 'Full Mock Examination (Part A + B)' : 'Part A Only Examination'}
          </Badge>
          <Badge variant="outline">
            Attempts Used: {used}/{max}
          </Badge>
        </div>
        <h1 className="mt-2 text-2xl font-bold text-[#0F172A]">{exam.title}</h1>
        {exam.description && (
          <p className="mt-1 text-sm text-slate-600">{exam.description}</p>
        )}
      </div>

      {!programmeEligible && (
        <Alert variant="destructive">
          Your registered degree programme is not listed as eligible for this examination.
        </Alert>
      )}
      {windowClosed && (
        <Alert variant="warning">
          This examination is outside its scheduled availability window.
        </Alert>
      )}
      {limitReached && (
        <Alert variant="warning">
          You have reached the maximum allowed attempts ({max}) for this examination.
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Examination Overview &amp; Rules</CardTitle>
          <CardDescription>
            Read carefully before starting the server-synchronized timer.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-slate-700">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <Clock className="h-3.5 w-3.5 text-[#2563EB]" />
                Duration
              </p>
              <p className="mt-1 font-bold text-slate-900">
                {exam.duration_minutes} Minutes
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <FileCheck2 className="h-3.5 w-3.5 text-[#14B8A6]" />
                Part A MCQs
              </p>
              <p className="mt-1 font-bold text-slate-900">
                {qCount || 'Auto-selected'} (75% Common / 25% Domain)
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" />
                Marking Policy
              </p>
              <p className="mt-1 font-bold text-slate-900">No Negative Marking</p>
            </div>
          </div>

          {(exam.available_from || exam.available_until) && (
            <p className="text-xs text-slate-500">
              Availability: {exam.available_from ? formatDateTime(exam.available_from) : 'Open'}{' '}
              &rarr; {exam.available_until ? formatDateTime(exam.available_until) : 'No end date'}
            </p>
          )}

          <ul className="space-y-2 text-xs text-slate-600">
            {[
              'Your examination timer runs on the server and automatically submits when time expires.',
              'Answers autosave every 15 seconds and whenever you navigate between questions.',
              'Correct answers and explanations remain strictly hidden until final submission.',
              'Once submitted, your attempt is locked and immutable.',
              exam.includes_part_b
                ? 'Part B prompt responses enter Pending Review and are graded manually by authorized human reviewers.'
                : 'Part A scores are calculated immediately on the server after submission.',
            ].map((rule) => (
              <li key={rule} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                <span>{rule}</span>
              </li>
            ))}
          </ul>

          <div className="pt-2">
            <StartMockExamButton
              examId={exam.id}
              label={active ? 'Resume Active Examination' : 'Start Examination Now'}
              redirectBase="/dashboard/exams/attempt"
              disabled={!programmeEligible || Boolean(windowClosed) || limitReached}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
