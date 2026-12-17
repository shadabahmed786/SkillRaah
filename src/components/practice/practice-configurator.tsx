'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ClipboardCheck, Play, Timer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface PracticeConfiguratorProps {
  programmes: Array<{ id: string; code: string; name: string }>;
  courses: Array<{ id: string; code: string; title: string }>;
  topics: Array<{ id: string; course_id: string; title: string }>;
  defaultProgrammeId?: string;
  defaultCourseId?: string;
  defaultTopicId?: string;
}

export function PracticeConfigurator({
  programmes,
  courses,
  topics,
  defaultProgrammeId = '',
  defaultCourseId = '',
  defaultTopicId = '',
}: PracticeConfiguratorProps) {
  const router = useRouter();
  const [programmeId, setProgrammeId] = useState(defaultProgrammeId);
  const [courseId, setCourseId] = useState(defaultCourseId);
  const [topicId, setTopicId] = useState(defaultTopicId);
  const [difficulty, setDifficulty] = useState('');
  const [questionCount, setQuestionCount] = useState(10);
  const [timerMinutes, setTimerMinutes] = useState(15);
  const [enableTimer, setEnableTimer] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredTopics = useMemo(
    () => (courseId ? topics.filter((t) => t.course_id === courseId) : topics),
    [courseId, topics]
  );

  async function handleStart(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/exams/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'practice_test',
          courseId,
          topicId,
          difficulty,
          questionCount,
          timerMinutes: enableTimer ? timerMinutes : 0,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not start practice test.');
        setLoading(false);
        return;
      }

      router.push(`/mock-exams/take/${data.attemptId}`);
    } catch {
      setError('Network error while starting practice test.');
      setLoading(false);
    }
  }

  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ClipboardCheck className="h-5 w-5 text-[#2563EB]" />
          Configure Custom Practice Test
        </CardTitle>
        <CardDescription>
          Filter by programme, course, topic, and difficulty. Receive instant
          results, explanations, and topic-wise accuracy breakdown upon submission.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleStart} className="space-y-5">
          {error && <Alert variant="destructive">{error}</Alert>}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="programme">Degree Programme</Label>
              <Select
                id="programme"
                value={programmeId}
                onChange={(e) => setProgrammeId(e.target.value)}
              >
                <option value="">All Programmes (Common Core)</option>
                {programmes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="course">Course</Label>
              <Select
                id="course"
                value={courseId}
                onChange={(e) => {
                  setCourseId(e.target.value);
                  setTopicId('');
                }}
              >
                <option value="">All Courses (Mixed Common Core)</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} &mdash; {c.title}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="topic">Topic</Label>
              <Select
                id="topic"
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
              >
                <option value="">All Topics</option>
                {filteredTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="difficulty">Difficulty</Label>
              <Select
                id="difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
              >
                <option value="">Any Difficulty</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="count">Number of Questions</Label>
              <Input
                id="count"
                type="number"
                min={1}
                max={100}
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value) || 10)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Timer className="h-3.5 w-3.5 text-[#2563EB]" />
                  Optional Timer (minutes)
                </span>
                <input
                  type="checkbox"
                  checked={enableTimer}
                  onChange={(e) => setEnableTimer(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
                />
              </Label>
              <Input
                type="number"
                min={1}
                max={180}
                disabled={!enableTimer}
                value={timerMinutes}
                onChange={(e) => setTimerMinutes(Number(e.target.value) || 15)}
              />
            </div>
          </div>

          <Button type="submit" size="lg" disabled={loading}>
            <Play className="h-4 w-4" />
            {loading ? 'Preparing Practice Test...' : 'Start Practice Test'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
