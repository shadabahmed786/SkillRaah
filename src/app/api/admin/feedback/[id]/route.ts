import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getSessionContext } from '@/lib/auth/session';

const UpdateFeedbackSchema = z.object({
  status: z.enum(['new', 'reviewed', 'resolved', 'archived']).optional(),
  admin_notes: z.string().trim().max(1000).nullable().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionContext();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = UpdateFeedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid update values.' }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('platform_feedback')
    .update(parsed.data)
    .eq('id', id)
    .select('id, status, admin_notes, updated_at')
    .single();

  if (error) {
    return NextResponse.json(
      { error: 'Failed to update feedback status.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ item: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionContext();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await context.params;
  const supabase = await createClient();
  const { error } = await supabase
    .from('platform_feedback')
    .delete()
    .eq('id', id);

  if (error) {
    return NextResponse.json(
      { error: 'Failed to delete feedback item.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
