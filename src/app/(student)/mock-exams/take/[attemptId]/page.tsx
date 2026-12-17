import { requireUser } from '@/lib/auth/session';
import { ExamRunner } from '@/components/exam/exam-runner';

export default async function TakeExamPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  await requireUser();
  const { attemptId } = await params;

  return <ExamRunner attemptId={attemptId} />;
}
