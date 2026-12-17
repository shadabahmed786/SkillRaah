'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eraser,
  FilePenLine,
  Flag,
  Maximize2,
  Minimize2,
  Save,
  Send,
  WifiOff,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Alert } from '@/components/ui/alert';
import { calculatePercentage, countWords, formatDuration } from '@/lib/utils';

interface ExamResponseItem {
  id: string;
  question_id: string;
  selected_option_id: string | null;
  marked_for_review: boolean;
  display_order: number;
  questions: {
    id: string;
    statement: string;
    difficulty: string;
    cognitive_level: string;
    is_demo_content: boolean;
    courses: { code: string; title: string; category?: string } | null;
    topics: { title: string } | null;
    question_options: Array<{
      id: string;
      option_label: string;
      option_text: string;
      display_order: number;
    }>;
  };
}

interface PromptDraft {
  id: string;
  response_text: string;
  word_count: number;
  scenarios: {
    id: string;
    title: string;
    context_description: string;
    requirements_markdown: string;
    suggested_min_words: number;
    suggested_max_words: number;
  };
}

interface ExamAttemptMeta {
  id: string;
  title: string;
  attempt_mode: string;
  status: string;
  duration_seconds: number;
  time_limit_seconds: number | null;
  expires_at: string | null;
}

export function ExamRunner({
  attemptId,
  resultsBasePath = '/dashboard/exams/results',
}: {
  attemptId: string;
  resultsBasePath?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [networkWarning, setNetworkWarning] = useState(false);
  const [attempt, setAttempt] = useState<ExamAttemptMeta | null>(null);
  const [items, setItems] = useState<ExamResponseItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeSection, setActiveSection] = useState<'part_a' | 'part_b'>('part_a');
  const [promptDraft, setPromptDraft] = useState<PromptDraft | null>(null);
  const [promptText, setPromptText] = useState('');
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const itemsRef = useRef(items);
  itemsRef.current = items;
  const elapsedRef = useRef(elapsedSeconds);
  elapsedRef.current = elapsedSeconds;
  const promptTextRef = useRef(promptText);
  promptTextRef.current = promptText;
  const promptDraftRef = useRef(promptDraft);
  promptDraftRef.current = promptDraft;
  const submittingRef = useRef(false);

  const performAutosave = useCallback(async () => {
    if (!attempt || attempt.status !== 'in_progress' || submittingRef.current) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/exams/${attemptId}/autosave`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          durationSeconds: elapsedRef.current,
          responses: itemsRef.current.map((i) => ({
            questionId: i.question_id,
            selectedOptionId: i.selected_option_id,
            markedForReview: i.marked_for_review,
          })),
          promptAttemptId: promptDraftRef.current?.id,
          promptResponseText: promptDraftRef.current
            ? promptTextRef.current
            : undefined,
        }),
      });
      if (res.ok) {
        setNetworkWarning(false);
        setLastSaved(
          new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        );
      }
    } catch {
      setNetworkWarning(true);
    } finally {
      setSaving(false);
    }
  }, [attempt, attemptId]);

  const handleSubmit = useCallback(async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/exams/${attemptId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          durationSeconds: elapsedRef.current,
          responses: itemsRef.current.map((i) => ({
            questionId: i.question_id,
            selectedOptionId: i.selected_option_id,
            markedForReview: i.marked_for_review,
          })),
          promptAttemptId: promptDraftRef.current?.id,
          promptResponseText: promptDraftRef.current
            ? promptTextRef.current
            : undefined,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Submission failed. Please retry.');
        submittingRef.current = false;
        setSubmitting(false);
        return;
      }
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }
      router.replace(`${resultsBasePath}/${attemptId}`);
    } catch {
      setError('Network error during submission. Your answers are preserved—please retry.');
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [attemptId, resultsBasePath, router]);

  // Initial load synchronized with server timestamps
  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/exams/${attemptId}`);
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Failed to load examination.');
          setLoading(false);
          return;
        }
        if (data.attempt.status !== 'in_progress') {
          router.replace(`${resultsBasePath}/${attemptId}`);
          return;
        }
        setAttempt(data.attempt);
        setItems(data.responses);
        setElapsedSeconds(data.serverElapsedSeconds ?? data.attempt.duration_seconds ?? 0);
        setRemainingSeconds(
          typeof data.serverRemainingSeconds === 'number'
            ? data.serverRemainingSeconds
            : null
        );
        if (data.promptAttempt) {
          setPromptDraft(data.promptAttempt);
          setPromptText(data.promptAttempt.response_text || '');
        }
        setLoading(false);

        if (data.serverExpired) {
          void handleSubmit();
        }
      } catch {
        setError('Unable to connect to examination server.');
        setLoading(false);
      }
    }
    load();
  }, [attemptId, handleSubmit, resultsBasePath, router]);

  // Server-anchored countdown timer
  useEffect(() => {
    if (loading || !attempt) return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setRemainingSeconds((prev) => {
        if (prev === null) return null;
        const next = Math.max(0, prev - 1);
        if (next === 0) {
          clearInterval(interval);
          void handleSubmit();
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [loading, attempt, handleSubmit]);

  // Periodic Autosave every 15s
  useEffect(() => {
    if (loading || !attempt) return;
    const interval = setInterval(() => {
      void performAutosave();
    }, 15_000);
    return () => clearInterval(interval);
  }, [loading, attempt, performAutosave]);

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement
        .requestFullscreen()
        .then(() => setIsFullscreen(true))
        .catch(() => {});
    } else {
      document
        .exitFullscreen()
        .then(() => setIsFullscreen(false))
        .catch(() => {});
    }
  }

  function navigateTo(nextIdx: number) {
    setCurrentIndex(nextIdx);
    void performAutosave();
  }

  function selectOption(optionId: string) {
    setItems((prev) =>
      prev.map((item, idx) =>
        idx === currentIndex ? { ...item, selected_option_id: optionId } : item
      )
    );
  }

  function clearSelectedAnswer() {
    setItems((prev) =>
      prev.map((item, idx) =>
        idx === currentIndex ? { ...item, selected_option_id: null } : item
      )
    );
  }

  function toggleMarkForReview() {
    setItems((prev) =>
      prev.map((item, idx) =>
        idx === currentIndex
          ? { ...item, marked_for_review: !item.marked_for_review }
          : item
      )
    );
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="p-10 text-center text-sm text-slate-500">
          Synchronizing examination timer and loading questions...
        </CardContent>
      </Card>
    );
  }

  if (error && !attempt) {
    return <Alert variant="destructive">{error}</Alert>;
  }

  const currentItem = items[currentIndex];
  const answeredCount = items.filter((i) => i.selected_option_id !== null).length;
  const markedCount = items.filter((i) => i.marked_for_review).length;
  const progressPct = calculatePercentage(answeredCount, items.length);
  const promptWordCount = countWords(promptText);

  return (
    <div className="space-y-4">
      {/* Sticky Exam Top Bar */}
      <div className="sticky top-0 z-30 space-y-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-bold text-[#0F172A]">{attempt?.title}</h1>
            <p className="text-xs text-slate-500">
              Answered {answeredCount}/{items.length} &bull; Flagged {markedCount}
              {lastSaved ? ` • Autosaved ${lastSaved}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {promptDraft && (
              <div className="flex rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('part_a');
                    void performAutosave();
                  }}
                  className={`rounded-md px-3 py-1 text-xs font-semibold ${
                    activeSection === 'part_a'
                      ? 'bg-white text-[#2563EB] shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  Part A ({items.length} MCQs)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('part_b');
                    void performAutosave();
                  }}
                  className={`rounded-md px-3 py-1 text-xs font-semibold ${
                    activeSection === 'part_b'
                      ? 'bg-white text-[#14B8A6] shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  Part B (Prompt)
                </button>
              </div>
            )}

            <div
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-sm font-bold ${
                remainingSeconds !== null && remainingSeconds < 300
                  ? 'border-red-300 bg-red-50 text-red-700'
                  : 'border-slate-200 bg-slate-50 text-slate-800'
              }`}
              title="Server-synchronized timer"
            >
              <Clock className="h-4 w-4" />
              {remainingSeconds !== null
                ? formatDuration(remainingSeconds)
                : formatDuration(elapsedSeconds)}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => void performAutosave()}
              disabled={saving}
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save'}
            </Button>

            <Button
              variant="outline"
              size="icon"
              onClick={toggleFullscreen}
              title="Toggle full-screen mode"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </Button>

            <Button variant="success" size="sm" onClick={() => setConfirmOpen(true)}>
              <Send className="h-4 w-4" />
              Submit Exam
            </Button>
          </div>
        </div>
        <Progress value={progressPct} className="h-1.5" />
      </div>

      {networkWarning && (
        <Alert variant="warning" className="flex items-center gap-2">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>
            Connection interrupted during autosave. Your selections are kept locally and
            will sync automatically when reconnected.
          </span>
        </Alert>
      )}

      {error && <Alert variant="destructive">{error}</Alert>}

      {/* Submission Confirmation Bar */}
      {confirmOpen && (
        <Alert variant="warning" className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-semibold">Confirm Final Submission</p>
            <p className="text-xs">
              You have answered {answeredCount} of {items.length} Part A questions
              ({items.length - answeredCount} unanswered). Once submitted, your
              attempt is locked and cannot be modified.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmOpen(false)}
              disabled={submitting}
            >
              Continue Reviewing
            </Button>
            <Button
              variant="success"
              size="sm"
              onClick={() => void handleSubmit()}
              disabled={submitting}
            >
              {submitting ? 'Scoring on Server...' : 'Confirm & Submit'}
            </Button>
          </div>
        </Alert>
      )}

      {/* Part A Section */}
      {activeSection === 'part_a' && currentItem && (
        <div className="grid gap-6 lg:grid-cols-4">
          <Card className="lg:col-span-3">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="default">
                    Question {currentIndex + 1} of {items.length}
                  </Badge>
                  {currentItem.questions.courses && (
                    <Badge variant="secondary" className="font-mono">
                      {currentItem.questions.courses.code} &bull;{' '}
                      {currentItem.questions.courses.category === 'domain_core'
                        ? 'Domain Core'
                        : 'Common Core'}
                    </Badge>
                  )}
                  <Badge variant="outline">{currentItem.questions.difficulty}</Badge>
                </div>

                <div className="flex items-center gap-2">
                  {currentItem.selected_option_id && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={clearSelectedAnswer}
                    >
                      <Eraser className="h-3.5 w-3.5" />
                      Clear Answer
                    </Button>
                  )}
                  <Button
                    variant={currentItem.marked_for_review ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={toggleMarkForReview}
                  >
                    <Flag className="h-3.5 w-3.5" />
                    {currentItem.marked_for_review ? 'Flagged' : 'Mark for Review'}
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-6">
              <p className="text-base font-medium leading-relaxed text-slate-900">
                {currentItem.questions.statement}
              </p>

              <div className="space-y-3">
                {[...currentItem.questions.question_options]
                  .sort((a, b) => a.display_order - b.display_order)
                  .map((opt) => {
                    const selected = currentItem.selected_option_id === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => selectOption(opt.id)}
                        className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left text-sm transition-all ${
                          selected
                            ? 'border-[#2563EB] bg-blue-50/70 ring-2 ring-blue-500/20'
                            : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold ${
                            selected
                              ? 'bg-[#2563EB] text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {opt.option_label}
                        </span>
                        <span className="flex-1 text-slate-800">{opt.option_text}</span>
                        {selected && (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                        )}
                      </button>
                    );
                  })}
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                <Button
                  variant="outline"
                  disabled={currentIndex === 0}
                  onClick={() => navigateTo(Math.max(0, currentIndex - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>

                {currentIndex < items.length - 1 ? (
                  <Button
                    onClick={() =>
                      navigateTo(Math.min(items.length - 1, currentIndex + 1))
                    }
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                ) : promptDraft ? (
                  <Button
                    variant="accent"
                    onClick={() => {
                      setActiveSection('part_b');
                      void performAutosave();
                    }}
                  >
                    <FilePenLine className="h-4 w-4" />
                    Proceed to Part B
                  </Button>
                ) : (
                  <Button variant="success" onClick={() => setConfirmOpen(true)}>
                    Review &amp; Submit
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Question Palette */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Question Palette</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-5 gap-2">
                {items.map((item, idx) => {
                  const isCurrent = idx === currentIndex;
                  const isAnswered = item.selected_option_id !== null;
                  const isFlagged = item.marked_for_review;

                  let cls = 'border-slate-200 bg-white text-slate-700';
                  if (isFlagged) cls = 'border-amber-400 bg-amber-100 text-amber-900';
                  else if (isAnswered) cls = 'border-green-500 bg-green-100 text-green-900';
                  if (isCurrent) cls += ' ring-2 ring-[#2563EB]';

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(idx)}
                      className={`flex h-9 items-center justify-center rounded-lg border text-xs font-semibold transition-all ${cls}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded bg-green-200 ring-1 ring-green-500" />
                  Answered ({answeredCount})
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded bg-amber-200 ring-1 ring-amber-400" />
                  Marked for Review ({markedCount})
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded bg-white ring-1 ring-slate-300" />
                  Unanswered ({items.length - answeredCount})
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Part B Prompt Writing Section */}
      {activeSection === 'part_b' && promptDraft && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <Badge variant="accent" className="w-fit">
                Part B &mdash; Prompt Writing Examination
              </Badge>
              <CardTitle className="mt-2">{promptDraft.scenarios.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-slate-700">
              <div>
                <h4 className="font-semibold text-slate-900">Scenario Context</h4>
                <p className="mt-1 leading-relaxed">
                  {promptDraft.scenarios.context_description}
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-slate-900">Requirements</h4>
                <div className="mt-1 whitespace-pre-wrap leading-relaxed">
                  {promptDraft.scenarios.requirements_markdown}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Your Response</CardTitle>
                <Badge
                  variant={
                    promptWordCount >= promptDraft.scenarios.suggested_min_words &&
                    promptWordCount <= promptDraft.scenarios.suggested_max_words
                      ? 'success'
                      : 'warning'
                  }
                >
                  {promptWordCount} words (target {promptDraft.scenarios.suggested_min_words}&ndash;
                  {promptDraft.scenarios.suggested_max_words})
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                rows={16}
                placeholder="Write your structured technical prompt here..."
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                className="font-sans leading-relaxed"
              />
              <p className="text-xs text-slate-500">
                After submission, your Part B response is locked as{' '}
                <strong>Pending Review</strong> and evaluated manually by an
                authorized human reviewer (zero AI grading).
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
