'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { formatDate } from '@/lib/utils';

export interface AdminStudentRow {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
  university_name: string | null;
  programme_id: string | null;
  programme_code: string | null;
  roles: string[];
}

export function StudentManager({
  actorId,
  students,
  programmes,
  roleIds,
}: {
  actorId: string;
  students: AdminStudentRow[];
  programmes: Array<{ id: string; code: string; name: string }>;
  roleIds: Record<string, string>;
}) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [programmeFilter, setProgrammeFilter] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (programmeFilter && s.programme_id !== programmeFilter) return false;
      if (q) {
        const hay = `${s.full_name} ${s.email} ${s.university_name ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [students, search, programmeFilter]);

const STAFF_ROLES = [
  { key: 'super_admin', label: 'Super Admin' },
  { key: 'admin', label: 'Admin' },
  { key: 'content_manager', label: 'Content Mgr' },
  { key: 'question_reviewer', label: 'MCQ Reviewer' },
  { key: 'part_b_evaluator', label: 'Part B Eval' },
] as const;

  async function toggleRole(userId: string, roleName: string, currentlyHas: boolean) {
    const roleId = roleIds[roleName];
    if (!roleId) return;
    setBusyId(userId);
    try {
      const supabase = createClient();
      if (currentlyHas) {
        await supabase
          .from('user_roles')
          .delete()
          .eq('user_id', userId)
          .eq('role_id', roleId);
      } else {
        await supabase
          .from('user_roles')
          .insert({ user_id: userId, role_id: roleId, assigned_by: actorId });
      }
      await supabase.from('audit_logs').insert({
        actor_id: actorId,
        action: currentlyHas ? `revoke_${roleName}` : `grant_${roleName}`,
        entity_type: 'user_roles',
        entity_id: userId,
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function toggleActive(userId: string, isActive: boolean) {
    setBusyId(userId);
    try {
      const supabase = createClient();
      await supabase
        .from('profiles')
        .update({ is_active: !isActive })
        .eq('id', userId);
      await supabase.from('audit_logs').insert({
        actor_id: actorId,
        action: isActive ? 'deactivate_user' : 'activate_user',
        entity_type: 'profiles',
        entity_id: userId,
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search by name, email, or university..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={programmeFilter}
          onChange={(e) => setProgrammeFilter(e.target.value)}
          className="w-64"
        >
          <option value="">All Programmes</option>
          {programmes.map((p) => (
            <option key={p.id} value={p.id}>
              {p.code} &mdash; {p.name}
            </option>
          ))}
        </Select>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Programme / University</th>
                <th className="px-4 py-3">Roles</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => {
                return (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">
                        {s.full_name || 'Unnamed'}
                      </p>
                      <p className="text-xs text-slate-500">{s.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <p className="font-medium">{s.programme_code || 'Not selected'}</p>
                      <p className="text-slate-400">{s.university_name || '—'}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {s.roles.map((r) => (
                          <Badge
                            key={r}
                            variant={
                              r === 'admin'
                                ? 'destructive'
                                : r === 'reviewer'
                                ? 'accent'
                                : 'secondary'
                            }
                            className="capitalize"
                          >
                            {r}
                          </Badge>
                        ))}
                        {!s.is_active && <Badge variant="warning">Inactive</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDate(s.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex flex-wrap justify-end gap-1">
                        {STAFF_ROLES.map((sr) => {
                          const has = s.roles.includes(sr.key);
                          return (
                            <Button
                              key={sr.key}
                              size="sm"
                              variant={has ? 'default' : 'outline'}
                              className="h-7 px-2 text-[11px]"
                              disabled={
                                busyId === s.id ||
                                (s.id === actorId &&
                                  (sr.key === 'admin' || sr.key === 'super_admin'))
                              }
                              onClick={() => toggleRole(s.id, sr.key, has)}
                            >
                              {sr.label}
                            </Button>
                          );
                        })}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-[11px]"
                          disabled={busyId === s.id || s.id === actorId}
                          onClick={() => toggleActive(s.id, s.is_active)}
                        >
                          {s.is_active ? 'Disable' : 'Enable'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
