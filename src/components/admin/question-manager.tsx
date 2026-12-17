'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Archive, CheckCircle2, Plus, Upload } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export interface AdminQuestionRow {
  id: string;
  statement: string;
  difficulty: string;
  cognitive_level: string;
  review_status: string;
  publication_status: string;
  is_demo_content: boolean;
  course_code: string;
  topic_title: string | null;
}

export function QuestionManager({
  actorId,
  courses,
  topics,
  questions,
}: {
  actorId: string;
  courses: Array<{ id: string; code: string; title: string }>;
  topics: Array<{ id: string; course_id: string; title: string }>;
  questions: AdminQuestionRow[];
}) {
  const router = useRouter();
  const [courseId, setCourseId] = useState(courses[0]?.id ?? '');
  const [topicId, setTopicId] = useState('');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [cognitiveLevel, setCognitiveLevel] = useState<
    'Understand' | 'Apply' | 'Analyze' | 'Evaluate'
  >('Understand');
  const [statement, setStatement] = useState('');
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');
  const [optionC, setOptionC] = useState('');
  const [optionD, setOptionD] = useState('');
  const [correct, setCorrect] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [explanation, setExplanation] = useState('');
  const [sourceRef, setSourceRef] = useState('');
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'destructive'; text: string } | null>(
    null
  );

  const courseTopics = useMemo(
    () => topics.filter((t) => t.course_id === courseId),
    [courseId, topics]
  );

  async function handleCreateQuestion(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data: q, error: qErr } = await supabase
        .from('questions')
        .insert({
          course_id: courseId,
          primary_topic_id: topicId || null,
          statement: statement.trim(),
          explanation: explanation.trim(),
          difficulty,
          cognitive_level: cognitiveLevel,
          source_reference: sourceRef.trim() || null,
          review_status: 'draft',
          publication_status: 'unpublished',
          created_by: actorId,
        })
        .select('id')
        .single();

      if (qErr || !q) throw qErr ?? new Error('Failed to create question');

      const opts = [
        { label: 'A', text: optionA, order: 1 },
        { label: 'B', text: optionB, order: 2 },
        { label: 'C', text: optionC, order: 3 },
        { label: 'D', text: optionD, order: 4 },
      ];

      const { error: optErr } = await supabase.from('question_options').insert(
        opts.map((o) => ({
          question_id: q.id,
          option_label: o.label,
          option_text: o.text.trim(),
          is_correct: o.label === correct,
          display_order: o.order,
        }))
      );

      if (optErr) throw optErr;

      setStatement('');
      setOptionA('');
      setOptionB('');
      setOptionC('');
      setOptionD('');
      setExplanation('');
      setSourceRef('');
      setMessage({
        type: 'success',
        text: 'MCQ saved as draft. Click "Approve & Publish" in the table below once verified.',
      });
      router.refresh();
    } catch (err) {
      setMessage({
        type: 'destructive',
        text: err instanceof Error ? err.message : 'Failed to create MCQ.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish(questionId: string) {
    setMessage(null);
    const supabase = createClient();
    const { error } = await supabase.rpc('publish_question', {
      p_question_id: questionId,
    });
    if (error) {
      setMessage({ type: 'destructive', text: error.message });
    } else {
      setMessage({ type: 'success', text: 'Question verified and published.' });
      router.refresh();
    }
  }

  async function handleArchive(questionId: string) {
    const supabase = createClient();
    await supabase
      .from('questions')
      .update({ publication_status: 'archived' })
      .eq('id', questionId);
    router.refresh();
  }

  async function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setMessage(null);
    try {
      const csv = await file.text();
      const res = await fetch('/api/admin/questions/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csv }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: 'destructive', text: data.error || 'Import failed.' });
      } else {
        setMessage({
          type: 'success',
          text: `Imported ${data.imported} MCQs.${
            data.errors?.length ? ` ${data.errors.length} row(s) skipped.` : ''
          }`,
        });
        router.refresh();
      }
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  }

  return (
    <div className="space-y-6">
      {message && <Alert variant={message.type}>{message.text}</Alert>}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Manual MCQ Authoring */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Author New Verified MCQ</CardTitle>
            <CardDescription>
              All questions require exactly 4 options, 1 correct answer, and a human-written explanation.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateQuestion} className="space-y-4">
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
                        {c.code}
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
                        e.target.value as
                          | 'Understand'
                          | 'Apply'
                          | 'Analyze'
                          | 'Evaluate'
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

              <div>
                <Label>Question Statement</Label>
                <Textarea
                  required
                  rows={3}
                  value={statement}
                  onChange={(e) => setStatement(e.target.value)}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Option A</Label>
                  <Input
                    required
                    value={optionA}
                    onChange={(e) => setOptionA(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Option B</Label>
                  <Input
                    required
                    value={optionB}
                    onChange={(e) => setOptionB(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Option C</Label>
                  <Input
                    required
                    value={optionC}
                    onChange={(e) => setOptionC(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Option D</Label>
                  <Input
                    required
                    value={optionD}
                    onChange={(e) => setOptionD(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Correct Answer</Label>
                  <Select
                    value={correct}
                    onChange={(e) =>
                      setCorrect(e.target.value as 'A' | 'B' | 'C' | 'D')
                    }
                  >
                    <option value="A">Option A</option>
                    <option value="B">Option B</option>
                    <option value="C">Option C</option>
                    <option value="D">Option D</option>
                  </Select>
                </div>
                <div>
                  <Label>Source / Textbook Reference</Label>
                  <Input
                    placeholder="e.g., Silberschatz Ch. 7"
                    value={sourceRef}
                    onChange={(e) => setSourceRef(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label>Verified Explanation</Label>
                <Textarea
                  required
                  rows={2}
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                />
              </div>

              <Button type="submit" disabled={saving}>
                <Plus className="h-4 w-4" />
                {saving ? 'Saving MCQ...' : 'Create MCQ Draft'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Bulk CSV Import */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Upload className="h-4 w-4 text-[#2563EB]" />
              Bulk CSV Import
            </CardTitle>
            <CardDescription>
              Import verified MCQs in bulk. Required CSV columns:
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <code className="block rounded-lg bg-slate-100 p-3 text-[11px] leading-relaxed text-slate-700">
              course_code, topic_slug, statement, option_a, option_b, option_c,
              option_d, correct_option, explanation, difficulty, cognitive_level,
              source_reference, auto_publish
            </code>
            <Input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvUpload}
              disabled={importing}
            />
            {importing && (
              <p className="text-xs text-[#2563EB]">Validating and importing CSV...</p>
            )}
            <p className="text-xs text-slate-500">
              Database triggers guarantee every published MCQ has exactly 4 options
              and exactly 1 correct answer.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Question Bank Review Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Questions Repository ({questions.length})
          </CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3">Question Statement</th>
                <th className="px-4 py-3">Meta</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {questions.map((q) => (
                <tr key={q.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-xs text-[#2563EB]">
                    {q.course_code}
                  </td>
                  <td className="max-w-md px-4 py-3 text-xs text-slate-800">
                    <p className="line-clamp-2">{q.statement}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {q.difficulty} &bull; {q.cognitive_level}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      <Badge
                        variant={
                          q.publication_status === 'published'
                            ? 'success'
                            : q.publication_status === 'archived'
                            ? 'secondary'
                            : 'warning'
                        }
                      >
                        {q.publication_status}
                      </Badge>
                      {q.is_demo_content && <Badge variant="outline">Demo</Badge>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1.5">
                      {q.publication_status !== 'published' && (
                        <Button
                          size="sm"
                          variant="success"
                          onClick={() => handlePublish(q.id)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve &amp; Publish
                        </Button>
                      )}
                      {q.publication_status !== 'archived' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleArchive(q.id)}
                        >
                          <Archive className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
