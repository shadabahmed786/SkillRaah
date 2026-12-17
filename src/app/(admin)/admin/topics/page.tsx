import { requireContentManager } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import { TopicsManager } from '@/components/admin/topics-manager';

export default async function AdminTopicsPage() {
  const session = await requireContentManager();
  const admin = createAdminClient();

  const [{ data: courses }, { data: topicRows }] = await Promise.all([
    admin.from('courses').select('id, code, title').order('display_order'),
    admin
      .from('topics')
      .select('id, course_id, parent_topic_id, title, estimated_minutes, is_demo_content, courses(code)')
      .order('display_order'),
  ]);

  const topics = (
    (topicRows ?? []) as unknown as Array<{
      id: string;
      course_id: string;
      parent_topic_id: string | null;
      title: string;
      estimated_minutes: number;
      is_demo_content: boolean;
      courses: { code: string } | null;
    }>
  ).map((t) => ({
    ...t,
    course_code: t.courses?.code ?? 'CORE',
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">
          Topics, Subtopics &amp; Learning Objectives
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Build the structured syllabus hierarchy for every course.
        </p>
      </div>
      <TopicsManager
        actorId={session.userId}
        courses={courses ?? []}
        topics={topics}
      />
    </div>
  );
}
