import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  BookMarked,
  ClipboardCheck,
  FileText,
  FolderTree,
  Target,
} from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TopicCompleteButton } from '@/components/learn/topic-complete-button';
import { BookmarkToggleButton } from '@/components/bookmarks/bookmark-toggle-button';
import { ResourceActionBar } from '@/components/learn/resource-action-bar';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';

export default async function TopicDetailPage({
  params,
}: {
  params: Promise<{ topicId: string }>;
}) {
  const { topicId } = await params;
  const session = await requireUser();
  const supabase = await createClient();

  const { data: topic } = await supabase
    .from('topics')
    .select(
      `
      *,
      courses(id, code, title),
      learning_outcomes(*),
      learning_notes(*),
      topic_resources(*)
    `
    )
    .eq('id', topicId)
    .maybeSingle();

  if (!topic) notFound();

  // Record last_visited_at for "Resume previously visited topics"
  await supabase.from('topic_mastery').upsert(
    {
      user_id: session.userId,
      topic_id: topic.id,
      last_visited_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,topic_id' }
  );

  const [
    { data: subtopics },
    { data: mastery },
    { data: topicBm },
    { data: resProgress },
    { data: resBookmarks },
  ] = await Promise.all([
    supabase
      .from('topics')
      .select('id, title, summary, estimated_minutes')
      .eq('parent_topic_id', topic.id)
      .order('display_order'),
    supabase
      .from('topic_mastery')
      .select('*')
      .eq('user_id', session.userId)
      .eq('topic_id', topic.id)
      .maybeSingle(),
    supabase
      .from('bookmarks')
      .select('id')
      .eq('user_id', session.userId)
      .eq('entity_type', 'topic')
      .eq('topic_id', topic.id)
      .maybeSingle(),
    supabase
      .from('resource_progress')
      .select('resource_id, is_completed')
      .eq('user_id', session.userId),
    supabase
      .from('bookmarks')
      .select('resource_id')
      .eq('user_id', session.userId)
      .eq('entity_type', 'resource'),
  ]);

  const completedResources = new Set(
    (resProgress ?? []).filter((r) => r.is_completed).map((r) => r.resource_id)
  );
  const bookmarkedResources = new Set(
    (resBookmarks ?? []).map((b) => b.resource_id)
  );

  const course = topic.courses as { id: string; code: string; title: string } | null;
  const outcomes = (topic.learning_outcomes ?? []) as Array<{
    id: string;
    code: string | null;
    description: string;
    cognitive_level: string;
  }>;
  const notes = (topic.learning_notes ?? []) as Array<{
    id: string;
    title: string;
    content_markdown: string;
    is_published: boolean;
    is_demo_content: boolean;
  }>;
  const resources = (
    (topic.topic_resources ?? []) as Array<{
      id: string;
      resource_type: string;
      title: string;
      description: string | null;
      external_url: string | null;
      book_author: string | null;
      book_edition: string | null;
      chapter_reference: string | null;
      document_id: string | null;
      is_published: boolean;
      is_archived: boolean;
      allow_download: boolean;
    }>
  ).filter((r) => r.is_published && !r.is_archived);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Breadcrumbs
            items={[
              { label: 'Dashboard', href: '/dashboard' },
              { label: 'Courses', href: '/dashboard/courses' },
              ...(course
                ? [{ label: course.title, href: `/dashboard/courses/${course.id}` }]
                : []),
              { label: topic.title },
            ]}
          />
          <div className="flex flex-wrap items-center gap-2">
            {course && (
              <Badge variant="default" className="font-mono">
                {course.code}
              </Badge>
            )}
            <Badge variant="outline">~{topic.estimated_minutes} min study</Badge>
            {topic.is_demo_content && (
              <Badge variant="warning">Sample Content</Badge>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-bold text-[#0F172A]">{topic.title}</h1>
          {topic.summary && (
            <p className="mt-1 max-w-3xl text-sm text-slate-600">{topic.summary}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <BookmarkToggleButton
            entityType="topic"
            entityId={topic.id}
            initialBookmarked={Boolean(topicBm)}
          />
          <TopicCompleteButton
            userId={session.userId}
            topicId={topic.id}
            initialCompleted={Boolean(mastery?.is_completed)}
            hasPracticeStats={(mastery?.questions_attempted ?? 0) > 0}
          />
          <Button size="sm" asChild>
            <Link
              href={`/dashboard/practice?courseId=${topic.course_id}&topicId=${topic.id}`}
            >
              <ClipboardCheck className="h-4 w-4" />
              Practice Topic
            </Link>
          </Button>
        </div>
      </div>

      {/* Subtopics */}
      {(subtopics ?? []).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FolderTree className="h-4 w-4 text-[#14B8A6]" />
              Subtopics
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {(subtopics ?? []).map((sub) => (
              <Link
                key={sub.id}
                href={`/dashboard/topics/${sub.id}`}
                className="rounded-xl border border-slate-200 p-3.5 hover:border-blue-300 hover:bg-blue-50/40"
              >
                <p className="text-sm font-semibold text-slate-900">{sub.title}</p>
                {sub.summary && (
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                    {sub.summary}
                  </p>
                )}
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Learning Objectives */}
      {outcomes.length > 0 && (
        <Card className="border-blue-100 bg-blue-50/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Target className="h-4 w-4 text-[#2563EB]" />
              Learning Objectives
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-slate-700">
            {outcomes.map((o) => (
              <div key={o.id} className="flex items-start justify-between gap-3">
                <p>
                  {o.code && (
                    <span className="mr-2 font-mono text-xs font-bold text-[#2563EB]">
                      {o.code}
                    </span>
                  )}
                  {o.description}
                </p>
                <Badge variant="outline" className="shrink-0 text-[11px]">
                  {o.cognitive_level}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Study Notes */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="h-4 w-4 text-[#14B8A6]" />
            Study Notes
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {notes.filter((n) => n.is_published).length === 0 ? (
            <p className="text-sm text-slate-500">
              No study notes published for this topic yet.
            </p>
          ) : (
            notes
              .filter((n) => n.is_published)
              .map((note) => (
                <div
                  key={note.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-slate-900">{note.title}</h3>
                    {note.is_demo_content && (
                      <Badge variant="warning">Sample Note</Badge>
                    )}
                  </div>
                  <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                    {note.content_markdown}
                  </div>
                </div>
              ))
          )}
        </CardContent>
      </Card>

      {/* Learning Resources */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BookMarked className="h-4 w-4 text-[#2563EB]" />
            PDF Documents, Book References &amp; Links
          </CardTitle>
          <CardDescription>
            Open resources, mark them completed, or bookmark them for revision.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {resources.length === 0 ? (
            <p className="text-sm text-slate-500">
              No supplementary resources attached to this topic yet.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {resources.map((res) => (
                <div
                  key={res.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div>
                    <Badge variant="secondary" className="text-[11px] uppercase">
                      {res.resource_type.replace('_', ' ')}
                    </Badge>
                    <h3 className="mt-1.5 text-sm font-semibold text-slate-900">
                      {res.title}
                    </h3>
                    {res.book_author && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        {res.book_author}
                        {res.book_edition ? ` (${res.book_edition})` : ''}
                        {res.chapter_reference ? ` — ${res.chapter_reference}` : ''}
                      </p>
                    )}
                    {res.description && (
                      <p className="mt-1.5 text-xs text-slate-600">{res.description}</p>
                    )}
                  </div>

                  <ResourceActionBar
                    userId={session.userId}
                    resourceId={res.id}
                    documentId={res.document_id}
                    externalUrl={res.external_url}
                    allowDownload={res.allow_download}
                    initialCompleted={completedResources.has(res.id)}
                    initialBookmarked={bookmarkedResources.has(res.id)}
                  />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
