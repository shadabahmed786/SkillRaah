import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { requireReviewerOrAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PartBReviewerWorkspace } from '@/components/admin/part-b-reviewer-workspace';
import { formatDateTime, type EvaluationBand } from '@/lib/utils';
import type { RubricCriterionKey } from '@/types/database';

export default async function AdminPartBReviewDetailPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;
  const session = await requireReviewerOrAdmin();
  const admin = createAdminClient();

  const { data: attempt } = await admin
    .from('prompt_attempts')
    .select(
      '*, profiles(full_name, email), scenarios(*), prompt_evaluations(*, criterion_scores(*))'
    )
    .eq('id', attemptId)
    .maybeSingle();

  if (!attempt) notFound();

  const typed = attempt as unknown as {
    id: string;
    user_id: string;
    response_text: string;
    word_count: number;
    status: string;
    submitted_at: string | null;
    profiles: { full_name: string; email: string } | null;
    scenarios: {
      title: string;
      context_description: string;
      requirements_markdown: string;
    } | null;
    prompt_evaluations: Array<{
      id: string;
      total_score: number;
      overall_feedback: string;
      rubric_version: string;
      evaluation_band: EvaluationBand | null;
      is_draft: boolean;
      criterion_scores: Array<{
        criterion_key: RubricCriterionKey;
        score_awarded: number;
        feedback: string;
      }>;
    }>;
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/part-b/reviews"
          className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#2563EB]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Review Queue
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="accent">Part B Manual Evaluation</Badge>
          <Badge variant="secondary" className="capitalize">
            {typed.status.replace('_', ' ')}
          </Badge>
        </div>
        <h1 className="mt-2 text-2xl font-bold text-[#0F172A]">
          {typed.scenarios?.title ?? 'Prompt Writing Submission'}
        </h1>
        <p className="text-xs text-slate-500">
          Student: {typed.profiles?.full_name || typed.profiles?.email} &bull;{' '}
          {typed.word_count} words &bull; Submitted {formatDateTime(typed.submitted_at)}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Scenario Requirements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs leading-relaxed text-slate-700">
              <p>{typed.scenarios?.context_description}</p>
              <div className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3">
                {typed.scenarios?.requirements_markdown}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Student Response ({typed.word_count} words)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="max-h-[420px] overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-900">
                {typed.response_text}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-3">
          <PartBReviewerWorkspace
            attemptId={typed.id}
            studentUserId={typed.user_id}
            scenarioTitle={typed.scenarios?.title ?? 'Part B Scenario'}
            reviewerId={session.userId}
            existingEval={typed.prompt_evaluations?.[0] ?? null}
          />
        </div>
      </div>
    </div>
  );
}
