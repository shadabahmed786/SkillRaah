'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Archive, Save } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { slugify } from '@/lib/utils';

export interface ExamBuilderInitial {
  id: string;
  title: string;
  description: string;
  duration_minutes: number;
  total_marks: number;
  max_attempts: number;
  includes_part_b: boolean;
  randomize_questions: boolean;
  randomize_options: boolean;
  is_published: boolean;
  is_archived: boolean;
  available_from: string;
  available_until: string;
  eligible_programme_ids: string[];
  difficulty_distribution: { Easy: number; Medium: number; Hard: number };
}

export function ExamBuilderForm({
  actorId,
  programmes,
  initial,
}: {
  actorId: string;
  programmes: Array<{ id: string; code: string; name: string }>;
  initial?: ExamBuilderInitial;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [durationMinutes, setDurationMinutes] = useState(initial?.duration_minutes ?? 90);
  const [totalMarks, setTotalMarks] = useState(initial?.total_marks ?? 100);
  const [maxAttempts, setMaxAttempts] = useState(initial?.max_attempts ?? 3);
  const [includesPartB, setIncludesPartB] = useState(initial?.includes_part_b ?? true);
  const [randomizeQuestions, setRandomizeQuestions] = useState(
    initial?.randomize_questions ?? true
  );
  const [randomizeOptions, setRandomizeOptions] = useState(
    initial?.randomize_options ?? true
  );
  const [isPublished, setIsPublished] = useState(initial?.is_published ?? false);
  const [availableFrom, setAvailableFrom] = useState(initial?.available_from ?? '');
  const [availableUntil, setAvailableUntil] = useState(initial?.available_until ?? '');
  const [eligibleIds, setEligibleIds] = useState<string[]>(
    initial?.eligible_programme_ids ?? []
  );
  const [easyPct, setEasyPct] = useState(initial?.difficulty_distribution.Easy ?? 30);
  const [mediumPct, setMediumPct] = useState(initial?.difficulty_distribution.Medium ?? 50);
  const [hardPct, setHardPct] = useState(initial?.difficulty_distribution.Hard ?? 20);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'destructive'; text: string } | null>(null);

  function toggleProgramme(id: string) {
    setEligibleIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (easyPct + mediumPct + hardPct !== 100) {
      setMessage({
        type: 'destructive',
        text: 'Difficulty distribution percentages (Easy + Medium + Hard) must total 100%.',
      });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        exam_type: 'mock_exam' as const,
        duration_minutes: durationMinutes,
        total_marks: totalMarks,
        max_attempts: maxAttempts,
        includes_part_b: includesPartB,
        randomize_questions: randomizeQuestions,
        randomize_options: randomizeOptions,
        is_published: isPublished,
        available_from: availableFrom ? new Date(availableFrom).toISOString() : null,
        available_until: availableUntil ? new Date(availableUntil).toISOString() : null,
        eligible_programme_ids: eligibleIds,
        difficulty_distribution: { Easy: easyPct, Medium: mediumPct, Hard: hardPct },
      };

      if (initial) {
        const { error } = await supabase
          .from('exams')
          .update(payload)
          .eq('id', initial.id);
        if (error) throw error;

        await supabase.from('audit_logs').insert({
          actor_id: actorId,
          action: 'update_exam',
          entity_type: 'exams',
          entity_id: initial.id,
        });

        setMessage({ type: 'success', text: 'Examination configuration updated.' });
        router.refresh();
      } else {
        const { data: created, error } = await supabase
          .from('exams')
          .insert({
            ...payload,
            slug: `${slugify(title)}-${Date.now().toString(36)}`,
            created_by: actorId,
          })
          .select('id')
          .single();
        if (error || !created) throw error ?? new Error('Insert failed');

        await supabase.from('exam_sections').insert([
          {
            exam_id: created.id,
            title: 'Part A: Common Computing Core',
            section_type: 'part_a_common',
            weight_percentage: 75,
            display_order: 1,
          },
          {
            exam_id: created.id,
            title: 'Part A: Programme Domain Core',
            section_type: 'part_a_domain',
            weight_percentage: 25,
            display_order: 2,
          },
        ]);

        await supabase.from('audit_logs').insert({
          actor_id: actorId,
          action: 'create_exam',
          entity_type: 'exams',
          entity_id: created.id,
        });

        router.push(`/admin/exams/${created.id}/questions`);
      }
    } catch (err) {
      setMessage({
        type: 'destructive',
        text: err instanceof Error ? err.message : 'Failed to save examination.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive() {
    if (!initial) return;
    setSaving(true);
    try {
      const supabase = createClient();
      await supabase
        .from('exams')
        .update({ is_archived: !initial.is_archived, is_published: false })
        .eq('id', initial.id);
      await supabase.from('audit_logs').insert({
        actor_id: actorId,
        action: initial.is_archived ? 'restore_exam' : 'archive_exam',
        entity_type: 'exams',
        entity_id: initial.id,
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="max-w-4xl">
      <CardHeader>
        <CardTitle>{initial ? 'Edit Examination Configuration' : 'Configure New Examination'}</CardTitle>
        <CardDescription>
          Configure timing, Part A/B mode, attempt limits, programme eligibility, and availability windows.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-5">
          {message && <Alert variant={message.type}>{message.text}</Alert>}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label>Examination Title</Label>
              <Input
                required
                placeholder="e.g., NSCT 2027 Full Mock Examination #2"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <Label>Description &amp; Instructions</Label>
              <Textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div>
              <Label>Duration (minutes)</Label>
              <Input
                type="number"
                min={10}
                max={240}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value) || 90)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Total Marks</Label>
                <Input
                  type="number"
                  min={10}
                  max={500}
                  value={totalMarks}
                  onChange={(e) => setTotalMarks(Number(e.target.value) || 100)}
                />
              </div>
              <div>
                <Label>Max Attempts</Label>
                <Input
                  type="number"
                  min={1}
                  max={50}
                  value={maxAttempts}
                  onChange={(e) => setMaxAttempts(Number(e.target.value) || 3)}
                />
              </div>
            </div>

            <div>
              <Label>Available From (Optional)</Label>
              <Input
                type="datetime-local"
                value={availableFrom}
                onChange={(e) => setAvailableFrom(e.target.value)}
              />
            </div>

            <div>
              <Label>Available Until (Optional)</Label>
              <Input
                type="datetime-local"
                value={availableUntil}
                onChange={(e) => setAvailableUntil(e.target.value)}
              />
            </div>
          </div>

          {/* Difficulty Distribution */}
          <div className="rounded-xl border border-slate-200 p-4">
            <Label className="block">Difficulty Distribution Target (% — must sum to 100%)</Label>
            <div className="mt-2 grid grid-cols-3 gap-3">
              <div>
                <Label className="text-xs text-slate-500">Easy %</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={easyPct}
                  onChange={(e) => setEasyPct(Number(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label className="text-xs text-slate-500">Medium %</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={mediumPct}
                  onChange={(e) => setMediumPct(Number(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label className="text-xs text-slate-500">Hard %</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={hardPct}
                  onChange={(e) => setHardPct(Number(e.target.value) || 0)}
                />
              </div>
            </div>
          </div>

          {/* Eligible Programmes */}
          <div className="rounded-xl border border-slate-200 p-4">
            <Label className="block">
              Eligible Programmes (leave all unchecked to allow all 10 programmes)
            </Label>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {programmes.map((p) => (
                <label
                  key={p.id}
                  className="flex items-center gap-2 rounded-lg border border-slate-100 px-2.5 py-1.5 text-xs"
                >
                  <input
                    type="checkbox"
                    checked={eligibleIds.includes(p.id)}
                    onChange={() => toggleProgramme(p.id)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-[#2563EB]"
                  />
                  <span className="font-mono font-semibold text-[#2563EB]">{p.code}</span>
                  <span className="truncate text-slate-700">{p.name}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Options */}
          <div className="flex flex-wrap gap-5 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={includesPartB}
                onChange={(e) => setIncludesPartB(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              Full Mock (Include Part B Prompt Writing)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={randomizeQuestions}
                onChange={(e) => setRandomizeQuestions(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              Randomize Question Order
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={randomizeOptions}
                onChange={(e) => setRandomizeOptions(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              Randomize Options
            </label>
            <label className="flex items-center gap-2 font-medium text-[#16A34A]">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              Published
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving
                ? 'Saving...'
                : initial
                ? 'Save Changes'
                : 'Create Exam & Assign Questions'}
            </Button>

            {initial && (
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={handleArchive}
              >
                <Archive className="h-4 w-4" />
                {initial.is_archived ? 'Restore Exam' : 'Archive Exam'}
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
