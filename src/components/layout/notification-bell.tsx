'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

export function NotificationBellLink({ active }: { active: boolean }) {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let mounted = true;
    async function loadCount() {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;
        const { count } = await supabase
          .from('notifications')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('is_read', false);
        if (mounted) setUnread(count ?? 0);
      } catch {
        // Ignore transient network errors
      }
    }
    loadCount();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <Link
      href="/dashboard/notifications"
      className={cn(
        'flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
        active
          ? 'bg-blue-50 text-[#2563EB]'
          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
      )}
    >
      <span className="flex items-center gap-3">
        <Bell className="h-4 w-4 shrink-0" />
        Notifications
      </span>
      {unread > 0 && (
        <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#2563EB] px-1.5 text-[11px] font-bold text-white">
          {unread}
        </span>
      )}
    </Link>
  );
}
