'use client';

import { useState } from 'react';
import { Bookmark } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function BookmarkToggleButton({
  entityType,
  entityId,
  initialBookmarked,
  revisionList = 'General Revision',
  compact = false,
}: {
  entityType: 'question' | 'resource' | 'topic';
  entityId: string;
  initialBookmarked: boolean;
  revisionList?: string;
  compact?: boolean;
}) {
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    try {
      const res = await fetch('/api/bookmarks/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entityType, entityId, revisionList }),
      });
      if (res.ok) {
        const data = await res.json();
        setBookmarked(Boolean(data.bookmarked));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      type="button"
      variant={bookmarked ? 'default' : 'outline'}
      size="sm"
      disabled={busy}
      onClick={toggle}
      aria-pressed={bookmarked}
    >
      <Bookmark className="h-3.5 w-3.5" />
      {!compact && (bookmarked ? 'Bookmarked' : 'Bookmark')}
    </Button>
  );
}
