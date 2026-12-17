import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  FilePenLine,
  Flame,
  GraduationCap,
  Target,
  Timer,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { CourseAccuracyChart, type CourseAccuracyDatum } from '@/components/charts/performance-charts';
import { calculatePercentage, formatDate } from '@/lib/utils';

export default async function StudentDashboardPage() {
  const session = await requireUser();
  const supabase = await createClient();

  const [
    { data: programme },
    { data: attempts },
    { data: masteryRows },
    { count: totalTopicsCount },
    { data: bookmarks },
    { data: courses },
  ] = await Promise.all([
    session.studentProfile?.programme_id
      ? supabase
          .from('programmes')
          .select('id, name, code')
          .eq('id', session.studentProfile.programme_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from('exam_attempts')
      .select('id, title, attempt_mode, status, total_questions, correct_answers, incorrect_answers, score_percentage, submitted_at, created_at')
      .eq('user_id', session.userId)
      .eq('status', 'submitted')
      .order('submitted_at', { ascending: false })
      .limit(10),
    supabase
      .from('topic_mastery')
      .select('topic_id, is_completed, questions_attempted, questions_correct, accuracy_percentage, topics(id, title, course_id, courses(id, code, title))')
      .eq('user_id', session.userId),
    supabase.from('topics').select('id', { count: 'exact', head: true }),
    supabase
      .from('bookmarks')
      .select('id, revision_list, questions(id, statement, difficulty, courses(code))')
      .eq('user_id', session.userId)
      .order('created_at', { ascending: false })
      .limit(5),
    supabase.from('courses').select('id, code, title').order('display_order'),
  ]);

  const submittedAttempts = attempts ?? [];
  const totalAttempted = submittedAttempts.reduce(
    (sum, a) => sum + (a.correct_answers ?? 0) + (a.incorrect_answers ?? 0),
    0
  );
  const totalCorrect = submittedAttempts.reduce(
    (sum, a) => sum + (a.correct_answers ?? 0),
    0
  );
  const totalIncorrect = submittedAttempts.reduce(
    (sum, a) => sum + (a.incorrect_answers ?? 0),
    0
  );
  const overallAccuracy = calculatePercentage(totalCorrect, totalAttempted);

  const mastery = (masteryRows ?? []) as unknown as Array<{
    topic_id: string;
    is_completed: boolean;
    questions_attempted: number;
    questions_correct: number;
    accuracy_percentage: number;
    topics: {
      id: string;
      title: string;
      course_id: string;
      courses: { id: string; code: string; title: string } | null;
    } | null;
  }>;

  const completedTopics = mastery.filter((m) => m.is_completed).length;
  const totalTopics = totalTopicsCount ?? 0;
  const overallProgress = calculatePercentage(completedTopics, totalTopics || 1);

  // Course-wise aggregation from topic_mastery
  const courseStatsMap = new Map<
    string,
    { code: string; attempted: number; correct: number }
  >();
  for (const m of mastery) {
    const course = m.topics?.courses;
    if (!course) continue;
    const prev = courseStatsMap.get(course.id) ?? {
      code: course.code.replace('CC-', ''),
      attempted: 0,
      correct: 0,
    };
    prev.attempted += m.questions_attempted;
    prev.correct += m.questions_correct;
    courseStatsMap.set(course.id, prev);
  }

  const courseChartData: CourseAccuracyDatum[] = Array.from(
    courseStatsMap.values()
  )
    .filter((c) => c.attempted > 0)
    .map((c) => ({
      course: c.code,
      attempted: c.attempted,
      accuracy: Math.round(calculatePercentage(c.correct, c.attempted)),
    }));

  // Data-driven weak topics (< 65% accuracy with at least 1 attempt)
  const weakTopics = mastery
    .filter((m) => m.questions_attempted > 0 && Number(m.accuracy_percentage) < 65)
    .sort((a, b) => Number(a.accuracy_percentage) - Number(b.accuracy_percentage))
    .slice(0, 4);

  // Data-driven recommended topics (weakest attempted or incomplete topics)
  const recommendedTopics =
    weakTopics.length > 0
      ? weakTopics
      : mastery.filter((m) => !m.is_completed).slice(0, 4);

  // Rule-based (strictly non-AI) recommended next action from real DB state
  const nextAction = !programme
    ? {
        label: 'Complete Profile Setup',
        detail: 'Select your computing degree programme to organize your Common & Domain Core courses.',
        href: '/profile',
        cta: 'Select Programme',
      }
    : weakTopics.length > 0
    ? {
        label: `Revise Weak Topic: ${weakTopics[0].topics?.title ?? 'Topic'}`,
        detail: `Current accuracy is ${Math.round(Number(weakTopics[0].accuracy_percentage))}% — practice missed questions to strengthen this area.`,
        href: '/dashboard/revision',
        cta: 'Revise Incorrect MCQs',
      }
    : totalAttempted === 0
    ? {
        label: 'Start Your First Practice Session',
        detail: 'Try a quick 10-question Common Computing Core session with instant verified explanations.',
        href: '/dashboard/practice',
        cta: 'Start Practice Now',
      }
    : {
        label: 'Test Readiness with a Timed Mock Exam',
        detail: `You have completed ${completedTopics} of ${totalTopics} topics at ${Math.round(overallAccuracy)}% accuracy.`,
        href: '/dashboard/exams',
        cta: 'Browse Mock Exams',
      };

  const QUICK_ACTIONS = [
    {
      title: 'Continue Learning',
      desc: `${completedTopics}/${totalTopics} topics completed`,
      href: '/dashboard/courses',
      icon: BookOpen,
    },
    {
      title: 'Practice MCQs',
      desc: 'Topic & course drills',
      href: '/dashboard/practice',
      icon: ClipboardCheck,
    },
    {
      title: 'Explore My Programme',
      desc: programme ? programme.code : 'Choose degree track',
      href: '/programmes',
      icon: GraduationCap,
    },
    {
      title: 'Attempt a Mock Test',
      desc: 'Server-timed simulation',
      href: '/dashboard/exams',
      icon: Timer,
    },
    {
      title: 'Prepare for Part B',
      desc: 'Scenarios & rubric',
      href: '/dashboard/part-b',
      icon: FilePenLine,
    },
    {
      title: 'Review Performance',
      desc: `${Math.round(overallAccuracy)}% overall accuracy`,
      href: '/analytics',
      icon: BarChart3,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm md:flex-row md:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text)]">
              Welcome back, {session.profile?.full_name || 'Student'}
            </h1>
            {programme ? (
              <Badge variant="default">{programme.name}</Badge>
            ) : (
              <Link href="/profile">
                <Badge variant="warning">Select Your Degree Programme</Badge>
              </Link>
            )}
          </div>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Track your Part A &amp; Part B preparation, revise weak topics, and take timed mock exams.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button asChild>
            <Link href="/dashboard/practice">
              <ClipboardCheck className="h-4 w-4" />
              Practice MCQs
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/dashboard/exams">
              <Timer className="h-4 w-4" />
              Attempt Mock Exam
            </Link>
          </Button>
        </div>
      </div>

      {/* Rule-Based Recommended Next Action */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--primary)]/30 bg-[var(--primary-soft)] px-5 py-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)] text-[var(--on-primary)]">
            <Compass className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--primary)]">
              Recommended Next Step
            </p>
            <p className="text-sm font-bold text-[var(--text)]">{nextAction.label}</p>
            <p className="text-xs text-[var(--muted)]">{nextAction.detail}</p>
          </div>
        </div>
        <Button size="sm" asChild className="shrink-0">
          <Link href={nextAction.href}>
            {nextAction.cta}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>

      {/* 6 Core Student Actions */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {QUICK_ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.title}
              href={action.href}
              className="group flex items-center gap-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-all hover:-translate-y-0.5 hover:border-[var(--primary)]/50 hover:shadow-sm"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] transition-colors group-hover:bg-[var(--primary)] group-hover:text-[var(--on-primary)]">
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[var(--text)]">{action.title}</p>
                <p className="truncate text-xs text-[var(--muted)]">{action.desc}</p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[var(--muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--primary)]" />
            </Link>
          );
        })}
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase text-slate-500">
                Overall Progress
              </span>
              <BookOpen className="h-4 w-4 text-[#2563EB]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {Math.round(overallProgress)}%
            </p>
            <Progress value={overallProgress} className="mt-2" />
            <p className="mt-1.5 text-xs text-slate-500">
              {completedTopics} of {totalTopics} topics completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase text-slate-500">
                Questions Attempted
              </span>
              <Target className="h-4 w-4 text-[#14B8A6]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{totalAttempted}</p>
            <p className="mt-2 text-xs text-slate-500">
              Across {submittedAttempts.length} submitted test
              {submittedAttempts.length === 1 ? '' : 's'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase text-slate-500">
                Correct / Incorrect
              </span>
              <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#16A34A]">{totalCorrect}</span>
              <span className="text-slate-300">/</span>
              <span className="text-xl font-bold text-red-600">{totalIncorrect}</span>
            </div>
            <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
              <XCircle className="h-3 w-3 text-red-500" />
              No negative marking
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase text-slate-500">
                Overall Accuracy
              </span>
              <TrendingUp className="h-4 w-4 text-[#2563EB]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {Math.round(overallAccuracy)}%
            </p>
            <Progress
              value={overallAccuracy}
              indicatorClassName="bg-[#16A34A]"
              className="mt-2"
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase text-slate-500">
                Study Streak
              </span>
              <Flame className="h-4 w-4 text-[#F59E0B]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {session.studentProfile?.study_streak_days ?? 0} days
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Practice daily to maintain consistency
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Course-Wise Performance</CardTitle>
            <CardDescription>
              Accuracy percentage across Common Computing Core and Domain courses
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CourseAccuracyChart data={courseChartData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
              Weak &amp; Recommended Topics
            </CardTitle>
            <CardDescription>
              Based strictly on your recorded practice accuracy
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recommendedTopics.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-sm text-slate-500">
                Complete a practice test or explore the{' '}
                <Link href="/learn" className="font-medium text-[#2563EB] underline">
                  Learning Hub
                </Link>{' '}
                to unlock data-driven topic recommendations.
              </div>
            ) : (
              recommendedTopics.map((item) => (
                <div
                  key={item.topic_id}
                  className="flex items-center justify-between rounded-lg border border-slate-200/80 p-3"
                >
                  <div className="min-w-0 pr-2">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {item.topics?.title ?? 'Topic'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.topics?.courses?.title ?? 'Course'}
                    </p>
                  </div>
                  <Badge
                    variant={
                      Number(item.accuracy_percentage) < 50
                        ? 'destructive'
                        : 'warning'
                    }
                  >
                    {Math.round(Number(item.accuracy_percentage))}%
                  </Badge>
                </div>
              ))
            )}
            <Button variant="outline" size="sm" className="w-full" asChild>
              <Link href="/analytics">View Full Performance Analytics</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Recent Results & Bookmarks */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Test Results</CardTitle>
              <CardDescription>Your latest practice and mock exam attempts</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/mock-exams">History</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {submittedAttempts.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                No completed tests yet. Start your first practice test!
              </div>
            ) : (
              <div className="space-y-2.5">
                {submittedAttempts.slice(0, 5).map((attempt) => (
                  <Link
                    key={attempt.id}
                    href={`/mock-exams/results/${attempt.id}`}
                    className="flex items-center justify-between rounded-lg border border-slate-200/80 p-3 transition-colors hover:bg-slate-50"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {attempt.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {attempt.attempt_mode === 'mock_exam' ? 'Mock Exam' : 'Practice Test'} &bull;{' '}
                        {formatDate(attempt.submitted_at || attempt.created_at)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-[#2563EB]">
                        {Math.round(Number(attempt.score_percentage))}%
                      </p>
                      <p className="text-xs text-slate-500">
                        {attempt.correct_answers}/{attempt.total_questions}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Bookmark className="h-4 w-4 text-[#2563EB]" />
                Bookmarked Questions
              </CardTitle>
              <CardDescription>Saved questions for quick revision</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/questions?tab=bookmarks">View All</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {(bookmarks ?? []).length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                Bookmark tricky MCQs in the Question Bank to build your revision lists.
              </div>
            ) : (
              <div className="space-y-2.5">
                {(
                  bookmarks as unknown as Array<{
                    id: string;
                    revision_list: string;
                    questions: {
                      id: string;
                      statement: string;
                      difficulty: string;
                      courses: { code: string } | null;
                    } | null;
                  }>
                ).map((bm) => (
                  <div
                    key={bm.id}
                    className="rounded-lg border border-slate-200/80 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="secondary" className="text-[11px]">
                        {bm.revision_list}
                      </Badge>
                      <span className="text-xs text-slate-500">
                        {bm.questions?.difficulty}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-sm text-slate-800">
                      {bm.questions?.statement}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Course Jump */}
      <Card>
        <CardHeader>
          <CardTitle>Common Computing Core Courses</CardTitle>
          <CardDescription>Jump directly into structured study notes and syllabus topics</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {(courses ?? []).slice(0, 10).map((course) => (
            <Link
              key={course.id}
              href={`/learn/${course.code.toLowerCase()}`}
              className="rounded-lg border border-slate-200/80 bg-slate-50/50 p-3 text-sm font-medium text-slate-800 transition-colors hover:border-blue-300 hover:bg-blue-50/50"
            >
              <span className="block text-[11px] font-mono text-[#2563EB]">
                {course.code}
              </span>
              <span className="mt-0.5 block truncate">{course.title}</span>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
