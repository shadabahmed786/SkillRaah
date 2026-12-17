import { NextResponse } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';

export async function GET(
  _request: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  const { attemptId } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: attempt } = await admin
    .from('practice_attempts')
    .select('*')
    .eq('id', attemptId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!attempt) {
    return NextResponse.json({ error: 'Practice session not found' }, { status: 404 });
  }

  const { data: rows } = await admin
    .from('practice_responses')
    .select(
      `
      id,
      question_id,
      selected_option_id,
      is_correct,
      is_checked,
      display_order,
      questions (
        id,
        statement,
        explanation,
        difficulty,
        cognitive_level,
        source_reference,
        is_demo_content,
        courses (id, code, title),
        topics (id, title),
        question_options (id, option_label, option_text, is_correct, display_order)
      )
    `
    )
    .eq('attempt_id', attemptId)
    .order('display_order');

  const questionIds = (rows ?? []).map((r) => r.question_id);
  const { data: bookmarks } =
    questionIds.length > 0
      ? await admin
          .from('bookmarks')
          .select('question_id')
          .eq('user_id', user.id)
          .eq('entity_type', 'question')
          .in('question_id', questionIds)
      : { data: [] };

  const bookmarkedSet = new Set((bookmarks ?? []).map((b) => b.question_id));

  // Security: Strip is_correct & explanation from ANY unchecked question!
  const safeResponses = (
    (rows ?? []) as unknown as Array<{
      id: string;
      question_id: string;
      selected_option_id: string | null;
      is_correct: boolean | null;
      is_checked: boolean;
      display_order: number;
      questions: {
        id: string;
        statement: string;
        explanation: string;
        difficulty: string;
        cognitive_level: string;
        source_reference: string | null;
        is_demo_content: boolean;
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
    }>
  ).map((r) => {
    const sortedOptions = [...r.questions.question_options].sort(
      (a, b) => a.display_order - b.display_order
    );
    const reveal = r.is_checked || attempt.status === 'completed';
    const correctOption = sortedOptions.find((o) => o.is_correct);

    return {
      id: r.id,
      question_id: r.question_id,
      selected_option_id: r.selected_option_id,
      is_correct: reveal ? r.is_correct : null,
      is_checked: r.is_checked,
      display_order: r.display_order,
      is_bookmarked: bookmarkedSet.has(r.question_id),
      correct_option_id: reveal ? correctOption?.id ?? null : null,
      explanation: reveal ? r.questions.explanation : null,
      question: {
        id: r.questions.id,
        statement: r.questions.statement,
        difficulty: r.questions.difficulty,
        cognitive_level: r.questions.cognitive_level,
        source_reference: r.questions.source_reference,
        is_demo_content: r.questions.is_demo_content,
        course: r.questions.courses,
        topic: r.questions.topics,
        options: sortedOptions.map((o) => ({
          id: o.id,
          option_label: o.option_label,
          option_text: o.option_text,
          display_order: o.display_order,
        })),
      },
    };
  });

  return NextResponse.json({ attempt, responses: safeResponses });
}
