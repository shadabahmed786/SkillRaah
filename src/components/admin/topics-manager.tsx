'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Target } from 'lucide-react';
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

export function TopicsManager({
  actorId,
  courses,
  topics,
}: {
  actorId: string;
  courses: Array<{ id: string; code: string; title: string }>;
  topics: Array<{
    id: string;
    course_id: string;
    parent_topic_id: string | null;
    title: string;
    estimated_minutes: number;
    is_demo_content: boolean;
    course_code: string;
  }>;
}) {
  const router = useRouter();
  const [courseId, setCourseId] = useState(courses[0]?.id ?? '');
  const [parentTopicId, setParentTopicId] = useState('');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [minutes, setMinutes] = useState(40);

  const [loTopicId, setLoTopicId] = useState(topics[0]?.id ?? '');
  const [loCode, setLoCode] = useState('');
  const [loDesc, setLoDesc] = useState('');
  const [loLevel, setLoLevel] = useState<'Understand' | 'Apply' | 'Analyze' | 'Evaluate'>('Understand');

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'destructive'; text: string } | null>(null);

  const parentOptions = useMemo(
    () => topics.filter((t) => t.course_id === courseId && !t.parent_topic_id),
    [courseId, topics]
  );

  async function handleAddTopic(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('topics')
        .insert({
          course_id: courseId,
          parent_topic_id: parentTopicId || null,
          title: title.trim(),
          slug: `${slugify(title)}-${Date.now().toString(36).slice(-4)}`,
          summary: summary.trim() || null,
          estimated_minutes: minutes,
        })
        .select('id')
        .single();
      if (error) throw error;

      await supabase.from('audit_logs').insert({
        actor_id: actorId,
        action: parentTopicId ? 'create_subtopic' : 'create_topic',
        entity_type: 'topics',
        entity_id: data.id,
      });

      setTitle('');
      setSummary('');
      setParentTopicId('');
      setMessage({ type: 'success', text: 'Topic created successfully.' });
      router.refresh();
    } catch (err) {
      setMessage({
        type: 'destructive',
        text: err instanceof Error ? err.message : 'Failed to add topic.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleAddOutcome(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.from('learning_outcomes').insert({
        topic_id: loTopicId,
        code: loCode.trim() || null,
        description: loDesc.trim(),
        cognitive_level: loLevel,
      });
      if (error) throw error;
      setLoCode('');
      setLoDesc('');
      setMessage({ type: 'success', text: 'Learning objective added.' });
      router.refresh();
    } catch (err) {
      setMessage({
        type: 'destructive',
        text: err instanceof Error ? err.message : 'Failed to add learning objective.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {message && <Alert variant={message.type}>{message.text}</Alert>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add Topic or Subtopic</CardTitle>
            <CardDescription>
              Leave Parent Topic blank for a top-level topic, or pick a parent to create a subtopic.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddTopic} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Course</Label>
                  <Select
                    value={courseId}
                    onChange={(e) => {
                      setCourseId(e.target.value);
                      setParentTopicId('');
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
                  <Label>Parent Topic (Optional)</Label>
                  <Select
                    value={parentTopicId}
                    onChange={(e) => setParentTopicId(e.target.value)}
                  >
                    <option value="">None (Top-Level Topic)</option>
                    {parentOptions.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <Label>Topic Title</Label>
                  <Input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Est. Minutes</Label>
                  <Input
                    type="number"
                    min={5}
                    max={300}
                    value={minutes}
                    onChange={(e) => setMinutes(Number(e.target.value) || 40)}
                  />
                </div>
              </div>
              <div>
                <Label>Summary</Label>
                <Textarea
                  rows={2}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={saving}>
                <Plus className="h-4 w-4" />
                Save Topic
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Target className="h-4 w-4 text-[#2563EB]" />
              Add Learning Objective
            </CardTitle>
            <CardDescription>
              Define measurable learning outcomes aligned with Bloom&apos;s cognitive levels.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddOutcome} className="space-y-3">
              <div>
                <Label>Topic</Label>
                <Select value={loTopicId} onChange={(e) => setLoTopicId(e.target.value)}>
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      [{t.course_code}] {t.title}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Objective Code (Optional)</Label>
                  <Input
                    placeholder="e.g., OS-LO2"
                    value={loCode}
                    onChange={(e) => setLoCode(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Cognitive Level</Label>
                  <Select
                    value={loLevel}
                    onChange={(e) =>
                      setLoLevel(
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
                <Label>Objective Description</Label>
                <Textarea
                  required
                  rows={2}
                  value={loDesc}
                  onChange={(e) => setLoDesc(e.target.value)}
                />
              </div>
              <Button type="submit" variant="outline" disabled={saving}>
                Add Objective
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Syllabus Topics &amp; Subtopics ({topics.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {topics.map((t) => (
            <div
              key={t.id}
              className="rounded-lg border border-slate-200 p-3 text-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <Badge variant="secondary" className="font-mono text-[11px]">
                  {t.course_code}
                </Badge>
                {t.parent_topic_id && <Badge variant="accent">Subtopic</Badge>}
              </div>
              <p className="mt-1.5 font-medium text-slate-900">{t.title}</p>
              <p className="text-xs text-slate-500">~{t.estimated_minutes} min</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
