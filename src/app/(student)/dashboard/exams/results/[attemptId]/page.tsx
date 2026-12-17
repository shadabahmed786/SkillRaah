import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  FilePenLine,
  Trophy,
  XCircle,
} from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Alert } from '@/components/ui/alert';
import { calculatePercentage, formatDateTime, formatDuration } from '@/lib/utils';

export default async function DashboardExamResultPage({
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

  if (attempt.status === 'in_progress') {
    return (
      <Alert variant="warning">
        This examination is still in progress. Submit your attempt to view results.
      </Alert>
    );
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
          courses (id, code, title),
          topics (id, title),
          question_options (id, option_label, option_text, is_correct, display_order)
        )
      `
      )
      .eq('attempt_id', attemptId)
      .order('display_order'),
    admin
      .from('prompt_attempts')
      .select(
        'id, status, word_count, submitted_at, scenarios(title), prompt_evaluations(id, total_score, overall_feedback, evaluation_band, rubric_version, is_draft, evaluated_at, criterion_scores(*))'
      )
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
      courses: { id: string; code: string; title: string } | null;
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

  // Course-wise & Topic-wise aggregations
  const courseStats = new Map<string, { code: string; title: string; correct: number; total: number }>();
  const topicStats = new Map<string, { title: string; correct: number; total: number }>();

  for (const item of items) {
    const c = item.questions.courses;
    if (c) {
      const prev = courseStats.get(c.id) ?? {
        code: c.code,
        title: c.title,
        correct: 0,
        total: 0,
      };
      prev.total += 1;
      if (item.is_correct) prev.correct += 1;
      courseStats.set(c.id, prev);
    }

    const tTitle = item.questions.topics?.title ?? c?.title ?? 'General';
    const prevT = topicStats.get(tTitle) ?? { title: tTitle, correct: 0, total: 0 };
    prevT.total += 1;
    if (item.is_correct) prevT.correct += 1;
    topicStats.set(tTitle, prevT);
  }

  const courseBreakdown = Array.from(courseStats.values()).map((c) => ({
    ...c,
    pct: calculatePercentage(c.correct, c.total),
  }));
  const topicBreakdown = Array.from(topicStats.values()).map((t) => ({
    ...t,
    pct: calculatePercentage(t.correct, t.total),
  }));

  const strengths = topicBreakdown.filter((t) => t.pct >= 75);
  const weakAreas = topicBreakdown.filter((t) => t.pct < 65);

  // Part B evaluation state
  type PromptEvalData = {
    id: string;
    total_score: number;
    overall_feedback: string;
    evaluation_band: string | null;
    rubric_version: string;
    is_draft: boolean;
    evaluated_at: string;
    criterion_scores: Array<{
      id: string;
      criterion_title: string;
      max_score: number;
      score_awarded: number;
      feedback: string;
    }>;
  };
  const paTyped = promptAttempt as unknown as {
    id: string;
    status: string;
    word_count: number;
    scenarios: { title: string } | null;
    prompt_evaluations: PromptEvalData[];
  } | null;

  const finalizedEval =
    paTyped?.prompt_evaluations?.find((e) => !e.is_draft) ?? null;
  const requiresPartB = Boolean(paTyped);
  const allSectionsEvaluated = !requiresPartB || Boolean(finalizedEval);

  // Combined score ONLY when all required sections are evaluated (e.g. 75% Part A + 25% Part B)
  const combinedScore =
    allSectionsEvaluated && finalizedEval
      ? Math.round(
          (Number(attempt.score_percentage) * 0.75 +
            Number(finalizedEval.total_score) * 0.25) *
            100
        ) / 100
      : !requiresPartB
      ? Number(attempt.score_percentage)
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/dashboard/exam-history"
            className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#2563EB]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Examination History
          </Link>
          <h1 className="text-2xl font-bold text-[#0F172A]">{attempt.title}</h1>
          <p className="text-xs text-slate-500">
            Submitted {formatDateTime(attempt.submitted_at || attempt.created_at)} &bull;
            Time Taken {formatDuration(attempt.duration_seconds)}
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/dashboard/exams">All Examinations</Link>
          </Button>
          <Button asChild>
            <Link href="/analytics">Performance Analytics</Link>
          </Button>
        </div>
      </div>

      {/* Top Score Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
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
            <p className="text-xs font-medium uppercase text-slate-500">
              {requiresPartB ? 'Part B Score' : 'Combined Total'}
            </p>
            {requiresPartB ? (
              finalizedEval ? (
                <>
                  <p className="mt-2 text-3xl font-bold text-[#14B8A6]">
                    {finalizedEval.total_score}/100
                  </p>
                  {finalizedEval.evaluation_band && (
                    <Badge variant="accent" className="mt-2">
                      {finalizedEval.evaluation_band}
                    </Badge>
                  )}
                </>
              ) : (
                <>
                  <p className="mt-2 text-base font-bold text-amber-600">
                    Pending Review
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Manual human rubric evaluation in progress
                  </p>
                </>
              )
            ) : (
              <p className="mt-2 text-3xl font-bold text-[#16A34A]">
                {Math.round(Number(attempt.score_percentage))}%
              </p>
            )}
          </CardContent>
        </Card>

        {requiresPartB && (
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium uppercase text-slate-500">
                Combined Final Score
              </p>
              {combinedScore !== null ? (
                <p className="mt-2 text-3xl font-bold text-[#16A34A]">
                  {Math.round(combinedScore)}%
                </p>
              ) : (
                <>
                  <p className="mt-2 text-sm font-semibold text-slate-500">
                    Awaiting Part B
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Final combined score appears once all sections are evaluated
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase text-slate-500">
              Correct / Incorrect / Skipped
            </p>
            <p className="mt-2 text-xl font-bold">
              <span className="text-[#16A34A]">{attempt.correct_answers}</span>{' '}
              <span className="text-slate-300">/</span>{' '}
              <span className="text-red-600">{attempt.incorrect_answers}</span>{' '}
              <span className="text-slate-300">/</span>{' '}
              <span className="text-slate-500">{attempt.unanswered_count}</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              of {attempt.total_questions} MCQs
            </p>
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

      {/* Part B Rubric Evaluation Section */}
      {paTyped && (
        <Card className={finalizedEval ? 'border-green-200 bg-green-50/30' : 'border-amber-200 bg-amber-50/40'}>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <FilePenLine className="h-5 w-5 text-[#14B8A6]" />
                Part B: {paTyped.scenarios?.title ?? 'Prompt Writing'}
              </CardTitle>
              {finalizedEval ? (
                <div className="flex items-center gap-2">
                  {finalizedEval.evaluation_band && (
                    <Badge variant="accent">{finalizedEval.evaluation_band}</Badge>
                  )}
                  <Badge variant="success">
                    {finalizedEval.total_score} / 100
                  </Badge>
                </div>
              ) : (
                <Badge variant="warning">Pending Manual Review</Badge>
              )}
            </div>
            <CardDescription>
              {paTyped.word_count} words submitted
              {finalizedEval ? ` • Rubric: ${finalizedEval.rubric_version}` : ''}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {finalizedEval ? (
              <>
                <p className="rounded-lg border border-green-200 bg-white p-3.5 text-sm text-slate-800">
                  <strong>Reviewer Feedback:</strong> {finalizedEval.overall_feedback}
                </p>
                <div className="grid gap-3 md:grid-cols-2">
                  {finalizedEval.criterion_scores.map((cs) => (
                    <div
                      key={cs.id}
                      className="rounded-lg border border-slate-200 bg-white p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">
                          {cs.criterion_title}
                        </span>
                        <Badge variant="default">
                          {cs.score_awarded}/{cs.max_score}
                        </Badge>
                      </div>
                      {cs.feedback && (
                        <p className="mt-1.5 text-slate-600">{cs.feedback}</p>
                      )}
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-amber-900">
                Your Part B response is locked and awaiting manual evaluation by an
                authorized human reviewer against the 5-criterion rubric.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Course-Wise & Topic-Wise Performance */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Course-Wise Performance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {courseBreakdown.map((c) => (
              <div key={c.code} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800">
                    <span className="mr-1.5 font-mono text-[#2563EB]">{c.code}</span>
                    {c.title}
                  </span>
                  <span className="font-bold">
                    {c.correct}/{c.total} ({Math.round(c.pct)}%)
                  </span>
                </div>
                <Progress value={c.pct} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Strengths &amp; Areas to Improve</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div>
              <p className="mb-2 flex items-center gap-1.5 font-semibold text-[#16A34A]">
                <Trophy className="h-3.5 w-3.5" />
                Strengths (&ge; 75%)
              </p>
              {strengths.length === 0 ? (
                <p className="text-slate-500">No topics reached 75%+ in this attempt.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {strengths.map((s) => (
                    <Badge key={s.title} variant="success">
                      {s.title} ({Math.round(s.pct)}%)
                    </Badge>
                  ))}
                </div>
              )}
            </div>
            <div>
              <p className="mb-2 flex items-center gap-1.5 font-semibold text-amber-700">
                <AlertTriangle className="h-3.5 w-3.5" />
                Areas Requiring Improvement (&lt; 65%)
              </p>
              {weakAreas.length === 0 ? (
                <p className="text-slate-500">No topics below 65% in this attempt.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {weakAreas.map((w) => (
                    <Badge key={w.title} variant="warning">
                      {w.title} ({Math.round(w.pct)}%)
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Answer Key & Explanations */}
      <div className="space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
          <Award className="h-5 w-5 text-[#2563EB]" />
          Detailed Answer Key &amp; Explanations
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
                    if (opt.is_correct)
                      cls = 'border-green-500 bg-green-50 text-green-900';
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
