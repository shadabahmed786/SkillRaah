import Link from 'next/link';
import { Award, CheckCircle2, Clock, FilePenLine } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { OFFICIAL_PART_B_RUBRIC } from '@/types/database';
import { formatDateTime } from '@/lib/utils';

export default async function PartBHubPage() {
  const session = await requireUser();
  const supabase = await createClient();

  const [{ data: scenarios }, { data: attempts }] = await Promise.all([
    supabase
      .from('scenarios')
      .select('*')
      .eq('is_published', true)
      .order('created_at', { ascending: false }),
    supabase
      .from('prompt_attempts')
      .select(
        'id, scenario_id, word_count, status, submitted_at, updated_at, scenarios(id, title), prompt_evaluations(id, total_score, evaluated_at)'
      )
      .eq('user_id', session.userId)
      .order('updated_at', { ascending: false }),
  ]);

  const myAttempts = (attempts ?? []) as unknown as Array<{
    id: string;
    scenario_id: string;
    word_count: number;
    status: string;
    submitted_at: string | null;
    updated_at: string;
    scenarios: { id: string; title: string } | null;
    prompt_evaluations: Array<{
      id: string;
      total_score: number;
      evaluated_at: string;
    }>;
  }>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">
          Part B &mdash; Prompt Writing Practice
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Practice writing clear, structured, verifiable technical prompts
          (300&ndash;600 words). Submissions are manually evaluated by authorized
          human reviewers against the 5-criterion rubric.
        </p>
      </div>

      {/* Scenarios */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Available Problem-Solving Scenarios
        </h2>
        {(scenarios ?? []).length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-8 text-center text-sm text-slate-500">
              No Part B scenarios are published yet.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {(scenarios ?? []).map((s) => (
              <Card key={s.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        s.difficulty === 'Hard'
                          ? 'destructive'
                          : s.difficulty === 'Medium'
                          ? 'warning'
                          : 'success'
                      }
                    >
                      {s.difficulty}
                    </Badge>
                    <Badge variant="outline">
                      {s.suggested_min_words}&ndash;{s.suggested_max_words} words
                    </Badge>
                    {s.is_demo_content && (
                      <Badge variant="warning">Demo Scenario</Badge>
                    )}
                  </div>
                  <CardTitle className="mt-2">{s.title}</CardTitle>
                  <CardDescription className="line-clamp-3">
                    {s.context_description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button asChild className="w-full">
                    <Link href={`/part-b/${s.id}`}>
                      <FilePenLine className="h-4 w-4" />
                      Open Scenario &amp; Write Response
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Official Rubric Reference */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Award className="h-5 w-5 text-[#14B8A6]" />
            Official Part B Evaluation Rubric (100 Marks Total)
          </CardTitle>
          <CardDescription>
            Authorized human reviewers assign marks and written feedback for each
            criterion below. No automated AI grading is used.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Criterion</th>
                  <th className="px-4 py-2.5">What Reviewers Look For</th>
                  <th className="px-4 py-2.5 text-right">Weight</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {OFFICIAL_PART_B_RUBRIC.map((c) => (
                  <tr key={c.key}>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {c.title}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {c.description}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-[#2563EB]">
                      {c.weight}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* My Submissions */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          My Drafts &amp; Submissions
        </h2>
        {myAttempts.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-6 text-center text-sm text-slate-500">
              You haven&apos;t started any Part B prompt writing responses yet.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {myAttempts.map((attempt) => {
              const evalRow = attempt.prompt_evaluations?.[0];
              return (
                <Card key={attempt.id}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {attempt.scenarios?.title ?? 'Scenario'}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {attempt.word_count} words &bull; Updated{' '}
                        {formatDateTime(attempt.updated_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {evalRow ? (
                        <Badge variant="success" className="gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Evaluated: {evalRow.total_score}/100
                        </Badge>
                      ) : attempt.status === 'submitted' ||
                        attempt.status === 'under_review' ? (
                        <Badge variant="default" className="gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          Awaiting Manual Review
                        </Badge>
                      ) : (
                        <Badge variant="secondary">Draft</Badge>
                      )}
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/part-b/${attempt.scenario_id}`}>
                          {evalRow
                            ? 'View Feedback'
                            : attempt.status === 'draft'
                            ? 'Continue Draft'
                            : 'View Submission'}
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
