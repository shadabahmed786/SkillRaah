import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionContext } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';

const CreateCourseSchema = z.object({
  action: z.literal('create_course'),
  code: z.string().trim().min(2).max(20),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(1000).optional().default(''),
  course_type: z.enum(['common_core', 'domain_core']).default('common_core'),
  programme_ids: z.array(z.string().uuid()).optional().default([]),
});

const CreateTopicsSchema = z.object({
  action: z.literal('create_topics'),
  course_id: z.string().uuid(),
  topics: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(200),
        summary: z.string().trim().max(1000).optional().default(''),
        objectives: z.array(z.string().trim().min(2)).optional().default([]),
      })
    )
    .min(1)
    .max(30),
});

const CreateMcqSchema = z.object({
  action: z.literal('create_mcq'),
  course_id: z.string().uuid(),
  topic_id: z.string().uuid().optional().nullable(),
  statement: z.string().trim().min(10).max(2000),
  options: z.array(z.string().trim().min(1).max(600)).length(4),
  correct_index: z.number().int().min(0).max(3),
  explanation: z.string().trim().min(5).max(2000),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  cognitive_level: z
    .enum(['understand', 'apply', 'analyze', 'evaluate'])
    .default('understand'),
  source_reference: z.string().trim().max(300).optional().default(''),
  submit_for_review: z.boolean().default(false),
});

const CreateScenarioSchema = z.object({
  action: z.literal('create_scenario'),
  title: z.string().trim().min(5).max(200),
  category: z.string().trim().min(2).max(100).default('Software Engineering'),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  description: z.string().trim().min(20).max(4000),
  requirements: z.string().trim().min(10).max(2000),
  estimated_minutes: z.number().int().min(10).max(120).default(30),
  publish_now: z.boolean().default(false),
});

