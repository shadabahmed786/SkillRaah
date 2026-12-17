import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ListChecks } from 'lucide-react';
import { requireAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import {
  ExamBuilderForm,
  type ExamBuilderInitial,
} from '@/components/admin/exam-builder-form';
import { Button } from '@/components/ui/button';

export default async function AdminEditExamPage({
  params,
}: {
  params: Promise<{ examId: string }>;
}) {
  const { examId } = await params;
  const session = await requireAdmin();
  const admin = createAdminClient();

  const [{ data: exam }, { data: programmes }] = await Promise.all([
    admin.from('exams').select('*').eq('id', examId).maybeSingle(),
    admin.from('programmes').select('id, code, name').order('display_order'),
  ]);

  if (!exam) notFound();

  const diff = (exam.difficulty_distribution ?? {
    Easy: 30,
    Medium: 50,
    Hard: 20,
  }) as { Easy: number; Medium: number; Hard: number };

  const initial: ExamBuilderInitial = {
    id: exam.id,
    title: exam.title,
    description: exam.description ?? '',
    duration_minutes: exam.duration_minutes,
    total_marks: Number(exam.total_marks),
    max_attempts: exam.max_attempts ?? 3,
    includes_part_b: exam.includes_part_b,
    randomize_questions: exam.randomize_questions,
    randomize_options: exam.randomize_options,
    is_published: exam.is_published,
    is_archived: Boolean(exam.is_archived),
    available_from: exam.available_from
      ? new Date(exam.available_from).toISOString().slice(0, 16)
      : '',
    available_until: exam.available_until
      ? new Date(exam.available_until).toISOString().slice(0, 16)
      : '',
    eligible_programme_ids: Array.isArray(exam.eligible_programme_ids)
      ? exam.eligible_programme_ids
      : [],
    difficulty_distribution: diff,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin/exams"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#2563EB]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Examinations
          </Link>
          <h1 className="text-2xl font-bold text-[#0F172A]">{exam.title}</h1>
        </div>
        <Button asChild>
          <Link href={`/admin/exams/${exam.id}/questions`}>
            <ListChecks className="h-4 w-4" />
            Assign Questions
          </Link>
        </Button>
      </div>

      <ExamBuilderForm
        actorId={session.userId}
        programmes={programmes ?? []}
        initial={initial}
      />
    </div>
  );
}
