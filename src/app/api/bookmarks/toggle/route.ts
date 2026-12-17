import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const ToggleSchema = z.object({
  entityType: z.enum(['question', 'resource', 'topic']),
  entityId: z.string().uuid(),
  revisionList: z.string().min(1).max(80).default('General Revision'),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = ToggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid bookmark payload' }, { status: 400 });
  }

  const { entityType, entityId, revisionList } = parsed.data;
  const col =
    entityType === 'question'
      ? 'question_id'
      : entityType === 'resource'
      ? 'resource_id'
      : 'topic_id';

  const { data: existing } = await supabase
    .from('bookmarks')
    .select('id')
    .eq('user_id', user.id)
    .eq('entity_type', entityType)
    .eq(col, entityId)
    .maybeSingle();

  if (existing) {
    await supabase.from('bookmarks').delete().eq('id', existing.id);
    return NextResponse.json({ bookmarked: false });
  }

  const insertRow: Record<string, string> = {
    user_id: user.id,
    entity_type: entityType,
    revision_list: revisionList,
    [col]: entityId,
  };

  const { error } = await supabase.from('bookmarks').insert(insertRow);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ bookmarked: true });
}
