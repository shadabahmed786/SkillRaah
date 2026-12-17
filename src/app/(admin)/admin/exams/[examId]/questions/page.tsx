import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { requireAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import {
  ExamQuestionAssigner,
  type AssignableQuestion,
} from '@/components/admin/exam-question-assigner';

export default async function AdminExamQuestionsPage({
  params,
}: {
  params: Promise<{ examId: string }>;
}) {
  const { examId } = await params;
  const session = await requireAdmin();
  const admin = createAdminClient();

  const [{ data: exam }, { data: courses }, { data: questions }, { data: assigned }] =
    await Promise.all([
      admin.from('exams').select('id, title').eq('id', examId).maybeSingle(),
      admin.from('courses').select('id, code, title').order('display_order'),
      admin
        .from('questions')
        .select('id, statement, difficulty, course_id, courses(code, category)')
        .eq('publication_status', 'published')
        .order('created_at', { ascending: false })
        .limit(200),
      admin.from('exam_questions').select('question_id').eq('exam_id', examId),
    ]);

  if (!exam) notFound();

  const formatted: AssignableQuestion[] = (
    (questions ?? []) as unknown as Array<{
      id: string;
      statement: string;
      difficulty: string;
      course_id: string;
      courses: { code: string; category: string } | null;
    }>
  ).map((q) => ({
    id: q.id,
    statement: q.statement,
    difficulty: q.difficulty,
    course_id: q.course_id,
    course_code: q.courses?.code ?? 'CORE',
    course_category: q.courses?.category ?? 'common_core',
  }));

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/admin/exams/${exam.id}`}
          className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#2563EB]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {exam.title}
        </Link>
        <h1 className="text-2xl font-bold text-[#0F172A]">
          Assign Questions &mdash; {exam.title}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Select verified, published MCQs to include in Part A of this examination.
        </p>
      </div>

      <ExamQuestionAssigner
        examId={exam.id}
        actorId={session.userId}
        courses={courses ?? []}
        publishedQuestions={formatted}
        initialAssignedIds={(assigned ?? []).map((a) => a.question_id)}
      />
    </div>
  );
}
