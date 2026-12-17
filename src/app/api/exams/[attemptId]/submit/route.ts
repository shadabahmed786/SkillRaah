import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { calculatePercentage, countWords } from '@/lib/utils';

const SubmitSchema = z.object({
  durationSeconds: z.number().int().min(0).optional(),
  responses: z
    .array(
      z.object({
        questionId: z.string().uuid(),
        selectedOptionId: z.string().uuid().nullable(),
        markedForReview: z.boolean().default(false),
      })
    )
    .optional(),
  promptAttemptId: z.string().uuid().optional(),
  promptResponseText: z.string().max(25000).optional(),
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
  const parsed = SubmitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid submission payload' }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: attempt } = await admin
    .from('exam_attempts')
    .select('*')
    .eq('id', attemptId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!attempt) {
    return NextResponse.json({ error: 'Attempt not found' }, { status: 404 });
  }

  // Idempotency guard: if already submitted, return existing authoritative score
  if (attempt.status !== 'in_progress') {
    return NextResponse.json({
      attemptId,
      alreadySubmitted: true,
      scorePercentage: attempt.score_percentage,
      correctAnswers: attempt.correct_answers,
      totalQuestions: attempt.total_questions,
    });
  }

  // Persist final answers before scoring
  if (parsed.data.responses && parsed.data.responses.length > 0) {
    await Promise.all(
      parsed.data.responses.map((r) =>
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

  const { data: savedResponses } = await admin
    .from('attempt_responses')
    .select(
      'id, question_id, selected_option_id, questions(id, primary_topic_id, course_id, courses(category))'
    )
    .eq('attempt_id', attemptId);

  const responseList = (savedResponses ?? []) as unknown as Array<{
    id: string;
    question_id: string;
    selected_option_id: string | null;
    questions: {
      id: string;
      primary_topic_id: string | null;
      course_id: string;
      courses: { category: string } | null;
    } | null;
  }>;

  const questionIds = responseList.map((r) => r.question_id);
  const { data: correctOptions } = await admin
    .from('question_options')
    .select('id, question_id')
    .in('question_id', questionIds)
    .eq('is_correct', true);

  const correctByQuestion = new Map(
    (correctOptions ?? []).map((o) => [o.question_id, o.id])
  );

  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  let commonCorrect = 0;
  let commonTotal = 0;
  let domainCorrect = 0;
  let domainTotal = 0;

  const topicUpdates = new Map<string, { attempted: number; correct: number }>();

  for (const r of responseList) {
    const correctOptionId = correctByQuestion.get(r.question_id);
    const isCorrect =
      r.selected_option_id !== null && r.selected_option_id === correctOptionId;

    if (r.selected_option_id === null) {
      unansweredCount += 1;
    } else if (isCorrect) {
      correctCount += 1;
    } else {
      incorrectCount += 1;
    }

    const category = r.questions?.courses?.category ?? 'common_core';
    if (category === 'domain_core') {
      domainTotal += 1;
      if (isCorrect) domainCorrect += 1;
    } else {
      commonTotal += 1;
      if (isCorrect) commonCorrect += 1;
    }

    await admin
      .from('attempt_responses')
      .update({ is_correct: r.selected_option_id === null ? false : isCorrect })
      .eq('id', r.id);

    const topicId = r.questions?.primary_topic_id;
    if (topicId && r.selected_option_id !== null) {
      const prev = topicUpdates.get(topicId) ?? { attempted: 0, correct: 0 };
      prev.attempted += 1;
      if (isCorrect) prev.correct += 1;
      topicUpdates.set(topicId, prev);
    }
  }

  const totalQuestions = responseList.length;
  const scorePct = calculatePercentage(correctCount, totalQuestions);
  const nowIso = new Date().toISOString();

  // Compute server-authoritative duration capped at exam time limit
  const rawElapsed = Math.max(
    0,
    Math.floor((Date.now() - new Date(attempt.started_at).getTime()) / 1000)
  );
  const serverDuration = attempt.time_limit_seconds
    ? Math.min(attempt.time_limit_seconds, rawElapsed)
    : rawElapsed;

  // Atomic conditional update to prevent duplicate concurrent submissions
  const { data: locked, error: lockErr } = await admin
    .from('exam_attempts')
    .update({
      status: 'submitted',
      submitted_at: nowIso,
      duration_seconds: serverDuration,
      total_questions: totalQuestions,
      correct_answers: correctCount,
      incorrect_answers: incorrectCount,
      unanswered_count: unansweredCount,
      score_percentage: scorePct,
    })
    .eq('id', attemptId)
    .eq('status', 'in_progress')
    .select('id')
    .maybeSingle();

  if (lockErr || !locked) {
    return NextResponse.json({ attemptId, alreadySubmitted: true });
  }

  const marksRows = [
    {
      attempt_id: attemptId,
      section_type: 'overall',
      marks_obtained: correctCount,
      marks_total: totalQuestions,
      percentage: scorePct,
    },
  ];
  if (commonTotal > 0) {
    marksRows.push({
      attempt_id: attemptId,
      section_type: 'part_a_common',
      marks_obtained: commonCorrect,
      marks_total: commonTotal,
      percentage: calculatePercentage(commonCorrect, commonTotal),
    });
  }
  if (domainTotal > 0) {
    marksRows.push({
      attempt_id: attemptId,
      section_type: 'part_a_domain',
      marks_obtained: domainCorrect,
      marks_total: domainTotal,
      percentage: calculatePercentage(domainCorrect, domainTotal),
    });
  }
  await admin
    .from('attempt_marks')
    .upsert(marksRows, { onConflict: 'attempt_id,section_type' });

  // Lock linked Part B submission as Pending Review (submitted)
  if (parsed.data.promptAttemptId && typeof parsed.data.promptResponseText === 'string') {
    const trimmed = parsed.data.promptResponseText.trim();
    await admin
      .from('prompt_attempts')
      .update({
        response_text: parsed.data.promptResponseText,
        word_count: countWords(parsed.data.promptResponseText),
        status: trimmed.length > 0 ? 'submitted' : 'draft',
        submitted_at: trimmed.length > 0 ? nowIso : null,
      })
      .eq('id', parsed.data.promptAttemptId)
      .eq('user_id', user.id)
      .eq('status', 'draft');
  }

  for (const [topicId, delta] of topicUpdates.entries()) {
    const { data: existing } = await admin
      .from('topic_mastery')
      .select('questions_attempted, questions_correct')
      .eq('user_id', user.id)
      .eq('topic_id', topicId)
      .maybeSingle();

    const newAttempted = (existing?.questions_attempted ?? 0) + delta.attempted;
    const newCorrect = (existing?.questions_correct ?? 0) + delta.correct;

    await admin.from('topic_mastery').upsert(
      {
        user_id: user.id,
        topic_id: topicId,
        questions_attempted: newAttempted,
        questions_correct: newCorrect,
        accuracy_percentage: calculatePercentage(newCorrect, newAttempted),
        last_practiced_at: nowIso,
      },
      { onConflict: 'user_id,topic_id' }
    );
  }

  await admin.from('study_sessions').insert({
    user_id: user.id,
    activity_type: attempt.attempt_mode === 'mock_exam' ? 'mock_exam' : 'practice',
    duration_seconds: serverDuration,
    ended_at: nowIso,
  });

  const today = nowIso.slice(0, 10);
  const { data: sp } = await admin
    .from('student_profiles')
    .select('study_streak_days, last_study_date')
    .eq('user_id', user.id)
    .maybeSingle();

  if (sp && sp.last_study_date !== today) {
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    const nextStreak =
      sp.last_study_date === yesterday ? (sp.study_streak_days ?? 0) + 1 : 1;
    await admin
      .from('student_profiles')
      .update({ study_streak_days: nextStreak, last_study_date: today })
      .eq('user_id', user.id);
  }

  return NextResponse.json({
    attemptId,
    scorePercentage: scorePct,
    correctAnswers: correctCount,
    totalQuestions,
  });
}
