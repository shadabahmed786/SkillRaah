'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Search,
  Shuffle,
  XCircle,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { BookmarkToggleButton } from '@/components/bookmarks/bookmark-toggle-button';

interface BankQuestion {
  id: string;
  statement: string;
  difficulty: string;
  cognitive_level: string;
  graduate_attribute: string | null;
  competency: string | null;
  source_reference: string | null;
  is_demo_content: boolean;
  is_bookmarked: boolean;
  last_attempt_correct: boolean | null;
  courses: { id: string; code: string; title: string; category: string } | null;
  topics: { id: string; title: string } | null;
  question_options: Array<{
    id: string;
    option_label: string;
    option_text: string;
    display_order: number;
  }>;
}

interface CheckedResult {
  selectedOptionId: string;
  isCorrect: boolean;
  correctOptionId: string;
  explanation: string;
}

export function PaginatedQuestionBank({
  programmes,
  courses,
  topics,
  defaultProgrammeId = '',
}: {
  programmes: Array<{ id: string; code: string; name: string }>;
  courses: Array<{ id: string; code: string; title: string; category: string }>;
  topics: Array<{ id: string; course_id: string; title: string }>;
  defaultProgrammeId?: string;
}) {
  const router = useRouter();
  const [programmeId, setProgrammeId] = useState(defaultProgrammeId);
  const [courseId, setCourseId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [cognitiveLevel, setCognitiveLevel] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<BankQuestion[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedMap, setSelectedMap] = useState<Record<string, string>>({});
  const [checkedMap, setCheckedMap] = useState<Record<string, CheckedResult>>({});
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [startingPractice, setStartingPractice] = useState(false);

  const filteredTopics = useMemo(
    () => (courseId ? topics.filter((t) => t.course_id === courseId) : topics),
    [courseId, topics]
  );

  const fetchQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (programmeId) qs.set('programmeId', programmeId);
      if (courseId) qs.set('courseId', courseId);
      if (topicId) qs.set('topicId', topicId);
      if (difficulty) qs.set('difficulty', difficulty);
      if (cognitiveLevel) qs.set('cognitiveLevel', cognitiveLevel);
      if (search.trim()) qs.set('search', search.trim());
      qs.set('page', String(page));
      qs.set('pageSize', '10');

      const res = await fetch(`/api/question-bank?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.items ?? []);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
      }
    } finally {
      setLoading(false);
    }
  }, [programmeId, courseId, topicId, difficulty, cognitiveLevel, search, page]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchQuestions();
    }, 200);
    return () => clearTimeout(t);
  }, [fetchQuestions]);

  async function handleCheckAnswer(questionId: string) {
    const selectedOptionId = selectedMap[questionId];
    if (!selectedOptionId) return;
    setCheckingId(questionId);
    try {
      const res = await fetch('/api/question-bank/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId, selectedOptionId }),
      });
      if (res.ok) {
        const data = await res.json();
        setCheckedMap((prev) => ({
          ...prev,
          [questionId]: {
            selectedOptionId,
            isCorrect: data.isCorrect,
            correctOptionId: data.correctOptionId,
            explanation: data.explanation,
          },
        }));
      }
    } finally {
      setCheckingId(null);
    }
  }

  async function handleQuickPractice(mode: 'random' | 'standard') {
    setStartingPractice(true);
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
          questionCount: 10,
        }),
      });
      const data = await res.json();
      if (res.ok && data.attemptId) {
        router.push(`/dashboard/practice/${data.attemptId}`);
      }
    } finally {
      setStartingPractice(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Quick Practice Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Showing <strong>{items.length}</strong> of <strong>{total}</strong>{' '}
          published MCQs &bull; Correct answers are verified on the server only after submission.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={startingPractice}
            onClick={() => handleQuickPractice('random')}
          >
            <Shuffle className="h-3.5 w-3.5" />
            Random Practice
          </Button>
          <Button
            size="sm"
            disabled={startingPractice}
            onClick={() => handleQuickPractice('standard')}
          >
            Practice Filtered Questions
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search question statement..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9"
            />
          </div>

          <Select
            value={programmeId}
            onChange={(e) => {
              setProgrammeId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Programmes</option>
            {programmes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} &mdash; {p.name}
              </option>
            ))}
          </Select>

          <Select
            value={courseId}
            onChange={(e) => {
              setCourseId(e.target.value);
              setTopicId('');
              setPage(1);
            }}
          >
            <option value="">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} &mdash; {c.title}
              </option>
            ))}
          </Select>

          <Select
            value={topicId}
            onChange={(e) => {
              setTopicId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Topics</option>
            {filteredTopics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </Select>

          <div className="grid grid-cols-2 gap-2">
            <Select
              value={difficulty}
              onChange={(e) => {
                setDifficulty(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Diff</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </Select>
            <Select
              value={cognitiveLevel}
              onChange={(e) => {
                setCognitiveLevel(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Level</option>
              <option value="Understand">Understand</option>
              <option value="Apply">Apply</option>
              <option value="Analyze">Analyze</option>
              <option value="Evaluate">Evaluate</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Loading Skeleton */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <Card key={n}>
              <CardContent className="animate-pulse space-y-3 p-5">
                <div className="h-4 w-1/4 rounded bg-slate-200" />
                <div className="h-5 w-4/5 rounded bg-slate-200" />
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="h-11 rounded-lg bg-slate-100" />
                  <div className="h-11 rounded-lg bg-slate-100" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-slate-500">
            No published questions match your filters.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((q, idx) => {
            const picked = selectedMap[q.id];
            const checked = checkedMap[q.id];

            return (
              <Card key={q.id}>
                <CardContent className="space-y-4 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="default" className="font-mono text-xs">
                        {q.courses?.code ?? 'CORE'}
                      </Badge>
                      {q.topics && (
                        <Badge variant="outline" className="text-xs">
                          {q.topics.title}
                        </Badge>
                      )}
                      <Badge
                        variant={
                          q.difficulty === 'Hard'
                            ? 'destructive'
                            : q.difficulty === 'Medium'
                            ? 'warning'
                            : 'success'
                        }
                      >
                        {q.difficulty}
                      </Badge>
                      <Badge variant="secondary">{q.cognitive_level}</Badge>
                      {q.is_demo_content && <Badge variant="warning">Sample</Badge>}
                      {q.last_attempt_correct !== null && (
                        <Badge variant={q.last_attempt_correct ? 'success' : 'destructive'}>
                          {q.last_attempt_correct ? 'Previously Correct' : 'Previously Missed'}
                        </Badge>
                      )}
                    </div>

                    <BookmarkToggleButton
                      entityType="question"
                      entityId={q.id}
                      initialBookmarked={q.is_bookmarked}
                      compact
                    />
                  </div>

                  <p className="text-base font-medium leading-relaxed text-slate-900">
                    <span className="mr-2 font-mono text-sm text-slate-400">
                      #{(page - 1) * 10 + idx + 1}
                    </span>
                    {q.statement}
                  </p>

                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.question_options.map((opt) => {
                      const isPicked = picked === opt.id;
                      let cls =
                        'border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/30';

                      if (checked) {
                        if (opt.id === checked.correctOptionId) {
                          cls = 'border-green-500 bg-green-50 text-green-900';
                        } else if (isPicked && !checked.isCorrect) {
                          cls = 'border-red-400 bg-red-50 text-red-900';
                        }
                      } else if (isPicked) {
                        cls = 'border-[#2563EB] bg-blue-50 ring-1 ring-blue-500/30';
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={Boolean(checked)}
                          onClick={() =>
                            setSelectedMap((prev) => ({ ...prev, [q.id]: opt.id }))
                          }
                          className={`flex items-start gap-2.5 rounded-lg border p-3 text-left text-sm transition-colors ${cls}`}
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-current/20 font-mono text-xs font-bold">
                            {opt.option_label}
                          </span>
                          <span className="flex-1">{opt.option_text}</span>
                          {checked && opt.id === checked.correctOptionId && (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                          )}
                          {checked && isPicked && !checked.isCorrect && (
                            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {!checked ? (
                    <div className="flex items-center justify-between pt-1">
                      <Button
                        size="sm"
                        disabled={!picked || checkingId === q.id}
                        onClick={() => handleCheckAnswer(q.id)}
                      >
                        {checkingId === q.id ? 'Checking...' : 'Check Answer'}
                      </Button>
                      {q.source_reference && (
                        <span className="text-xs text-slate-400">
                          Ref: {q.source_reference}
                        </span>
                      )}
                    </div>
                  ) : (
                    <div
                      className={`rounded-lg border p-3.5 text-sm ${
                        checked.isCorrect
                          ? 'border-green-200 bg-green-50/50 text-green-950'
                          : 'border-amber-200 bg-amber-50/60 text-slate-800'
                      }`}
                    >
                      <p className="text-xs font-semibold uppercase tracking-wide">
                        {checked.isCorrect ? 'Correct Answer' : 'Incorrect — Verified Explanation'}
                      </p>
                      <p className="mt-1 leading-relaxed">{checked.explanation}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Button>
          <span className="text-xs font-medium text-slate-600">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
