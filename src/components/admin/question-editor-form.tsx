'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, Save, Send } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export interface QuestionEditorInitial {
  id: string;
  course_id: string;
  primary_topic_id: string | null;
  statement: string;
  explanation: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  cognitive_level: 'Understand' | 'Apply' | 'Analyze' | 'Evaluate';
  graduate_attribute: string;
  competency: string;
  source_reference: string;
  review_status: string;
  publication_status: string;
  options: Record<'A' | 'B' | 'C' | 'D', { id?: string; text: string }>;
  correctLabel: 'A' | 'B' | 'C' | 'D';
}

export function QuestionEditorForm({
  actorId,
  courses,
  topics,
  initial,
}: {
  actorId: string;
  courses: Array<{ id: string; code: string; title: string }>;
  topics: Array<{ id: string; course_id: string; title: string }>;
  initial?: QuestionEditorInitial;
}) {
  const router = useRouter();
  const [courseId, setCourseId] = useState(initial?.course_id ?? courses[0]?.id ?? '');
  const [topicId, setTopicId] = useState(initial?.primary_topic_id ?? '');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>(
    initial?.difficulty ?? 'Medium'
  );
  const [cognitiveLevel, setCognitiveLevel] = useState<
    'Understand' | 'Apply' | 'Analyze' | 'Evaluate'
  >(initial?.cognitive_level ?? 'Understand');
  const [graduateAttribute, setGraduateAttribute] = useState(
    initial?.graduate_attribute ?? ''
  );
  const [competency, setCompetency] = useState(initial?.competency ?? '');
  const [sourceReference, setSourceReference] = useState(
    initial?.source_reference ?? ''
  );
  const [statement, setStatement] = useState(initial?.statement ?? '');
  const [optA, setOptA] = useState(initial?.options.A.text ?? '');
  const [optB, setOptB] = useState(initial?.options.B.text ?? '');
  const [optC, setOptC] = useState(initial?.options.C.text ?? '');
  const [optD, setOptD] = useState(initial?.options.D.text ?? '');
  const [correct, setCorrect] = useState<'A' | 'B' | 'C' | 'D'>(
    initial?.correctLabel ?? 'A'
  );
  const [explanation, setExplanation] = useState(initial?.explanation ?? '');
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'destructive'; text: string } | null>(null);

  const courseTopics = useMemo(
    () => topics.filter((t) => t.course_id === courseId),
    [courseId, topics]
  );

  async function save(targetReviewStatus: 'draft' | 'in_review') {
    if (!statement.trim() || !optA.trim() || !optB.trim() || !optC.trim() || !optD.trim() || !explanation.trim()) {
      setMessage({
        type: 'destructive',
        text: 'Question statement, all 4 options, and explanation are required.',
      });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      const supabase = createClient();

      if (initial) {
        // Save revision snapshot before updating
        const { count } = await supabase
          .from('question_revisions')
          .select('id', { count: 'exact', head: true })
          .eq('question_id', initial.id);

        await supabase.from('question_revisions').insert({
          question_id: initial.id,
          revision_number: (count ?? 0) + 1,
          previous_statement: initial.statement,
          previous_explanation: initial.explanation,
          change_summary:
            targetReviewStatus === 'in_review'
              ? 'Edited and submitted for review'
              : 'Edited question details',
          edited_by: actorId,
        });

        const { error: upErr } = await supabase
          .from('questions')
          .update({
            course_id: courseId,
            primary_topic_id: topicId || null,
            statement: statement.trim(),
            explanation: explanation.trim(),
            difficulty,
            cognitive_level: cognitiveLevel,
            graduate_attribute: graduateAttribute.trim() || null,
            competency: competency.trim() || null,
            source_reference: sourceReference.trim() || null,
            review_status: targetReviewStatus,
          })
          .eq('id', initial.id);

        if (upErr) throw upErr;

        const updates: Array<{ label: 'A' | 'B' | 'C' | 'D'; text: string }> = [
          { label: 'A', text: optA },
          { label: 'B', text: optB },
          { label: 'C', text: optC },
          { label: 'D', text: optD },
        ];

        for (const u of updates) {
          await supabase
            .from('question_options')
            .update({
              option_text: u.text.trim(),
              is_correct: u.label === correct,
            })
            .eq('question_id', initial.id)
            .eq('option_label', u.label);
        }

        await supabase.from('audit_logs').insert({
          actor_id: actorId,
          action: 'update_question',
          entity_type: 'questions',
          entity_id: initial.id,
        });

        setMessage({
          type: 'success',
          text:
            targetReviewStatus === 'in_review'
              ? 'Question updated and submitted to the Pending Review queue.'
              : 'Question changes saved.',
        });
        router.refresh();
      } else {
        const { data: created, error: qErr } = await supabase
          .from('questions')
          .insert({
            course_id: courseId,
            primary_topic_id: topicId || null,
            statement: statement.trim(),
            explanation: explanation.trim(),
            difficulty,
            cognitive_level: cognitiveLevel,
            graduate_attribute: graduateAttribute.trim() || null,
            competency: competency.trim() || null,
            source_reference: sourceReference.trim() || null,
            review_status: targetReviewStatus,
            publication_status: 'unpublished',
            created_by: actorId,
          })
          .select('id')
          .single();

        if (qErr || !created) throw qErr ?? new Error('Insert failed');

        const { error: optErr } = await supabase.from('question_options').insert([
          { question_id: created.id, option_label: 'A', option_text: optA.trim(), is_correct: correct === 'A', display_order: 1 },
          { question_id: created.id, option_label: 'B', option_text: optB.trim(), is_correct: correct === 'B', display_order: 2 },
          { question_id: created.id, option_label: 'C', option_text: optC.trim(), is_correct: correct === 'C', display_order: 3 },
          { question_id: created.id, option_label: 'D', option_text: optD.trim(), is_correct: correct === 'D', display_order: 4 },
        ]);
        if (optErr) throw optErr;

        // Add competency tags if comma-separated
        const tags = competency
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
        if (tags.length > 0) {
          await supabase
            .from('question_tags')
            .insert(tags.map((tag) => ({ question_id: created.id, tag })));
        }

        await supabase.from('audit_logs').insert({
          actor_id: actorId,
          action: 'create_question',
          entity_type: 'questions',
          entity_id: created.id,
        });

        router.push(`/admin/questions/${created.id}`);
      }
    } catch (err) {
      setMessage({
        type: 'destructive',
        text: err instanceof Error ? err.message : 'Unable to save question.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {message && <Alert variant={message.type}>{message.text}</Alert>}

      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setPreview(!preview)}
        >
          <Eye className="h-4 w-4" />
          {preview ? 'Hide Student Preview' : 'Preview Question'}
        </Button>
      </div>

      {preview && (
        <Card className="border-blue-200 bg-blue-50/40">
          <CardHeader>
            <div className="flex gap-2">
              <Badge variant="default">{difficulty}</Badge>
              <Badge variant="secondary">{cognitiveLevel}</Badge>
              {graduateAttribute && <Badge variant="accent">{graduateAttribute}</Badge>}
            </div>
            <CardTitle className="mt-2 text-base">
              {statement || 'Question statement preview...'}
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2">
            {[
              { l: 'A', t: optA },
              { l: 'B', t: optB },
              { l: 'C', t: optC },
              { l: 'D', t: optD },
            ].map((o) => (
              <div
                key={o.l}
                className={`rounded-lg border p-3 text-sm ${
                  correct === o.l
                    ? 'border-green-500 bg-green-50'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <strong className="mr-2 font-mono">{o.l}.</strong>
                {o.t || `Option ${o.l}`}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {initial ? 'Edit Question Details' : 'Create New Verified MCQ'}
          </CardTitle>
          <CardDescription>
            Workflow: Draft &rarr; Pending Review &rarr; Approved &rarr; Published.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label>Course</Label>
              <Select
                value={courseId}
                onChange={(e) => {
                  setCourseId(e.target.value);
                  setTopicId('');
                }}
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} &mdash; {c.title}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Topic</Label>
              <Select value={topicId} onChange={(e) => setTopicId(e.target.value)}>
                <option value="">General</option>
                {courseTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Difficulty</Label>
              <Select
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')
                }
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </Select>
            </div>
            <div>
              <Label>Cognitive Level</Label>
              <Select
                value={cognitiveLevel}
                onChange={(e) =>
                  setCognitiveLevel(
                    e.target.value as 'Understand' | 'Apply' | 'Analyze' | 'Evaluate'
                  )
                }
              >
                <option value="Understand">Understand</option>
                <option value="Apply">Apply</option>
                <option value="Analyze">Analyze</option>
                <option value="Evaluate">Evaluate</option>
              </Select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label>Graduate Attribute</Label>
              <Input
                placeholder="e.g., Problem Analysis (GA-2)"
                value={graduateAttribute}
                onChange={(e) => setGraduateAttribute(e.target.value)}
              />
            </div>
            <div>
              <Label>Competency Tags (comma-separated)</Label>
              <Input
                placeholder="e.g., Normalization, SQL, Transactions"
                value={competency}
                onChange={(e) => setCompetency(e.target.value)}
              />
            </div>
            <div>
              <Label>Source / Reference</Label>
              <Input
                placeholder="e.g., Silberschatz 7th Ed Ch. 7"
                value={sourceReference}
                onChange={(e) => setSourceReference(e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label>Question Statement</Label>
            <Textarea
              rows={3}
              required
              value={statement}
              onChange={(e) => setStatement(e.target.value)}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Option A</Label>
              <Input required value={optA} onChange={(e) => setOptA(e.target.value)} />
            </div>
            <div>
              <Label>Option B</Label>
              <Input required value={optB} onChange={(e) => setOptB(e.target.value)} />
            </div>
            <div>
              <Label>Option C</Label>
              <Input required value={optC} onChange={(e) => setOptC(e.target.value)} />
            </div>
            <div>
              <Label>Option D</Label>
              <Input required value={optD} onChange={(e) => setOptD(e.target.value)} />
            </div>
          </div>

          <div className="max-w-xs">
            <Label>Correct Answer</Label>
            <Select
              value={correct}
              onChange={(e) => setCorrect(e.target.value as 'A' | 'B' | 'C' | 'D')}
            >
              <option value="A">Option A</option>
              <option value="B">Option B</option>
              <option value="C">Option C</option>
              <option value="D">Option D</option>
            </Select>
          </div>

          <div>
            <Label>Verified Explanation</Label>
            <Textarea
              rows={3}
              required
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => save('draft')}
            >
              <Save className="h-4 w-4" />
              Save as Draft
            </Button>
            <Button
              type="button"
              disabled={saving}
              onClick={() => save('in_review')}
            >
              <Send className="h-4 w-4" />
              Submit for Review
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
