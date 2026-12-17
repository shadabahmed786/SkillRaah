import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import {
  QuestionBankBrowser,
  type QuestionBankItem,
} from '@/components/questions/question-bank-browser';
import { Alert } from '@/components/ui/alert';

export default async function QuestionBankPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const session = await requireUser();
  const supabase = await createClient();

  const [
    { data: activeMock },
    { data: courses },
    { data: topics },
    { data: questionRows },
    { data: bookmarkRows },
    { data: incorrectRows },
  ] = await Promise.all([
    supabase
      .from('exam_attempts')
      .select('id')
      .eq('user_id', session.userId)
      .eq('attempt_mode', 'mock_exam')
      .eq('status', 'in_progress')
      .limit(1),
    supabase.from('courses').select('id, code, title').order('display_order'),
    supabase.from('topics').select('id, course_id, title').order('display_order'),
    supabase
      .from('questions')
      .select(
        'id, course_id, primary_topic_id, statement, explanation, difficulty, cognitive_level, source_reference, is_demo_content, courses(code, title), topics(title), question_options(id, option_label, option_text, is_correct, display_order)'
      )
      .eq('publication_status', 'published')
      .order('created_at', { ascending: false })
      .limit(200),
    supabase
      .from('bookmarks')
      .select('question_id, revision_list')
      .eq('user_id', session.userId),
    supabase
      .from('attempt_responses')
      .select('question_id, exam_attempts!inner(user_id, status)')
      .eq('is_correct', false)
      .eq('exam_attempts.user_id', session.userId)
      .eq('exam_attempts.status', 'submitted'),
  ]);

  const hasActiveMock = (activeMock ?? []).length > 0;

  const formattedQuestions: QuestionBankItem[] = (
    (questionRows ?? []) as unknown as Array<{
      id: string;
      course_id: string;
      primary_topic_id: string | null;
      statement: string;
      explanation: string;
      difficulty: string;
      cognitive_level: string;
      source_reference: string | null;
      is_demo_content: boolean;
      courses: { code: string; title: string } | null;
      topics: { title: string } | null;
      question_options: Array<{
        id: string;
        option_label: string;
        option_text: string;
        is_correct: boolean;
        display_order: number;
      }>;
    }>
  ).map((q) => ({
    id: q.id,
    course_id: q.course_id,
    primary_topic_id: q.primary_topic_id,
    statement: q.statement,
    explanation: q.explanation,
    difficulty: q.difficulty,
    cognitive_level: q.cognitive_level,
    source_reference: q.source_reference,
    is_demo_content: q.is_demo_content,
    course_code: q.courses?.code ?? 'CORE',
    course_title: q.courses?.title ?? 'Course',
    topic_title: q.topics?.title ?? null,
    options: [...(q.question_options ?? [])].sort(
      (a, b) => a.display_order - b.display_order
    ),
  }));

  const revisionLists: Record<string, string> = {};
  for (const bm of bookmarkRows ?? []) {
    revisionLists[bm.question_id] = bm.revision_list;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">Question Bank &amp; Revision</h1>
        <p className="mt-1 text-sm text-slate-600">
          Browse manually verified Part A MCQs, check explanations, bookmark tricky
          questions into revision lists, and review your incorrect answers.
        </p>
      </div>

      {hasActiveMock ? (
        <Alert variant="warning">
          You currently have an active mock examination in progress. Answer keys in
          the Question Bank are temporarily locked until you submit your active mock
          examination to preserve exam integrity.
        </Alert>
      ) : (
        <QuestionBankBrowser
          userId={session.userId}
          questions={formattedQuestions}
          courses={courses ?? []}
          topics={topics ?? []}
          initialBookmarkedIds={(bookmarkRows ?? []).map((b) => b.question_id)}
          initialRevisionLists={revisionLists}
          incorrectQuestionIds={Array.from(
            new Set((incorrectRows ?? []).map((r) => r.question_id))
          )}
          defaultTab={tab || 'all'}
        />
      )}
    </div>
  );
}
