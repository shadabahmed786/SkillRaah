import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { calculatePercentage } from '@/lib/utils';

const CompleteSchema = z.object({
  durationSeconds: z.number().int().min(0).default(0),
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

  const body = await request.json().catch(() => ({}));
  const parsed = CompleteSchema.safeParse(body);
  const durationSeconds = parsed.success ? parsed.data.durationSeconds : 0;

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

  const { data: responses } = await admin
    .from('practice_responses')
    .select('is_checked, is_correct')
    .eq('attempt_id', attemptId);

  const total = (responses ?? []).length;
  const answered = (responses ?? []).filter((r) => r.is_checked).length;
  const correct = (responses ?? []).filter((r) => r.is_checked && r.is_correct).length;
  const incorrect = answered - correct;
  const accuracy = calculatePercentage(correct, total);
  const nowIso = new Date().toISOString();

  await admin
    .from('practice_attempts')
    .update({
      status: 'completed',
      answered_questions: answered,
      correct_answers: correct,
      incorrect_answers: incorrect,
      accuracy_percentage: accuracy,
      duration_seconds: durationSeconds,
      completed_at: nowIso,
    })
    .eq('id', attemptId);

  await admin.from('study_sessions').insert({
    user_id: user.id,
    course_id: attempt.course_id,
    topic_id: attempt.topic_id,
    activity_type: attempt.mode === 'revision_incorrect' ? 'revision' : 'practice',
    duration_seconds: durationSeconds,
    ended_at: nowIso,
  });

  // Update study streak
  const today = nowIso.slice(0, 10);
  const { data: sp } = await admin
    .from('student_profiles')
    .select('study_streak_days, last_study_date')
    .eq('user_id', user.id)
    .maybeSingle();

  if (sp && sp.last_study_date !== today) {
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    const nextStreak = sp.last_study_date === yesterday ? (sp.study_streak_days ?? 0) + 1 : 1;
    await admin
      .from('student_profiles')
      .update({ study_streak_days: nextStreak, last_study_date: today })
      .eq('user_id', user.id);
  }

  return NextResponse.json({
    attemptId,
    total,
    answered,
    correct,
    incorrect,
    accuracy,
  });
}
