import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { countWords } from '@/lib/utils';

const AutosaveSchema = z.object({
  durationSeconds: z.number().int().min(0).optional(),
  responses: z
    .array(
      z.object({
        questionId: z.string().uuid(),
        selectedOptionId: z.string().uuid().nullable(),
        markedForReview: z.boolean(),
      })
    )
    .optional(),
  promptAttemptId: z.string().uuid().optional(),
  promptResponseText: z.string().max(25000).optional(),
});

export async function PATCH(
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

  const rl = checkRateLimit(`autosave:${user.id}:${attemptId}`, 180, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = AutosaveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid autosave payload' }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: attempt } = await admin
    .from('exam_attempts')
    .select('id, status, started_at, expires_at, time_limit_seconds')
    .eq('id', attemptId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!attempt) {
    return NextResponse.json({ error: 'Attempt not found' }, { status: 404 });
  }

  if (attempt.status !== 'in_progress') {
    return NextResponse.json(
      { error: 'Attempt is already submitted and immutable' },
      { status: 409 }
    );
  }

  const nowIso = new Date().toISOString();
  const serverElapsed = Math.max(
    0,
    Math.floor((Date.now() - new Date(attempt.started_at).getTime()) / 1000)
  );
  const safeDuration = attempt.time_limit_seconds
    ? Math.min(attempt.time_limit_seconds, serverElapsed)
    : serverElapsed;

  await admin
    .from('exam_attempts')
    .update({ duration_seconds: safeDuration, last_saved_at: nowIso })
    .eq('id', attemptId);

  const { responses, promptAttemptId, promptResponseText } = parsed.data;

  if (responses && responses.length > 0) {
    await Promise.all(
      responses.map((r) =>
        admin
          .from('attempt_responses')
          .update({
            selected_option_id: r.selectedOptionId,
            marked_for_review: r.markedForReview,
          })
          .eq('attempt_id', attemptId)
          .eq('question_id', r.questionId)
      )
    );
  }

  if (promptAttemptId && typeof promptResponseText === 'string') {
    await admin
      .from('prompt_attempts')
      .update({
        response_text: promptResponseText,
        word_count: countWords(promptResponseText),
      })
      .eq('id', promptAttemptId)
      .eq('user_id', user.id)
      .eq('status', 'draft');
  }

  return NextResponse.json({ savedAt: nowIso });
}
