import { NextResponse } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';

function csvEscape(val: unknown): string {
  const s = String(val ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

export async function GET() {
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

  const allowed = (roleRows ?? []).some(
    (r: { roles: { name: string } | { name: string }[] | null }) => {
      const name = Array.isArray(r.roles) ? r.roles[0]?.name : r.roles?.name;
      return (
        name === 'super_admin' ||
        name === 'admin' ||
        name === 'content_manager' ||
        name === 'question_reviewer' ||
        name === 'reviewer'
      );
    }
  );

  if (!allowed) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { data: rows } = await admin
    .from('questions')
    .select(
      'statement, explanation, difficulty, cognitive_level, graduate_attribute, competency, source_reference, review_status, publication_status, courses(code), topics(title), question_options(option_label, option_text, is_correct)'
    )
    .order('created_at', { ascending: false })
    .limit(1000);

  const headers = [
    'question_text',
    'option_a',
    'option_b',
    'option_c',
    'option_d',
    'correct_option',
    'explanation',
    'course_code',
    'topic_name',
    'difficulty',
    'cognitive_level',
    'graduate_attribute',
    'competency',
    'source_reference',
    'review_status',
    'publication_status',
  ];

  const lines = [headers.join(',')];

  for (const q of (rows ?? []) as unknown as Array<{
    statement: string;
    explanation: string;
    difficulty: string;
    cognitive_level: string;
    graduate_attribute: string | null;
    competency: string | null;
    source_reference: string | null;
    review_status: string;
    publication_status: string;
    courses: { code: string } | null;
    topics: { title: string } | null;
    question_options: Array<{
      option_label: string;
      option_text: string;
      is_correct: boolean;
    }>;
  }>) {
    const optMap = new Map(
      (q.question_options ?? []).map((o) => [o.option_label, o.option_text])
    );
    const correct =
      (q.question_options ?? []).find((o) => o.is_correct)?.option_label ?? '';

    lines.push(
      [
        q.statement,
        optMap.get('A') ?? '',
        optMap.get('B') ?? '',
        optMap.get('C') ?? '',
        optMap.get('D') ?? '',
        correct,
        q.explanation,
        q.courses?.code ?? '',
        q.topics?.title ?? '',
        q.difficulty,
        q.cognitive_level,
        q.graduate_attribute ?? '',
        q.competency ?? '',
        q.source_reference ?? '',
        q.review_status,
        q.publication_status,
      ]
        .map(csvEscape)
        .join(',')
    );
  }

  return new NextResponse(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="nsct-prep-questions-export.csv"',
    },
  });
}
