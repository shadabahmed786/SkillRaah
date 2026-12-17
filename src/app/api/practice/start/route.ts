import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { shuffleArray } from '@/lib/utils';

const StartPracticeSchema = z.object({
  mode: z.enum(['standard', 'random', 'revision_incorrect']).default('standard'),
  programmeId: z.string().uuid().optional().or(z.literal('')),
  courseId: z.string().uuid().optional().or(z.literal('')),
  topicId: z.string().uuid().optional().or(z.literal('')),
  difficulty: z.enum(['Easy', 'Medium', 'Hard', '']).optional(),
  questionCount: z.number().int().min(1).max(100).default(10),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const rl = checkRateLimit(`practice-start:${user.id}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many requests. Please wait.' }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = StartPracticeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid practice configuration', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const admin = createAdminClient();
  let candidateIds: string[] = [];

  if (input.mode === 'revision_incorrect') {
    const [{ data: pracIncorrect }, { data: examIncorrect }] = await Promise.all([
      admin
        .from('practice_responses')
        .select('question_id')
        .eq('user_id', user.id)
        .eq('is_checked', true)
        .eq('is_correct', false)
        .eq('is_revised', false),
      admin
        .from('attempt_responses')
        .select('question_id, exam_attempts!inner(user_id, status)')
        .eq('is_correct', false)
        .eq('exam_attempts.user_id', user.id)
        .eq('exam_attempts.status', 'submitted'),
    ]);

    const uniqueIds = Array.from(
      new Set([
        ...(pracIncorrect ?? []).map((r) => r.question_id),
        ...(examIncorrect ?? []).map((r) => r.question_id),
      ])
    );

    if (uniqueIds.length > 0) {
      let qFilter = admin
        .from('questions')
        .select('id')
        .eq('publication_status', 'published')
        .in('id', uniqueIds);
      if (input.courseId) qFilter = qFilter.eq('course_id', input.courseId);
      if (input.topicId) qFilter = qFilter.eq('primary_topic_id', input.topicId);
      if (input.difficulty) qFilter = qFilter.eq('difficulty', input.difficulty);
      const { data: matched } = await qFilter;
      candidateIds = (matched ?? []).map((q) => q.id);
    }
  } else {
    let allowedCourseIds: string[] | null = null;
    if (input.programmeId && !input.courseId) {
      const { data: pcRows } = await admin
        .from('programme_courses')
        .select('course_id')
        .eq('programme_id', input.programmeId);
      allowedCourseIds = (pcRows ?? []).map((r) => r.course_id);
    }

    let qFilter = admin
      .from('questions')
      .select('id')
      .eq('publication_status', 'published');

    if (input.courseId) qFilter = qFilter.eq('course_id', input.courseId);
    else if (allowedCourseIds && allowedCourseIds.length > 0) {
      qFilter = qFilter.in('course_id', allowedCourseIds);
    }
    if (input.topicId) qFilter = qFilter.eq('primary_topic_id', input.topicId);
    if (input.difficulty) qFilter = qFilter.eq('difficulty', input.difficulty);

    const { data: matched } = await qFilter.limit(250);
    candidateIds = (matched ?? []).map((q) => q.id);
  }

  const selectedIds = shuffleArray(candidateIds).slice(
    0,
    Math.min(input.questionCount, candidateIds.length)
  );

  if (selectedIds.length === 0) {
    return NextResponse.json(
      {
        error:
          input.mode === 'revision_incorrect'
            ? 'No unrevised incorrect questions match your filters.'
            : 'No published questions match your selected filters.',
      },
      { status: 400 }
    );
  }

  const label =
    input.mode === 'revision_incorrect'
      ? `Incorrect Revision Drill (${selectedIds.length} Qs)`
      : input.mode === 'random'
      ? `Random Practice (${selectedIds.length} Qs)`
      : `Guided Practice (${selectedIds.length} Qs)`;

  const { data: attempt, error: attErr } = await admin
    .from('practice_attempts')
    .insert({
      user_id: user.id,
      programme_id: input.programmeId || null,
      course_id: input.courseId || null,
      topic_id: input.topicId || null,
      difficulty: input.difficulty || null,
      mode: input.mode,
      title: label,
      status: 'in_progress',
      total_questions: selectedIds.length,
    })
    .select('id')
    .single();

  if (attErr || !attempt) {
    return NextResponse.json(
      { error: attErr?.message || 'Failed to create practice attempt' },
      { status: 500 }
    );
  }

  await admin.from('practice_responses').insert(
    selectedIds.map((qid, index) => ({
      attempt_id: attempt.id,
      user_id: user.id,
      question_id: qid,
      display_order: index + 1,
    }))
  );

  return NextResponse.json({ attemptId: attempt.id });
}
