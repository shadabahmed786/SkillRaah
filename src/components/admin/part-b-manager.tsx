'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Plus } from 'lucide-react';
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
import { formatDateTime, slugify } from '@/lib/utils';

export interface ReviewSubmissionRow {
  id: string;
  user_id: string;
  student_name: string;
  student_email: string;
  scenario_title: string;
  response_text: string;
  word_count: number;
  status: string;
  submitted_at: string | null;
}

export function PartBAdminManager({
  reviewerId,
  isAdmin,
  submissions,
}: {
  reviewerId: string;
  isAdmin: boolean;
  submissions: ReviewSubmissionRow[];
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<ReviewSubmissionRow | null>(
    submissions[0] ?? null
  );
  const [scores, setScores] = useState<Record<RubricCriterionKey, number>>({
    knowledge_application: 15,
    problem_identification: 18,
    design_evaluation: 18,
    tools_techniques_limitations: 15,
    prompt_craft_verifiability: 8,
  });
  const [feedbacks, setFeedbacks] = useState<Record<RubricCriterionKey, string>>({
    knowledge_application: '',
    problem_identification: '',
    design_evaluation: '',
    tools_techniques_limitations: '',
    prompt_craft_verifiability: '',
  });
  const [overallFeedback, setOverallFeedback] = useState('');

  // Create scenario state
  const [scenTitle, setScenTitle] = useState('');
  const [scenContext, setScenContext] = useState('');
  const [scenReqs, setScenReqs] = useState('');
  const [scenDiff, setScenDiff] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'destructive'; text: string } | null>(null);

  const totalScore = OFFICIAL_PART_B_RUBRIC.reduce(
    (sum, c) => sum + (Number(scores[c.key]) || 0),
    0
  );

  async function handleSubmitEvaluation(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data: evalRow, error: evalErr } = await supabase
        .from('prompt_evaluations')
        .upsert(
          {
            prompt_attempt_id: selected.id,
            reviewer_id: reviewerId,
            total_score: totalScore,
            overall_feedback: overallFeedback.trim(),
            evaluated_at: new Date().toISOString(),
          },
          { onConflict: 'prompt_attempt_id' }
        )
        .select('id')
        .single();

      if (evalErr || !evalRow) throw evalErr ?? new Error('Evaluation failed');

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
        .update({ status: 'evaluated' })
        .eq('id', selected.id);

      await supabase.from('notifications').insert({
        user_id: selected.user_id,
        title: 'Part B Evaluation Completed',
        message: `Your response for "${selected.scenario_title}" has been manually reviewed (${totalScore}/100).`,
        link_url: '/part-b',
      });

      await supabase.from('audit_logs').insert({
        actor_id: reviewerId,
        action: 'evaluate_part_b_manually',
        entity_type: 'prompt_evaluations',
        entity_id: evalRow.id,
        details: { prompt_attempt_id: selected.id, total_score: totalScore },
      });

      setMessage({
        type: 'success',
        text: `Evaluation saved (${totalScore}/100) and student notified.`,
      });
      setOverallFeedback('');
      router.refresh();
    } catch (err) {
      setMessage({
        type: 'destructive',
        text: err instanceof Error ? err.message : 'Failed to save evaluation.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateScenario(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.from('scenarios').insert({
        title: scenTitle.trim(),
        slug: `${slugify(scenTitle)}-${Date.now().toString(36)}`,
        context_description: scenContext.trim(),
        requirements_markdown: scenReqs.trim(),
        difficulty: scenDiff,
        suggested_min_words: 300,
        suggested_max_words: 600,
        is_published: true,
        created_by: reviewerId,
      });
      if (error) throw error;
      setScenTitle('');
      setScenContext('');
      setScenReqs('');
      setMessage({ type: 'success', text: 'Part B scenario created and published.' });
      router.refresh();
    } catch (err) {
      setMessage({
        type: 'destructive',
        text: err instanceof Error ? err.message : 'Failed to create scenario.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {message && <Alert variant={message.type}>{message.text}</Alert>}

      {/* Manual Review Queue */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Submissions Queue ({submissions.length})
            </CardTitle>
            <CardDescription>
              Select a student submission for manual human rubric evaluation.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {submissions.length === 0 ? (
              <p className="text-sm text-slate-500">No submissions waiting for review.</p>
            ) : (
              submissions.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelected(sub)}
                  className={`w-full rounded-lg border p-3 text-left text-xs transition-colors ${
                    selected?.id === sub.id
                      ? 'border-[#2563EB] bg-blue-50/70'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {sub.student_name || sub.student_email}
                    </span>
                    <Badge
                      variant={sub.status === 'evaluated' ? 'success' : 'warning'}
                    >
                      {sub.status}
                    </Badge>
                  </div>
                  <p className="mt-1 truncate text-slate-600">{sub.scenario_title}</p>
                  <p className="mt-0.5 text-slate-400">
                    {sub.word_count} words &bull; {formatDateTime(sub.submitted_at)}
                  </p>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">
                  Manual Rubric Grading Panel
                </CardTitle>
                <CardDescription>
                  Strictly human evaluation &mdash; 5 official criteria totaling 100 marks.
                </CardDescription>
              </div>
              <Badge variant="default" className="text-sm font-bold">
                Total: {totalScore} / 100
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {!selected ? (
              <p className="text-sm text-slate-500">
                Select a submission from the queue on the left to begin evaluation.
              </p>
            ) : (
              <form onSubmit={handleSubmitEvaluation} className="space-y-5">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Student Response ({selected.word_count} words)
                  </p>
                  <div className="mt-2 max-h-60 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                    {selected.response_text}
                  </div>
                </div>

                <div className="space-y-3">
                  {OFFICIAL_PART_B_RUBRIC.map((c) => (
                    <div
                      key={c.key}
                      className="rounded-lg border border-slate-200 p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Label className="font-semibold text-slate-900">
                          {c.title} (max {c.weight})
                        </Label>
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
                          className="h-8 w-24 text-right font-bold"
                        />
                      </div>
                      <Input
                        className="mt-2"
                        placeholder={`Criterion feedback for ${c.title}...`}
                        value={feedbacks[c.key]}
                        onChange={(e) =>
                          setFeedbacks((prev) => ({
                            ...prev,
                            [c.key]: e.target.value,
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>

                <div>
                  <Label>Overall Reviewer Feedback</Label>
                  <Textarea
                    required
                    rows={3}
                    placeholder="Summarize key strengths and concrete areas to improve..."
                    value={overallFeedback}
                    onChange={(e) => setOverallFeedback(e.target.value)}
                  />
                </div>

                <Button type="submit" variant="success" disabled={saving}>
                  <CheckCircle2 className="h-4 w-4" />
                  {saving ? 'Saving Evaluation...' : 'Submit Manual Evaluation'}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create Scenario (Admins) */}
      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Create New Part B Scenario</CardTitle>
            <CardDescription>
              Publish realistic computing problem-solving scenarios for student practice.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateScenario} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <Label>Scenario Title</Label>
                  <Input
                    required
                    value={scenTitle}
                    onChange={(e) => setScenTitle(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Difficulty</Label>
                  <Select
                    value={scenDiff}
                    onChange={(e) =>
                      setScenDiff(e.target.value as 'Easy' | 'Medium' | 'Hard')
                    }
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Scenario Context Description</Label>
                <Textarea
                  required
                  rows={3}
                  value={scenContext}
                  onChange={(e) => setScenContext(e.target.value)}
                />
              </div>
              <div>
                <Label>Requirements &amp; Constraints (Markdown)</Label>
                <Textarea
                  required
                  rows={4}
                  value={scenReqs}
                  onChange={(e) => setScenReqs(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={saving}>
                <Plus className="h-4 w-4" />
                Publish Part B Scenario
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
