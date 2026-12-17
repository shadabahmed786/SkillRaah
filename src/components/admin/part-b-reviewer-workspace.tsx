'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Save } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { OFFICIAL_PART_B_RUBRIC, type RubricCriterionKey } from '@/types/database';
import { getEvaluationBand, type EvaluationBand } from '@/lib/utils';

interface ExistingEval {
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
}

export function PartBReviewerWorkspace({
  attemptId,
  studentUserId,
  scenarioTitle,
  reviewerId,
  existingEval,
}: {
  attemptId: string;
  studentUserId: string;
  scenarioTitle: string;
  reviewerId: string;
  existingEval: ExistingEval | null;
}) {
  const router = useRouter();
  const initialScores: Record<RubricCriterionKey, number> = {
    knowledge_application: 15,
    problem_identification: 18,
    design_evaluation: 18,
    tools_techniques_limitations: 15,
    prompt_craft_verifiability: 7,
  };
  const initialFeedbacks: Record<RubricCriterionKey, string> = {
    knowledge_application: '',
    problem_identification: '',
    design_evaluation: '',
    tools_techniques_limitations: '',
    prompt_craft_verifiability: '',
  };

  if (existingEval) {
    for (const cs of existingEval.criterion_scores) {
      initialScores[cs.criterion_key] = Number(cs.score_awarded);
      initialFeedbacks[cs.criterion_key] = cs.feedback || '';
    }
  }

  const [scores, setScores] = useState(initialScores);
  const [feedbacks, setFeedbacks] = useState(initialFeedbacks);
  const [overallFeedback, setOverallFeedback] = useState(
    existingEval?.overall_feedback ?? ''
  );
  const [rubricVersion, setRubricVersion] = useState(
    existingEval?.rubric_version ?? 'NSCT Official Rubric v1'
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'destructive'; text: string } | null>(null);

  const totalScore = OFFICIAL_PART_B_RUBRIC.reduce(
    (sum, c) => sum + Math.min(c.weight, Math.max(0, Number(scores[c.key]) || 0)),
    0
  );
  const autoBand = getEvaluationBand(totalScore);
  const [bandOverride, setBandOverride] = useState<EvaluationBand | 'auto'>(
    existingEval?.evaluation_band ?? 'auto'
  );
  const activeBand: EvaluationBand = bandOverride === 'auto' ? autoBand : bandOverride;

  async function persist(isDraft: boolean) {
    if (!isDraft && overallFeedback.trim().length < 10) {
      setMessage({
        type: 'destructive',
        text: 'Please provide overall reviewer feedback before finalizing the evaluation.',
      });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data: evalRow, error: evalErr } = await supabase
        .from('prompt_evaluations')
        .upsert(
          {
            prompt_attempt_id: attemptId,
            reviewer_id: reviewerId,
            total_score: totalScore,
            overall_feedback: overallFeedback.trim() || 'Draft in progress',
            rubric_version: rubricVersion.trim() || 'NSCT Official Rubric v1',
            evaluation_band: activeBand,
            is_draft: isDraft,
            evaluated_at: new Date().toISOString(),
          },
          { onConflict: 'prompt_attempt_id' }
        )
        .select('id')
        .single();

      if (evalErr || !evalRow) throw evalErr ?? new Error('Failed to save evaluation');

      await supabase
        .from('criterion_scores')
        .delete()
        .eq('evaluation_id', evalRow.id);

      const { error: csErr } = await supabase.from('criterion_scores').insert(
        OFFICIAL_PART_B_RUBRIC.map((c) => ({
          evaluation_id: evalRow.id,
          criterion_key: c.key,
          criterion_title: c.title,
          max_score: c.weight,
          score_awarded: Math.min(c.weight, Math.max(0, Number(scores[c.key]) || 0)),
          feedback: feedbacks[c.key] || '',
        }))
      );
      if (csErr) throw csErr;

      await supabase
        .from('prompt_attempts')
        .update({ status: isDraft ? 'under_review' : 'evaluated' })
        .eq('id', attemptId);

      if (!isDraft) {
        await supabase.from('notifications').insert({
          user_id: studentUserId,
          title: 'Part B Evaluation Finalized',
          message: `Your response for "${scenarioTitle}" received ${totalScore}/100 (${activeBand}).`,
          link_url: '/dashboard/part-b',
        });
      }

      await supabase.from('audit_logs').insert({
        actor_id: reviewerId,
        action: isDraft ? 'save_draft_part_b_evaluation' : 'finalize_part_b_evaluation',
        entity_type: 'prompt_evaluations',
        entity_id: evalRow.id,
        details: { total_score: totalScore, evaluation_band: activeBand, rubric_version: rubricVersion },
      });

      setMessage({
        type: 'success',
        text: isDraft
          ? 'Draft evaluation saved (not yet visible to student).'
          : `Evaluation finalized (${totalScore}/100 — ${activeBand}) and returned to student.`,
      });
      router.refresh();
    } catch (err) {
      setMessage({
        type: 'destructive',
        text: err instanceof Error ? err.message : 'Unable to save evaluation.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">Official Rubric Grading</CardTitle>
            <CardDescription>
              Strictly manual human evaluation &mdash; 100 marks total across 5 criteria.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="accent">{activeBand}</Badge>
            <Badge variant="default" className="text-sm font-bold">
              {totalScore} / 100
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {message && <Alert variant={message.type}>{message.text}</Alert>}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label>Rubric Version</Label>
            <Input
              value={rubricVersion}
              onChange={(e) => setRubricVersion(e.target.value)}
            />
          </div>
          <div>
            <Label>Evaluation Band</Label>
            <Select
              value={bandOverride}
              onChange={(e) =>
                setBandOverride(e.target.value as EvaluationBand | 'auto')
              }
            >
              <option value="auto">Auto ({autoBand})</option>
              <option value="Distinguished">Distinguished</option>
              <option value="Proficient">Proficient</option>
              <option value="Competent">Competent</option>
              <option value="Not Yet Competent">Not Yet Competent</option>
            </Select>
          </div>
        </div>

        <div className="space-y-3">
          {OFFICIAL_PART_B_RUBRIC.map((c) => (
            <div key={c.key} className="rounded-xl border border-slate-200 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Label className="font-semibold text-slate-900">
                    {c.title} (Max {c.weight})
                  </Label>
                  <p className="text-[11px] text-slate-500">{c.description}</p>
                </div>
                <Input
                  type="number"
                  min={0}
                  max={c.weight}
                  step={0.5}
                  value={scores[c.key]}
                  onChange={(e) =>
                    setScores((prev) => ({
                      ...prev,
                      [c.key]: Number(e.target.value),
                    }))
                  }
                  className="h-9 w-24 text-right font-bold"
                />
              </div>
              <Input
                className="mt-2"
                placeholder={`Criterion feedback for ${c.title}...`}
                value={feedbacks[c.key]}
                onChange={(e) =>
                  setFeedbacks((prev) => ({ ...prev, [c.key]: e.target.value }))
                }
              />
            </div>
          ))}
        </div>

        <div>
          <Label>Overall Reviewer Feedback</Label>
          <Textarea
            rows={4}
            placeholder="Provide constructive, actionable feedback on strengths and improvements..."
            value={overallFeedback}
            onChange={(e) => setOverallFeedback(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => persist(true)}
          >
            <Save className="h-4 w-4" />
            Save Draft Evaluation
          </Button>
          <Button
            type="button"
            variant="success"
            disabled={saving}
            onClick={() => persist(false)}
          >
            <CheckCircle2 className="h-4 w-4" />
            Finalize &amp; Return to Student
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
