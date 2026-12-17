import { requireContentManager } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import {
  ContentStudio,
  type StudioCourse,
  type StudioProgramme,
  type StudioStats,
  type StudioTopic,
} from '@/components/admin/content-studio';

export const dynamic = 'force-dynamic';

export default async function AdminContentStudioPage() {
  const session = await requireContentManager();
  const admin = createAdminClient();

  const [
    { data: programmeRows },
    { data: courseRows },
    { data: topicRows },
    { count: totalMcqs },
    { count: draftMcqs },
    { count: pendingMcqs },
    { count: publishedMcqs },
    { count: totalResources },
  ] = await Promise.all([
    admin.from('programmes').select('id, code, name').order('display_order'),
    admin
      .from('courses')
      .select('id, code, title, category')
      .order('display_order'),
    admin
      .from('topics')
      .select('id, title, course_id, courses(code)')
      .order('display_order'),
    admin.from('questions').select('id', { count: 'exact', head: true }),
    admin
      .from('questions')
      .select('id', { count: 'exact', head: true })
      .eq('review_status', 'draft'),
    admin
      .from('questions')
      .select('id', { count: 'exact', head: true })
      .eq('review_status', 'pending_review'),
    admin
      .from('questions')
      .select('id', { count: 'exact', head: true })
      .eq('publication_status', 'published'),
    admin.from('topic_resources').select('id', { count: 'exact', head: true }),
  ]);

  const programmes = (programmeRows ?? []) as StudioProgramme[];
  const courses = (courseRows ?? []) as StudioCourse[];
  const topics: StudioTopic[] = (
    (topicRows ?? []) as unknown as Array<{
      id: string;
      title: string;
      course_id: string;
      courses: { code: string } | null;
    }>
  ).map((t) => ({
    id: t.id,
    title: t.title,
    course_id: t.course_id,
    course_code: t.courses?.code ?? 'CORE',
  }));

  const stats: StudioStats = {
    programmes: programmes.length,
    courses: courses.length,
    topics: topics.length,
    mcqs: totalMcqs ?? 0,
    resources: totalResources ?? 0,
    draftMcqs: draftMcqs ?? 0,
    pendingMcqs: pendingMcqs ?? 0,
    publishedMcqs: publishedMcqs ?? 0,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text)]">
          Content Studio
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          One centralized workspace to create courses, add multiple topics,
          author verified MCQs, upload bulk PDFs, and draft Part B scenarios.
        </p>
      </div>

      <ContentStudio
        actorId={session.userId}
        isAdmin={session.isAdmin}
        stats={stats}
        programmes={programmes}
        initialCourses={courses}
        initialTopics={topics}
      />
    </div>
  );
}
