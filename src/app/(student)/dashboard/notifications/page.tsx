import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import {
  NotificationsList,
  type NotificationRow,
} from '@/components/notifications/notifications-list';

export default async function DashboardNotificationsPage() {
  const session = await requireUser();
  const supabase = await createClient();

  const { data } = await supabase
    .from('notifications')
    .select('id, title, message, link_url, is_read, created_at')
    .eq('user_id', session.userId)
    .order('created_at', { ascending: false })
    .limit(50);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">Notifications</h1>
        <p className="mt-1 text-sm text-slate-600">
          Updates on newly published exams, learning materials, and Part B manual
          reviewer feedback.
        </p>
      </div>

      <NotificationsList
        userId={session.userId}
        initialItems={(data ?? []) as NotificationRow[]}
      />
    </div>
  );
}
