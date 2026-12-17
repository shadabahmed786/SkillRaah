'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Play, RotateCcw } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';
import { formatDate } from '@/lib/utils';

export interface RevisionItem {
  questionId: string;
  statement: string;
  explanation: string;
  difficulty: string;
  courseId: string;
  courseCode: string;
  topicId: string | null;
  topicTitle: string | null;
  mistakeCount: number;
  lastAttemptedAt: string;
  isRevised: boolean;
}

export function RevisionManager({
  userId,
  items,
  courses,
  topics,
}: {
  userId: string;
  items: RevisionItem[];
  courses: Array<{ id: string; code: string; title: string }>;
  topics: Array<{ id: string; course_id: string; title: string }>;
}) {
  const router = useRouter();
  const [courseId, setCourseId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [dateWindow, setDateWindow] = useState('all');
  const [showRevised, setShowRevised] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revisedSet, setRevisedSet] = useState<Set<string>>(
    () => new Set(items.filter((i) => i.isRevised).map((i) => i.questionId))
  );

  const filteredTopics = useMemo(
    () => (courseId ? topics.filter((t) => t.course_id === courseId) : topics),
    [courseId, topics]
  );

  const filtered = useMemo(() => {
    const now = Date.now();
    return items.filter((item) => {
      const isRev = revisedSet.has(item.questionId);
      if (!showRevised && isRev) return false;
      if (courseId && item.courseId !== courseId) return false;
      if (topicId && item.topicId !== topicId) return false;
      if (difficulty && item.difficulty !== difficulty) return false;
      if (dateWindow !== 'all') {
        const days = dateWindow === '7d' ? 7 : 30;
        const diffDays = (now - new Date(item.lastAttemptedAt).getTime()) / 86_400_000;
        if (diffDays > days) return false;
      }
      return true;
    });
  }, [items, revisedSet, showRevised, courseId, topicId, difficulty, dateWindow]);

  async function markRevised(questionId: string, nextVal: boolean) {
    const supabase = createClient();
    await supabase
      .from('practice_responses')
      .update({
        is_revised: nextVal,
        revised_at: nextVal ? new Date().toISOString() : null,
      })
      .eq('user_id', userId)
      .eq('question_id', questionId)
      .eq('is_correct', false);

    setRevisedSet((prev) => {
      const copy = new Set(prev);
      if (nextVal) copy.add(questionId);
      else copy.delete(questionId);
      return copy;
    });
    router.refresh();
  }

  async function practiceIncorrect() {
    setStarting(true);
    setError(null);
    try {
      const res = await fetch('/api/practice/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'revision_incorrect',
          courseId,
          topicId,
          difficulty,
          questionCount: 20,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not start incorrect revision drill.');
        setStarting(false);
        return;
      }
      router.push(`/dashboard/practice/${data.attemptId}`);
    } catch {
      setError('Network error.');
      setStarting(false);
    }
  }

  return (
    <div className="space-y-5">
      {error && <Alert variant="destructive">{error}</Alert>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <span>
            <strong>{filtered.length}</strong> question{filtered.length === 1 ? '' : 's'} shown
          </span>
          <label className="flex items-center gap-1.5 text-xs">
            <input
              type="checkbox"
              checked={showRevised}
              onChange={(e) => setShowRevised(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300"
            />
            Show marked as revised
          </label>
        </div>

        <Button
          onClick={practiceIncorrect}
          disabled={starting || filtered.length === 0}
        >
          <Play className="h-4 w-4" />
          {starting ? 'Preparing Drill...' : 'Practice Only Incorrect Questions'}
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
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

          <Select value={topicId} onChange={(e) => setTopicId(e.target.value)}>
            <option value="">All Topics</option>
            {filteredTopics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </Select>

          <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            <option value="">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </Select>

          <Select value={dateWindow} onChange={(e) => setDateWindow(e.target.value)}>
            <option value="all">Any Date Attempted</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </Select>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-slate-500">
            Great work! No unrevised incorrect questions match your filters.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const isRev = revisedSet.has(item.questionId);
            return (
              <Card key={item.questionId}>
                <CardContent className="space-y-3 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="default" className="font-mono text-xs">
                        {item.courseCode}
                      </Badge>
                      {item.topicTitle && (
                        <Badge variant="outline" className="text-xs">
                          {item.topicTitle}
                        </Badge>
                      )}
                      <Badge variant="destructive">
                        Missed {item.mistakeCount}x
                      </Badge>
                      <Badge variant="secondary">{item.difficulty}</Badge>
                      <span className="text-xs text-slate-400">
                        Last missed {formatDate(item.lastAttemptedAt)}
                      </span>
                    </div>

                    <Button
                      size="sm"
                      variant={isRev ? 'outline' : 'success'}
                      onClick={() => markRevised(item.questionId, !isRev)}
                    >
                      {isRev ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" />
                          Reopen
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark Revised
                        </>
                      )}
                    </Button>
                  </div>

                  <p className="text-sm font-medium text-slate-900">
                    {item.statement}
                  </p>
                  <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-3 text-xs text-slate-700">
                    <strong className="text-[#2563EB]">Verified Explanation:</strong>{' '}
                    {item.explanation}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
