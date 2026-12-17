import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';

const FeedbackSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(200),
  category: z.enum(['feedback', 'review', 'suggestion']).default('feedback'),
  message: z
    .string()
    .trim()
    .min(5, 'Please enter at least 5 characters.')
    .max(1000, 'Message is too long.')
    .refine(
      (val) => val.split(/\s+/).filter(Boolean).length <= 50,
      'Message cannot exceed 50 words.'
    ),
  page_url: z.string().trim().max(300).optional(),
});

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: 'Service is temporarily unavailable.' },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = FeedbackSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? 'Please check your input and try again.' },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id ?? null;

  const { error } = await supabase.from('platform_feedback').insert({
    user_id: userId,
    email: parsed.data.email,
    category: parsed.data.category,
    message: parsed.data.message,
    page_url: parsed.data.page_url ?? null,
    status: 'new',
  });

  if (error) {
    return NextResponse.json(
      { error: 'Could not save your submission. Please try again.' },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { ok: true, message: 'Thank you! Your submission has been sent to the SkillRaah team.' },
    { status: 201 }
  );
}