const StudioActionSchema = z.discriminatedUnion('action', [
  CreateCourseSchema,
  CreateTopicsSchema,
  CreateMcqSchema,
  CreateScenarioSchema,
]);

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export async function POST(request: Request) {
  const session = await getSessionContext();
  if (!session || (!session.isContentManager && !session.isAdmin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = StudioActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid input.' },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const payload = parsed.data;

  if (payload.action === 'create_course') {
    const slug = slugify(`${payload.code}-${payload.title}`);
    const { data: course, error } = await admin
      .from('courses')
      .insert({
        code: payload.code.toUpperCase(),
        title: payload.title,
        slug,
        description: payload.description || null,
        category: payload.course_type,
        is_active: true,
      })
      .select('id, code, title, slug, category')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (payload.programme_ids.length > 0 && course) {
      await admin.from('programme_courses').upsert(
        payload.programme_ids.map((pid) => ({
          programme_id: pid,
          course_id: course.id,
          is_mandatory: true,
        })),
        { onConflict: 'programme_id,course_id' }
      );
    }

    await admin.from('audit_logs').insert({
      actor_id: session.userId,
      action: 'studio_create_course',
      entity_type: 'course',
      entity_id: course.id,
      metadata: { code: course.code, title: course.title },
    });

    return NextResponse.json({ ok: true, course }, { status: 201 });
  }

  if (payload.action === 'create_topics') {
    const { data: existing } = await admin
      .from('topics')
      .select('display_order')
      .eq('course_id', payload.course_id)
      .order('display_order', { ascending: false })
      .limit(1);

    const startOrder = (existing?.[0]?.display_order ?? 0) + 1;
    const inserted: { id: string; title: string; course_id: string }[] = [];

    for (let i = 0; i < payload.topics.length; i++) {
      const item = payload.topics[i];
      const { data: topic, error } = await admin
        .from('topics')
        .insert({
          course_id: payload.course_id,
          title: item.title,
          slug: `${slugify(item.title)}-${Date.now().toString(36).slice(-4)}`,
          summary: item.summary || null,
          display_order: startOrder + i,
        })
        .select('id, title, course_id')
        .single();

      if (error || !topic) {
        return NextResponse.json(
          { error: error?.message ?? 'Failed to insert topic.' },
          { status: 400 }
        );
      }

      if (item.objectives.length > 0) {
        await admin.from('learning_outcomes').insert(
          item.objectives.map((desc, idx) => ({
            topic_id: topic.id,
            code: `LO-${idx + 1}`,
            description: desc,
          }))
        );
      }
      inserted.push(topic);
    }

    await admin.from('audit_logs').insert({
      actor_id: session.userId,
      action: 'studio_create_topics_bulk',
      entity_type: 'topic',
      metadata: { course_id: payload.course_id, count: inserted.length },
    });

    return NextResponse.json({ ok: true, topics: inserted }, { status: 201 });
  }

  if (payload.action === 'create_mcq') {
    // Non-AI normalized duplicate check
    const normalized = payload.statement.toLowerCase().replace(/\s+/g, ' ').trim();
    const { data: recentSameCourse } = await admin
      .from('questions')
      .select('id, statement')
      .eq('course_id', payload.course_id)
      .limit(200);

    const duplicate = (recentSameCourse ?? []).find(
      (q) => q.statement.toLowerCase().replace(/\s+/g, ' ').trim() === normalized
    );
    if (duplicate) {
      return NextResponse.json(
        { error: 'An identical question already exists in this course.' },
        { status: 409 }
      );
    }

    const reviewStatus = payload.submit_for_review ? 'pending_review' : 'draft';
    const { data: question, error } = await admin
      .from('questions')
      .insert({
        course_id: payload.course_id,
        primary_topic_id: payload.topic_id || null,
        statement: payload.statement,
        explanation: payload.explanation,
        difficulty: payload.difficulty,
        cognitive_level: payload.cognitive_level,
        source_reference: payload.source_reference || null,
        review_status: reviewStatus,
        publication_status: 'draft',
        created_by: session.userId,
      })
      .select('id, statement, review_status')
      .single();

    if (error || !question) {
      return NextResponse.json(
        { error: error?.message ?? 'Failed to create question.' },
        { status: 400 }
      );
    }

    const labels = ['A', 'B', 'C', 'D'] as const;
    const { error: optError } = await admin.from('question_options').insert(
      payload.options.map((text, idx) => ({
        question_id: question.id,
        option_label: labels[idx],
        option_text: text,
        is_correct: idx === payload.correct_index,
        display_order: idx + 1,
      }))
    );

    if (optError) {
      await admin.from('questions').delete().eq('id', question.id);
      return NextResponse.json({ error: optError.message }, { status: 400 });
    }

    if (payload.topic_id) {
      await admin.from('question_topics').insert({
        question_id: question.id,
        topic_id: payload.topic_id,
      });
    }

    await admin.from('audit_logs').insert({
      actor_id: session.userId,
      action: 'studio_create_mcq',
      entity_type: 'question',
      entity_id: question.id,
      metadata: { review_status: reviewStatus },
    });

    return NextResponse.json({ ok: true, question }, { status: 201 });
  }

  if (payload.action === 'create_scenario') {
    const canPublish = payload.publish_now && session.isAdmin;
    const { data: scenario, error } = await admin
      .from('scenarios')
      .insert({
        title: payload.title,
        slug: `${slugify(payload.title)}-${Date.now().toString(36).slice(-4)}`,
        category: payload.category,
        difficulty: payload.difficulty,
        context_description: payload.description,
        requirements_markdown: payload.requirements,
        estimated_minutes: payload.estimated_minutes,
        is_published: canPublish,
        created_by: session.userId,
      })
      .select('id, title, is_published')
      .single();

    if (error || !scenario) {
      return NextResponse.json(
        { error: error?.message ?? 'Failed to create Part B scenario.' },
        { status: 400 }
      );
    }

    await admin.from('audit_logs').insert({
      actor_id: session.userId,
      action: 'studio_create_scenario',
      entity_type: 'scenario',
      entity_id: scenario.id,
      metadata: { title: scenario.title, is_published: scenario.is_published },
    });

    return NextResponse.json({ ok: true, scenario }, { status: 201 });
  }

  return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
}
