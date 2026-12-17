'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  Eraser,
  Printer,
  Save,
  Send,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { OFFICIAL_PART_B_RUBRIC, type RubricCriterionKey } from '@/types/database';
import { countWords, formatDuration, getEvaluationBand } from '@/lib/utils';

const WRITING_GUIDANCE_STEPS = [
  '1. Understand the core problem and distinguish symptoms from root causes.',
  '2. Identify all stakeholders, roles, and non-negotiable constraints.',
  '3. Break down explicit functional and non-functional requirements.',
  '4. Propose a cohesive, practical technical solution and architecture.',
  '5. Evaluate concrete trade-offs, edge cases, and failure modes.',
  '6. Justify tools and techniques while naming real limitations.',
  '7. Write clear, unambiguous instructions with verifiable acceptance tests.',
];

interface SelfAssessmentData {
  knowledge_application: number;
  problem_identification: number;
  design_evaluation: number;
  tools_techniques_limitations: number;
  prompt_craft_verifiability: number;
  total_score: number;
  reflection_notes: string | null;
}

interface PromptEditorProps {
  userId: string;
  scenarioId: string;
  scenarioTitle: string;
  minWords: number;
  maxWords: number;
  existingAttempt: {
    id: string;
    response_text: string;
    status: string;
  } | null;
  evaluation: {
    total_score: number;
    overall_feedback: string;
    evaluation_band?: string | null;
    rubric_version?: string;
    evaluated_at: string;
    criterion_scores: Array<{
      id: string;
      criterion_key: string;
      criterion_title: string;
      max_score: number;
      score_awarded: number;
      feedback: string;
    }>;
  } | null;
  existingSelfAssessment?: SelfAssessmentData | null;
}

