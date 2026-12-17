import { requireReviewerOrAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import {
  PartBAdminManager,
  type ReviewSubmissionRow,
} from '@/components/admin/part-b-manager';

export default async function AdminPartBPage() {
  const session = await requireReviewerOrAdmin();
  const admin = createAdminClient();

  const { data: rows } = await admin
    .from('prompt_attempts')
    .select(
      'id, user_id, response_text, word_count, status, submitted_at, profiles(full_name, email), scenarios(title)'
    )
    .in('status', ['submitted', 'under_review', 'evaluated'])
    .order('submitted_at', { ascending: false })
    .limit(50);

  const submissions: ReviewSubmissionRow[] = (
    (rows ?? []) as unknown as Array<{
      id: string;
      user_id: string;
      response_text: string;
      word_count: number;
      status: string;
      submitted_at: string | null;
      profiles: { full_name: string; email: string } | null;
      scenarios: { title: string } | null;
    }>
  ).map((r) => ({
    id: r.id,
    user_id: r.user_id,
    student_name: r.profiles?.full_name ?? '',
    student_email: r.profiles?.email ?? '',
    scenario_title: r.scenarios?.title ?? 'Scenario',
    response_text: r.response_text,
    word_count: r.word_count,
    status: r.status,
    submitted_at: r.submitted_at,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">
          Part B Scenarios &amp; Manual Review Queue
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Review student prompt-writing submissions manually against the 5-criterion
          official rubric and publish new practice scenarios.
        </p>
      </div>

      <PartBAdminManager
        reviewerId={session.userId}
        isAdmin={session.isAdmin}
        submissions={submissions}
      />
    </div>
  );
}
