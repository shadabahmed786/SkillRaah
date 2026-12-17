import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Clock, FilePenLine, XCircle } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { calculatePercentage, formatDateTime, formatDuration } from '@/lib/utils';

export default async function ExamResultPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;
  const session = await requireUser();
  const admin = createAdminClient();

  const { data: attempt } = await admin
    .from('exam_attempts')
    .select('*')
    .eq('id', attemptId)
    .maybeSingle();

  if (!attempt || (attempt.user_id !== session.userId && !session.isReviewer)) {
    notFound();
  }

  const [{ data: responses }, { data: promptAttempt }] = await Promise.all([
    admin
      .from('attempt_responses')
      .select(
        `
        id,
        selected_option_id,
        is_correct,
        display_order,
        questions (
          id,
          statement,
          explanation,
          difficulty,
          cognitive_level,
          courses (code, title),
          topics (id, title),
          question_options (id, option_label, option_text, is_correct, display_order)
        )
      `
      )
      .eq('attempt_id', attemptId)
      .order('display_order'),
    admin
      .from('prompt_attempts')
      .select('id, status, word_count, scenarios(title)')
      .eq('exam_attempt_id', attemptId)
      .maybeSingle(),
  ]);

  const items = (responses ?? []) as unknown as Array<{
    id: string;
    selected_option_id: string | null;
    is_correct: boolean | null;
    display_order: number;
    questions: {
      id: string;
      statement: string;
      explanation: string;
      difficulty: string;
      cognitive_level: string;
      courses: { code: string; title: string } | null;
      topics: { id: string; title: string } | null;
      question_options: Array<{
        id: string;
        option_label: string;
        option_text: string;
        is_correct: boolean;
        display_order: number;
      }>;
    };
  }>;

  // Topic-wise breakdown
  const topicStats = new Map<string, { title: string; correct: number; total: number }>();
  for (const item of items) {
    const key = item.questions.topics?.id ?? item.questions.courses?.code ?? 'general';
    const label =
      item.questions.topics?.title ?? item.questions.courses?.title ?? 'General';
    const prev = topicStats.get(key) ?? { title: label, correct: 0, total: 0 };
    prev.total += 1;
    if (item.is_correct) prev.correct += 1;
    topicStats.set(key, prev);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/mock-exams"
            className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#2563EB]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Examinations
          </Link>
          <h1 className="text-2xl font-bold text-[#0F172A]">{attempt.title}</h1>
          <p className="text-xs text-slate-500">
            Submitted {formatDateTime(attempt.submitted_at || attempt.created_at)} &bull;
            Duration {formatDuration(attempt.duration_seconds)}
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/practice">New Practice Test</Link>
          </Button>
          <Button asChild>
            <Link href="/analytics">View Analytics</Link>
          </Button>
        </div>
      </div>

      {/* Score Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase text-slate-500">Part A Score</p>
            <p className="mt-2 text-3xl font-bold text-[#2563EB]">
              {Math.round(Number(attempt.score_percentage))}%
            </p>
            <Progress value={Number(attempt.score_percentage)} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase text-slate-500">Correct</p>
            <p className="mt-2 text-3xl font-bold text-[#16A34A]">
              {attempt.correct_answers}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              out of {attempt.total_questions} questions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase text-slate-500">
              Incorrect / Unanswered
            </p>
            <p className="mt-2 text-3xl font-bold text-red-600">
              {attempt.incorrect_answers}{' '}
              <span className="text-lg font-medium text-slate-400">
                / {attempt.unanswered_count}
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-500">No negative marking</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase text-slate-500">Time Taken</p>
            <p className="mt-2 flex items-center gap-2 text-2xl font-bold text-slate-900">
              <Clock className="h-5 w-5 text-[#14B8A6]" />
              {formatDuration(attempt.duration_seconds)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Linked Part B Status */}
      {promptAttempt && (
        <Card className="border-teal-200 bg-teal-50/40">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div className="flex items-center gap-3">
              <FilePenLine className="h-5 w-5 text-[#14B8A6]" />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Part B Submission:{' '}
                  {(promptAttempt as unknown as { scenarios?: { title?: string } }).scenarios
                    ?.title ?? 'Prompt Writing'}
                </p>
                <p className="text-xs text-slate-600">
                  {promptAttempt.word_count} words &bull; Status:{' '}
                  <strong className="capitalize">{promptAttempt.status}</strong> (evaluated
                  manually by authorized human reviewers)
                </p>
              </div>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/part-b">View Part B Feedback</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Topic-Wise Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Topic-Wise Performance</CardTitle>
          <CardDescription>Accuracy breakdown across topics in this attempt</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {Array.from(topicStats.values()).map((ts) => {
            const pct = calculatePercentage(ts.correct, ts.total);
            return (
              <div
                key={ts.title}
                className="rounded-lg border border-slate-200/80 p-3.5"
              >
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-800">{ts.title}</span>
                  <span className="font-bold text-[#2563EB]">
                    {ts.correct}/{ts.total} ({Math.round(pct)}%)
                  </span>
                </div>
                <Progress value={pct} className="mt-2" />
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Detailed Question & Explanation Review */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Answer Key &amp; Verified Explanations
        </h2>
        {items.map((item, idx) => (
          <Card key={item.id}>
            <CardContent className="space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">Q{idx + 1}</Badge>
                  {item.questions.courses && (
                    <Badge variant="outline" className="font-mono">
                      {item.questions.courses.code}
                    </Badge>
                  )}
                </div>
                {item.selected_option_id === null ? (
                  <Badge variant="warning">Unanswered</Badge>
                ) : item.is_correct ? (
                  <Badge variant="success">Correct</Badge>
                ) : (
                  <Badge variant="destructive">Incorrect</Badge>
                )}
              </div>

              <p className="text-sm font-medium text-slate-900">
                {item.questions.statement}
              </p>

              <div className="grid gap-2 sm:grid-cols-2">
                {[...item.questions.question_options]
                  .sort((a, b) => a.display_order - b.display_order)
                  .map((opt) => {
                    const isSelected = item.selected_option_id === opt.id;
                    let cls = 'border-slate-200 bg-white';
                    if (opt.is_correct) cls = 'border-green-500 bg-green-50 text-green-900';
                    else if (isSelected && !opt.is_correct)
                      cls = 'border-red-400 bg-red-50 text-red-900';

                    return (
                      <div
                        key={opt.id}
                        className={`flex items-start gap-2 rounded-lg border p-2.5 text-xs ${cls}`}
                      >
                        <span className="font-mono font-bold">{opt.option_label}.</span>
                        <span className="flex-1">{opt.option_text}</span>
                        {opt.is_correct && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600" />
                        )}
                        {isSelected && !opt.is_correct && (
                          <XCircle className="h-4 w-4 shrink-0 text-red-600" />
                        )}
                      </div>
                    );
                  })}
              </div>

              <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-3 text-xs text-slate-700">
                <strong className="text-[#2563EB]">Explanation:</strong>{' '}
                {item.questions.explanation}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
