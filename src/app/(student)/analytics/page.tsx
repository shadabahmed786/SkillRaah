import Link from 'next/link';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  FilePenLine,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  CourseAccuracyChart,
  ScoreTrendChart,
  type CourseAccuracyDatum,
  type ScoreTrendDatum,
} from '@/components/charts/performance-charts';
import { calculatePercentage, formatDate, formatDuration } from '@/lib/utils';

export default async function AnalyticsPage() {
  const session = await requireUser();
  const supabase = await createClient();

  const [
    { data: examAttempts },
    { data: practiceAttempts },
    { data: practiceResponses },
    { data: masteryRows },
    { data: allTopics },
    { count: totalResources },
    { count: completedResources },
    { data: partBAttempts },
    { data: studySessions },
  ] = await Promise.all([
    supabase
      .from('exam_attempts')
      .select('*')
      .eq('user_id', session.userId)
      .eq('status', 'submitted')
      .order('submitted_at', { ascending: true }),
    supabase
      .from('practice_attempts')
      .select('*')
      .eq('user_id', session.userId)
      .eq('status', 'completed')
      .order('completed_at', { ascending: true }),
    supabase
      .from('practice_responses')
      .select('is_correct, is_revised, questions(cognitive_level)')
      .eq('user_id', session.userId)
      .eq('is_checked', true),
    supabase
      .from('topic_mastery')
      .select(
        'topic_id, is_completed, progress_status, questions_attempted, questions_correct, accuracy_percentage, topics(id, title, courses(id, code, title))'
      )
      .eq('user_id', session.userId),
    supabase.from('topics').select('id, title, courses(code, title)'),
    supabase
      .from('topic_resources')
      .select('id', { count: 'exact', head: true })
      .eq('is_published', true)
      .eq('is_archived', false),
    supabase
      .from('resource_progress')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', session.userId)
      .eq('is_completed', true),
    supabase
      .from('prompt_attempts')
      .select('id, status, prompt_evaluations(total_score, is_draft)')
      .eq('user_id', session.userId),
    supabase
      .from('study_sessions')
      .select('duration_seconds, started_at')
      .eq('user_id', session.userId),
  ]);

  const submittedExams = examAttempts ?? [];
  const completedPractices = practiceAttempts ?? [];
  const pResponses = (practiceResponses ?? []) as unknown as Array<{
    is_correct: boolean;
    is_revised: boolean;
    questions: { cognitive_level: string } | null;
  }>;

  const examAttempted = submittedExams.reduce(
    (s, a) => s + a.correct_answers + a.incorrect_answers,
    0
  );
  const examCorrect = submittedExams.reduce((s, a) => s + a.correct_answers, 0);
  const practiceAttempted = completedPractices.reduce(
    (s, a) => s + a.correct_answers + a.incorrect_answers,
    0
  );
  const practiceCorrect = completedPractices.reduce(
    (s, a) => s + a.correct_answers,
    0
  );

  const totalAttempted = examAttempted + practiceAttempted;
  const totalCorrect = examCorrect + practiceCorrect;
  const overallAccuracy = calculatePercentage(totalCorrect, totalAttempted);

  const totalStudySeconds = (studySessions ?? []).reduce(
    (s, x) => s + (x.duration_seconds || 0),
    0
  );
  const uniqueStudyDays = new Set(
    (studySessions ?? []).map((s) => s.started_at.slice(0, 10))
  ).size;

  // Revision completion %
  const incorrectResponses = pResponses.filter((r) => !r.is_correct);
  const revisedCount = incorrectResponses.filter((r) => r.is_revised).length;
  const revisionCompletion = calculatePercentage(
    revisedCount,
    incorrectResponses.length
  );

  // Cognitive-level accuracy
  const cogMap = new Map<string, { correct: number; total: number }>();
  for (const r of pResponses) {
    const level = r.questions?.cognitive_level ?? 'Understand';
    const prev = cogMap.get(level) ?? { correct: 0, total: 0 };
    prev.total += 1;
    if (r.is_correct) prev.correct += 1;
    cogMap.set(level, prev);
  }
  const cognitiveData: CourseAccuracyDatum[] = [
    'Understand',
    'Apply',
    'Analyze',
    'Evaluate',
  ].map((level) => {
    const s = cogMap.get(level) ?? { correct: 0, total: 0 };
    return {
      course: level,
      attempted: s.total,
      accuracy: Math.round(calculatePercentage(s.correct, s.total)),
    };
  });

  // Preparation Progress Tracker
  const mastery = (masteryRows ?? []) as unknown as Array<{
    topic_id: string;
    is_completed: boolean;
    progress_status: string;
    questions_attempted: number;
    questions_correct: number;
    accuracy_percentage: number;
    topics: {
      id: string;
      title: string;
      courses: { id: string; code: string; title: string } | null;
    } | null;
  }>;

  const totalTopicsCount = (allTopics ?? []).length;
  const completedTopicsCount = mastery.filter(
    (m) => m.is_completed || m.progress_status === 'completed'
  ).length;
  const topicPct = calculatePercentage(completedTopicsCount, totalTopicsCount);
  const resourcePct = calculatePercentage(
    completedResources ?? 0,
    totalResources ?? 0
  );

  const partBList = (partBAttempts ?? []) as unknown as Array<{
    id: string;
    status: string;
    prompt_evaluations: Array<{ total_score: number; is_draft: boolean }>;
  }>;
  const partBEvaluated = partBList
    .map((p) => p.prompt_evaluations?.find((e) => !e.is_draft))
    .filter((e): e is { total_score: number; is_draft: boolean } => Boolean(e));
  const avgPartB =
    partBEvaluated.length > 0
      ? Math.round(
          partBEvaluated.reduce((s, e) => s + Number(e.total_score), 0) /
            partBEvaluated.length
        )
      : null;

  const overallPrepScore = Math.round(
    (topicPct + resourcePct + overallAccuracy) / 3
  );

  // Course-wise accuracy chart
  const courseMap = new Map<string, { code: string; attempted: number; correct: number }>();
  for (const m of mastery) {
    const c = m.topics?.courses;
    if (!c) continue;
    const prev = courseMap.get(c.id) ?? {
      code: c.code.replace('CC-', ''),
      attempted: 0,
      correct: 0,
    };
    prev.attempted += m.questions_attempted;
    prev.correct += m.questions_correct;
    courseMap.set(c.id, prev);
  }
  const courseChartData: CourseAccuracyDatum[] = Array.from(courseMap.values())
    .filter((c) => c.attempted > 0)
    .map((c) => ({
      course: c.code,
      attempted: c.attempted,
      accuracy: Math.round(calculatePercentage(c.correct, c.attempted)),
    }));

  // Combined score trend
  const trendData: ScoreTrendDatum[] = [
    ...submittedExams.map((a) => ({
      date: a.submitted_at || a.created_at,
      score: Math.round(Number(a.score_percentage)),
    })),
    ...completedPractices.map((a) => ({
      date: a.completed_at || a.created_at,
      score: Math.round(Number(a.accuracy_percentage)),
    })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14)
    .map((x, idx) => ({
      label: `#${idx + 1} (${formatDate(x.date).slice(0, 6)})`,
      score: x.score,
    }));

  const attemptedTopicIds = new Set(
    mastery.filter((m) => m.questions_attempted > 0).map((m) => m.topic_id)
  );
  const unattemptedTopics = (
    (allTopics ?? []) as unknown as Array<{
      id: string;
      title: string;
      courses: { code: string; title: string } | null;
    }>
  )
    .filter((t) => !attemptedTopicIds.has(t.id))
    .slice(0, 6);

  const weakAreas = mastery
    .filter((m) => m.questions_attempted > 0 && Number(m.accuracy_percentage) < 65)
    .sort((a, b) => Number(a.accuracy_percentage) - Number(b.accuracy_percentage));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">
          Advanced Performance Analytics &amp; Preparation Tracker
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Every metric below is calculated directly from your recorded practice
          sessions, mock examinations, topic progress, and Part B evaluations.
        </p>
      </div>

      {/* Preparation Progress Tracker */}
      <Card className="border-blue-100 bg-gradient-to-r from-white to-blue-50/40">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Target className="h-5 w-5 text-[#2563EB]" />
                Overall Preparation Progress
              </CardTitle>
              <CardDescription>
                Combined view across syllabus topics, learning materials, Part A, and Part B
              </CardDescription>
            </div>
            <Badge variant="default" className="text-base font-bold">
              {overallPrepScore}% Ready
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-700">Syllabus Topics</span>
              <span className="font-bold">
                {completedTopicsCount}/{totalTopicsCount} ({Math.round(topicPct)}%)
              </span>
            </div>
            <Progress value={topicPct} />
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-700">Learning Materials</span>
              <span className="font-bold">
                {completedResources ?? 0}/{totalResources ?? 0} ({Math.round(resourcePct)}%)
              </span>
            </div>
            <Progress value={resourcePct} indicatorClassName="bg-[#14B8A6]" />
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-700">Part A Accuracy</span>
              <span className="font-bold">{Math.round(overallAccuracy)}%</span>
            </div>
            <Progress value={overallAccuracy} indicatorClassName="bg-[#16A34A]" />
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-700">Revision Completion</span>
              <span className="font-bold">{Math.round(revisionCompletion)}%</span>
            </div>
            <Progress value={revisionCompletion} indicatorClassName="bg-[#F59E0B]" />
          </div>
        </CardContent>
      </Card>

      {/* Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <span className="text-xs font-medium uppercase text-slate-500">
              Part A Questions Solved
            </span>
            <p className="mt-2 text-2xl font-bold text-slate-900">{totalAttempted}</p>
            <p className="mt-1 text-xs text-slate-500">
              {totalCorrect} correct &bull; {submittedExams.length} mocks &bull;{' '}
              {completedPractices.length} practices
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <span className="text-xs font-medium uppercase text-slate-500">
              Part B Progress
            </span>
            <p className="mt-2 flex items-center gap-2 text-2xl font-bold text-[#14B8A6]">
              <FilePenLine className="h-5 w-5" />
              {avgPartB !== null ? `${avgPartB}/100` : `${partBList.length} drafts`}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {partBEvaluated.length} evaluated by human reviewers
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <span className="text-xs font-medium uppercase text-slate-500">
              Study Time &amp; Consistency
            </span>
            <p className="mt-2 flex items-center gap-2 text-2xl font-bold text-slate-900">
              <Clock className="h-5 w-5 text-[#2563EB]" />
              {formatDuration(totalStudySeconds)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Active across {uniqueStudyDays} study day{uniqueStudyDays === 1 ? '' : 's'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <span className="text-xs font-medium uppercase text-slate-500">
              Study Streak
            </span>
            <p className="mt-2 flex items-center gap-2 text-2xl font-bold text-[#16A34A]">
              <TrendingUp className="h-5 w-5" />
              {session.studentProfile?.study_streak_days ?? 0} days
            </p>
            <p className="mt-1 text-xs text-slate-500">Consecutive study days</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Course-Wise Accuracy Comparison</CardTitle>
          </CardHeader>
          <CardContent>
            <CourseAccuracyChart data={courseChartData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Accuracy Improvement Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            <ScoreTrendChart data={trendData} />
          </CardContent>
        </Card>
      </div>

      {/* Cognitive-Level Performance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Trophy className="h-4 w-4 text-[#2563EB]" />
            Bloom&apos;s Cognitive-Level Performance
          </CardTitle>
          <CardDescription>
            Accuracy across Understand, Apply, Analyze, and Evaluate MCQs
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CourseAccuracyChart data={cognitiveData} />
        </CardContent>
      </Card>

      {/* Frequently Incorrect vs Unattempted Topics */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertCircle className="h-4 w-4 text-[#F59E0B]" />
              Frequently Incorrect Topics (&lt; 65%)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {weakAreas.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-slate-500">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                No low-accuracy topics flagged yet.
              </p>
            ) : (
              weakAreas.map((m) => (
                <Link
                  key={m.topic_id}
                  href={`/dashboard/topics/${m.topic_id}`}
                  className="flex items-center justify-between rounded-lg border border-amber-100 bg-amber-50/40 p-3 text-sm hover:bg-amber-50"
                >
                  <div>
                    <p className="font-medium text-slate-900">{m.topics?.title}</p>
                    <p className="text-xs text-slate-500">
                      {m.topics?.courses?.title} ({m.questions_correct}/
                      {m.questions_attempted})
                    </p>
                  </div>
                  <Badge variant="warning">
                    {Math.round(Number(m.accuracy_percentage))}%
                  </Badge>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpen className="h-4 w-4 text-[#2563EB]" />
              Unattempted Syllabus Topics
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {unattemptedTopics.length === 0 ? (
              <p className="text-sm text-slate-500">
                You have practiced every syllabus topic!
              </p>
            ) : (
              unattemptedTopics.map((t) => (
                <Link
                  key={t.id}
                  href={`/dashboard/topics/${t.id}`}
                  className="flex items-center justify-between rounded-lg border border-slate-200/80 p-3 text-sm hover:bg-slate-50"
                >
                  <div>
                    <p className="font-medium text-slate-900">{t.title}</p>
                    <p className="text-xs text-slate-500">
                      {t.courses?.code} &mdash; {t.courses?.title}
                    </p>
                  </div>
                  <Badge variant="outline">Start</Badge>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
