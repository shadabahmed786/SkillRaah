'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCcw } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';

export type TopicProgressStatus =
  | 'not_started'
  | 'in_progress'
  | 'completed'
  | 'needs_revision';

export function TopicCompleteButton({
  userId,
  topicId,
  initialCompleted,
  initialStatus,
  hasPracticeStats = false,
}: {
  userId: string;
  topicId: string;
  initialCompleted: boolean;
  initialStatus?: TopicProgressStatus;
  hasPracticeStats?: boolean;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<TopicProgressStatus>(
    initialStatus ?? (initialCompleted ? 'completed' : 'not_started')
  );
  const [loading, setLoading] = useState(false);

  async function updateStatus(nextStatus: TopicProgressStatus) {
    setLoading(true);
    const isCompleted = nextStatus === 'completed';
    try {
      const supabase = createClient();
      await supabase.from('topic_mastery').upsert(
        {
          user_id: userId,
          topic_id: topicId,
          progress_status: nextStatus,
          is_completed: isCompleted,
          completed_at: isCompleted ? new Date().toISOString() : null,
        },
        { onConflict: 'user_id,topic_id' }
      );
      setStatus(nextStatus);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function resetPracticeProgress() {
    setLoading(true);
    try {
      const supabase = createClient();
      await supabase
        .from('topic_mastery')
        .update({
          questions_attempted: 0,
          questions_correct: 0,
          accuracy_percentage: 0,
        })
        .eq('user_id', userId)
        .eq('topic_id', topicId);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={status}
        disabled={loading}
        onChange={(e) => updateStatus(e.target.value as TopicProgressStatus)}
        className="h-9 w-40 text-xs font-medium"
        aria-label="Topic preparation status"
      >
        <option value="not_started">Not Started</option>
        <option value="in_progress">In Progress</option>
        <option value="completed">Completed</option>
        <option value="needs_revision">Needs Revision</option>
      </Select>

      {hasPracticeStats && (
        <Button
          variant="ghost"
          size="sm"
          onClick={resetPracticeProgress}
          disabled={loading}
          title="Reset topic practice accuracy stats"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Stats
        </Button>
      )}
    </div>
  );
}
