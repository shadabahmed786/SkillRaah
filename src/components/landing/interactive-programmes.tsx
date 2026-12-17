'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Layers } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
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
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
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
                'group flex flex-col justify-between rounded-xl border p-4 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                isActive
                  ? 'border-[var(--primary)] bg-[var(--primary-soft)] shadow-sm -translate-y-0.5'
                  : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--primary)]/50 hover:-translate-y-0.5'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <Badge
                  variant={isActive ? 'default' : 'secondary'}
                  className="font-mono text-[11px]"
                >
                  {prog.code}
                </Badge>
                {isActive && (
                  <CheckCircle2 className="h-4 w-4 text-[var(--primary)]" />
                )}
              </div>
              <p className="mt-3 text-sm font-semibold text-[var(--text)]">
                {prog.name}
              </p>
              <p className="mt-1 text-[11px] text-[var(--muted)]">
                75% Common &bull; 25% Domain
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Programme Preview Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default" className="font-mono">
              {selected.code}
            </Badge>
            <h3 className="text-base font-bold text-[var(--text)]">
              {selected.name}
            </h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
              <Layers className="h-3 w-3" />
              10 Shared Common Core Courses + Domain Core
            </span>
          </div>
          <p className="max-w-2xl text-sm text-[var(--muted)]">
            {selected.focus}
          </p>
        </div>

        <Button asChild className="shrink-0">
          <Link href={isAuthenticated ? '/dashboard/courses' : '/register'}>
            Explore {selected.code}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
