import Link from 'next/link';
import { BookOpen, Layers } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ProgrammeSelectButton } from '@/components/student/programme-selector';

export default async function ProgrammesPage() {
  const session = await requireUser();
  const supabase = await createClient();

  const [{ data: programmes }, { data: programmeCourses }] = await Promise.all([
    supabase
      .from('programmes')
      .select('*')
      .eq('is_active', true)
      .order('display_order'),
    supabase
      .from('programme_courses')
      .select('programme_id, course_type, courses(id, code, title, slug)'),
  ]);

  const activeProgrammeId = session.studentProfile?.programme_id;

  const courseCounts = new Map<string, { common: number; domain: number }>();
  for (const row of programmeCourses ?? []) {
    const entry = courseCounts.get(row.programme_id) ?? { common: 0, domain: 0 };
    if (row.course_type === 'common_core') entry.common += 1;
    else entry.domain += 1;
    courseCounts.set(row.programme_id, entry);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">
          Supported Computing Degree Programmes
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          All 10 computing programmes share the 75% Common Computing Core (10 courses)
          plus their 25% Programme Domain Core imported from the official NSCT framework.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {(programmes ?? []).map((prog) => {
          const counts = courseCounts.get(prog.id) ?? { common: 10, domain: 0 };
          const isSelected = activeProgrammeId === prog.id;

          return (
            <Card
              key={prog.id}
              className={
                isSelected ? 'border-blue-500 ring-1 ring-blue-500/20' : undefined
              }
            >
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Badge variant="secondary" className="font-mono">
                      {prog.code}
                    </Badge>
                    <CardTitle className="mt-2">{prog.name}</CardTitle>
                  </div>
                  <ProgrammeSelectButton
                    userId={session.userId}
                    programmeId={prog.id}
                    isSelected={isSelected}
                  />
                </div>
                <CardDescription className="pt-1">
                  {prog.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap gap-2 text-xs">
                  <Badge variant="default">
                    <Layers className="mr-1 h-3 w-3" />
                    Common Core: {counts.common} courses ({prog.part_a_common_weight}%)
                  </Badge>
                  <Badge variant="accent">
                    Domain Core: {counts.domain} courses ({prog.part_a_domain_weight}%)
                  </Badge>
                </div>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/learn">
                    <BookOpen className="h-4 w-4" />
                    View Courses
                  </Link>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
