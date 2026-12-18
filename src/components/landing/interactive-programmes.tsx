'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface ProgrammePreview {
  code: string;
  name: string;
  focus: string;
}

const PROGRAMMES: ProgrammePreview[] = [
  {
    code: 'BSCS',
    name: 'BS Computer Science',
    focus: 'Core computing theory, algorithms, systems architecture, and software design.',
  },
  {
    code: 'BSSE',
    name: 'BS Software Engineering',
    focus: 'Software lifecycle, requirements engineering, architecture, testing, and quality assurance.',
  },
  {
    code: 'BSAI',
    name: 'BS Artificial Intelligence',
    focus: 'Knowledge representation, search, machine learning foundations, and intelligent systems.',
  },
  {
    code: 'BSDS',
    name: 'BS Data Science',
    focus: 'Statistical computing, data engineering, analytics pipelines, and decision modeling.',
  },
  {
    code: 'BSCYS',
    name: 'BS Cyber Security',
    focus: 'Network defense, cryptography, secure systems, vulnerability assessment, and governance.',
  },
  {
    code: 'BSBI',
    name: 'BS Bioinformatics',
    focus: 'Computational biology, genomic data structures, algorithmic sequence analysis, and databases.',
  },
  {
    code: 'BSIS',
    name: 'BS Information Systems',
    focus: 'Enterprise information systems, database management, business processes, and IT governance.',
  },
  {
    code: 'BSMG',
    name: 'BS Multimedia and Gaming',
    focus: 'Interactive graphics, game architecture, real-time systems, and digital media engineering.',
  },
  {
    code: 'BSIT',
    name: 'BS Information Technology',
    focus: 'Enterprise networks, cloud infrastructure, systems administration, and web technologies.',
  },
  {
    code: 'BSCE',
    name: 'BS Computer Engineering',
    focus: 'Hardware-software co-design, embedded systems, computer architecture, and low-level networks.',
  },
];

export function InteractiveProgrammes({
  isAuthenticated,
}: {
  isAuthenticated: boolean;
}) {
  const [selected, setSelected] = useState<ProgrammePreview>(PROGRAMMES[0]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
        {PROGRAMMES.map((prog) => {
          const isActive = selected.code === prog.code;
          return (
            <button
              key={prog.code}
              type="button"
              onClick={() => setSelected(prog)}
              onMouseEnter={() => setSelected(prog)}
              aria-pressed={isActive}
              className={cn(
                'group relative flex h-full min-h-[126px] flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                isActive
                  ? 'border-[var(--primary)] bg-[var(--primary-soft)] shadow-[0_6px_20px_-10px_rgba(37,99,235,0.28)] ring-1 ring-[var(--primary)]/20'
                  : 'border-[var(--border)] bg-[var(--surface)] shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 hover:border-[var(--primary)]/45 hover:shadow-[0_8px_20px_-12px_rgba(15,23,42,0.12)]'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    'inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-tight transition-colors duration-150',
                    isActive
                      ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                      : 'bg-[var(--surface-subtle)] text-[var(--muted)] group-hover:bg-[var(--primary-soft)] group-hover:text-[var(--primary)]'
                  )}
                >
                  {prog.code}
                </span>
                {isActive ? (
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-[var(--primary)]"
                    aria-hidden="true"
                  />
                ) : (
                  <ArrowRight
                    className="h-3.5 w-3.5 shrink-0 text-[var(--muted)] opacity-0 transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--primary)] group-hover:opacity-100"
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="mt-3.5">
                <p className="text-[13.5px] font-semibold leading-snug text-[var(--text)]">
                  {prog.name}
                </p>
                <p className="mt-1.5 text-[11px] font-medium text-[var(--muted)]">
                  75% Common &bull; 25% Domain
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Programme Preview Dock */}
      <div className="flex flex-col justify-between gap-5 rounded-2xl border border-[var(--border)] border-l-4 border-l-[var(--primary)] bg-[var(--bg)] p-6 shadow-[0_8px_28px_-14px_rgba(15,23,42,0.1)] transition-all duration-200 sm:flex-row sm:items-center sm:p-7">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center rounded-full bg-[var(--primary)] px-3 py-0.5 font-mono text-xs font-bold text-[var(--on-primary)] shadow-xs">
              {selected.code}
            </span>
            <h3 className="font-heading text-lg font-bold tracking-tight text-[var(--text)]">
              {selected.name}
            </h3>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/25 bg-[var(--accent-soft)] px-3 py-0.5 text-[11.5px] font-semibold text-[var(--accent)]">
              <Layers className="h-3 w-3 shrink-0" />
              10 Shared Common Core Courses + Domain Core
            </span>
          </div>
          <p className="max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
            {selected.focus}
          </p>
        </div>

        <Button
          asChild
          className="group h-10 shrink-0 rounded-full px-5 text-sm font-semibold shadow-[0_2px_8px_rgba(37,99,235,0.2)] transition-all duration-150 hover:shadow-[0_6px_16px_rgba(37,99,235,0.28)] active:scale-[0.98]"
        >
          <Link href={isAuthenticated ? '/dashboard/courses' : '/register'}>
            Explore {selected.code}
            <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
