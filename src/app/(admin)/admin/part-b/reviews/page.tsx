import Link from 'next/link';
import { ArrowRight, CheckCircle2, Clock, FilePenLine } from 'lucide-react';
import { requireReviewerOrAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/utils';

export default async function AdminPartBReviewsQueuePage() {
  await requireReviewerOrAdmin();
  const admin = createAdminClient();

  const { data: rows } = await admin
    .from('prompt_attempts')
    .select(
      'id, word_count, status, submitted_at, profiles(full_name, email), scenarios(title), prompt_evaluations(id, total_score, evaluation_band, is_draft)'
    )
    .in('status', ['submitted', 'under_review', 'evaluated'])
    .order('submitted_at', { ascending: false })
    .limit(60);

  const list = (rows ?? []) as unknown as Array<{
    id: string;
    word_count: number;
    status: string;
    submitted_at: string | null;
    profiles: { full_name: string; email: string } | null;
    scenarios: { title: string } | null;
    prompt_evaluations: Array<{
      id: string;
      total_score: number;
      evaluation_band: string | null;
      is_draft: boolean;
    }>;
  }>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-[#0F172A]">
            <FilePenLine className="h-6 w-6 text-[#14B8A6]" />
            Part B Reviewer Evaluation Queue
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manually grade student prompt-writing submissions using the official
            5-criterion rubric (100 marks). Save draft evaluations or finalize and
            return results to students.
          </p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href="/admin/part-b">Manage Scenarios</Link>
        </Button>
      </div>

      {list.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-slate-500">
            No Part B submissions are waiting in the queue.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {list.map((sub) => {
            const ev = sub.prompt_evaluations?.[0];
            return (
              <Card key={sub.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {sub.scenarios?.title ?? 'Part B Scenario'}
                    </p>
                    <p className="text-xs text-slate-500">
                      Student: {sub.profiles?.full_name || sub.profiles?.email} &bull;{' '}
                      {sub.word_count} words &bull; Submitted{' '}
                      {formatDateTime(sub.submitted_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    {ev && !ev.is_draft ? (
                      <>
                        {ev.evaluation_band && (
                          <Badge variant="accent">{ev.evaluation_band}</Badge>
                        )}
                        <Badge variant="success" className="gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Finalized ({ev.total_score}/100)
                        </Badge>
                      </>
                    ) : ev && ev.is_draft ? (
                      <Badge variant="secondary">Draft Evaluation Saved</Badge>
                    ) : (
                      <Badge variant="warning" className="gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        Pending Review
                      </Badge>
                    )}
                    <Button size="sm" asChild>
                      <Link href={`/admin/part-b/reviews/${sub.id}`}>
                        {ev && !ev.is_draft ? 'Inspect' : 'Evaluate'}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
