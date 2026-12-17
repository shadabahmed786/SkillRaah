import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { calculatePercentage } from '@/lib/utils';

const CheckPracticeSchema = z.object({
  questionId: z.string().uuid(),
  selectedOptionId: z.string().uuid(),
});

export async function POST(
  request: Request,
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

  const body = await request.json().catch(() => null);
  const parsed = CheckPracticeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: attempt } = await admin
    .from('practice_attempts')
    .select('id, status, total_questions')
    .eq('id', attemptId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!attempt) {
    return NextResponse.json({ error: 'Practice session not found' }, { status: 404 });
  }

  const { data: respRow } = await admin
    .from('practice_responses')
    .select('id, is_checked, selected_option_id, is_correct')
    .eq('attempt_id', attemptId)
    .eq('question_id', parsed.data.questionId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!respRow) {
    return NextResponse.json({ error: 'Question not in this practice session' }, { status: 404 });
  }

  const [{ data: question }, { data: options }] = await Promise.all([
    admin
      .from('questions')
      .select('id, primary_topic_id, explanation')
      .eq('id', parsed.data.questionId)
      .single(),
    admin
      .from('question_options')
      .select('id, is_correct')
      .eq('question_id', parsed.data.questionId),
  ]);

  const correctOption = (options ?? []).find((o) => o.is_correct);
  if (!correctOption || !question) {
    return NextResponse.json({ error: 'Question key unavailable' }, { status: 500 });
  }

  const isCorrect = parsed.data.selectedOptionId === correctOption.id;

  if (!respRow.is_checked) {
    const nowIso = new Date().toISOString();
    await admin
      .from('practice_responses')
      .update({
        selected_option_id: parsed.data.selectedOptionId,
        is_correct: isCorrect,
        is_checked: true,
        checked_at: nowIso,
      })
      .eq('id', respRow.id);

    // Recalculate attempt counters
    const { data: allResponses } = await admin
      .from('practice_responses')
      .select('is_checked, is_correct')
      .eq('attempt_id', attemptId);

    const checked = (allResponses ?? []).filter((r) => r.is_checked);
    const correctCount = checked.filter((r) => r.is_correct).length;
    const incorrectCount = checked.length - correctCount;

    await admin
      .from('practice_attempts')
      .update({
        answered_questions: checked.length,
        correct_answers: correctCount,
        incorrect_answers: incorrectCount,
        accuracy_percentage: calculatePercentage(correctCount, checked.length),
      })
      .eq('id', attemptId);

    // Update topic_mastery
    if (question.primary_topic_id) {
      const { data: existing } = await admin
        .from('topic_mastery')
        .select('questions_attempted, questions_correct')
        .eq('user_id', user.id)
        .eq('topic_id', question.primary_topic_id)
        .maybeSingle();

      const newAttempted = (existing?.questions_attempted ?? 0) + 1;
      const newCorrect = (existing?.questions_correct ?? 0) + (isCorrect ? 1 : 0);

      await admin.from('topic_mastery').upsert(
        {
          user_id: user.id,
          topic_id: question.primary_topic_id,
          questions_attempted: newAttempted,
          questions_correct: newCorrect,
          accuracy_percentage: calculatePercentage(newCorrect, newAttempted),
          last_practiced_at: nowIso,
        },
        { onConflict: 'user_id,topic_id' }
      );
    }
  }

  return NextResponse.json({
    isCorrect: respRow.is_checked ? Boolean(respRow.is_correct) : isCorrect,
    correctOptionId: correctOption.id,
    explanation: question.explanation,
  });
}
