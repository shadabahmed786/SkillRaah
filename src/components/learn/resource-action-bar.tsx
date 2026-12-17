'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Circle, Download, ExternalLink } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { BookmarkToggleButton } from '@/components/bookmarks/bookmark-toggle-button';

export function ResourceActionBar({
  userId,
  resourceId,
  documentId,
  externalUrl,
  allowDownload,
  initialCompleted,
  initialBookmarked,
}: {
  userId: string;
  resourceId: string;
  documentId: string | null;
  externalUrl: string | null;
  allowDownload: boolean;
  initialCompleted: boolean;
  initialBookmarked: boolean;
}) {
  const router = useRouter();
  const [completed, setCompleted] = useState(initialCompleted);
  const [busy, setBusy] = useState(false);

  async function recordAccess() {
    const supabase = createClient();
    await supabase.from('resource_progress').upsert(
      {
        user_id: userId,
        resource_id: resourceId,
        last_accessed_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,resource_id' }
    );
  }

  async function toggleCompleted() {
    setBusy(true);
    const next = !completed;
    try {
      const supabase = createClient();
      await supabase.from('resource_progress').upsert(
        {
          user_id: userId,
          resource_id: resourceId,
          is_completed: next,
          completed_at: next ? new Date().toISOString() : null,
          last_accessed_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,resource_id' }
      );
      setCompleted(next);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 pt-3">
      {documentId && (
        <Button
          variant="outline"
          size="sm"
          asChild
          onClick={() => {
            void recordAccess();
          }}
        >
          <a
            href={`/api/storage/signed-url?documentId=${documentId}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {allowDownload ? (
              <>
                <Download className="h-3.5 w-3.5" />
                Open / Download PDF
              </>
            ) : (
              <>
                <ExternalLink className="h-3.5 w-3.5" />
                View PDF
              </>
            )}
          </a>
        </Button>
      )}

      {externalUrl && (
        <Button
          variant="outline"
          size="sm"
          asChild
          onClick={() => {
            void recordAccess();
          }}
        >
          <a href={externalUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-3.5 w-3.5" />
            Open Link
          </a>
        </Button>
      )}

      <Button
        type="button"
        variant={completed ? 'success' : 'ghost'}
        size="sm"
        disabled={busy}
        onClick={toggleCompleted}
      >
        {completed ? (
          <>
            <CheckCircle2 className="h-3.5 w-3.5" />
            Completed
          </>
        ) : (
          <>
            <Circle className="h-3.5 w-3.5" />
            Mark Complete
          </>
        )}
      </Button>

      <BookmarkToggleButton
        entityType="resource"
        entityId={resourceId}
        initialBookmarked={initialBookmarked}
        compact
      />
    </div>
  );
}
