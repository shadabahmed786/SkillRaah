import { requireAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import { CurriculumManager } from '@/components/admin/curriculum-manager';

export default async function AdminProgrammesPage() {
  const session = await requireAdmin();
  const admin = createAdminClient();

  const [{ data: programmes }, { data: courses }, { data: topics }] =
    await Promise.all([
      admin.from('programmes').select('id, code, name').order('display_order'),
      admin
        .from('courses')
        .select('id, code, title, category')
        .order('category')
        .order('display_order'),
      admin.from('topics').select('id, course_id, title').order('display_order'),
    ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">
          Programmes, Courses &amp; Topics
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage the 10 computing programmes, import official programme-specific
          domain courses, and maintain structured syllabus topics.
        </p>
      </div>

      <CurriculumManager
        actorId={session.userId}
        programmes={programmes ?? []}
        courses={courses ?? []}
        topics={topics ?? []}
      />
    </div>
  );
}
