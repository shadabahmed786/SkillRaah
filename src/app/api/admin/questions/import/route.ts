import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, createClient } from '@/lib/supabase/server';

const RowSchema = z.object({
  question_text: z.string().min(10),
  option_a: z.string().min(1),
  option_b: z.string().min(1),
  option_c: z.string().min(1),
  option_d: z.string().min(1),
  correct_option: z.enum(['A', 'B', 'C', 'D']),
  explanation: z.string().min(5),
  programme_code: z.string().optional(),
  course_code: z.string().min(2),
  topic_name: z.string().optional(),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']).default('Medium'),
  cognitive_level: z
    .enum(['Understand', 'Apply', 'Analyze', 'Evaluate'])
    .default('Understand'),
  graduate_attribute: z.string().optional(),
  competency: z.string().optional(),
  source_reference: z.string().optional(),
});

const PayloadSchema = z.object({
  rows: z.array(RowSchema).min(1).max(500),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: roleRows } = await admin
    .from('user_roles')
    .select('roles(name)')
    .eq('user_id', user.id);

  const isAllowed = (roleRows ?? []).some(
    (r: { roles: { name: string } | { name: string }[] | null }) => {
      const name = Array.isArray(r.roles) ? r.roles[0]?.name : r.roles?.name;
      return name === 'admin' || name === 'reviewer';
    }
  );

  if (!isAllowed) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = PayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid import rows payload', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const [{ data: courses }, { data: topics }] = await Promise.all([
    admin.from('courses').select('id, code'),
    admin.from('topics').select('id, course_id, title, slug'),
  ]);

  const courseByCode = new Map(
    (courses ?? []).map((c) => [c.code.toUpperCase(), c.id])
  );

  let imported = 0;
  const errors: Array<{ row: number; reason: string }> = [];

  for (let i = 0; i < parsed.data.rows.length; i++) {
    const r = parsed.data.rows[i];
    const rowNum = i + 2;
    const courseId = courseByCode.get(r.course_code.trim().toUpperCase());
    if (!courseId) {
      errors.push({ row: rowNum, reason: `Unknown course_code "${r.course_code}"` });
      continue;
    }

    let topicId: string | null = null;
    if (r.topic_name?.trim()) {
      const needle = r.topic_name.trim().toLowerCase();
      const matchedTopic = (topics ?? []).find(
        (t) =>
          t.course_id === courseId &&
          (t.title.toLowerCase() === needle || t.slug.toLowerCase() === needle)
      );
      topicId = matchedTopic?.id ?? null;
    }

    // Imported questions ALWAYS start in Draft / Unpublished status
    const { data: q, error: qErr } = await admin
      .from('questions')
      .insert({
        course_id: courseId,
        primary_topic_id: topicId,
        statement: r.question_text.trim(),
        explanation: r.explanation.trim(),
        difficulty: r.difficulty,
        cognitive_level: r.cognitive_level,
        graduate_attribute: r.graduate_attribute?.trim() || null,
        competency: r.competency?.trim() || null,
        source_reference: r.source_reference?.trim() || 'Bulk Import',
        review_status: 'draft',
        publication_status: 'unpublished',
        created_by: user.id,
      })
      .select('id')
      .single();

    if (qErr || !q) {
      errors.push({ row: rowNum, reason: qErr?.message || 'Insert failed' });
      continue;
    }

    await admin.from('question_options').insert([
      { question_id: q.id, option_label: 'A', option_text: r.option_a.trim(), is_correct: r.correct_option === 'A', display_order: 1 },
      { question_id: q.id, option_label: 'B', option_text: r.option_b.trim(), is_correct: r.correct_option === 'B', display_order: 2 },
      { question_id: q.id, option_label: 'C', option_text: r.option_c.trim(), is_correct: r.correct_option === 'C', display_order: 3 },
      { question_id: q.id, option_label: 'D', option_text: r.option_d.trim(), is_correct: r.correct_option === 'D', display_order: 4 },
    ]);

    imported += 1;
  }

  await admin.from('audit_logs').insert({
    actor_id: user.id,
    action: 'bulk_import_questions',
    entity_type: 'questions',
    details: { imported, error_count: errors.length },
  });

  return NextResponse.json({ imported, errors });
}
