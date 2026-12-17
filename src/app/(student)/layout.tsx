import { requireUser } from '@/lib/auth/session';
import { AppShell } from '@/components/layout/app-shell';

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireUser();

  return (
    <AppShell
      userName={session.profile?.full_name || 'Student'}
      userEmail={session.email}
      isAdminOrReviewer={session.isAdmin || session.isReviewer}
    >
      {children}
    </AppShell>
  );
}
