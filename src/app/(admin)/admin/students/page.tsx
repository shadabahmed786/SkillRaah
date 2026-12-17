import { requireAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import {
  StudentManager,
  type AdminStudentRow,
} from '@/components/admin/student-manager';

export default async function AdminStudentsPage() {
  const session = await requireAdmin();
  const admin = createAdminClient();

  const [
    { data: profiles },
    { data: studentProfiles },
    { data: userRoles },
    { data: roles },
    { data: programmes },
  ] = await Promise.all([
    admin.from('profiles').select('*').order('created_at', { ascending: false }),
    admin
      .from('student_profiles')
      .select('user_id, university_name, programme_id, programmes(code)'),
    admin.from('user_roles').select('user_id, roles(name)'),
    admin.from('roles').select('id, name'),
    admin.from('programmes').select('id, code, name').order('display_order'),
  ]);

  const spMap = new Map(
    (
      (studentProfiles ?? []) as unknown as Array<{
        user_id: string;
        university_name: string | null;
        programme_id: string | null;
        programmes: { code: string } | null;
      }>
    ).map((sp) => [sp.user_id, sp])
  );

  const rolesMap = new Map<string, string[]>();
  for (const ur of (userRoles ?? []) as unknown as Array<{
    user_id: string;
    roles: { name: string } | null;
  }>) {
    if (!ur.roles?.name) continue;
    const arr = rolesMap.get(ur.user_id) ?? [];
    arr.push(ur.roles.name);
    rolesMap.set(ur.user_id, arr);
  }

  const rows: AdminStudentRow[] = (profiles ?? []).map((p) => {
    const sp = spMap.get(p.id);
    return {
      id: p.id,
      email: p.email,
      full_name: p.full_name,
      is_active: p.is_active,
      created_at: p.created_at,
      university_name: sp?.university_name ?? null,
      programme_id: sp?.programme_id ?? null,
      programme_code: sp?.programmes?.code ?? null,
      roles: rolesMap.get(p.id) ?? ['student'],
    };
  });

  const roleIds: Record<string, string> = {};
  for (const r of roles ?? []) {
    roleIds[r.name] = r.id;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">Student &amp; Role Management</h1>
        <p className="mt-1 text-sm text-slate-600">
          Search registered students, filter by programme, and manage authorized
          reviewer and administrator roles.
        </p>
      </div>

      <StudentManager
        actorId={session.userId}
        students={rows}
        programmes={programmes ?? []}
        roleIds={roleIds}
      />
    </div>
  );
}
