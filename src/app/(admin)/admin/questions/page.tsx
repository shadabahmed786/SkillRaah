import Link from 'next/link';
import { CheckSquare, Plus, Upload } from 'lucide-react';
import { requireReviewerOrAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import {
  QuestionManager,
  type AdminQuestionRow,
} from '@/components/admin/question-manager';
import { Button } from '@/components/ui/button';

export default async function AdminQuestionsPage() {
  const session = await requireReviewerOrAdmin();
  const admin = createAdminClient();

  const [{ data: courses }, { data: topics }, { data: questionRows }] =
    await Promise.all([
      admin.from('courses').select('id, code, title').order('display_order'),
      admin.from('topics').select('id, course_id, title').order('display_order'),
      admin
        .from('questions')
        .select(
          'id, statement, difficulty, cognitive_level, review_status, publication_status, is_demo_content, courses(code), topics(title)'
        )
        .order('created_at', { ascending: false })
        .limit(150),
    ]);

  const formatted: AdminQuestionRow[] = (
    (questionRows ?? []) as unknown as Array<{
      id: string;
      statement: string;
      difficulty: string;
      cognitive_level: string;
      review_status: string;
      publication_status: string;
      is_demo_content: boolean;
      courses: { code: string } | null;
      topics: { title: string } | null;
    }>
  ).map((q) => ({
    id: q.id,
    statement: q.statement,
    difficulty: q.difficulty,
    cognitive_level: q.cognitive_level,
    review_status: q.review_status,
    publication_status: q.publication_status,
    is_demo_content: q.is_demo_content,
    course_code: q.courses?.code ?? 'CORE',
    topic_title: q.topics?.title ?? null,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">
            Question Bank &amp; Editorial Review
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manually create, bulk-import via CSV/Excel, verify, and publish Part A MCQs.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" asChild>
            <Link href="/admin/questions/create">
              <Plus className="h-4 w-4" />
              Create MCQ
            </Link>
          </Button>
          <Button size="sm" variant="outline" asChild>
            <Link href="/admin/questions/import">
              <Upload className="h-4 w-4" />
              CSV / Excel Import
            </Link>
          </Button>
          <Button size="sm" variant="secondary" asChild>
            <Link href="/admin/reviews">
              <CheckSquare className="h-4 w-4" />
              Review Queue
            </Link>
          </Button>
        </div>
      </div>

      <QuestionManager
        actorId={session.userId}
        courses={courses ?? []}
        topics={topics ?? []}
        questions={formatted}
      />
    </div>
  );
}
