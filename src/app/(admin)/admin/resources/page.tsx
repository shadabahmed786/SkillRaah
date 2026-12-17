import { requireContentManager } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import {
  AdminResourcesManager,
  type AdminResourceRow,
} from '@/components/admin/resources-manager';

export default async function AdminResourcesPage() {
  const session = await requireContentManager();
  const admin = createAdminClient();

  const [{ data: topicRows }, { data: resRows }] = await Promise.all([
    admin.from('topics').select('id, title, courses(code)').order('display_order'),
    admin
      .from('topic_resources')
      .select(
        'id, title, resource_type, is_published, is_archived, allow_download, topics(title, courses(code))'
      )
      .order('created_at', { ascending: false }),
  ]);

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

  const resources: AdminResourceRow[] = (
    (resRows ?? []) as unknown as Array<{
      id: string;
      title: string;
      resource_type: string;
      is_published: boolean;
      is_archived: boolean;
      allow_download: boolean;
      topics: { title: string; courses: { code: string } | null } | null;
    }>
  ).map((r) => ({
    id: r.id,
    title: r.title,
    resource_type: r.resource_type,
    is_published: r.is_published,
    is_archived: r.is_archived,
    allow_download: r.allow_download,
    topic_title: r.topics?.title ?? 'Topic',
    course_code: r.topics?.courses?.code ?? 'CORE',
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">
          Learning Resources Management
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload permitted PDFs, publish study notes, manage visibility, and
          archive or delete resources.
        </p>
      </div>

      <AdminResourcesManager
        actorId={session.userId}
        topics={topics}
        resources={resources}
      />
    </div>
  );
}
