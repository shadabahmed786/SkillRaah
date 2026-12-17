'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BookmarkToggleButton } from '@/components/bookmarks/bookmark-toggle-button';
import { calculatePercentage, formatDuration } from '@/lib/utils';

interface PracticeItem {
  id: string;
  question_id: string;
  selected_option_id: string | null;
  is_correct: boolean | null;
  is_checked: boolean;
  display_order: number;
  is_bookmarked: boolean;
  correct_option_id: string | null;
  explanation: string | null;
  question: {
    id: string;
    statement: string;
    difficulty: string;
    cognitive_level: string;
    source_reference: string | null;
    is_demo_content: boolean;
    course: { id: string; code: string; title: string } | null;
    topic: { id: string; title: string } | null;
    options: Array<{
      id: string;
      option_label: string;
      option_text: string;
      display_order: number;
    }>;
  };
}

interface PracticeAttemptMeta {
  id: string;
  title: string;
  status: string;
  total_questions: number;
  correct_answers: number;
  incorrect_answers: number;
  accuracy_percentage: number;
  duration_seconds: number;
}

export function InteractivePracticeRunner({ attemptId }: { attemptId: string }) {
  const [attempt, setAttempt] = useState<PracticeAttemptMeta | null>(null);
  const [items, setItems] = useState<PracticeItem[]>([]);
  const [index, setIndex] = useState(0);
  const [pendingOptionId, setPendingOptionId] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/practice/${attemptId}`);
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Could not load practice session.');
          setLoading(false);
          return;
        }
        setAttempt(data.attempt);
        setItems(data.responses ?? []);
        setElapsed(data.attempt.duration_seconds || 0);
        setLoading(false);
      } catch {
        setError('Network error while loading practice session.');
        setLoading(false);
      }
    }
    load();
  }, [attemptId]);

  useEffect(() => {
    if (loading || !attempt || attempt.status === 'completed') return;
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [loading, attempt]);

  const current = items[index];

  async function handleCheck() {
    if (!current || !pendingOptionId) return;
    setChecking(true);
    setError(null);
    try {
      const res = await fetch(`/api/practice/${attemptId}/check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: current.question_id,
          selectedOptionId: pendingOptionId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Answer check failed.');
        return;
      }

      setItems((prev) =>
        prev.map((it, idx) =>
          idx === index
            ? {
                ...it,
                selected_option_id: pendingOptionId,
                is_checked: true,
                is_correct: data.isCorrect,
                correct_option_id: data.correctOptionId,
                explanation: data.explanation,
              }
            : it
        )
      );
      setPendingOptionId(null);
    } finally {
      setChecking(false);
    }
  }

  async function handleFinish() {
    setCompleting(true);
    try {
      const res = await fetch(`/api/practice/${attemptId}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ durationSeconds: elapsed }),
      });
      if (res.ok) {
        const refreshed = await fetch(`/api/practice/${attemptId}`).then((r) =>
          r.json()
        );
        setAttempt(refreshed.attempt);
        setItems(refreshed.responses ?? []);
      }
    } finally {
      setCompleting(false);
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="p-10 text-center text-sm text-slate-500">
          Loading practice session...
        </CardContent>
      </Card>
    );
  }

  if (error && !attempt) {
    return <Alert variant="destructive">{error}</Alert>;
  }

  // Completed Results View
  if (attempt?.status === 'completed') {
    const topicStats = new Map<string, { title: string; correct: number; total: number }>();
    for (const it of items) {
      const title = it.question.topic?.title ?? it.question.course?.title ?? 'General';
      const prev = topicStats.get(title) ?? { title, correct: 0, total: 0 };
      prev.total += 1;
      if (it.is_correct) prev.correct += 1;
      topicStats.set(title, prev);
    }
    const missed = items.filter((it) => it.is_checked && !it.is_correct);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#0F172A]">{attempt.title} — Results</h1>
            <p className="text-sm text-slate-600">
              Completed in {formatDuration(attempt.duration_seconds)}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href="/dashboard/revision">
                <RotateCcw className="h-4 w-4" />
                Open Revision Queue
              </Link>
            </Button>
            <Button asChild>
              <Link href="/dashboard/practice">New Practice Session</Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium uppercase text-slate-500">Accuracy</p>
              <p className="mt-2 text-3xl font-bold text-[#2563EB]">
                {Math.round(Number(attempt.accuracy_percentage))}%
              </p>
              <Progress value={Number(attempt.accuracy_percentage)} className="mt-2" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium uppercase text-slate-500">Correct</p>
              <p className="mt-2 text-3xl font-bold text-[#16A34A]">
                {attempt.correct_answers}
              </p>
              <p className="text-xs text-slate-500">of {attempt.total_questions} questions</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium uppercase text-slate-500">Incorrect</p>
              <p className="mt-2 text-3xl font-bold text-red-600">
                {attempt.incorrect_answers}
              </p>
              <p className="text-xs text-slate-500">Added to revision queue</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium uppercase text-slate-500">Time Taken</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {formatDuration(attempt.duration_seconds)}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Topic-wise performance */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Topic-Wise Performance</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {Array.from(topicStats.values()).map((t) => {
              const pct = calculatePercentage(t.correct, t.total);
              return (
                <div key={t.title} className="rounded-lg border border-slate-200 p-3.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-900">{t.title}</span>
                    <span className="font-bold text-[#2563EB]">
                      {t.correct}/{t.total} ({Math.round(pct)}%)
                    </span>
                  </div>
                  <Progress value={pct} className="mt-2" />
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Questions Requiring Revision */}
        {missed.length > 0 && (
          <Card className="border-amber-200 bg-amber-50/30">
            <CardHeader>
              <CardTitle className="text-base text-amber-900">
                Questions Requiring Revision ({missed.length})
              </CardTitle>
              <CardDescription className="text-amber-800">
                These questions have also been added to your dedicated Revision Queue.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {missed.map((m) => (
                <div
                  key={m.id}
                  className="rounded-lg border border-amber-200 bg-white p-4 text-sm"
                >
                  <p className="font-medium text-slate-900">{m.question.statement}</p>
                  {m.explanation && (
                    <p className="mt-2 text-xs text-slate-600">
                      <strong className="text-[#2563EB]">Explanation:</strong>{' '}
                      {m.explanation}
                    </p>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  // Active 1-by-1 Practice Interface
  const checkedCount = items.filter((i) => i.is_checked).length;
  const progressPct = calculatePercentage(checkedCount, items.length);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h1 className="text-base font-bold text-[#0F172A]">{attempt?.title}</h1>
          <p className="text-xs text-slate-500">
            Question {index + 1} of {items.length} &bull; Checked {checkedCount}/{items.length}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-xs font-semibold text-slate-700">
            <Clock className="h-3.5 w-3.5" />
            {formatDuration(elapsed)}
          </span>
          <Button variant="success" size="sm" onClick={handleFinish} disabled={completing}>
            <Flag className="h-3.5 w-3.5" />
            {completing ? 'Finishing...' : 'Finish & View Results'}
          </Button>
        </div>
      </div>

      <Progress value={progressPct} />
      {error && <Alert variant="destructive">{error}</Alert>}

      {current && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default">
                  Question {index + 1} / {items.length}
                </Badge>
                {current.question.course && (
                  <Badge variant="secondary" className="font-mono">
                    {current.question.course.code}
                  </Badge>
                )}
                <Badge variant="outline">{current.question.difficulty}</Badge>
                <Badge variant="secondary">{current.question.cognitive_level}</Badge>
              </div>
              <BookmarkToggleButton
                entityType="question"
                entityId={current.question_id}
                initialBookmarked={current.is_bookmarked}
                compact
              />
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            <p className="text-base font-medium leading-relaxed text-slate-900">
              {current.question.statement}
            </p>

            <div className="space-y-2.5">
              {current.question.options.map((opt) => {
                const isSelected = current.is_checked
                  ? current.selected_option_id === opt.id
                  : pendingOptionId === opt.id;

                let cls =
                  'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50';
                if (current.is_checked) {
                  if (opt.id === current.correct_option_id) {
                    cls = 'border-green-500 bg-green-50 text-green-900';
                  } else if (isSelected && !current.is_correct) {
                    cls = 'border-red-400 bg-red-50 text-red-900';
                  }
                } else if (isSelected) {
                  cls = 'border-[#2563EB] bg-blue-50 ring-2 ring-blue-500/20';
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={current.is_checked}
                    onClick={() => setPendingOptionId(opt.id)}
                    className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left text-sm transition-all ${cls}`}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-current/20 font-mono text-xs font-bold">
                      {opt.option_label}
                    </span>
                    <span className="flex-1">{opt.option_text}</span>
                    {current.is_checked && opt.id === current.correct_option_id && (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                    )}
                    {current.is_checked && isSelected && !current.is_correct && (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                    )}
                  </button>
                );
              })}
            </div>

            {!current.is_checked ? (
              <Button
                disabled={!pendingOptionId || checking}
                onClick={handleCheck}
              >
                {checking ? 'Verifying on Server...' : 'Submit / Check Answer'}
              </Button>
            ) : (
              <div
                className={`rounded-xl border p-4 text-sm ${
                  current.is_correct
                    ? 'border-green-200 bg-green-50/70 text-green-950'
                    : 'border-red-200 bg-red-50/60 text-slate-900'
                }`}
              >
                <p className="text-xs font-bold uppercase tracking-wide">
                  {current.is_correct ? 'Correct!' : 'Incorrect'}
                </p>
                <p className="mt-1.5 leading-relaxed">{current.explanation}</p>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <Button
                variant="outline"
                disabled={index === 0}
                onClick={() => {
                  setPendingOptionId(null);
                  setIndex((i) => Math.max(0, i - 1));
                }}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>

              {index < items.length - 1 ? (
                <Button
                  onClick={() => {
                    setPendingOptionId(null);
                    setIndex((i) => Math.min(items.length - 1, i + 1));
                  }}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button variant="success" onClick={handleFinish} disabled={completing}>
                  Finish &amp; View Results
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
