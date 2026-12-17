'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { slugify } from '@/lib/utils';

export function ExamManager({
  actorId,
  programmes,
  exams,
}: {
  actorId: string;
  programmes: Array<{ id: string; code: string; name: string }>;
  exams: Array<{
    id: string;
    title: string;
    duration_minutes: number;
    includes_part_b: boolean;
    is_published: boolean;
    is_demo_content: boolean;
  }>;
}) {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [programmeId, setProgrammeId] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [includesPartB, setIncludesPartB] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'destructive'; text: string } | null>(null);

  async function handleCreateExam(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data: exam, error } = await supabase
        .from('exams')
        .insert({
          title: title.trim(),
          slug: `${slugify(title)}-${Date.now().toString(36)}`,
          description: description.trim() || null,
          exam_type: 'mock_exam',
          programme_id: programmeId || null,
          duration_minutes: durationMinutes,
          includes_part_b: includesPartB,
          is_published: false,
          created_by: actorId,
        })
        .select('id')
        .single();

      if (error || !exam) throw error ?? new Error('Failed to create exam');

      await supabase.from('exam_sections').insert([
        {
          exam_id: exam.id,
          title: 'Part A: Common Computing Core',
          section_type: 'part_a_common',
          weight_percentage: 75,
          display_order: 1,
        },
        {
          exam_id: exam.id,
          title: 'Part A: Programme Domain Core',
          section_type: 'part_a_domain',
          weight_percentage: 25,
          display_order: 2,
        },
      ]);

      await supabase.from('audit_logs').insert({
        actor_id: actorId,
        action: 'create_mock_exam',
        entity_type: 'exams',
        entity_id: exam.id,
      });

      setTitle('');
      setDescription('');
      setMessage({ type: 'success', text: 'Mock examination created.' });
      router.refresh();
    } catch (err) {
      setMessage({
        type: 'destructive',
        text: err instanceof Error ? err.message : 'Failed to create mock exam.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(examId: string, currentlyPublished: boolean) {
    const supabase = createClient();
    await supabase
      .from('exams')
      .update({ is_published: !currentlyPublished })
      .eq('id', examId);
    await supabase.from('audit_logs').insert({
      actor_id: actorId,
      action: currentlyPublished ? 'unpublish_exam' : 'publish_exam',
      entity_type: 'exams',
      entity_id: examId,
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {message && <Alert variant={message.type}>{message.text}</Alert>}

      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle className="text-base">Create Full Mock Examination</CardTitle>
          <CardDescription>
            Configure duration, target programme, and Part A / Part B structure.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateExam} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Examination Title</Label>
                <Input
                  required
                  placeholder="e.g., NSCT Full Mock Examination #2"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div>
                <Label>Target Programme (Optional)</Label>
                <Select
                  value={programmeId}
                  onChange={(e) => setProgrammeId(e.target.value)}
                >
                  <option value="">All Programmes (Common Core)</option>
                  {programmes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} &mdash; {p.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Duration (minutes)</Label>
                <Input
                  type="number"
                  min={15}
                  max={240}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value) || 90)}
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={includesPartB}
                    onChange={(e) => setIncludesPartB(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
                  />
                  Include Part B Prompt Writing Section
                </label>
              </div>
            </div>
            <div>
              <Label>Description</Label>
              <Textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={saving}>
              <Plus className="h-4 w-4" />
              Create Mock Exam
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Mock Examinations ({exams.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {exams.map((exam) => (
            <div
              key={exam.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3.5"
            >
              <div>
                <p className="font-semibold text-slate-900">{exam.title}</p>
                <p className="text-xs text-slate-500">
                  {exam.duration_minutes} min &bull;{' '}
                  {exam.includes_part_b ? 'Part A + Part B' : 'Part A Only'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={exam.is_published ? 'success' : 'secondary'}>
                  {exam.is_published ? 'Published' : 'Draft'}
                </Badge>
                <Button
                  size="sm"
                  variant={exam.is_published ? 'outline' : 'default'}
                  onClick={() => togglePublish(exam.id, exam.is_published)}
                >
                  {exam.is_published ? 'Unpublish' : 'Publish'}
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
