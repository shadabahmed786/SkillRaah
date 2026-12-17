import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ScoreTrendChart, type ScoreTrendDatum } from '@/components/charts/performance-charts';
import { RevisionManager, type RevisionItem } from '@/components/revision/revision-manager';
import { formatDate } from '@/lib/utils';

export default async function RevisionPage() {
  const session = await requireUser();
  const supabase = await createClient();

  const [
    { data: courses },
    { data: topics },
    { data: practiceIncorrect },
    { data: examIncorrect },
    { data: practiceHistory },
  ] = await Promise.all([
    supabase.from('courses').select('id, code, title').order('display_order'),
    supabase.from('topics').select('id, course_id, title').order('display_order'),
    supabase
      .from('practice_responses')
      .select(
        'question_id, is_revised, checked_at, questions(id, statement, explanation, difficulty, course_id, primary_topic_id, courses(code), topics(title))'
      )
      .eq('user_id', session.userId)
      .eq('is_checked', true)
      .eq('is_correct', false)
      .order('checked_at', { ascending: false }),
    supabase
      .from('attempt_responses')
      .select(
        'question_id, created_at, exam_attempts!inner(user_id, status), questions(id, statement, explanation, difficulty, course_id, primary_topic_id, courses(code), topics(title))'
      )
      .eq('is_correct', false)
      .eq('exam_attempts.user_id', session.userId)
      .eq('exam_attempts.status', 'submitted'),
    supabase
      .from('practice_attempts')
      .select('accuracy_percentage, completed_at, created_at')
      .eq('user_id', session.userId)
      .eq('status', 'completed')
      .order('completed_at', { ascending: true })
      .limit(12),
  ]);

  const map = new Map<string, RevisionItem>();

  type QuestionJoin = {
    id: string;
    statement: string;
    explanation: string;
    difficulty: string;
    course_id: string;
    primary_topic_id: string | null;
    courses: { code: string } | null;
    topics: { title: string } | null;
  } | null;

  for (const row of (practiceIncorrect ?? []) as unknown as Array<{
    question_id: string;
    is_revised: boolean;
    checked_at: string | null;
    questions: QuestionJoin;
  }>) {
    if (!row.questions) continue;
    const prev = map.get(row.question_id);
    if (prev) {
      prev.mistakeCount += 1;
      prev.isRevised = prev.isRevised && row.is_revised;
    } else {
      map.set(row.question_id, {
        questionId: row.question_id,
        statement: row.questions.statement,
        explanation: row.questions.explanation,
        difficulty: row.questions.difficulty,
        courseId: row.questions.course_id,
        courseCode: row.questions.courses?.code ?? 'CORE',
        topicId: row.questions.primary_topic_id,
        topicTitle: row.questions.topics?.title ?? null,
        mistakeCount: 1,
        lastAttemptedAt: row.checked_at || new Date().toISOString(),
        isRevised: row.is_revised,
      });
    }
  }

  for (const row of (examIncorrect ?? []) as unknown as Array<{
    question_id: string;
    created_at: string;
    questions: QuestionJoin;
  }>) {
    if (!row.questions) continue;
    const prev = map.get(row.question_id);
    if (prev) {
      prev.mistakeCount += 1;
    } else {
      map.set(row.question_id, {
        questionId: row.question_id,
        statement: row.questions.statement,
        explanation: row.questions.explanation,
        difficulty: row.questions.difficulty,
        courseId: row.questions.course_id,
        courseCode: row.questions.courses?.code ?? 'CORE',
        topicId: row.questions.primary_topic_id,
        topicTitle: row.questions.topics?.title ?? null,
        mistakeCount: 1,
        lastAttemptedAt: row.created_at,
        isRevised: false,
      });
    }
  }

  const revisionItems = Array.from(map.values()).sort(
    (a, b) => b.mistakeCount - a.mistakeCount
  );

  const trendData: ScoreTrendDatum[] = (practiceHistory ?? []).map((p, idx) => ({
    label: `#${idx + 1} (${formatDate(p.completed_at || p.created_at).slice(0, 6)})`,
    score: Math.round(Number(p.accuracy_percentage)),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">
          Incorrect Answer Revision
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Revisit missed MCQs, identify repeated mistakes, mark questions as
          revised, and launch focused drills on incorrect questions only.
        </p>
      </div>

      {trendData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Practice Accuracy Improvement</CardTitle>
            <CardDescription>
              Accuracy trend across your completed practice and revision sessions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScoreTrendChart data={trendData} />
          </CardContent>
        </Card>
      )}

      <RevisionManager
        userId={session.userId}
        items={revisionItems}
        courses={courses ?? []}
        topics={topics ?? []}
      />
    </div>
  );
}
