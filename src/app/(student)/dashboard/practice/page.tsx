import Link from 'next/link';
import { History } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { InteractivePracticeConfigurator } from '@/components/practice/interactive-practice-configurator';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDateTime, formatDuration } from '@/lib/utils';

export default async function DashboardPracticePage({
  searchParams,
}: {
  searchParams: Promise<{ courseId?: string; topicId?: string }>;
}) {
  const { courseId, topicId } = await searchParams;
  const session = await requireUser();
  const supabase = await createClient();

  const [
    { data: programmes },
    { data: courses },
    { data: topics },
    { data: history },
  ] = await Promise.all([
    supabase.from('programmes').select('id, code, name').order('display_order'),
    supabase.from('courses').select('id, code, title').order('display_order'),
    supabase.from('topics').select('id, course_id, title').order('display_order'),
    supabase
      .from('practice_attempts')
      .select('*')
      .eq('user_id', session.userId)
      .order('created_at', { ascending: false })
      .limit(12),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">Interactive Practice Mode</h1>
        <p className="mt-1 text-sm text-slate-600">
          Answer one question at a time, verify answers securely on the server, and
          build mastery with immediate verified explanations.
        </p>
      </div>

      <InteractivePracticeConfigurator
        programmes={programmes ?? []}
        courses={courses ?? []}
        topics={topics ?? []}
        defaultProgrammeId={session.studentProfile?.programme_id ?? ''}
        defaultCourseId={courseId ?? ''}
        defaultTopicId={topicId ?? ''}
      />

      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
          <History className="h-5 w-5 text-[#2563EB]" />
          Recent Practice Sessions
        </h2>

        {(history ?? []).length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-6 text-center text-sm text-slate-500">
              No practice sessions yet. Configure your first practice drill above!
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2.5">
            {(history ?? []).map((h) => (
              <Card key={h.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-semibold text-slate-900">{h.title}</p>
                    <p className="text-xs text-slate-500">
                      {formatDateTime(h.created_at)} &bull;{' '}
                      {h.correct_answers}/{h.total_questions} correct &bull;{' '}
                      {formatDuration(h.duration_seconds)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={h.status === 'completed' ? 'success' : 'warning'}>
                      {h.status === 'completed'
                        ? `${Math.round(Number(h.accuracy_percentage))}% Accuracy`
                        : 'In Progress'}
                    </Badge>
                    <Button size="sm" variant="outline" asChild>
                      <Link href={`/dashboard/practice/${h.id}`}>
                        {h.status === 'completed' ? 'View Results' : 'Resume'}
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
