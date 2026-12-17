import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { requireReviewerOrAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import { QuestionEditorForm } from '@/components/admin/question-editor-form';

export default async function AdminCreateQuestionPage() {
  const session = await requireReviewerOrAdmin();
  const admin = createAdminClient();

  const [{ data: courses }, { data: topics }] = await Promise.all([
    admin.from('courses').select('id, code, title').order('display_order'),
    admin.from('topics').select('id, course_id, title').order('display_order'),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/questions"
          className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#2563EB]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Questions
        </Link>
        <h1 className="text-2xl font-bold text-[#0F172A]">Create MCQ</h1>
      </div>

      <QuestionEditorForm
        actorId={session.userId}
        courses={courses ?? []}
        topics={topics ?? []}
      />
    </div>
  );
}
