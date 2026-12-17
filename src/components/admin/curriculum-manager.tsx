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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { slugify } from '@/lib/utils';

export function CurriculumManager({
  actorId,
  programmes,
  courses,
  topics,
}: {
  actorId: string;
  programmes: Array<{ id: string; code: string; name: string }>;
  courses: Array<{ id: string; code: string; title: string; category: string }>;
  topics: Array<{ id: string; course_id: string; title: string }>;
}) {
  const router = useRouter();
  const [courseCode, setCourseCode] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [courseCategory, setCourseCategory] = useState<'common_core' | 'domain_core'>('domain_core');
  const [courseDesc, setCourseDesc] = useState('');
  const [assignProgrammeId, setAssignProgrammeId] = useState('');

  const [topicCourseId, setTopicCourseId] = useState(courses[0]?.id ?? '');
  const [topicTitle, setTopicTitle] = useState('');
  const [topicSummary, setTopicSummary] = useState('');
  const [topicMinutes, setTopicMinutes] = useState(40);

  const [message, setMessage] = useState<{ type: 'success' | 'destructive'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleAddCourse(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data: created, error } = await supabase
        .from('courses')
        .insert({
          code: courseCode.trim().toUpperCase(),
          title: courseTitle.trim(),
          slug: slugify(`${courseCode}-${courseTitle}`),
          category: courseCategory,
          description: courseDesc.trim() || null,
        })
        .select('id')
        .single();

      if (error) throw error;

      if (assignProgrammeId && created) {
        await supabase.from('programme_courses').insert({
          programme_id: assignProgrammeId,
          course_id: created.id,
          course_type: courseCategory,
        });
      }

      await supabase.from('audit_logs').insert({
        actor_id: actorId,
        action: 'create_course',
        entity_type: 'courses',
        entity_id: created.id,
      });

      setCourseCode('');
      setCourseTitle('');
      setCourseDesc('');
      setMessage({ type: 'success', text: 'Course added and linked successfully.' });
      router.refresh();
    } catch (err) {
      setMessage({
        type: 'destructive',
        text: err instanceof Error ? err.message : 'Failed to create course.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleAddTopic(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data: created, error } = await supabase
        .from('topics')
        .insert({
          course_id: topicCourseId,
          title: topicTitle.trim(),
          slug: slugify(topicTitle),
          summary: topicSummary.trim() || null,
          estimated_minutes: topicMinutes,
        })
        .select('id')
        .single();

      if (error) throw error;

      await supabase.from('audit_logs').insert({
        actor_id: actorId,
        action: 'create_topic',
        entity_type: 'topics',
        entity_id: created.id,
      });

      setTopicTitle('');
      setTopicSummary('');
      setMessage({ type: 'success', text: 'Topic created successfully.' });
      router.refresh();
    } catch (err) {
      setMessage({
        type: 'destructive',
        text: err instanceof Error ? err.message : 'Failed to create topic.',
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
            <CardTitle className="text-base">Add Course (Common or Official Domain Core)</CardTitle>
            <CardDescription>
              Import official programme-specific domain courses from the HEC NSCT framework.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddCourse} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Course Code</Label>
                  <Input
                    required
                    placeholder="e.g., CS-DC-01"
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Category</Label>
                  <Select
                    value={courseCategory}
                    onChange={(e) =>
                      setCourseCategory(e.target.value as 'common_core' | 'domain_core')
                    }
                  >
                    <option value="domain_core">Programme Domain Core</option>
                    <option value="common_core">Common Computing Core</option>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Course Title</Label>
                <Input
                  required
                  placeholder="Official Course Title"
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                />
              </div>
              <div>
                <Label>Assign to Programme (Optional)</Label>
                <Select
                  value={assignProgrammeId}
                  onChange={(e) => setAssignProgrammeId(e.target.value)}
                >
                  <option value="">None (link later)</option>
                  {programmes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} &mdash; {p.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Description</Label>
                <Textarea
                  rows={2}
                  value={courseDesc}
                  onChange={(e) => setCourseDesc(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={saving}>
                <Plus className="h-4 w-4" />
                Create Course
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add Syllabus Topic</CardTitle>
            <CardDescription>
              Attach structured topics to any Common Core or Domain course.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddTopic} className="space-y-3">
              <div>
                <Label>Course</Label>
                <Select
                  required
                  value={topicCourseId}
                  onChange={(e) => setTopicCourseId(e.target.value)}
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} &mdash; {c.title}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Topic Title</Label>
                <Input
                  required
                  placeholder="e.g., Relational Algebra & Indexing"
                  value={topicTitle}
                  onChange={(e) => setTopicTitle(e.target.value)}
                />
              </div>
              <div>
                <Label>Estimated Study Minutes</Label>
                <Input
                  type="number"
                  min={5}
                  max={300}
                  value={topicMinutes}
                  onChange={(e) => setTopicMinutes(Number(e.target.value) || 40)}
                />
              </div>
              <div>
                <Label>Topic Summary</Label>
                <Textarea
                  rows={2}
                  value={topicSummary}
                  onChange={(e) => setTopicSummary(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={saving}>
                <Plus className="h-4 w-4" />
                Add Topic
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Courses Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Active Courses ({courses.length}) &amp; Topics ({topics.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => {
            const count = topics.filter((t) => t.course_id === c.id).length;
            return (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-lg border border-slate-200/80 p-3 text-sm"
              >
                <div className="min-w-0 pr-2">
                  <p className="font-mono text-xs text-[#2563EB]">{c.code}</p>
                  <p className="truncate font-medium text-slate-900">{c.title}</p>
                </div>
                <Badge variant={c.category === 'common_core' ? 'default' : 'accent'}>
                  {count} topic{count === 1 ? '' : 's'}
                </Badge>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
