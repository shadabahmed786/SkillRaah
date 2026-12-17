import { requireReviewerOrAdmin } from '@/lib/auth/session';
import { AdminShell } from '@/components/layout/admin-shell';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireReviewerOrAdmin();

  return (
    <AdminShell
      userName={session.profile?.full_name || session.email}
      isAdmin={session.isAdmin}
      isContentManager={session.isContentManager}
      isQuestionReviewer={session.isQuestionReviewer}
      isPartBEvaluator={session.isPartBEvaluator}
    >
      {children}
    </AdminShell>
  );
}
