import { requireAdmin } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import {
  FeedbackManager,
  type FeedbackEntry,
} from '@/components/admin/feedback-manager';

export const dynamic = 'force-dynamic';

export default async function AdminFeedbackPage() {
  await requireAdmin();
  const supabase = await createClient();

  const { data } = await supabase
    .from('platform_feedback')
    .select('id, email, category, message, page_url, status, admin_notes, created_at')
    .order('created_at', { ascending: false })
    .limit(200);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text)]">
          Reviews, Suggestions &amp; Feedback
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Review and triage student feedback, platform reviews, and feature
          suggestions submitted from the SkillRaah footer.
        </p>
      </div>

      <FeedbackManager initialItems={(data ?? []) as FeedbackEntry[]} />
    </div>
  );
}
