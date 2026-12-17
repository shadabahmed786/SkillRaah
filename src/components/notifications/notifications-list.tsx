'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { formatDateTime } from '@/lib/utils';

export interface NotificationRow {
  id: string;
  title: string;
  message: string;
  link_url: string | null;
  is_read: boolean;
  created_at: string;
}

export function NotificationsList({
  userId,
  initialItems,
}: {
  userId: string;
  initialItems: NotificationRow[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [busy, setBusy] = useState(false);

  const unreadCount = items.filter((i) => !i.is_read).length;

  async function markOneRead(id: string) {
    const supabase = createClient();
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id)
      .eq('user_id', userId);
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
    router.refresh();
  }

  async function markAllRead() {
    setBusy(true);
    try {
      const supabase = createClient();
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', userId)
        .eq('is_read', false);
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-600">
          <strong>{unreadCount}</strong> unread notification
          {unreadCount === 1 ? '' : 's'}
        </p>
        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={markAllRead}
          >
            <CheckCheck className="h-4 w-4" />
            Mark All as Read
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-slate-500">
            <Bell className="mx-auto mb-2 h-6 w-6 text-slate-300" />
            You have no notifications yet. Real-time updates for new mock exams,
            materials, and Part B evaluations will appear here.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <Card
              key={n.id}
              className={!n.is_read ? 'border-blue-200 bg-blue-50/40' : undefined}
            >
              <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {n.title}
                    </p>
                    {!n.is_read && <Badge variant="default">New</Badge>}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {n.message}
                  </p>
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    {formatDateTime(n.created_at)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {n.link_url && (
                    <Button
                      size="sm"
                      variant="outline"
                      asChild
                      onClick={() => {
                        if (!n.is_read) void markOneRead(n.id);
                      }}
                    >
                      <Link href={n.link_url}>Open</Link>
                    </Button>
                  )}
                  {!n.is_read && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void markOneRead(n.id)}
                    >
                      Mark Read
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
