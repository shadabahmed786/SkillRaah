import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { shuffleArray } from '@/lib/utils';

const StartSchema = z.object({
  mode: z.enum(['practice_test', 'mock_exam']),
  examId: z.string().uuid().optional(),
  courseId: z.string().uuid().optional().or(z.literal('')),
  topicId: z.string().uuid().optional().or(z.literal('')),
  difficulty: z.enum(['Easy', 'Medium', 'Hard', '']).optional(),
  questionCount: z.number().int().min(1).max(100).optional(),
  timerMinutes: z.number().int().min(0).max(240).optional(),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const rl = checkRateLimit(`exam-start:${user.id}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many test start requests. Please wait a moment.' },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = StartSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid test configuration', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const admin = createAdminClient();

  if (input.mode === 'mock_exam') {
    if (!input.examId) {
      return NextResponse.json({ error: 'examId is required for mock exams' }, { status: 400 });
    }

    const { data: exam } = await admin
      .from('exams')
      .select('*')
      .eq('id', input.examId)
      .eq('is_published', true)
      .eq('is_archived', false)
      .maybeSingle();

    if (!exam) {
      return NextResponse.json(
        { error: 'This examination is not published or is no longer available.' },
        { status: 404 }
      );
    }

    // Check availability window server-side
    const nowMs = Date.now();
    if (exam.available_from && new Date(exam.available_from).getTime() > nowMs) {
      return NextResponse.json(
        { error: 'This examination has not opened yet.' },
        { status: 403 }
      );
    }
    if (exam.available_until && new Date(exam.available_until).getTime() < nowMs) {
      return NextResponse.json(
        { error: 'This examination availability window has closed.' },
        { status: 403 }
      );
    }

    // Check programme eligibility server-side
    const { data: studentProfile } = await admin
      .from('student_profiles')
      .select('programme_id')
      .eq('user_id', user.id)
      .maybeSingle();

    const eligibleIds: string[] = Array.isArray(exam.eligible_programme_ids)
      ? exam.eligible_programme_ids
      : [];
    if (
      eligibleIds.length > 0 &&
      (!studentProfile?.programme_id ||
        !eligibleIds.includes(studentProfile.programme_id))
    ) {
      return NextResponse.json(
        { error: 'Your registered degree programme is not eligible for this examination.' },
        { status: 403 }
      );
    }

    // Check existing attempts (resume active attempt or enforce max_attempts)
    const { data: existingAttempts } = await admin
      .from('exam_attempts')
      .select('id, status')
      .eq('exam_id', exam.id)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    const activeAttempt = (existingAttempts ?? []).find(
      (a) => a.status === 'in_progress'
    );
    if (activeAttempt) {
      return NextResponse.json({ attemptId: activeAttempt.id, resumed: true });
    }

    const completedCount = (existingAttempts ?? []).length;
    const maxAttempts = exam.max_attempts ?? 3;
    if (completedCount >= maxAttempts) {
      return NextResponse.json(
        {
          error: `Attempt limit reached (${completedCount}/${maxAttempts} attempts used).`,
        },
        { status: 403 }
      );
    }

    const { data: examQuestions } = await admin
      .from('exam_questions')
      .select('question_id, display_order')
      .eq('exam_id', exam.id)
      .order('display_order');

    let questionIds = (examQuestions ?? []).map((eq) => eq.question_id);

    // Fallback: pull published MCQs scoped to student's programme courses
    if (questionIds.length === 0) {
      let courseIds: string[] = [];
      if (studentProfile?.programme_id) {
        const { data: pcRows } = await admin
          .from('programme_courses')
          .select('course_id')
          .eq('programme_id', studentProfile.programme_id);
        courseIds = (pcRows ?? []).map((r) => r.course_id);
      }

      let fallbackQ = admin
        .from('questions')
        .select('id')
        .eq('publication_status', 'published');
      if (courseIds.length > 0) fallbackQ = fallbackQ.in('course_id', courseIds);
      const { data: fallbackQs } = await fallbackQ.limit(20);
      questionIds = (fallbackQs ?? []).map((q) => q.id);
    }

    if (questionIds.length === 0) {
      return NextResponse.json(
        { error: 'No published questions are assigned to this examination yet.' },
        { status: 400 }
      );
    }

    if (exam.randomize_questions) {
      questionIds = shuffleArray(questionIds);
    }

    const timeLimitSeconds = exam.duration_minutes * 60;
    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + timeLimitSeconds * 1000);

    const { data: attempt, error: attemptErr } = await admin
      .from('exam_attempts')
      .insert({
        exam_id: exam.id,
        user_id: user.id,
        attempt_mode: 'mock_exam',
        title: exam.title,
        status: 'in_progress',
        started_at: startedAt.toISOString(),
        expires_at: expiresAt.toISOString(),
        time_limit_seconds: timeLimitSeconds,
        total_questions: questionIds.length,
        metadata: {
          randomize_options: exam.randomize_options,
          includes_part_b: exam.includes_part_b,
        },
      })
      .select('id')
      .single();

    if (attemptErr || !attempt) {
      return NextResponse.json(
        { error: attemptErr?.message || 'Failed to create exam attempt' },
        { status: 500 }
      );
    }

    await admin.from('attempt_responses').insert(
      questionIds.map((qid, index) => ({
        attempt_id: attempt.id,
        question_id: qid,
        display_order: index + 1,
      }))
    );

    if (exam.includes_part_b) {
      const { data: scenario } = await admin
        .from('scenarios')
        .select('id')
        .eq('exam_id', exam.id)
        .eq('is_published', true)
        .limit(1)
        .maybeSingle();

      const scenarioToUse =
        scenario ??
        (
          await admin
            .from('scenarios')
            .select('id')
            .eq('is_published', true)
            .limit(1)
            .maybeSingle()
        ).data;

      if (scenarioToUse) {
        await admin.from('prompt_attempts').insert({
          scenario_id: scenarioToUse.id,
          exam_attempt_id: attempt.id,
          user_id: user.id,
          response_text: '',
          word_count: 0,
          status: 'draft',
        });
      }
    }

    return NextResponse.json({ attemptId: attempt.id });
  }

  // Practice Test Mode (Phase 1 compatibility)
  let query = admin
    .from('questions')
    .select('id')
    .eq('publication_status', 'published');

  if (input.courseId) query = query.eq('course_id', input.courseId);
  if (input.topicId) query = query.eq('primary_topic_id', input.topicId);
  if (input.difficulty) query = query.eq('difficulty', input.difficulty);

  const { data: matching } = await query.limit(200);
  const pool = shuffleArray((matching ?? []).map((q) => q.id));
  const requestedCount = input.questionCount ?? 10;
  const selectedIds = pool.slice(0, Math.min(requestedCount, pool.length));

  if (selectedIds.length === 0) {
    return NextResponse.json(
      { error: 'No published questions match your selected practice filters.' },
      { status: 400 }
    );
  }

  const timeLimitSeconds =
    input.timerMinutes && input.timerMinutes > 0 ? input.timerMinutes * 60 : null;
  const startedAt = new Date();
  const expiresAt = timeLimitSeconds
    ? new Date(startedAt.getTime() + timeLimitSeconds * 1000).toISOString()
    : null;

  const titleParts = ['Practice Test'];
  if (input.difficulty) titleParts.push(input.difficulty);
  titleParts.push(`(${selectedIds.length} Qs)`);

  const { data: attempt, error: attemptErr } = await admin
    .from('exam_attempts')
    .insert({
      user_id: user.id,
      attempt_mode: 'practice_test',
      title: titleParts.join(' '),
      status: 'in_progress',
      started_at: startedAt.toISOString(),
      expires_at: expiresAt,
      time_limit_seconds: timeLimitSeconds,
      total_questions: selectedIds.length,
      metadata: {
        courseId: input.courseId || null,
        topicId: input.topicId || null,
        difficulty: input.difficulty || null,
      },
    })
    .select('id')
    .single();

  if (attemptErr || !attempt) {
    return NextResponse.json(
      { error: attemptErr?.message || 'Failed to start practice test' },
      { status: 500 }
    );
  }

  await admin.from('attempt_responses').insert(
    selectedIds.map((qid, index) => ({
      attempt_id: attempt.id,
      question_id: qid,
      display_order: index + 1,
    }))
  );

  return NextResponse.json({ attemptId: attempt.id });
}
