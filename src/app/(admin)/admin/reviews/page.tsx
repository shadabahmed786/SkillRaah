import { requireReviewerOrAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import {
  ReviewQueueManager,
  type ReviewQueueItem,
} from '@/components/admin/review-queue';

export default async function AdminReviewsPage() {
  const session = await requireReviewerOrAdmin();
  const admin = createAdminClient();

  const { data: rows } = await admin
    .from('questions')
    .select(
      'id, statement, explanation, difficulty, cognitive_level, review_status, publication_status, courses(code), question_options(option_label, option_text, is_correct, display_order)'
    )
    .eq('publication_status', 'unpublished')
    .in('review_status', ['draft', 'in_review', 'approved'])
    .order('created_at', { ascending: false })
    .limit(50);

  const items: ReviewQueueItem[] = (
    (rows ?? []) as unknown as Array<{
      id: string;
      statement: string;
      explanation: string;
      difficulty: string;
      cognitive_level: string;
      review_status: string;
      publication_status: string;
      courses: { code: string } | null;
      question_options: Array<{
        option_label: string;
        option_text: string;
        is_correct: boolean;
        display_order: number;
      }>;
    }>
  ).map((q) => ({
    id: q.id,
    statement: q.statement,
    explanation: q.explanation,
    difficulty: q.difficulty,
    cognitive_level: q.cognitive_level,
    review_status: q.review_status,
    publication_status: q.publication_status,
    course_code: q.courses?.code ?? 'CORE',
    options: [...(q.question_options ?? [])].sort(
      (a, b) => a.display_order - b.display_order
    ),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">
          MCQ Editorial Review Queue
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Review Draft and Pending Review MCQs, approve or reject with comments,
          and publish verified questions to students.
        </p>
      </div>

      <ReviewQueueManager reviewerId={session.userId} items={items} />
    </div>
  );
}
