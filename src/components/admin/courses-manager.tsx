'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Link2, Plus } from 'lucide-react';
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

export function CoursesManager({
  actorId,
  programmes,
  courses,
}: {
  actorId: string;
  programmes: Array<{ id: string; code: string; name: string }>;
  courses: Array<{
    id: string;
    code: string;
    title: string;
    category: string;
    weight_percentage: number;
    is_active: boolean;
  }>;
}) {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<'common_core' | 'domain_core'>('domain_core');
  const [weight, setWeight] = useState(10);
  const [description, setDescription] = useState('');
  const [linkCourseId, setLinkCourseId] = useState(courses[0]?.id ?? '');
  const [linkProgrammeId, setLinkProgrammeId] = useState(programmes[0]?.id ?? '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'destructive'; text: string } | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('courses')
        .insert({
          code: code.trim().toUpperCase(),
          title: title.trim(),
          slug: slugify(`${code}-${title}`),
          category,
          weight_percentage: weight,
          description: description.trim() || null,
        })
        .select('id')
        .single();
      if (error) throw error;

      await supabase.from('audit_logs').insert({
        actor_id: actorId,
        action: 'create_course',
        entity_type: 'courses',
        entity_id: data.id,
      });

      setCode('');
      setTitle('');
      setDescription('');
      setMessage({ type: 'success', text: 'Course created.' });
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

  async function handleLink(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const target = courses.find((c) => c.id === linkCourseId);
      const { error } = await supabase.from('programme_courses').upsert(
        {
          programme_id: linkProgrammeId,
          course_id: linkCourseId,
          course_type: target?.category === 'common_core' ? 'common_core' : 'domain_core',
          weight_percentage: target?.weight_percentage ?? 10,
        },
        { onConflict: 'programme_id,course_id' }
      );
      if (error) throw error;
      setMessage({ type: 'success', text: 'Course linked to programme.' });
      router.refresh();
    } catch (err) {
      setMessage({
        type: 'destructive',
        text: err instanceof Error ? err.message : 'Failed to link course.',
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
            <CardTitle className="text-base">Add Course</CardTitle>
            <CardDescription>
              Common Core courses are shared across all programmes; Domain Core courses are linked per programme.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <Label>Code</Label>
                  <Input
                    required
                    placeholder="e.g., SE-DC-01"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Category</Label>
                  <Select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as 'common_core' | 'domain_core')
                    }
                  >
                    <option value="domain_core">Domain Core</option>
                    <option value="common_core">Common Core</option>
                  </Select>
                </div>
                <div>
                  <Label>Weight %</Label>
                  <Input
                    type="number"
                    min={1}
                    max={100}
                    value={weight}
                    onChange={(e) => setWeight(Number(e.target.value) || 10)}
                  />
                </div>
              </div>
              <div>
                <Label>Title</Label>
                <Input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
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
                Add Course
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Assign Course to Programme</CardTitle>
            <CardDescription>
              Associate official domain courses with their respective degree programmes without duplicating courses.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLink} className="space-y-3">
              <div>
                <Label>Programme</Label>
                <Select
                  value={linkProgrammeId}
                  onChange={(e) => setLinkProgrammeId(e.target.value)}
                >
                  {programmes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} &mdash; {p.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Course</Label>
                <Select
                  value={linkCourseId}
                  onChange={(e) => setLinkCourseId(e.target.value)}
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} &mdash; {c.title} ({c.category})
                    </option>
                  ))}
                </Select>
              </div>
              <Button type="submit" variant="outline" disabled={saving}>
                <Link2 className="h-4 w-4" />
                Link Course to Programme
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">All Courses ({courses.length})</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Weight</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {courses.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-mono text-xs text-[#2563EB]">{c.code}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{c.title}</td>
                  <td className="px-4 py-3">
                    <Badge variant={c.category === 'common_core' ? 'default' : 'accent'}>
                      {c.category === 'common_core' ? 'Common Core' : 'Domain Core'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{c.weight_percentage}%</td>
                  <td className="px-4 py-3">
                    <Badge variant={c.is_active ? 'success' : 'secondary'}>
                      {c.is_active ? 'Active' : 'Inactive'}
                    </Badge>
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
