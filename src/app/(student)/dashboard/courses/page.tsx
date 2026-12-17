import Link from 'next/link';
import { ArrowRight, BookOpen, CheckCircle2, Clock, Layers } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { calculatePercentage, formatDateTime } from '@/lib/utils';

export default async function DashboardCoursesPage() {
  const session = await requireUser();
  const supabase = await createClient();

  const programmeId = session.studentProfile?.programme_id;

  const [
    { data: programme },
    { data: commonCourses },
    { data: domainCourseLinks },
    { data: topics },
    { data: masteryRows },
    { data: recentTopics },
  ] = await Promise.all([
    programmeId
      ? supabase
          .from('programmes')
          .select('id, code, name, part_a_common_weight, part_a_domain_weight')
          .eq('id', programmeId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from('courses')
      .select('*')
      .eq('category', 'common_core')
      .eq('is_active', true)
      .order('display_order'),
    programmeId
      ? supabase
          .from('programme_courses')
          .select('course_id, weight_percentage, courses(*)')
          .eq('programme_id', programmeId)
          .eq('course_type', 'domain_core')
          .order('display_order')
      : Promise.resolve({ data: [] }),
    supabase.from('topics').select('id, course_id'),
    supabase
      .from('topic_mastery')
      .select('topic_id, is_completed')
      .eq('user_id', session.userId),
    supabase
      .from('topic_mastery')
      .select('topic_id, last_visited_at, is_completed, topics(id, title, courses(id, code, title))')
      .eq('user_id', session.userId)
      .not('last_visited_at', 'is', null)
      .order('last_visited_at', { ascending: false })
      .limit(4),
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

  const domainCourses = (
    (domainCourseLinks ?? []) as unknown as Array<{
      courses: {
        id: string;
        code: string;
        title: string;
        description: string | null;
      } | null;
    }>
  )
    .map((r) => r.courses)
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const recentList = (recentTopics ?? []) as unknown as Array<{
    topic_id: string;
    last_visited_at: string;
    is_completed: boolean;
    topics: {
      id: string;
      title: string;
      courses: { id: string; code: string; title: string } | null;
    } | null;
  }>;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-[#0F172A]">Courses &amp; Syllabus</h1>
            {programme ? (
              <Badge variant="default">
                {programme.code} &mdash; {programme.name}
              </Badge>
            ) : (
              <Link href="/programmes">
                <Badge variant="warning">Select Degree Programme</Badge>
              </Link>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Programme &rarr; Course &rarr; Topic &rarr; Subtopic &rarr; Learning Resources.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/dashboard/resources">All Resources</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/programmes">Switch Programme</Link>
          </Button>
        </div>
      </div>

      {/* Resume Previously Visited Topics */}
      {recentList.length > 0 && (
        <Card className="border-blue-100 bg-blue-50/40">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-4 w-4 text-[#2563EB]" />
              Resume Previously Visited Topics
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recentList.map((item) => (
              <Link
                key={item.topic_id}
                href={`/dashboard/topics/${item.topic_id}`}
                className="rounded-xl border border-blue-200/70 bg-white p-3.5 transition-shadow hover:shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-semibold text-[#2563EB]">
                    {item.topics?.courses?.code}
                  </span>
                  {item.is_completed && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
                  )}
                </div>
                <p className="mt-1 line-clamp-2 text-sm font-medium text-slate-900">
                  {item.topics?.title}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Visited {formatDateTime(item.last_visited_at)}
                </p>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Common Computing Core */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <Layers className="h-5 w-5 text-[#2563EB]" />
            Common Computing Core (Shared Across All 10 Programmes)
          </h2>
          <Badge variant="default">75% of Part A &bull; 10% Each</Badge>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {(commonCourses ?? []).map((course) => {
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
                    <span className="text-xs text-slate-500">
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
                      <span>
                        {completed}/{topicIds.length} completed
                      </span>
                      <span className="font-semibold">{Math.round(pct)}%</span>
                    </div>
                    <Progress value={pct} />
                  </div>
                  <Button variant="outline" size="sm" className="w-full" asChild>
                    <Link href={`/dashboard/courses/${course.id}`}>
                      <BookOpen className="h-4 w-4" />
                      Explore Topics
                      <ArrowRight className="ml-auto h-4 w-4" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Programme-Specific Domain Core */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900">
            Programme-Specific Domain Courses
          </h2>
          <Badge variant="accent">25% of Part A</Badge>
        </div>

        {domainCourses.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-6 text-sm text-slate-600">
              {programme
                ? `No official domain courses have been imported for ${programme.name} yet. SkillRaah never invents official HEC domain courses—administrators import the exact domain courses via the Admin CMS.`
                : 'Select your degree programme first to view your programme-specific domain courses.'}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {domainCourses.map((course) => {
              const topicIds = topicsByCourse.get(course.id) ?? [];
              const completed = topicIds.filter((id) => completedSet.has(id)).length;
              const pct = calculatePercentage(completed, topicIds.length);
              return (
                <Card key={course.id} className="flex flex-col justify-between">
                  <CardHeader>
                    <Badge variant="accent" className="w-fit font-mono text-xs">
                      {course.code}
                    </Badge>
                    <CardTitle className="mt-2">{course.title}</CardTitle>
                    <CardDescription>{course.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Progress value={pct} />
                    <Button variant="outline" size="sm" className="w-full" asChild>
                      <Link href={`/dashboard/courses/${course.id}`}>
                        Explore Topics
                        <ArrowRight className="ml-auto h-4 w-4" />
                      </Link>
                    </Button>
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