export function PromptEditor({
  userId,
  scenarioId,
  scenarioTitle,
  minWords,
  maxWords,
  existingAttempt,
  evaluation,
  existingSelfAssessment = null,
}: PromptEditorProps) {
  const router = useRouter();
  const [attemptId, setAttemptId] = useState<string | null>(
    existingAttempt?.id ?? null
  );
  const [text, setText] = useState(existingAttempt?.response_text ?? '');
  const [savedText, setSavedText] = useState(existingAttempt?.response_text ?? '');
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [status, setStatus] = useState(existingAttempt?.status ?? 'draft');
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(!existingAttempt || existingAttempt.status === 'draft');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState<{
    type: 'success' | 'destructive' | 'info';
    text: string;
  } | null>(null);

  // Unofficial Self-Assessment state
  const [selfScores, setSelfScores] = useState<Record<RubricCriterionKey, number>>({
    knowledge_application: existingSelfAssessment?.knowledge_application ?? 0,
    problem_identification: existingSelfAssessment?.problem_identification ?? 0,
    design_evaluation: existingSelfAssessment?.design_evaluation ?? 0,
    tools_techniques_limitations:
      existingSelfAssessment?.tools_techniques_limitations ?? 0,
    prompt_craft_verifiability:
      existingSelfAssessment?.prompt_craft_verifiability ?? 0,
  });
  const [reflection, setReflection] = useState(
    existingSelfAssessment?.reflection_notes ?? ''
  );
  const [savingSelf, setSavingSelf] = useState(false);

  const words = countWords(text);
  const inRange = words >= minWords && words <= maxWords;
  const isLocked = status !== 'draft';
  const selfTotal = OFFICIAL_PART_B_RUBRIC.reduce(
    (sum, c) => sum + Math.min(c.weight, Math.max(0, Number(selfScores[c.key]) || 0)),
    0
  );

  const isDirty = !isLocked && text !== savedText;

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    if (!timerRunning || isLocked) return;
    const t = setInterval(() => setTimerSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [timerRunning, isLocked]);

  async function persist(targetStatus: 'draft' | 'submitted') {
    if (targetStatus === 'submitted' && words < 50) {
      setMessage({
        type: 'destructive',
        text: 'Please write a complete response (recommended 300–600 words) before submitting.',
      });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const payload = {
        scenario_id: scenarioId,
        user_id: userId,
        response_text: text,
        word_count: words,
        status: targetStatus,
        submitted_at: targetStatus === 'submitted' ? new Date().toISOString() : null,
      };

      if (attemptId) {
        const { error } = await supabase
          .from('prompt_attempts')
          .update(payload)
          .eq('id', attemptId)
          .eq('user_id', userId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('prompt_attempts')
          .insert(payload)
          .select('id')
          .single();
        if (error) throw error;
        setAttemptId(data.id);
      }

      setStatus(targetStatus);
      setSavedText(text);
      setConfirmSubmit(false);
      setMessage({
        type: 'success',
        text:
          targetStatus === 'submitted'
            ? 'Submitted for manual evaluation by an authorized human reviewer.'
            : 'Draft saved.',
      });
      router.refresh();
    } catch (err) {
      setMessage({
        type: 'destructive',
        text: err instanceof Error ? err.message : 'Unable to save response.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function saveSelfAssessment(e: React.FormEvent) {
    e.preventDefault();
    if (!attemptId) {
      setMessage({
        type: 'info',
        text: 'Save your response draft first before saving a self-assessment.',
      });
      return;
    }
    setSavingSelf(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.from('prompt_self_assessments').upsert(
        {
          prompt_attempt_id: attemptId,
          user_id: userId,
          knowledge_application: selfScores.knowledge_application,
          problem_identification: selfScores.problem_identification,
          design_evaluation: selfScores.design_evaluation,
          tools_techniques_limitations: selfScores.tools_techniques_limitations,
          prompt_craft_verifiability: selfScores.prompt_craft_verifiability,
          total_score: selfTotal,
          reflection_notes: reflection.trim() || null,
        },
        { onConflict: 'prompt_attempt_id' }
      );
      if (error) throw error;
      setMessage({
        type: 'success',
        text: `Unofficial self-assessment saved (${selfTotal}/100).`,
      });
      router.refresh();
    } catch (err) {
      setMessage({
        type: 'destructive',
        text: err instanceof Error ? err.message : 'Unable to save self-assessment.',
      });
    } finally {
      setSavingSelf(false);
    }
  }

  function handleCopy() {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function handleClearFormatting() {
    const cleaned = text
      .replace(/[#*_`>]/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    setText(cleaned);
  }

  function handleDownloadPdf() {
    const win = window.open('', '_blank');
    if (!win) return;
    const escaped = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    win.document.write(
      `<!doctype html><html><head><title>${scenarioTitle}</title><style>body{font-family:system-ui,sans-serif;max-width:740px;margin:40px auto;line-height:1.6;color:#0f172a}h1{font-size:20px}pre{white-space:pre-wrap;font-family:inherit;font-size:14px;background:#f8fafc;padding:20px;border:1px solid #e2e8f0;border-radius:8px}</style></head><body><h1>${scenarioTitle}</h1><p><strong>Word Count:</strong> ${words} words &bull; <strong>Status:</strong> ${status}</p><pre>${escaped}</pre></body></html>`
    );
    win.document.close();
    win.focus();
    win.print();
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Part B Writing Workspace</CardTitle>
              <CardDescription>
                Target length: {minWords}&ndash;{maxWords} words.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!isLocked && (
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-xs text-slate-700"
                  title="Click to pause/resume writing timer"
                >
                  <Clock className="h-3 w-3" />
                  {formatDuration(timerSeconds)}
                </button>
              )}
              <Badge variant={inRange ? 'success' : 'warning'}>
                {words} words
              </Badge>
              <Badge variant="secondary" className="capitalize">
                {status.replace('_', ' ')}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {message && <Alert variant={message.type}>{message.text}</Alert>}

          {/* Toolbar */}
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
              <Copy className="h-3.5 w-3.5" />
              {copied ? 'Copied!' : 'Copy Response'}
            </Button>
            {!isLocked && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClearFormatting}
              >
                <Eraser className="h-3.5 w-3.5" />
                Clear Formatting
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadPdf}
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </Button>
          </div>

          <Textarea
            rows={16}
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={isLocked}
            placeholder="Write your structured technical prompt here..."
            className="leading-relaxed"
          />

          {!isLocked ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                {inRange
                  ? 'Within the recommended 300–600 word range.'
                  : words < minWords
                  ? `Add ~${minWords - words} more words to reach the suggested minimum.`
                  : `Consider tightening by ~${words - maxWords} words.`}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => persist('draft')}
                  disabled={saving}
                >
                  <Save className="h-4 w-4" />
                  Save Draft
                </Button>
                <Button
                  type="button"
                  variant="success"
                  onClick={() => setConfirmSubmit(true)}
                  disabled={saving}
                >
                  <Send className="h-4 w-4" />
                  Submit for Manual Review
                </Button>
              </div>
            </div>
          ) : (
            <Alert variant="info">
              This response is locked and submitted for manual evaluation by an
              authorized human reviewer (zero AI grading).
            </Alert>
          )}

          {confirmSubmit && !isLocked && (
            <Alert variant="warning" className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold">Confirm Part B Submission</p>
                <p className="text-xs">
                  Once submitted ({words} words), your response is locked and queued
                  for manual evaluation by an authorized reviewer.
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmSubmit(false)}
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="success"
                  size="sm"
                  onClick={() => persist('submitted')}
                  disabled={saving}
                >
                  {saving ? 'Submitting...' : 'Confirm & Submit'}
                </Button>
              </div>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* 7-Step Non-AI Writing Guidance */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">7-Step Non-AI Writing Checklist</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-1.5 text-xs text-slate-600">
          {WRITING_GUIDANCE_STEPS.map((s) => (
            <p key={s}>{s}</p>
          ))}
        </CardContent>
      </Card>

      {/* Official Reviewer Evaluation (if finalized) */}
      {evaluation && (
        <Card className="border-green-200 bg-green-50/30">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-green-900">
                <CheckCircle2 className="h-5 w-5 text-[#16A34A]" />
                Official Reviewer Evaluation
              </CardTitle>
              <div className="flex items-center gap-2">
                {evaluation.evaluation_band && (
                  <Badge variant="accent">{evaluation.evaluation_band}</Badge>
                )}
                <Badge variant="success" className="text-sm font-bold">
                  Official: {evaluation.total_score} / 100
                </Badge>
              </div>
            </div>
            <CardDescription className="text-green-800">
              {evaluation.overall_feedback}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {evaluation.criterion_scores.map((cs) => {
              const selfVal =
                selfScores[cs.criterion_key as RubricCriterionKey] ?? null;
              return (
                <div
                  key={cs.id}
                  className="rounded-lg border border-green-200/80 bg-white p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-slate-900">
                      {cs.criterion_title}
                    </h4>
                    <div className="flex items-center gap-2">
                      {existingSelfAssessment && selfVal !== null && (
                        <Badge variant="outline">
                          Self: {selfVal}/{cs.max_score}
                        </Badge>
                      )}
                      <Badge variant="default">
                        Official: {cs.score_awarded}/{cs.max_score}
                      </Badge>
                    </div>
                  </div>
                  {cs.feedback && (
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {cs.feedback}
                    </p>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Unofficial Rubric-Based Self-Assessment */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <ClipboardCheck className="h-4 w-4 text-[#2563EB]" />
                Rubric-Based Self-Assessment
              </CardTitle>
              <CardDescription>
                <strong>Unofficial practice feedback only</strong> — stored
                separately from official human reviewer evaluations.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline">{getEvaluationBand(selfTotal)}</Badge>
              <Badge variant="secondary" className="font-bold">
                Self: {selfTotal} / 100
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveSelfAssessment} className="space-y-3">
            {OFFICIAL_PART_B_RUBRIC.map((c) => (
              <div
                key={c.key}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200/80 p-3 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-slate-900">{c.title}</p>
                  <p className="text-xs text-slate-500">{c.description}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Input
                    type="number"
                    min={0}
                    max={c.weight}
                    step={0.5}
                    value={selfScores[c.key]}
                    onChange={(e) =>
                      setSelfScores((prev) => ({
                        ...prev,
                        [c.key]: Number(e.target.value),
                      }))
                    }
                    className="h-8 w-20 text-right font-semibold"
                  />
                  <span className="text-xs text-slate-500">/ {c.weight}</span>
                </div>
              </div>
            ))}

            <div>
              <Label className="text-xs">Self-Reflection Notes (Optional)</Label>
              <Textarea
                rows={2}
                placeholder="What would you tighten or clarify on your next attempt?"
                value={reflection}
                onChange={(e) => setReflection(e.target.value)}
                className="mt-1"
              />
            </div>

            <Button type="submit" variant="outline" size="sm" disabled={savingSelf}>
              <Award className="h-4 w-4" />
              {savingSelf ? 'Saving Self-Assessment...' : 'Save Unofficial Self-Assessment'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
