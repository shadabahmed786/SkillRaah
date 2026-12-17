'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Eye,
  FilePenLine,
  FolderPlus,
  HelpCircle,
  Layers,
  Loader2,
  Plus,
  Save,
  Send,
  Trash2,
  Upload,
  UploadCloud,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { BulkResourceUploader } from '@/components/admin/bulk-resource-uploader';
import { cn } from '@/lib/utils';

type StudioTab = 'mcq' | 'resources' | 'topics' | 'course' | 'scenario';

export interface StudioStats {
  programmes: number;
  courses: number;
  topics: number;
  mcqs: number;
  resources: number;
  draftMcqs: number;
  pendingMcqs: number;
  publishedMcqs: number;
}

export interface StudioProgramme {
  id: string;
  code: string;
  name: string;
}

export interface StudioCourse {
  id: string;
  code: string;
  title: string;
  category: string;
}

export interface StudioTopic {
  id: string;
  title: string;
  course_id: string;
  course_code: string;
}

const MCQ_DRAFT_KEY = 'skillraah-studio-mcq-draft-v1';

export function ContentStudio({
  actorId,
  isAdmin,
  stats,
  programmes,
  initialCourses,
  initialTopics,
}: {
  actorId: string;
  isAdmin: boolean;
  stats: StudioStats;
  programmes: StudioProgramme[];
  initialCourses: StudioCourse[];
  initialTopics: StudioTopic[];
}) {
  const [tab, setTab] = useState<StudioTab>('mcq');
  const [courses, setCourses] = useState<StudioCourse[]>(initialCourses);
  const [topics, setTopics] = useState<StudioTopic[]>(initialTopics);
  const [liveStats, setLiveStats] = useState<StudioStats>(stats);
  const [courseSearch, setCourseSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // --- MCQ State (with localStorage autosave + live preview) ---
  const [mcqCourseId, setMcqCourseId] = useState(initialCourses[0]?.id ?? '');
  const [mcqTopicId, setMcqTopicId] = useState('');
  const [mcqStatement, setMcqStatement] = useState('');
  const [mcqOptions, setMcqOptions] = useState<[string, string, string, string]>([
    '',
    '',
    '',
    '',
  ]);
  const [mcqCorrectIdx, setMcqCorrectIdx] = useState(0);
  const [mcqExplanation, setMcqExplanation] = useState('');
  const [mcqDifficulty, setMcqDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [mcqCognitive, setMcqCognitive] = useState<
    'understand' | 'apply' | 'analyze' | 'evaluate'
  >('understand');
  const [mcqSource, setMcqSource] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);

  // --- Course State ---
  const [courseCode, setCourseCode] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [courseDesc, setCourseDesc] = useState('');
  const [courseType, setCourseType] = useState<'common_core' | 'domain_core'>(
    'domain_core'
  );
  const [selectedProgIds, setSelectedProgIds] = useState<string[]>([]);

  // --- Multi-Topic State ---
  const [topicCourseId, setTopicCourseId] = useState(initialCourses[0]?.id ?? '');
  const [topicRows, setTopicRows] = useState<
    { title: string; summary: string; objectivesText: string }[]
  >([{ title: '', summary: '', objectivesText: '' }]);

  // --- Scenario State ---
  const [scTitle, setScTitle] = useState('');
  const [scCategory, setScCategory] = useState('Software Engineering');
  const [scDifficulty, setScDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [scDesc, setScDesc] = useState('');
  const [scReq, setScReq] = useState('');
  const [scMinutes, setScMinutes] = useState(30);

  // Restore MCQ draft on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(MCQ_DRAFT_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved?.statement || saved?.explanation) {
        setMcqStatement(saved.statement ?? '');
        if (Array.isArray(saved.options) && saved.options.length === 4) {
          setMcqOptions(saved.options);
        }
        setMcqCorrectIdx(Number(saved.correctIdx ?? 0));
        setMcqExplanation(saved.explanation ?? '');
        setMcqSource(saved.source ?? '');
        setDraftRestored(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Auto-save MCQ draft
  useEffect(() => {
    const hasContent =
      mcqStatement.trim().length > 0 ||
      mcqExplanation.trim().length > 0 ||
      mcqOptions.some((o) => o.trim().length > 0);
    if (!hasContent) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          MCQ_DRAFT_KEY,
          JSON.stringify({
            statement: mcqStatement,
            options: mcqOptions,
            correctIdx: mcqCorrectIdx,
            explanation: mcqExplanation,
            source: mcqSource,
          })
        );
      } catch {
        // ignore
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [mcqStatement, mcqOptions, mcqCorrectIdx, mcqExplanation, mcqSource]);

  // Warn before leaving with unsaved MCQ text
  const hasUnsavedWork =
    mcqStatement.trim().length > 0 ||
    courseTitle.trim().length > 0 ||
    scTitle.trim().length > 0;

  useEffect(() => {
    if (!hasUnsavedWork) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasUnsavedWork]);

  const filteredCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter(
      (c) =>
        c.code.toLowerCase().includes(q) || c.title.toLowerCase().includes(q)
    );
  }, [courses, courseSearch]);

  const topicsForMcqCourse = useMemo(
    () => topics.filter((t) => t.course_id === mcqCourseId),
    [topics, mcqCourseId]
  );

  async function submitMcq(submitForReview: boolean) {
    setFeedback(null);
    if (!mcqCourseId || mcqStatement.trim().length < 10) {
      setFeedback({
        type: 'err',
        text: 'Select a course and enter a question statement (at least 10 characters).',
      });
      return;
    }
    if (mcqOptions.some((o) => !o.trim())) {
      setFeedback({ type: 'err', text: 'All four options (A–D) are required.' });
      return;
    }
    if (mcqExplanation.trim().length < 5) {
      setFeedback({ type: 'err', text: 'Please provide a clear explanation.' });
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/admin/studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_mcq',
          course_id: mcqCourseId,
          topic_id: mcqTopicId || null,
          statement: mcqStatement,
          options: mcqOptions,
          correct_index: mcqCorrectIdx,
          explanation: mcqExplanation,
          difficulty: mcqDifficulty,
          cognitive_level: mcqCognitive,
          source_reference: mcqSource,
          submit_for_review: submitForReview,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to save MCQ.');

      setMcqStatement('');
      setMcqOptions(['', '', '', '']);
      setMcqExplanation('');
      setMcqSource('');
      setDraftRestored(false);
      localStorage.removeItem(MCQ_DRAFT_KEY);
      setLiveStats((s) => ({
        ...s,
        mcqs: s.mcqs + 1,
        draftMcqs: submitForReview ? s.draftMcqs : s.draftMcqs + 1,
        pendingMcqs: submitForReview ? s.pendingMcqs + 1 : s.pendingMcqs,
      }));
      setFeedback({
        type: 'ok',
        text: submitForReview
          ? 'MCQ submitted for review! Reviewers can now verify and publish it.'
          : 'MCQ saved as Draft.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not save MCQ.',
      });
    } finally {
      setBusy(false);
    }
  }

  async function submitCourse(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch('/api/admin/studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_course',
          code: courseCode,
          title: courseTitle,
          description: courseDesc,
          course_type: courseType,
          programme_ids: courseType === 'domain_core' ? selectedProgIds : [],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to create course.');

      const created: StudioCourse = data.course;
      setCourses((prev) => [...prev, created]);
      setMcqCourseId(created.id);
      setTopicCourseId(created.id);
      setCourseCode('');
      setCourseTitle('');
      setCourseDesc('');
      setSelectedProgIds([]);
      setLiveStats((s) => ({ ...s, courses: s.courses + 1 }));
      setFeedback({
        type: 'ok',
        text: `Course ${created.code} — ${created.title} created! You can now add topics directly in the next tab.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not create course.',
      });
    } finally {
      setBusy(false);
    }
  }

  async function submitTopics(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const valid = topicRows
      .filter((r) => r.title.trim().length >= 2)
      .map((r) => ({
        title: r.title.trim(),
        summary: r.summary.trim(),
        objectives: r.objectivesText
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line.length >= 2),
      }));

    if (!topicCourseId || valid.length === 0) {
      setFeedback({ type: 'err', text: 'Select a course and enter at least one topic title.' });
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/admin/studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_topics',
          course_id: topicCourseId,
          topics: valid,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to create topics.');

      const courseCodeLabel =
        courses.find((c) => c.id === topicCourseId)?.code ?? 'CORE';
      const createdTopics: StudioTopic[] = (data.topics ?? []).map(
        (t: { id: string; title: string; course_id: string }) => ({
          ...t,
          course_code: courseCodeLabel,
        })
      );
      setTopics((prev) => [...prev, ...createdTopics]);
      setTopicRows([{ title: '', summary: '', objectivesText: '' }]);
      setLiveStats((s) => ({ ...s, topics: s.topics + createdTopics.length }));
      setFeedback({
        type: 'ok',
        text: `Added ${createdTopics.length} topic${createdTopics.length === 1 ? '' : 's'} with learning objectives.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not create topics.',
      });
    } finally {
      setBusy(false);
    }
  }

  async function submitScenario(publishNow: boolean) {
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch('/api/admin/studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_scenario',
          title: scTitle,
          category: scCategory,
          difficulty: scDifficulty,
          description: scDesc,
          requirements: scReq,
          estimated_minutes: scMinutes,
          publish_now: publishNow,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to create scenario.');

      setScTitle('');
      setScDesc('');
      setScReq('');
      setFeedback({
        type: 'ok',
        text: data.scenario?.is_published
          ? 'Part B scenario published.'
          : 'Part B scenario saved as Draft.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not save scenario.',
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Live Content Studio KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
        {[
          { label: 'Programmes', val: liveStats.programmes },
          { label: 'Courses', val: liveStats.courses },
          { label: 'Topics', val: liveStats.topics },
          { label: 'Total MCQs', val: liveStats.mcqs },
          { label: 'Resources', val: liveStats.resources },
          { label: 'Drafts', val: liveStats.draftMcqs },
          { label: 'Pending Review', val: liveStats.pendingMcqs, highlight: true },
          { label: 'Published', val: liveStats.publishedMcqs },
        ].map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="p-3.5">
              <p className="text-[11px] font-medium text-[var(--muted)]">
                {kpi.label}
              </p>
              <p
                className={cn(
                  'mt-1 text-xl font-extrabold',
                  kpi.highlight ? 'text-[var(--warning)]' : 'text-[var(--text)]'
                )}
              >
                {kpi.val}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions Strip */}
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant={tab === 'mcq' ? 'default' : 'outline'} onClick={() => setTab('mcq')}>
          <HelpCircle className="h-3.5 w-3.5" />
          Add MCQ
        </Button>
        <Button size="sm" variant={tab === 'resources' ? 'default' : 'outline'} onClick={() => setTab('resources')}>
          <UploadCloud className="h-3.5 w-3.5" />
          Bulk Upload PDFs
        </Button>
        <Button size="sm" variant={tab === 'topics' ? 'default' : 'outline'} onClick={() => setTab('topics')}>
          <FolderPlus className="h-3.5 w-3.5" />
          Add Topics
        </Button>
        <Button size="sm" variant={tab === 'course' ? 'default' : 'outline'} onClick={() => setTab('course')}>
          <Layers className="h-3.5 w-3.5" />
          Add Course
        </Button>
        <Button size="sm" variant={tab === 'scenario' ? 'default' : 'outline'} onClick={() => setTab('scenario')}>
          <FilePenLine className="h-3.5 w-3.5" />
          Create Part B Scenario
        </Button>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" asChild>
            <Link href="/admin/questions/import">
              <Upload className="h-3.5 w-3.5" />
              Bulk CSV / XLSX MCQs
            </Link>
          </Button>
          <Button size="sm" variant="secondary" asChild>
            <Link href="/admin/reviews">
              <CheckSquare className="h-3.5 w-3.5" />
              Review Queue ({liveStats.pendingMcqs})
            </Link>
          </Button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={cn(
            'flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium',
            feedback.type === 'ok'
              ? 'border-[var(--success)]/40 bg-[var(--success-soft)] text-[var(--text)]'
              : 'border-[var(--error)]/40 bg-[var(--error-soft)] text-[var(--error)]'
          )}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {feedback.text}
        </div>
      )}

      {/* TAB 1: Unified MCQ Creator */}
      {tab === 'mcq' && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Create Verified MCQ</CardTitle>
                <CardDescription>
                  Auto-saves draft locally, checks for duplicate statements, and submits cleanly into the review workflow.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                {draftRestored && (
                  <Badge variant="accent">Local Draft Restored</Badge>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setShowPreview((p) => !p)}
                >
                  <Eye className="h-3.5 w-3.5" />
                  {showPreview ? 'Hide Preview' : 'Live Preview'}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="studio-course-filter" className="text-xs">
                  Search Course
                </Label>
                <Input
                  id="studio-course-filter"
                  value={courseSearch}
                  onChange={(e) => setCourseSearch(e.target.value)}
                  placeholder="Filter courses..."
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="studio-mcq-course" className="text-xs">
                  Course *
                </Label>
                <select
                  id="studio-mcq-course"
                  value={mcqCourseId}
                  onChange={(e) => {
                    setMcqCourseId(e.target.value);
                    setMcqTopicId('');
                  }}
                  className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--text)]"
                >
                  {filteredCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="studio-mcq-topic" className="text-xs">
                  Topic (optional)
                </Label>
                <select
                  id="studio-mcq-topic"
                  value={mcqTopicId}
                  onChange={(e) => setMcqTopicId(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--text)]"
                >
                  <option value="">General course topic</option>
                  {topicsForMcqCourse.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="studio-mcq-statement" className="text-xs">
                Question Statement *
              </Label>
              <Textarea
                id="studio-mcq-statement"
                rows={3}
                value={mcqStatement}
                onChange={(e) => setMcqStatement(e.target.value)}
                placeholder="Write a clear, unambiguous MCQ stem..."
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {(['A', 'B', 'C', 'D'] as const).map((label, idx) => (
                <div key={label} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Label htmlFor={`studio-opt-${label}`} className="text-xs">
                      Option {label} *
                    </Label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--primary)]">
                      <input
                        type="radio"
                        name="studio-correct"
                        checked={mcqCorrectIdx === idx}
                        onChange={() => setMcqCorrectIdx(idx)}
                      />
                      Correct answer
                    </label>
                  </div>
                  <Input
                    id={`studio-opt-${label}`}
                    value={mcqOptions[idx]}
                    onChange={(e) => {
                      const next = [...mcqOptions] as [string, string, string, string];
                      next[idx] = e.target.value;
                      setMcqOptions(next);
                    }}
                    placeholder={`Enter option ${label}`}
                  />
                </div>
              ))}
            </div>

            <div className="space-y-1">
              <Label htmlFor="studio-mcq-exp" className="text-xs">
                Verified Explanation *
              </Label>
              <Textarea
                id="studio-mcq-exp"
                rows={2}
                value={mcqExplanation}
                onChange={(e) => setMcqExplanation(e.target.value)}
                placeholder="Explain why the correct answer is right..."
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label className="text-xs">Difficulty</Label>
                <select
                  value={mcqDifficulty}
                  onChange={(e) =>
                    setMcqDifficulty(e.target.value as 'easy' | 'medium' | 'hard')
                  }
                  className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--text)]"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Cognitive Level</Label>
                <select
                  value={mcqCognitive}
                  onChange={(e) =>
                    setMcqCognitive(
                      e.target.value as 'understand' | 'apply' | 'analyze' | 'evaluate'
                    )
                  }
                  className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--text)]"
                >
                  <option value="understand">Understand</option>
                  <option value="apply">Apply</option>
                  <option value="analyze">Analyze</option>
                  <option value="evaluate">Evaluate</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Source / Textbook Reference</Label>
                <Input
                  value={mcqSource}
                  onChange={(e) => setMcqSource(e.target.value)}
                  placeholder="e.g. Silberschatz Ch. 7"
                  className="h-9 text-xs"
                />
              </div>
            </div>

            {showPreview && (
              <div className="rounded-xl border border-[var(--primary)]/30 bg-[var(--bg)] p-4 space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
                  Student Preview
                </p>
                <p className="text-sm font-semibold text-[var(--text)]">
                  {mcqStatement || 'Your question statement will appear here.'}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(['A', 'B', 'C', 'D'] as const).map((lbl, idx) => (
                    <div
                      key={lbl}
                      className={cn(
                        'rounded-lg border px-3 py-2 text-xs',
                        idx === mcqCorrectIdx
                          ? 'border-[var(--success)] bg-[var(--success-soft)] font-semibold'
                          : 'border-[var(--border)] bg-[var(--surface)]'
                      )}
                    >
                      <strong>{lbl}.</strong> {mcqOptions[idx] || '—'}
                    </div>
                  ))}
                </div>
                {mcqExplanation && (
                  <p className="text-xs text-[var(--muted)]">
                    <strong>Explanation:</strong> {mcqExplanation}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => submitMcq(false)}
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save Draft
              </Button>
              <Button
                type="button"
                disabled={busy}
                onClick={() => submitMcq(true)}
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Submit for Review
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 2: Bulk Multi-File Resource Upload */}
      {tab === 'resources' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-[var(--primary)]" />
              Bulk Learning Resource Upload
            </CardTitle>
            <CardDescription>
              Drag and drop multiple PDFs or study documents, assign them to a topic, and upload directly to Supabase Storage.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <BulkResourceUploader
              actorId={actorId}
              topics={topics}
              onUploaded={(n) =>
                setLiveStats((s) => ({ ...s, resources: s.resources + n }))
              }
            />
          </CardContent>
        </Card>
      )}

      {/* TAB 3: Add Multiple Topics at Once */}
      {tab === 'topics' && (
        <Card>
          <CardHeader>
            <CardTitle>Add Multiple Topics &amp; Learning Objectives</CardTitle>
            <CardDescription>
              Add an entire course syllabus in one form instead of opening separate pages for each topic.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submitTopics} className="space-y-4">
              <div className="max-w-md space-y-1">
                <Label className="text-xs">Select Course *</Label>
                <select
                  value={topicCourseId}
                  onChange={(e) => setTopicCourseId(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--text)]"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-3">
                {topicRows.map((row, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[var(--primary)]">
                        Topic #{idx + 1}
                      </span>
                      {topicRows.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setTopicRows((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-xs text-[var(--muted)] hover:text-[var(--error)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <Input
                        required
                        value={row.title}
                        onChange={(e) =>
                          setTopicRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, title: e.target.value } : r
                            )
                          )
                        }
                        placeholder="Topic title (e.g. Normalization & Functional Dependencies)"
                      />
                      <Input
                        value={row.summary}
                        onChange={(e) =>
                          setTopicRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, summary: e.target.value } : r
                            )
                          )
                        }
                        placeholder="Short summary (optional)"
                      />
                    </div>
                    <Textarea
                      rows={2}
                      value={row.objectivesText}
                      onChange={(e) =>
                        setTopicRows((prev) =>
                          prev.map((r, i) =>
                            i === idx
                              ? { ...r, objectivesText: e.target.value }
                              : r
                          )
                        )
                      }
                      placeholder="Learning objectives (one per line, optional)"
                      className="text-xs"
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setTopicRows((prev) => [
                      ...prev,
                      { title: '', summary: '', objectivesText: '' },
                    ])
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Another Topic Row
                </Button>
                <Button type="submit" size="sm" disabled={busy}>
                  {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save All Topics
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* TAB 4: Create Course */}
      {tab === 'course' && (
        <Card>
          <CardHeader>
            <CardTitle>Create Course</CardTitle>
            <CardDescription>
              Common Computing Core courses are shared across all 10 programmes automatically (never duplicated). Domain courses can be linked to one or more programmes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submitCourse} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label className="text-xs">Course Code *</Label>
                  <Input
                    required
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                    placeholder="e.g. CS-301"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs">Course Title *</Label>
                  <Input
                    required
                    value={courseTitle}
                    onChange={(e) => setCourseTitle(e.target.value)}
                    placeholder="e.g. Compiler Construction"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Course Type</Label>
                <div className="flex gap-3">
                  {(['domain_core', 'common_core'] as const).map((t) => (
                    <label
                      key={t}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-medium"
                    >
                      <input
                        type="radio"
                        checked={courseType === t}
                        onChange={() => setCourseType(t)}
                      />
                      {t === 'common_core'
                        ? 'Common Computing Core (Shared)'
                        : 'Programme Domain Core'}
                    </label>
                  ))}
                </div>
              </div>

              {courseType === 'domain_core' && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Assign to Programmes</Label>
                  <div className="flex flex-wrap gap-2">
                    {programmes.map((p) => {
                      const active = selectedProgIds.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            setSelectedProgIds((prev) =>
                              active
                                ? prev.filter((id) => id !== p.id)
                                : [...prev, p.id]
                            )
                          }
                          className={cn(
                            'rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors',
                            active
                              ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)]'
                              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]'
                          )}
                        >
                          {p.code}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <Label className="text-xs">Description</Label>
                <Textarea
                  rows={2}
                  value={courseDesc}
                  onChange={(e) => setCourseDesc(e.target.value)}
                  placeholder="Short academic overview of this course..."
                />
              </div>

              <Button type="submit" disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Course
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* TAB 5: Create Part B Scenario */}
      {tab === 'scenario' && (
        <Card>
          <CardHeader>
            <CardTitle>Create Part B Prompt-Writing Scenario</CardTitle>
            <CardDescription>
              Author realistic computing scenarios evaluated manually by human reviewers against the official 5-criterion rubric.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs">Scenario Title *</Label>
                <Input
                  value={scTitle}
                  onChange={(e) => setScTitle(e.target.value)}
                  placeholder="e.g. Designing a Fault-Tolerant Hospital Triage Portal"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Category</Label>
                <Input
                  value={scCategory}
                  onChange={(e) => setScCategory(e.target.value)}
                  placeholder="Software Engineering"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Difficulty</Label>
                <select
                  value={scDifficulty}
                  onChange={(e) =>
                    setScDifficulty(e.target.value as 'easy' | 'medium' | 'hard')
                  }
                  className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--text)]"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Estimated Minutes</Label>
                <Input
                  type="number"
                  min={10}
                  max={120}
                  value={scMinutes}
                  onChange={(e) => setScMinutes(Number(e.target.value) || 30)}
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Scenario Background &amp; Problem Description *</Label>
              <Textarea
                rows={4}
                value={scDesc}
                onChange={(e) => setScDesc(e.target.value)}
                placeholder="Describe the context, stakeholders, constraints, and technical challenge..."
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Expected Deliverables &amp; Requirements *</Label>
              <Textarea
                rows={3}
                value={scReq}
                onChange={(e) => setScReq(e.target.value)}
                placeholder="Specify what the student's 300–600 word prompt must address..."
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => submitScenario(false)}
              >
                Save as Draft
              </Button>
              {isAdmin && (
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() => submitScenario(true)}
                >
                  Publish Scenario
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
