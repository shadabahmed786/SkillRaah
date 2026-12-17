'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Info, RefreshCw, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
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

  function nextQuestion() {
    setIndex((prev) => (prev + 1) % SAMPLE_QUESTIONS.length);
    setSelected(null);
    setChecked(false);
  }

  return (
    <Card className="mx-auto max-w-3xl overflow-hidden shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default" className="font-mono">
              {q.course}
            </Badge>
            <Badge variant="accent">{q.cognitive}</Badge>
            <Badge variant="warning">
              Sample {index + 1} of {SAMPLE_QUESTIONS.length}
            </Badge>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={nextQuestion}
            className="h-8 text-xs text-[var(--muted)] hover:text-[var(--primary)]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Try another question
          </Button>
        </div>
        <CardTitle className="mt-3 text-lg leading-relaxed">
          {q.statement}
        </CardTitle>
        <CardDescription>
          Select an option and check your answer to preview SkillRaah&apos;s
          verified explanations.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid gap-2.5 sm:grid-cols-2">
          {q.options.map((opt) => {
            const isPicked = selected === opt.label;
            let cls =
              'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--primary)] hover:bg-[var(--surface-subtle)]/50';

            if (checked) {
              if (opt.label === q.correct) {
                cls =
                  'border-[var(--success)] bg-[var(--success-soft)] text-[var(--text)]';
              } else if (isPicked && !isCorrect) {
                cls =
                  'border-[var(--error)] bg-[var(--error-soft)] text-[var(--text)]';
              }
            } else if (isPicked) {
              cls =
                'border-[var(--primary)] bg-[var(--primary-soft)] ring-1 ring-[var(--primary)] scale-[1.01]';
            }

            return (
              <button
                key={opt.label}
                type="button"
                disabled={checked}
                onClick={() => setSelected(opt.label)}
                className={cn(
                  'flex items-start gap-2.5 rounded-xl border p-3.5 text-left text-sm transition-all duration-150',
                  cls
                )}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--border)] font-mono text-xs font-bold text-[var(--text)]">
                  {opt.label}
                </span>
                <span className="flex-1 text-[var(--text)]">{opt.text}</span>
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

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2.5">
            {!checked ? (
              <Button
                type="button"
                disabled={!selected}
                onClick={() => setChecked(true)}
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
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Try Another Question
                </Button>
                <Button size="sm" asChild>
                  <Link href={isAuthenticated ? '/dashboard/practice' : '/register'}>
                    {isAuthenticated ? 'Practice Full Bank' : 'Create Free Account'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>

        {checked && (
          <div
            role="status"
            className={cn(
              'rounded-xl border p-4 text-sm transition-all',
              isCorrect
                ? 'border-[var(--success)]/40 bg-[var(--success-soft)]'
                : 'border-[var(--error)]/40 bg-[var(--error-soft)]'
            )}
          >
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--text)]">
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
            <p className="mt-1.5 flex items-start gap-2 text-xs leading-relaxed text-[var(--muted)]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary)]" />
              <span>{q.explanation}</span>
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
