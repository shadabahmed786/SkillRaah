'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, Globe, XCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';

export interface ReviewQueueItem {
  id: string;
  statement: string;
  explanation: string;
  difficulty: string;
  cognitive_level: string;
  review_status: string;
  publication_status: string;
  course_code: string;
  options: Array<{
    option_label: string;
    option_text: string;
    is_correct: boolean;
  }>;
}

export function ReviewQueueManager({
  reviewerId,
  items,
}: {
  reviewerId: string;
  items: ReviewQueueItem[];
}) {
  const router = useRouter();
  const [comments, setComments] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'destructive'; text: string } | null>(null);

  async function decide(questionId: string, decision: 'approved' | 'rejected') {
    const comment = (comments[questionId] ?? '').trim();
    if (decision === 'rejected' && comment.length < 5) {
      setMessage({
        type: 'destructive',
        text: 'Please provide reviewer comments explaining why the question is rejected.',
      });
      return;
    }

    setBusyId(questionId);
    setMessage(null);
    try {
      const supabase = createClient();
      await supabase.from('question_reviews').insert({
        question_id: questionId,
        reviewer_id: reviewerId,
        decision,
        comments: comment || null,
      });

      await supabase
        .from('questions')
        .update({
          review_status: decision,
          reviewed_by: reviewerId,
        })
        .eq('id', questionId);

      await supabase.from('audit_logs').insert({
        actor_id: reviewerId,
        action: `review_question_${decision}`,
        entity_type: 'questions',
        entity_id: questionId,
        details: { comments: comment },
      });

      setMessage({
        type: 'success',
        text:
          decision === 'approved'
            ? 'Question approved. You can now publish it.'
            : 'Question rejected with reviewer feedback.',
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function publish(questionId: string) {
    setBusyId(questionId);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc('publish_question', {
        p_question_id: questionId,
      });
      if (error) {
        setMessage({ type: 'destructive', text: error.message });
      } else {
        setMessage({ type: 'success', text: 'Question published to students.' });
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      {message && <Alert variant={message.type}>{message.text}</Alert>}

      {items.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-slate-500">
            No questions are currently waiting in the review queue.
          </CardContent>
        </Card>
      ) : (
        items.map((q) => (
          <Card key={q.id}>
            <CardContent className="space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="default" className="font-mono">
                    {q.course_code}
                  </Badge>
                  <Badge variant="outline">{q.difficulty}</Badge>
                  <Badge variant="secondary">{q.cognitive_level}</Badge>
                  <Badge
                    variant={
                      q.review_status === 'approved' ? 'success' : 'warning'
                    }
                  >
                    {q.review_status}
                  </Badge>
                </div>
                <Button variant="ghost" size="sm" asChild>
                  <Link href={`/admin/questions/${q.id}`}>Edit</Link>
                </Button>
              </div>

              <p className="font-medium text-slate-900">{q.statement}</p>

              <div className="grid gap-2 sm:grid-cols-2">
                {q.options.map((o) => (
                  <div
                    key={o.option_label}
                    className={`rounded-lg border p-2.5 text-xs ${
                      o.is_correct
                        ? 'border-green-500 bg-green-50 font-medium text-green-900'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <span className="mr-1.5 font-mono font-bold">
                      {o.option_label}.
                    </span>
                    {o.option_text}
                  </div>
                ))}
              </div>

              <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                <strong>Explanation:</strong> {q.explanation}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Input
                  placeholder="Reviewer comments (required if rejecting)..."
                  value={comments[q.id] ?? ''}
                  onChange={(e) =>
                    setComments((prev) => ({ ...prev, [q.id]: e.target.value }))
                  }
                  className="min-w-[240px] flex-1"
                />
                {q.review_status !== 'approved' && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId === q.id}
                    onClick={() => decide(q.id, 'approved')}
                  >
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    Approve
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="destructive"
                  disabled={busyId === q.id}
                  onClick={() => decide(q.id, 'rejected')}
                >
                  <XCircle className="h-4 w-4" />
                  Reject
                </Button>
                <Button
                  size="sm"
                  variant="success"
                  disabled={busyId === q.id}
                  onClick={() => publish(q.id)}
                >
                  <Globe className="h-4 w-4" />
                  Publish
                </Button>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
