'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Info, RefreshCw, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface SampleQuestion {
  id: string;
  course: string;
  cognitive: string;
  statement: string;
  correct: string;
  explanation: string;
  options: { label: string; text: string }[];
}

const SAMPLE_QUESTIONS: SampleQuestion[] = [
  {
    id: 'db-1',
    course: 'CC-DB • Database Systems',
    cognitive: 'Analyze',
    statement:
      'A relation R(A, B, C) has candidate key A and functional dependencies A → B and B → C. Which highest normal form does R satisfy?',
    correct: 'B',
    explanation:
      'R has a single-attribute candidate key A, so no partial dependencies exist (satisfies 2NF). However, non-prime attribute C depends transitively on A through B (A → B → C), violating 3NF.',
    options: [
      { label: 'A', text: '1NF only' },
      { label: 'B', text: '2NF (violates 3NF due to transitive dependency A → B → C)' },
      { label: 'C', text: '3NF' },
      { label: 'D', text: 'BCNF' },
    ],
  },
  {
    id: 'ds-2',
    course: 'CC-DS • Data Structures',
    cognitive: 'Apply',
    statement:
      'Which data structure gives O(1) amortized time for enqueue and dequeue operations and is used for Breadth-First Search (BFS)?',
    correct: 'C',
    explanation:
      'A FIFO Queue (implemented with a circular array or linked list with head/tail pointers) supports O(1) enqueue and dequeue and visits graph vertices level-by-level in BFS.',
    options: [
      { label: 'A', text: 'Binary Search Tree' },
      { label: 'B', text: 'LIFO Stack' },
      { label: 'C', text: 'FIFO Queue' },
      { label: 'D', text: 'Min-Heap' },
    ],
  },
  {
    id: 'os-3',
    course: 'CC-OS • Operating Systems',
    cognitive: 'Understand',
    statement:
      'Which of the following is NOT one of the four necessary Coffman conditions for a deadlock to occur?',
    correct: 'D',
    explanation:
      'The four Coffman conditions are Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait. Allowing preemption actually prevents deadlock.',
    options: [
      { label: 'A', text: 'Mutual Exclusion' },
      { label: 'B', text: 'Hold and Wait' },
      { label: 'C', text: 'Circular Wait' },
      { label: 'D', text: 'Preemptive Resource Allocation' },
    ],
  },
];

