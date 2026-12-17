import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { PracticeConfigurator } from '@/components/practice/practice-configurator';

export default async function PracticePage({
  searchParams,
}: {
  searchParams: Promise<{ courseId?: string; topicId?: string }>;
}) {
  const { courseId, topicId } = await searchParams;
  const session = await requireUser();
  const supabase = await createClient();

  const [{ data: programmes }, { data: courses }, { data: topics }] =
    await Promise.all([
      supabase.from('programmes').select('id, code, name').order('display_order'),
      supabase.from('courses').select('id, code, title').order('display_order'),
      supabase.from('topics').select('id, course_id, title').order('display_order'),
    ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">Practice Test Engine</h1>
        <p className="mt-1 text-sm text-slate-600">
          Build targeted Part A practice drills with zero negative marking and
          instant verified explanations.
        </p>
      </div>

      <PracticeConfigurator
        programmes={programmes ?? []}
        courses={courses ?? []}
        topics={topics ?? []}
        defaultProgrammeId={session.studentProfile?.programme_id ?? ''}
        defaultCourseId={courseId ?? ''}
        defaultTopicId={topicId ?? ''}
      />
    </div>
  );
}
