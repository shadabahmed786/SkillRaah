import Link from 'next/link';
import { Activity, AlertCircle, ClipboardList, FilePenLine, TrendingUp } from 'lucide-react';
import { requireReviewerOrAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  CourseAccuracyChart,
  type CourseAccuracyDatum,
} from '@/components/charts/performance-charts';
import { calculatePercentage } from '@/lib/utils';

export default async function AdminExamsAnalyticsPage() {
  await requireReviewerOrAdmin();
  const admin = createAdminClient();

  const [
    { data: exams },
    { data: attempts },
    { data: responses },
    { data: studentProfiles },
    { data: programmes },
    { count: pendingPartB },
  ] = await Promise.all([
    admin.from('exams').select('id, is_published, is_archived'),
    admin
      .from('exam_attempts')
      .select('id, user_id, status, score_percentage, correct_answers, incorrect_answers'),
    admin
      .from('attempt_responses')
      .select(
        'question_id, is_correct, questions(id, statement, difficulty, courses(id, code, title))'
      )
      .not('is_correct', 'is', null)
      .limit(2000),
    admin.from('student_profiles').select('user_id, programme_id'),
    admin.from('programmes').select('id, code, name'),
    admin
      .from('prompt_attempts')
      .select('id', { count: 'exact', head: true })
      .in('status', ['submitted', 'under_review']),
  ]);

  const examList = exams ?? [];
  const publishedExams = examList.filter((e) => e.is_published && !e.is_archived).length;
  const attemptList = attempts ?? [];
  const activeAttempts = attemptList.filter((a) => a.status === 'in_progress').length;
  const completedAttempts = attemptList.filter((a) => a.status !== 'in_progress');
  const avgScore =
    completedAttempts.length > 0
      ? Math.round(
          completedAttempts.reduce((s, a) => s + Number(a.score_percentage), 0) /
            completedAttempts.length
        )
      : 0;
  const totalCorrect = completedAttempts.reduce((s, a) => s + a.correct_answers, 0);
  const totalAnswered = completedAttempts.reduce(
    (s, a) => s + a.correct_answers + a.incorrect_answers,
    0
  );
  const avgAccuracy = Math.round(calculatePercentage(totalCorrect, totalAnswered));

  // Programme-wise performance
  const progByUser = new Map(
    (studentProfiles ?? []).map((sp) => [sp.user_id, sp.programme_id])
  );
  const progCodeById = new Map((programmes ?? []).map((p) => [p.id, p.code]));
  const progScores = new Map<string, { sum: number; count: number }>();

  for (const a of completedAttempts) {
    const pid = progByUser.get(a.user_id);
    if (!pid) continue;
    const code = progCodeById.get(pid) ?? 'OTHER';
    const prev = progScores.get(code) ?? { sum: 0, count: 0 };
    prev.sum += Number(a.score_percentage);
    prev.count += 1;
    progScores.set(code, prev);
  }

  const programmeChartData: CourseAccuracyDatum[] = Array.from(progScores.entries()).map(
    ([code, v]) => ({
      course: code,
      attempted: v.count,
      accuracy: Math.round(v.sum / v.count),
    })
  );

  // Course-wise performance, Difficulty stats & Frequently missed questions
  const courseAcc = new Map<string, { code: string; correct: number; total: number }>();
  const diffStats = new Map<string, { correct: number; total: number }>();
  const missedMap = new Map<
    string,
    { statement: string; code: string; missed: number; total: number }
  >();

  for (const r of (responses ?? []) as unknown as Array<{
    question_id: string;
    is_correct: boolean;
    questions: {
      id: string;
      statement: string;
      difficulty: string;
      courses: { id: string; code: string; title: string } | null;
    } | null;
  }>) {
    if (!r.questions) continue;
    const code = r.questions.courses?.code?.replace('CC-', '') ?? 'CORE';
    const cPrev = courseAcc.get(code) ?? { code, correct: 0, total: 0 };
    cPrev.total += 1;
    if (r.is_correct) cPrev.correct += 1;
    courseAcc.set(code, cPrev);

    const dPrev = diffStats.get(r.questions.difficulty) ?? { correct: 0, total: 0 };
    dPrev.total += 1;
    if (r.is_correct) dPrev.correct += 1;
    diffStats.set(r.questions.difficulty, dPrev);

    const mPrev = missedMap.get(r.question_id) ?? {
      statement: r.questions.statement,
      code,
      missed: 0,
      total: 0,
    };
    mPrev.total += 1;
    if (!r.is_correct) mPrev.missed += 1;
    missedMap.set(r.question_id, mPrev);
  }

  const courseChartData: CourseAccuracyDatum[] = Array.from(courseAcc.values()).map((c) => ({
    course: c.code,
    attempted: c.total,
    accuracy: Math.round(calculatePercentage(c.correct, c.total)),
  }));

  const topMissed = Array.from(missedMap.values())
    .filter((m) => m.missed > 0)
    .sort((a, b) => b.missed - a.missed)
    .slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">
            Examination Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Platform-wide mock examination attempts, programme &amp; course scores,
            difficulty metrics, and Part B review workload.
          </p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href="/admin/part-b/reviews">
            Part B Review Queue ({pendingPartB ?? 0})
          </Link>
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs uppercase text-slate-500">Examinations</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {publishedExams}{' '}
                <span className="text-sm font-normal text-slate-500">
                  published / {examList.length} total
                </span>
              </p>
            </div>
            <ClipboardList className="h-5 w-5 text-[#2563EB]" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs uppercase text-slate-500">Attempts</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {completedAttempts.length}{' '}
                <span className="text-sm font-normal text-slate-500">
                  done ({activeAttempts} active)
                </span>
              </p>
            </div>
            <Activity className="h-5 w-5 text-[#14B8A6]" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs uppercase text-slate-500">Avg Score / Accuracy</p>
              <p className="mt-1 text-2xl font-bold text-[#16A34A]">
                {avgScore}%{' '}
                <span className="text-sm font-normal text-slate-500">
                  ({avgAccuracy}% acc)
                </span>
              </p>
            </div>
            <TrendingUp className="h-5 w-5 text-[#16A34A]" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs uppercase text-slate-500">Pending Part B</p>
              <p className="mt-1 text-2xl font-bold text-[#F59E0B]">
                {pendingPartB ?? 0}
              </p>
            </div>
            <FilePenLine className="h-5 w-5 text-[#F59E0B]" />
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Programme-Wise Average Score</CardTitle>
            <CardDescription>Average Part A score across registered programmes</CardDescription>
          </CardHeader>
          <CardContent>
            <CourseAccuracyChart data={programmeChartData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Course-Wise Accuracy</CardTitle>
            <CardDescription>Accuracy across all submitted exam responses</CardDescription>
          </CardHeader>
          <CardContent>
            <CourseAccuracyChart data={courseChartData} />
          </CardContent>
        </Card>
      </div>

      {/* Difficulty Stats & Most Frequently Missed */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Question Difficulty Statistics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {['Easy', 'Medium', 'Hard'].map((level) => {
              const s = diffStats.get(level) ?? { correct: 0, total: 0 };
              const pct = Math.round(calculatePercentage(s.correct, s.total));
              return (
                <div
                  key={level}
                  className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-sm"
                >
                  <span className="font-medium text-slate-800">{level}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">
                      {s.correct}/{s.total} correct
                    </span>
                    <Badge variant="default">{pct}%</Badge>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertCircle className="h-4 w-4 text-red-500" />
              Most Frequently Missed Questions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {topMissed.length === 0 ? (
              <p className="text-sm text-slate-500">
                No incorrect responses recorded yet.
              </p>
            ) : (
              topMissed.map((m, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-slate-100 p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary" className="font-mono">
                      {m.code}
                    </Badge>
                    <Badge variant="destructive">
                      Missed {m.missed}/{m.total}
                    </Badge>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-slate-800">{m.statement}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