export function SampleQuestionCard({
  isAuthenticated = false,
}: {
  isAuthenticated?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  const q = SAMPLE_QUESTIONS[index];
  const isCorrect = selected === q.correct;
  const progressPct = Math.round(((index + 1) / SAMPLE_QUESTIONS.length) * 100);

  function nextQuestion() {
    setIndex((prev) => (prev + 1) % SAMPLE_QUESTIONS.length);
    setSelected(null);
    setChecked(false);
  }

  return (
    <div className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_12px_36px_-18px_rgba(15,23,42,0.14)]">
      {/* Subtle Top Progress Indicator */}
      <div className="h-1 w-full bg-[var(--surface-subtle)]">
        <div
          className="h-full bg-[var(--primary)] transition-all duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Top Meta Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface-subtle)]/45 px-5 py-3.5 sm:px-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-[var(--primary-soft)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--primary)]">
            {q.course}
          </span>
          <span className="inline-flex items-center rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
            {q.cognitive}
          </span>
          <span className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[var(--muted)]">
            Sample {index + 1} of {SAMPLE_QUESTIONS.length}
          </span>
        </div>

        <button
          type="button"
          onClick={nextQuestion}
          className="group inline-flex items-center gap-1.5 rounded-full border border-transparent px-2.5 py-1 text-xs font-medium text-[var(--muted)] transition-colors duration-150 hover:border-[var(--border)] hover:bg-[var(--surface)] hover:text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
        >
          <RefreshCw className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-45" />
          Try another question
        </button>
      </div>

      {/* Question Body */}
      <div className="space-y-6 p-5 sm:p-7">
        <div>
          <h4 className="font-heading text-base font-bold leading-snug tracking-tight text-[var(--text)] sm:text-[18px]">
            {q.statement}
          </h4>
          <p className="mt-1.5 text-xs text-[var(--muted)] sm:text-[13px]">
            Select an option and check your answer to preview SkillRaah&apos;s
            verified explanations.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {q.options.map((opt) => {
            const isPicked = selected === opt.label;
            let cls =
              'border-[var(--border)] bg-[var(--bg)]/50 shadow-[0_1px_2px_rgba(15,23,42,0.02)] hover:-translate-y-0.5 hover:border-[var(--primary)]/50 hover:bg-[var(--surface)] hover:shadow-[0_6px_16px_-10px_rgba(15,23,42,0.1)]';

            if (checked) {
              if (opt.label === q.correct) {
                cls =
                  'border-[var(--success)] bg-[var(--success-soft)] text-[var(--text)] ring-1 ring-[var(--success)]/30';
              } else if (isPicked && !isCorrect) {
                cls =
                  'border-[var(--error)] bg-[var(--error-soft)] text-[var(--text)] ring-1 ring-[var(--error)]/30';
              } else {
                cls = 'border-[var(--border)]/70 bg-[var(--surface)] opacity-65';
              }
            } else if (isPicked) {
              cls =
                'border-[var(--primary)] bg-[var(--primary-soft)] shadow-[0_4px_14px_-8px_rgba(37,99,235,0.28)] ring-1 ring-[var(--primary)]';
            }

            return (
              <button
                key={opt.label}
                type="button"
                disabled={checked}
                onClick={() => setSelected(opt.label)}
                className={cn(
                  'group flex h-full items-start gap-3 rounded-xl border p-4 text-left text-sm transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                  cls
                )}
              >
                <span
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-bold transition-colors duration-150',
                    isPicked && !checked
                      ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] group-hover:border-[var(--primary)]/50'
                  )}
                >
                  {opt.label}
                </span>
                <span className="flex-1 leading-snug text-[var(--text)]">
                  {opt.text}
                </span>
                {checked && opt.label === q.correct && (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" />
                )}
                {checked && isPicked && !isCorrect && (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--error)]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)]/80 pt-5">
          <div className="flex flex-wrap items-center gap-2.5">
            {!checked ? (
              <Button
                type="button"
                disabled={!selected}
                onClick={() => setChecked(true)}
                className="h-10 rounded-full px-5 text-sm font-semibold shadow-[0_2px_8px_rgba(37,99,235,0.2)] transition-all duration-150 hover:shadow-[0_6px_16px_rgba(37,99,235,0.28)] active:scale-[0.98]"
              >
                Check Answer
              </Button>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={nextQuestion}
                  className="group h-9 rounded-full px-4 text-xs font-semibold transition-colors"
                >
                  <RefreshCw className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-45" />
                  Try Another Question
                </Button>
                <Button
                  size="sm"
                  asChild
                  className="group h-9 rounded-full px-4 text-xs font-semibold shadow-[0_2px_8px_rgba(37,99,235,0.2)] transition-all duration-150 hover:shadow-[0_6px_16px_rgba(37,99,235,0.28)] active:scale-[0.98]"
                >
                  <Link href={isAuthenticated ? '/dashboard/practice' : '/register'}>
                    {isAuthenticated ? 'Practice Full Bank' : 'Create Free Account'}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Verified Explanation */}
        {checked && (
          <div
            role="status"
            className={cn(
              'rounded-xl border p-4 text-sm transition-colors',
              isCorrect
                ? 'border-[var(--success)]/35 bg-[var(--success-soft)]'
                : 'border-[var(--error)]/35 bg-[var(--error-soft)]'
            )}
          >
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text)]">
              {isCorrect ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
                  Correct
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4 text-[var(--error)]" />
                  Not Yet &mdash; Correct Answer is {q.correct}
                </>
              )}
            </p>
            <p className="mt-2 flex items-start gap-2 text-[13px] leading-relaxed text-[var(--muted)]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary)]" />
              <span>{q.explanation}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
