import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { ProfileForm } from '@/components/student/profile-form';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';

export default async function ProfilePage() {
  const session = await requireUser();
  const supabase = await createClient();

  const { data: programmes } = await supabase
    .from('programmes')
    .select('id, code, name')
    .eq('is_active', true)
    .order('display_order');

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Account &amp; Profile</h1>
          <p className="text-sm text-slate-600">
            Keep your degree programme and academic details up to date.
          </p>
        </div>
        <div className="flex gap-1.5">
          {session.roles.map((r) => (
            <Badge key={r} variant="secondary" className="capitalize">
              {r}
            </Badge>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="text-base">Appearance</CardTitle>
            <CardDescription>
              Choose Light, Dark, or match your device&apos;s System preference.
            </CardDescription>
          </div>
          <ThemeSwitcher />
        </CardHeader>
        <CardContent className="pt-0" />
      </Card>

      <ProfileForm
        userId={session.userId}
        email={session.email}
        initialFullName={session.profile?.full_name ?? ''}
        initialAvatarUrl={session.profile?.avatar_url ?? null}
        initialUniversityName={session.studentProfile?.university_name ?? ''}
        initialProgrammeId={session.studentProfile?.programme_id ?? ''}
        initialSemester={session.studentProfile?.semester ?? null}
        initialGraduationYear={session.studentProfile?.graduation_year ?? null}
        programmes={programmes ?? []}
      />
    </div>
  );
}
