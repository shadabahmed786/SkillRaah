import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { requireReviewerOrAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import {
  QuestionEditorForm,
  type QuestionEditorInitial,
} from '@/components/admin/question-editor-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDateTime } from '@/lib/utils';

export default async function AdminEditQuestionPage({
  params,
}: {
  params: Promise<{ questionId: string }>;
}) {
  const { questionId } = await params;
  const session = await requireReviewerOrAdmin();
  const admin = createAdminClient();

  const [
    { data: question },
    { data: courses },
    { data: topics },
    { data: reviews },
  ] = await Promise.all([
    admin
      .from('questions')
      .select('*, question_options(*)')
      .eq('id', questionId)
      .maybeSingle(),
    admin.from('courses').select('id, code, title').order('display_order'),
    admin.from('topics').select('id, course_id, title').order('display_order'),
    admin
      .from('question_reviews')
      .select('id, decision, comments, created_at, profiles(full_name, email)')
      .eq('question_id', questionId)
      .order('created_at', { ascending: false }),
  ]);

  if (!question) notFound();

  const opts = (question.question_options ?? []) as Array<{
    id: string;
    option_label: 'A' | 'B' | 'C' | 'D';
    option_text: string;
    is_correct: boolean;
  }>;

  const optRecord: QuestionEditorInitial['options'] = {
    A: { text: '' },
    B: { text: '' },
    C: { text: '' },
    D: { text: '' },
  };
  let correctLabel: 'A' | 'B' | 'C' | 'D' = 'A';
  for (const o of opts) {
    optRecord[o.option_label] = { id: o.id, text: o.option_text };
    if (o.is_correct) correctLabel = o.option_label;
  }

  const initial: QuestionEditorInitial = {
    id: question.id,
    course_id: question.course_id,
    primary_topic_id: question.primary_topic_id,
    statement: question.statement,
    explanation: question.explanation,
    difficulty: question.difficulty,
    cognitive_level: question.cognitive_level,
    graduate_attribute: question.graduate_attribute ?? '',
    competency: question.competency ?? '',
    source_reference: question.source_reference ?? '',
    review_status: question.review_status,
    publication_status: question.publication_status,
    options: optRecord,
    correctLabel,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link
            href="/admin/questions"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#2563EB]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Questions
          </Link>
          <h1 className="text-2xl font-bold text-[#0F172A]">Edit Question</h1>
        </div>
        <div className="flex gap-2">
          <Badge variant="secondary">Review: {question.review_status}</Badge>
          <Badge variant="default">Pub: {question.publication_status}</Badge>
        </div>
      </div>

      <QuestionEditorForm
        actorId={session.userId}
        courses={courses ?? []}
        topics={topics ?? []}
        initial={initial}
      />

      {(reviews ?? []).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Review History</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {(
              reviews as unknown as Array<{
                id: string;
                decision: string;
                comments: string | null;
                created_at: string;
                profiles: { full_name: string; email: string } | null;
              }>
            ).map((r) => (
              <div
                key={r.id}
                className="rounded-lg border border-slate-200 p-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <Badge
                    variant={
                      r.decision === 'approved'
                        ? 'success'
                        : r.decision === 'rejected'
                        ? 'destructive'
                        : 'warning'
                    }
                  >
                    {r.decision}
                  </Badge>
                  <span className="text-slate-400">
                    {formatDateTime(r.created_at)}
                  </span>
                </div>
                {r.comments && (
                  <p className="mt-1.5 text-slate-700">{r.comments}</p>
                )}
                <p className="mt-1 text-slate-400">
                  Reviewer: {r.profiles?.full_name || r.profiles?.email}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
