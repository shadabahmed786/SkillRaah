import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  BookMarked,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Target,
} from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TopicCompleteButton } from '@/components/learn/topic-complete-button';

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  const session = await requireUser();
  const supabase = await createClient();

  const { data: course } = await supabase
    .from('courses')
    .select('*')
    .or(`slug.eq.${courseSlug},code.ilike.${courseSlug}`)
    .maybeSingle();

  if (!course) {
    notFound();
  }

  const { data: topics } = await supabase
    .from('topics')
    .select(
      `
      *,
      learning_outcomes(*),
      learning_notes(*),
      topic_resources(*, documents(id, title, file_path, bucket_name))
    `
    )
    .eq('course_id', course.id)
    .order('display_order');

  const topicIds = (topics ?? []).map((t) => t.id);
  const { data: masteryRows } =
    topicIds.length > 0
      ? await supabase
          .from('topic_mastery')
          .select('*')
          .eq('user_id', session.userId)
          .in('topic_id', topicIds)
      : { data: [] };

  const masteryMap = new Map(
    (masteryRows ?? []).map((m) => [m.topic_id, m])
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/learn"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#2563EB]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Learning Hub
          </Link>
          <div className="flex items-center gap-2.5">
            <Badge variant="default" className="font-mono">
              {course.code}
            </Badge>
            <h1 className="text-2xl font-bold text-[#0F172A]">{course.title}</h1>
          </div>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">
            {course.description}
          </p>
        </div>

        <Button asChild>
          <Link href={`/practice?courseId=${course.id}`}>
            <ClipboardCheck className="h-4 w-4" />
            Practice {course.code} MCQs
          </Link>
        </Button>
      </div>

      {(topics ?? []).length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-slate-500">
            No topics have been added to this course yet. Administrators can add
            topics, study notes, and PDF resources in the Admin CMS.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {(topics ?? []).map((topic, index) => {
            const mastery = masteryMap.get(topic.id);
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
              is_demo_content: boolean;
            }>;
            const resources = (topic.topic_resources ?? []) as Array<{
              id: string;
              resource_type: string;
              title: string;
              description: string | null;
              external_url: string | null;
              book_author: string | null;
              book_edition: string | null;
              chapter_reference: string | null;
              document_id: string | null;
            }>;

            return (
              <Card key={topic.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">Topic {index + 1}</Badge>
                        <Badge variant="outline">
                          ~{topic.estimated_minutes} min study
                        </Badge>
                        {topic.is_demo_content && (
                          <Badge variant="warning">Demo Content</Badge>
                        )}
                      </div>
                      <CardTitle className="mt-2 text-xl">{topic.title}</CardTitle>
                      {topic.summary && (
                        <CardDescription className="mt-1">
                          {topic.summary}
                        </CardDescription>
                      )}
                    </div>

                    <TopicCompleteButton
                      userId={session.userId}
                      topicId={topic.id}
                      initialCompleted={Boolean(mastery?.is_completed)}
                      hasPracticeStats={(mastery?.questions_attempted ?? 0) > 0}
                    />
                  </div>
                </CardHeader>

                <CardContent className="space-y-6">
                  {/* Learning Objectives */}
                  {outcomes.length > 0 && (
                    <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4">
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
                        <Target className="h-4 w-4 text-[#2563EB]" />
                        Learning Objectives
                      </h3>
                      <ul className="mt-2.5 space-y-1.5 text-sm text-slate-700">
                        {outcomes.map((lo) => (
                          <li key={lo.id} className="flex items-start gap-2">
                            <span className="font-mono text-xs font-semibold text-[#2563EB]">
                              {lo.code || 'LO'}
                            </span>
                            <span>{lo.description}</span>
                            <Badge variant="outline" className="ml-auto shrink-0 text-[10px]">
                              {lo.cognitive_level}
                            </Badge>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Study Notes */}
                  {notes.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <FileText className="h-4 w-4 text-[#14B8A6]" />
                        Study Notes
                      </h3>
                      {notes.map((note) => (
                        <div
                          key={note.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                        >
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <h4 className="font-semibold text-slate-900">
                              {note.title}
                            </h4>
                            {note.is_demo_content && (
                              <Badge variant="warning">Demo Note</Badge>
                            )}
                          </div>
                          <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                            {note.content_markdown}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Resources: PDFs, Book References, External Links */}
                  {resources.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <BookMarked className="h-4 w-4 text-[#2563EB]" />
                        Resources &amp; References
                      </h3>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {resources.map((res) => (
                          <div
                            key={res.id}
                            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
                          >
                            <div>
                              <Badge variant="secondary" className="text-[11px] uppercase">
                                {res.resource_type.replace('_', ' ')}
                              </Badge>
                              <h4 className="mt-1.5 text-sm font-semibold text-slate-900">
                                {res.title}
                              </h4>
                              {res.book_author && (
                                <p className="mt-0.5 text-xs text-slate-500">
                                  {res.book_author}
                                  {res.book_edition ? ` (${res.book_edition})` : ''}
                                  {res.chapter_reference ? ` — ${res.chapter_reference}` : ''}
                                </p>
                              )}
                              {res.description && (
                                <p className="mt-1.5 text-xs text-slate-600">
                                  {res.description}
                                </p>
                              )}
                            </div>

                            <div className="mt-3 flex gap-2">
                              {res.document_id && (
                                <Button variant="outline" size="sm" asChild>
                                  <a
                                    href={`/api/storage/signed-url?documentId=${res.document_id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    Download PDF
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </a>
                                </Button>
                              )}
                              {res.external_url && (
                                <Button variant="outline" size="sm" asChild>
                                  <a
                                    href={res.external_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    Open Link
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </a>
                                </Button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                    <div className="text-xs text-slate-500">
                      {mastery && mastery.questions_attempted > 0 ? (
                        <span>
                          Topic Practice Accuracy:{' '}
                          <strong className="text-slate-900">
                            {Math.round(Number(mastery.accuracy_percentage))}%
                          </strong>{' '}
                          ({mastery.questions_correct}/{mastery.questions_attempted})
                        </span>
                      ) : (
                        <span>No practice questions attempted for this topic yet.</span>
                      )}
                    </div>
                    <Button size="sm" variant="outline" asChild>
                      <Link href={`/practice?courseId=${course.id}&topicId=${topic.id}`}>
                        Practice This Topic
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
