import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { calculatePercentage } from '@/lib/utils';

const CheckSchema = z.object({
  questionId: z.string().uuid(),
  selectedOptionId: z.string().uuid(),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = CheckSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid answer payload' }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: question } = await admin
    .from('questions')
    .select('id, primary_topic_id, explanation, publication_status')
    .eq('id', parsed.data.questionId)
    .eq('publication_status', 'published')
    .maybeSingle();

  if (!question) {
    return NextResponse.json({ error: 'Question not found' }, { status: 404 });
  }

  const { data: options } = await admin
    .from('question_options')
    .select('id, is_correct')
    .eq('question_id', question.id);

  const correctOption = (options ?? []).find((o) => o.is_correct);
  if (!correctOption) {
    return NextResponse.json({ error: 'Question answer key unavailable' }, { status: 500 });
  }

  const isCorrect = parsed.data.selectedOptionId === correctOption.id;

  // Update topic_mastery if topic is linked
  if (question.primary_topic_id) {
    const { data: existing } = await admin
      .from('topic_mastery')
      .select('questions_attempted, questions_correct')
      .eq('user_id', user.id)
      .eq('topic_id', question.primary_topic_id)
      .maybeSingle();

    const attempted = (existing?.questions_attempted ?? 0) + 1;
    const correct = (existing?.questions_correct ?? 0) + (isCorrect ? 1 : 0);

    await admin.from('topic_mastery').upsert(
      {
        user_id: user.id,
        topic_id: question.primary_topic_id,
        questions_attempted: attempted,
        questions_correct: correct,
        accuracy_percentage: calculatePercentage(correct, attempted),
        last_practiced_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,topic_id' }
    );
  }

  return NextResponse.json({
    isCorrect,
    correctOptionId: correctOption.id,
    explanation: question.explanation,
  });
}
