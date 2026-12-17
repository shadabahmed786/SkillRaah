import Link from 'next/link';
import { ArrowRight, BookOpen, CheckCircle2 } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { calculatePercentage } from '@/lib/utils';

export default async function LearningHubPage() {
  const session = await requireUser();
  const supabase = await createClient();

  const [{ data: courses }, { data: topics }, { data: masteryRows }] =
    await Promise.all([
      supabase
        .from('courses')
        .select('*')
        .eq('is_active', true)
        .order('category')
        .order('display_order'),
      supabase.from('topics').select('id, course_id'),
      supabase
        .from('topic_mastery')
        .select('topic_id, is_completed')
        .eq('user_id', session.userId),
    ]);

  const completedSet = new Set(
    (masteryRows ?? []).filter((m) => m.is_completed).map((m) => m.topic_id)
  );

  const topicsByCourse = new Map<string, string[]>();
  for (const t of topics ?? []) {
    const arr = topicsByCourse.get(t.course_id) ?? [];
    arr.push(t.id);
    topicsByCourse.set(t.course_id, arr);
  }

  const commonCourses = (courses ?? []).filter((c) => c.category === 'common_core');
  const domainCourses = (courses ?? []).filter((c) => c.category === 'domain_core');

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Learning Hub</h1>
          <p className="mt-1 text-sm text-slate-600">
            Structured study roadmap: Programme &rarr; Course &rarr; Topic &rarr; Study Notes, PDFs &amp; References.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/programmes">Change Degree Programme</Link>
        </Button>
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            Common Computing Core (75% of Part A &mdash; 10 Courses)
          </h2>
          <Badge variant="default">10% weight each</Badge>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {commonCourses.map((course) => {
            const topicIds = topicsByCourse.get(course.id) ?? [];
            const completed = topicIds.filter((id) => completedSet.has(id)).length;
            const pct = calculatePercentage(completed, topicIds.length);

            return (
              <Card
                key={course.id}
                className="flex flex-col justify-between transition-shadow hover:border-blue-200 hover:shadow-md"
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary" className="font-mono text-xs">
                      {course.code}
                    </Badge>
                    <span className="text-xs font-medium text-slate-500">
                      {topicIds.length} topic{topicIds.length === 1 ? '' : 's'}
                    </span>
                  </div>
                  <CardTitle className="mt-2">{course.title}</CardTitle>
                  <CardDescription className="line-clamp-2">
                    {course.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs text-slate-600">
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
                        {completed}/{topicIds.length} completed
                      </span>
                      <span className="font-semibold">{Math.round(pct)}%</span>
                    </div>
                    <Progress value={pct} />
                  </div>
                  <Button variant="outline" size="sm" className="w-full" asChild>
                    <Link href={`/learn/${course.slug}`}>
                      <BookOpen className="h-4 w-4" />
                      Open Course
                      <ArrowRight className="ml-auto h-4 w-4" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            Programme-Specific Domain Courses (25% of Part A)
          </h2>
          <Badge variant="accent">Imported per Programme</Badge>
        </div>

        {domainCourses.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-6 text-sm text-slate-600">
              No programme-specific domain courses have been imported yet. To
              ensure accuracy with the official HEC NSCT framework, administrators
              import official domain courses directly via the Admin CMS without
              inventing syllabus entries.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {domainCourses.map((course) => (
              <Card key={course.id}>
                <CardHeader>
                  <Badge variant="accent" className="w-fit font-mono text-xs">
                    {course.code}
                  </Badge>
                  <CardTitle className="mt-2">{course.title}</CardTitle>
                  <CardDescription>{course.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button variant="outline" size="sm" className="w-full" asChild>
                    <Link href={`/learn/${course.slug}`}>Open Course</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
