import { NextResponse } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const programmeId = searchParams.get('programmeId') || '';
  const courseId = searchParams.get('courseId') || '';
  const topicId = searchParams.get('topicId') || '';
  const difficulty = searchParams.get('difficulty') || '';
  const cognitiveLevel = searchParams.get('cognitiveLevel') || '';
  const search = (searchParams.get('search') || '').trim();
  const page = Math.max(1, Number(searchParams.get('page') || 1));
  const pageSize = Math.min(30, Math.max(5, Number(searchParams.get('pageSize') || 10)));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const admin = createAdminClient();

  let allowedCourseIds: string[] | null = null;
  if (programmeId && !courseId) {
    const { data: pcRows } = await admin
      .from('programme_courses')
      .select('course_id')
      .eq('programme_id', programmeId);
    allowedCourseIds = (pcRows ?? []).map((r) => r.course_id);
  }

  // Strictly omit explanation and option.is_correct in listings!
  let query = admin
    .from('questions')
    .select(
      'id, course_id, primary_topic_id, statement, difficulty, cognitive_level, graduate_attribute, competency, source_reference, is_demo_content, created_at, courses(id, code, title, category), topics(id, title), question_options(id, option_label, option_text, display_order)',
      { count: 'exact' }
    )
    .eq('publication_status', 'published');

  if (courseId) {
    query = query.eq('course_id', courseId);
  } else if (allowedCourseIds && allowedCourseIds.length > 0) {
    query = query.in('course_id', allowedCourseIds);
  }
  if (topicId) query = query.eq('primary_topic_id', topicId);
  if (difficulty) query = query.eq('difficulty', difficulty);
  if (cognitiveLevel) query = query.eq('cognitive_level', cognitiveLevel);
  if (search) query = query.ilike('statement', `%${search}%`);

  const { data: rows, count, error } = await query
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const questionIds = (rows ?? []).map((r) => r.id);
  const [{ data: bmRows }, { data: attemptedRows }] = await Promise.all([
    questionIds.length > 0
      ? admin
          .from('bookmarks')
          .select('question_id')
          .eq('user_id', user.id)
          .eq('entity_type', 'question')
          .in('question_id', questionIds)
      : Promise.resolve({ data: [] }),
    questionIds.length > 0
      ? admin
          .from('practice_responses')
          .select('question_id, is_correct')
          .eq('user_id', user.id)
          .eq('is_checked', true)
          .in('question_id', questionIds)
      : Promise.resolve({ data: [] }),
  ]);

  const bookmarkedSet = new Set((bmRows ?? []).map((b) => b.question_id));
  const attemptedMap = new Map<string, boolean>();
  for (const r of attemptedRows ?? []) {
    attemptedMap.set(r.question_id, Boolean(r.is_correct));
  }

  const items = (rows ?? []).map((q) => ({
    ...q,
    question_options: [
      ...((q.question_options as Array<{
        id: string;
        option_label: string;
        option_text: string;
        display_order: number;
      }>) ?? []),
    ].sort((a, b) => a.display_order - b.display_order),
    is_bookmarked: bookmarkedSet.has(q.id),
    last_attempt_correct: attemptedMap.has(q.id) ? attemptedMap.get(q.id) : null,
  }));

  return NextResponse.json({
    items,
    total: count ?? 0,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil((count ?? 0) / pageSize)),
  });
}
