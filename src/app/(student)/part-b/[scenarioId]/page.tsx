import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PromptEditor } from '@/components/part-b/prompt-editor';

export default async function PartBScenarioPage({
  params,
}: {
  params: Promise<{ scenarioId: string }>;
}) {
  const { scenarioId } = await params;
  const session = await requireUser();
  const supabase = await createClient();

  const { data: scenario } = await supabase
    .from('scenarios')
    .select('*')
    .eq('id', scenarioId)
    .maybeSingle();

  if (!scenario) {
    notFound();
  }

  const { data: existingAttempt } = await supabase
    .from('prompt_attempts')
    .select(
      'id, response_text, status, prompt_evaluations(id, total_score, overall_feedback, evaluation_band, rubric_version, is_draft, evaluated_at, criterion_scores(*)), prompt_self_assessments(*)'
    )
    .eq('scenario_id', scenario.id)
    .eq('user_id', session.userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const typedAttempt = existingAttempt as unknown as {
    id: string;
    response_text: string;
    status: string;
    prompt_evaluations?: Array<{
      total_score: number;
      overall_feedback: string;
      evaluation_band: string | null;
      rubric_version: string;
      is_draft: boolean;
      evaluated_at: string;
      criterion_scores: Array<{
        id: string;
        criterion_key: string;
        criterion_title: string;
        max_score: number;
        score_awarded: number;
        feedback: string;
      }>;
    }>;
    prompt_self_assessments?: Array<{
      knowledge_application: number;
      problem_identification: number;
      design_evaluation: number;
      tools_techniques_limitations: number;
      prompt_craft_verifiability: number;
      total_score: number;
      reflection_notes: string | null;
    }>;
  } | null;

  const finalizedEval =
    typedAttempt?.prompt_evaluations?.find((e) => !e.is_draft) ?? null;
  const selfAssessment = typedAttempt?.prompt_self_assessments?.[0] ?? null;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard/part-b"
          className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#2563EB]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Part B Preparation Centre
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="default">{scenario.category || 'Systems Design'}</Badge>
          <Badge variant="outline">{scenario.difficulty}</Badge>
          <Badge variant="secondary">~{scenario.estimated_minutes || 45} min</Badge>
          {scenario.is_demo_content && <Badge variant="warning">Sample Scenario</Badge>}
        </div>
        <h1 className="mt-2 text-2xl font-bold text-[#0F172A]">{scenario.title}</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2 lg:self-start">
          <CardHeader>
            <CardTitle className="text-base">Scenario Brief &amp; Specifications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-slate-700">
            <div>
              <h3 className="font-semibold text-slate-900">Background &amp; Problem</h3>
              <p className="mt-1 leading-relaxed">{scenario.context_description}</p>
            </div>
            {scenario.stakeholders && (
              <div>
                <h3 className="font-semibold text-slate-900">Stakeholders</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {scenario.stakeholders}
                </p>
              </div>
            )}
            {scenario.constraints_text && (
              <div>
                <h3 className="font-semibold text-slate-900">Constraints</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {scenario.constraints_text}
                </p>
              </div>
            )}
            <div>
              <h3 className="font-semibold text-slate-900">Task Requirements</h3>
              <div className="mt-1 whitespace-pre-wrap text-xs leading-relaxed">
                {scenario.requirements_markdown}
              </div>
            </div>
            {scenario.expected_deliverables && (
              <div>
                <h3 className="font-semibold text-slate-900">Expected Deliverables</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {scenario.expected_deliverables}
                </p>
              </div>
            )}
            {scenario.reference_material && (
              <div>
                <h3 className="font-semibold text-slate-900">Reference Material</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {scenario.reference_material}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="lg:col-span-3">
          <PromptEditor
            userId={session.userId}
            scenarioId={scenario.id}
            scenarioTitle={scenario.title}
            minWords={scenario.suggested_min_words}
            maxWords={scenario.suggested_max_words}
            existingAttempt={
              typedAttempt
                ? {
                    id: typedAttempt.id,
                    response_text: typedAttempt.response_text,
                    status: typedAttempt.status,
                  }
                : null
            }
            evaluation={finalizedEval}
            existingSelfAssessment={selfAssessment}
          />
        </div>
      </div>
    </div>
  );
}
