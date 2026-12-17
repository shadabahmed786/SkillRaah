'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Play, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function InteractivePracticeConfigurator({
  programmes,
  courses,
  topics,
  defaultProgrammeId = '',
  defaultCourseId = '',
  defaultTopicId = '',
}: {
  programmes: Array<{ id: string; code: string; name: string }>;
  courses: Array<{ id: string; code: string; title: string }>;
  topics: Array<{ id: string; course_id: string; title: string }>;
  defaultProgrammeId?: string;
  defaultCourseId?: string;
  defaultTopicId?: string;
}) {
  const router = useRouter();
  const [programmeId, setProgrammeId] = useState(defaultProgrammeId);
  const [courseId, setCourseId] = useState(defaultCourseId);
  const [topicId, setTopicId] = useState(defaultTopicId);
  const [difficulty, setDifficulty] = useState('');
  const [questionCount, setQuestionCount] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredTopics = useMemo(
    () => (courseId ? topics.filter((t) => t.course_id === courseId) : topics),
    [courseId, topics]
  );

  async function start(mode: 'standard' | 'random') {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/practice/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          programmeId,
          courseId,
          topicId,
          difficulty,
          questionCount,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not start practice session.');
        setLoading(false);
        return;
      }
      router.push(`/dashboard/practice/${data.attemptId}`);
    } catch {
      setError('Network error while starting practice session.');
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Start Interactive Practice Mode</CardTitle>
        <CardDescription>
          Practice one question at a time with server-verified answer checking,
          immediate explanations after submission, and topic-wise performance feedback.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <Alert variant="destructive">{error}</Alert>}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <Label>1. Programme</Label>
            <Select
              value={programmeId}
              onChange={(e) => setProgrammeId(e.target.value)}
            >
              <option value="">All Programmes</option>
              {programmes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} &mdash; {p.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>2. Course</Label>
            <Select
              value={courseId}
              onChange={(e) => {
                setCourseId(e.target.value);
                setTopicId('');
              }}
            >
              <option value="">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} &mdash; {c.title}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>3. Topic</Label>
            <Select value={topicId} onChange={(e) => setTopicId(e.target.value)}>
              <option value="">All Topics</option>
              {filteredTopics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>4. Difficulty</Label>
            <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
              <option value="">Any Difficulty</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>5. Number of Questions</Label>
            <Input
              type="number"
              min={1}
              max={100}
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value) || 10)}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Button disabled={loading} onClick={() => start('standard')}>
            <Play className="h-4 w-4" />
            {loading ? 'Starting...' : 'Start Practice Session'}
          </Button>
          <Button
            variant="outline"
            disabled={loading}
            onClick={() => start('random')}
          >
            <Shuffle className="h-4 w-4" />
            Random Drill
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
