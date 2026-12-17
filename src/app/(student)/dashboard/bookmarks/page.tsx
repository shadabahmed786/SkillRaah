import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import {
  BookmarksManager,
  type UnifiedBookmarkItem,
} from '@/components/bookmarks/bookmarks-manager';

export default async function DashboardBookmarksPage() {
  const session = await requireUser();
  const supabase = await createClient();

  const { data: rows } = await supabase
    .from('bookmarks')
    .select(
      `
      id,
      entity_type,
      revision_list,
      created_at,
      question_id,
      resource_id,
      topic_id,
      questions(id, statement, difficulty, courses(code, title)),
      topic_resources(id, title, resource_type, topic_id, topics(title)),
      topics(id, title, courses(code, title))
    `
    )
    .eq('user_id', session.userId)
    .order('created_at', { ascending: false });

  const items: UnifiedBookmarkItem[] = (
    (rows ?? []) as unknown as Array<{
      id: string;
      entity_type: 'question' | 'resource' | 'topic';
      revision_list: string;
      created_at: string;
      questions: {
        id: string;
        statement: string;
        difficulty: string;
        courses: { code: string; title: string } | null;
      } | null;
      topic_resources: {
        id: string;
        title: string;
        resource_type: string;
        topic_id: string;
        topics: { title: string } | null;
      } | null;
      topics: {
        id: string;
        title: string;
        courses: { code: string; title: string } | null;
      } | null;
    }>
  ).map((r) => {
    if (r.entity_type === 'resource' && r.topic_resources) {
      return {
        id: r.id,
        entity_type: 'resource',
        revision_list: r.revision_list,
        created_at: r.created_at,
        title: r.topic_resources.title,
        subtitle: r.topic_resources.topics?.title ?? 'Learning Material',
        href: `/dashboard/topics/${r.topic_resources.topic_id}`,
        badge: r.topic_resources.resource_type.replace('_', ' ').toUpperCase(),
      };
    }
    if (r.entity_type === 'topic' && r.topics) {
      return {
        id: r.id,
        entity_type: 'topic',
        revision_list: r.revision_list,
        created_at: r.created_at,
        title: r.topics.title,
        subtitle: r.topics.courses?.title ?? 'Course Topic',
        href: `/dashboard/topics/${r.topics.id}`,
        badge: r.topics.courses?.code ?? 'TOPIC',
      };
    }
    return {
      id: r.id,
      entity_type: 'question',
      revision_list: r.revision_list,
      created_at: r.created_at,
      title: r.questions?.statement ?? 'Bookmarked Question',
      subtitle: `${r.questions?.courses?.title ?? 'Course'} • ${r.questions?.difficulty ?? ''}`,
      href: '/dashboard/question-bank',
      badge: r.questions?.courses?.code ?? 'MCQ',
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">Bookmarks &amp; Saved Items</h1>
        <p className="mt-1 text-sm text-slate-600">
          Organize your saved questions, learning materials, and topics in one place.
        </p>
      </div>

      <BookmarksManager items={items} />
    </div>
  );
}
