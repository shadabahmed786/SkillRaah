import { requireUser } from '@/lib/auth/session';
import { InteractivePracticeRunner } from '@/components/practice/interactive-practice-runner';

export default async function PracticeAttemptPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  await requireUser();
  const { attemptId } = await params;

  return <InteractivePracticeRunner attemptId={attemptId} />;
}
