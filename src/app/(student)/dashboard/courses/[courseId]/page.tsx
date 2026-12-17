import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, CheckCircle2, ClipboardCheck, FolderTree, Target } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { BookmarkToggleButton } from '@/components/bookmarks/bookmark-toggle-button';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { calculatePercentage } from '@/lib/utils';

export default async function CourseTopicsPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const session = await requireUser();
  const supabase = await createClient();

  const { data: course } = await supabase
    .from('courses')
    .select('*')
    .eq('id', courseId)
    .maybeSingle();

  if (!course) notFound();

  const { data: allTopics } = await supabase
    .from('topics')
    .select('*, learning_outcomes(id, code, description, cognitive_level)')
    .eq('course_id', course.id)
    .order('display_order');

  const topicIds = (allTopics ?? []).map((t) => t.id);
  const [{ data: masteryRows }, { data: topicBookmarks }] = await Promise.all([
    topicIds.length > 0
      ? supabase
          .from('topic_mastery')
          .select('*')
          .eq('user_id', session.userId)
          .in('topic_id', topicIds)
      : Promise.resolve({ data: [] }),
    topicIds.length > 0
      ? supabase
          .from('bookmarks')
          .select('topic_id')
          .eq('user_id', session.userId)
          .eq('entity_type', 'topic')
          .in('topic_id', topicIds)
      : Promise.resolve({ data: [] }),
  ]);

  const masteryMap = new Map((masteryRows ?? []).map((m) => [m.topic_id, m]));
  const bookmarkedSet = new Set((topicBookmarks ?? []).map((b) => b.topic_id));

  const parentTopics = (allTopics ?? []).filter((t) => !t.parent_topic_id);
  const subtopicsByParent = new Map<string, typeof allTopics>();
  for (const t of allTopics ?? []) {
    if (!t.parent_topic_id) continue;
    const arr = subtopicsByParent.get(t.parent_topic_id) ?? [];
    arr.push(t);
    subtopicsByParent.set(t.parent_topic_id, arr);
  }

  const completedCount = (allTopics ?? []).filter(
    (t) => masteryMap.get(t.id)?.is_completed
  ).length;
  const courseProgress = calculatePercentage(
    completedCount,
    (allTopics ?? []).length
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Breadcrumbs
            items={[
              { label: 'Dashboard', href: '/dashboard' },
              { label: 'Courses', href: '/dashboard/courses' },
              { label: course.title },
            ]}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default" className="font-mono">
              {course.code}
            </Badge>
            <Badge variant="secondary">
              {course.category === 'common_core' ? 'Common Core' : 'Domain Core'}
            </Badge>
          </div>
          <h1 className="mt-2 text-2xl font-bold text-[#0F172A]">{course.title}</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">{course.description}</p>
        </div>

        <Button asChild>
          <Link href={`/dashboard/practice?courseId=${course.id}`}>
            <ClipboardCheck className="h-4 w-4" />
            Practice {course.code} MCQs
          </Link>
        </Button>
      </div>

      {/* Course Progress Bar */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-slate-700">Course Completion</span>
            <span className="font-bold text-[#2563EB]">
              {completedCount}/{(allTopics ?? []).length} topics ({Math.round(courseProgress)}%)
            </span>
          </div>
          <Progress value={courseProgress} className="mt-2" />
        </CardContent>
      </Card>

      {/* Topics & Subtopics Hierarchy */}
      {parentTopics.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-slate-500">
            No topics have been added to this course yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {parentTopics.map((topic, idx) => {
            const mastery = masteryMap.get(topic.id);
            const subtopics = subtopicsByParent.get(topic.id) ?? [];
            const outcomes = (topic.learning_outcomes ?? []) as Array<{
              id: string;
              code: string | null;
              description: string;
            }>;

            return (
              <Card key={topic.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">Topic {idx + 1}</Badge>
                        <Badge variant="outline">~{topic.estimated_minutes} min</Badge>
                        {mastery?.is_completed && (
                          <Badge variant="success" className="gap-1">
                            <CheckCircle2 className="h-3 w-3" />
                            Completed
                          </Badge>
                        )}
                        {topic.is_demo_content && (
                          <Badge variant="warning">Sample Content</Badge>
                        )}
                      </div>
                      <CardTitle className="mt-2">{topic.title}</CardTitle>
                      {topic.summary && (
                        <CardDescription className="mt-1">{topic.summary}</CardDescription>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <BookmarkToggleButton
                        entityType="topic"
                        entityId={topic.id}
                        initialBookmarked={bookmarkedSet.has(topic.id)}
                        compact
                      />
                      <Button size="sm" asChild>
                        <Link href={`/dashboard/topics/${topic.id}`}>
                          Study Topic
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                {(outcomes.length > 0 || subtopics.length > 0) && (
                  <CardContent className="space-y-4 border-t border-slate-100 pt-4">
                    {outcomes.length > 0 && (
                      <div className="space-y-1">
                        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase text-slate-500">
                          <Target className="h-3.5 w-3.5 text-[#2563EB]" />
                          Learning Objectives
                        </p>
                        <ul className="space-y-1 text-xs text-slate-600">
                          {outcomes.map((o) => (
                            <li key={o.id}>
                              {o.code ? <strong>{o.code}: </strong> : null}
                              {o.description}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {subtopics.length > 0 && (
                      <div className="space-y-2">
                        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase text-slate-500">
                          <FolderTree className="h-3.5 w-3.5 text-[#14B8A6]" />
                          Subtopics ({subtopics.length})
                        </p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {subtopics.map((sub) => (
                            <Link
                              key={sub.id}
                              href={`/dashboard/topics/${sub.id}`}
                              className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50/50 px-3 py-2 text-xs font-medium text-slate-800 hover:border-blue-300 hover:bg-blue-50/40"
                            >
                              <span className="truncate">{sub.title}</span>
                              {masteryMap.get(sub.id)?.is_completed && (
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
                              )}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
