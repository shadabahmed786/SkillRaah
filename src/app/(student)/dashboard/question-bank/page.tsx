import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { PaginatedQuestionBank } from '@/components/questions/paginated-question-bank';

export default async function DashboardQuestionBankPage() {
  const session = await requireUser();
  const supabase = await createClient();

  const [{ data: programmes }, { data: courses }, { data: topics }] =
    await Promise.all([
      supabase.from('programmes').select('id, code, name').order('display_order'),
      supabase
        .from('courses')
        .select('id, code, title, category')
        .order('category')
        .order('display_order'),
      supabase.from('topics').select('id, course_id, title').order('display_order'),
    ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">Question Bank</h1>
        <p className="mt-1 text-sm text-slate-600">
          Browse published, human-verified MCQs across all 10 computing programmes.
          Select an answer and submit to check correctness and read the explanation.
        </p>
      </div>

      <PaginatedQuestionBank
        programmes={programmes ?? []}
        courses={courses ?? []}
        topics={topics ?? []}
        defaultProgrammeId={session.studentProfile?.programme_id ?? ''}
      />
    </div>
  );
}
