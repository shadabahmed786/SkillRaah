import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import {
  PartBPreparationCentre,
  type PartBAttemptSummary,
  type PartBGuideItem,
  type PartBScenarioItem,
} from '@/components/part-b/part-b-centre';

export default async function DashboardPartBPage() {
  const session = await requireUser();
  const supabase = await createClient();

  const [
    { data: scenarios },
    { data: guides },
    { data: attempts },
    { data: savedRows },
  ] = await Promise.all([
    supabase
      .from('scenarios')
      .select(
        'id, title, category, context_description, difficulty, suggested_min_words, suggested_max_words, estimated_minutes, competencies, is_demo_content'
      )
      .eq('is_published', true)
      .order('created_at', { ascending: false }),
    supabase
      .from('part_b_guides')
      .select('id, category, title, summary, content_markdown, is_demo_content')
      .eq('is_published', true)
      .order('display_order'),
    supabase
      .from('prompt_attempts')
      .select(
        'id, scenario_id, word_count, status, updated_at, scenarios(title), prompt_evaluations(total_score, evaluation_band, is_draft), prompt_self_assessments(total_score)'
      )
      .eq('user_id', session.userId)
      .order('updated_at', { ascending: false }),
    supabase
      .from('saved_scenarios')
      .select('scenario_id')
      .eq('user_id', session.userId),
  ]);

  const attemptSummaries: PartBAttemptSummary[] = (
    (attempts ?? []) as unknown as Array<{
      id: string;
      scenario_id: string;
      word_count: number;
      status: string;
      updated_at: string;
      scenarios: { title: string } | null;
      prompt_evaluations: Array<{
        total_score: number;
        evaluation_band: string | null;
        is_draft: boolean;
      }>;
      prompt_self_assessments: Array<{ total_score: number }>;
    }>
  ).map((a) => {
    const finalized = a.prompt_evaluations?.find((e) => !e.is_draft);
    const selfEval = a.prompt_self_assessments?.[0];
    return {
      id: a.id,
      scenario_id: a.scenario_id,
      scenario_title: a.scenarios?.title ?? 'Scenario',
      word_count: a.word_count,
      status: a.status,
      updated_at: a.updated_at,
      official_score: finalized ? Number(finalized.total_score) : null,
      official_band: finalized?.evaluation_band ?? null,
      self_score: selfEval ? Number(selfEval.total_score) : null,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">
          Part B Preparation Centre
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Master structured technical prompt writing through realistic scenarios,
          non-AI writing guides, unofficial rubric self-assessment, and manual
          human reviewer feedback.
        </p>
      </div>

      <PartBPreparationCentre
        userId={session.userId}
        scenarios={(scenarios ?? []) as PartBScenarioItem[]}
        guides={(guides ?? []) as PartBGuideItem[]}
        attempts={attemptSummaries}
        initialSavedIds={(savedRows ?? []).map((s) => s.scenario_id)}
      />
    </div>
  );
}
