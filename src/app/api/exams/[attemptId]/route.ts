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
    .from('exam_attempts')
    .select('*')
    .eq('id', attemptId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!attempt) {
    return NextResponse.json({ error: 'Exam attempt not found' }, { status: 404 });
  }

  // Server-authoritative elapsed & remaining time calculation
  const nowMs = Date.now();
  const startedMs = new Date(attempt.started_at).getTime();
  const serverElapsedSeconds = Math.max(0, Math.floor((nowMs - startedMs) / 1000));
  let serverRemainingSeconds: number | null = null;
  let serverExpired = false;

  if (attempt.expires_at) {
    const expiresMs = new Date(attempt.expires_at).getTime();
    serverRemainingSeconds = Math.max(0, Math.floor((expiresMs - nowMs) / 1000));
    serverExpired = attempt.status === 'in_progress' && nowMs >= expiresMs;
  } else if (attempt.time_limit_seconds) {
    serverRemainingSeconds = Math.max(
      0,
      attempt.time_limit_seconds - serverElapsedSeconds
    );
    serverExpired =
      attempt.status === 'in_progress' && serverRemainingSeconds <= 0;
  }

  // Strictly omit is_correct and explanation while exam is in progress
  const { data: responses } = await admin
    .from('attempt_responses')
    .select(
      `
      id,
      question_id,
      selected_option_id,
      marked_for_review,
      display_order,
      questions (
        id,
        statement,
        difficulty,
        cognitive_level,
        is_demo_content,
        courses (code, title, category),
        topics (title),
        question_options (id, option_label, option_text, display_order)
      )
    `
    )
    .eq('attempt_id', attemptId)
    .order('display_order');

  const { data: promptAttempt } = await admin
    .from('prompt_attempts')
    .select(
      'id, response_text, word_count, status, scenarios(id, title, context_description, requirements_markdown, suggested_min_words, suggested_max_words)'
    )
    .eq('exam_attempt_id', attemptId)
    .eq('user_id', user.id)
    .maybeSingle();

  return NextResponse.json({
    attempt,
    serverNow: new Date(nowMs).toISOString(),
    serverElapsedSeconds,
    serverRemainingSeconds,
    serverExpired,
    responses: responses ?? [],
    promptAttempt: promptAttempt ?? null,
  });
}
