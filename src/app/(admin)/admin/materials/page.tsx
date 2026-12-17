import { requireAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import { MaterialsManager } from '@/components/admin/materials-manager';

export default async function AdminMaterialsPage() {
  const session = await requireAdmin();
  const admin = createAdminClient();

  const { data: topicRows } = await admin
    .from('topics')
    .select('id, title, courses(code)')
    .order('display_order');

  const topics = (
    (topicRows ?? []) as unknown as Array<{
      id: string;
      title: string;
      courses: { code: string } | null;
    }>
  ).map((t) => ({
    id: t.id,
    title: t.title,
    course_code: t.courses?.code ?? 'CORE',
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">
          Learning Material Management
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload PDF handouts, author study notes, and add textbook or external
          references organized by course and topic.
        </p>
      </div>

      <MaterialsManager actorId={session.userId} topics={topics} />
    </div>
  );
}
