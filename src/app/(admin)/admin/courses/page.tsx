import { requireContentManager } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import { CoursesManager } from '@/components/admin/courses-manager';

export default async function AdminCoursesPage() {
  const session = await requireContentManager();
  const admin = createAdminClient();

  const [{ data: programmes }, { data: courses }] = await Promise.all([
    admin.from('programmes').select('id, code, name').order('display_order'),
    admin
      .from('courses')
      .select('id, code, title, category, weight_percentage, is_active')
      .order('category')
      .order('display_order'),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">Course Management</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage shared Common Computing Core courses and programme-specific Domain Core courses.
        </p>
      </div>
      <CoursesManager
        actorId={session.userId}
        programmes={programmes ?? []}
        courses={courses ?? []}
      />
    </div>
  );
}
