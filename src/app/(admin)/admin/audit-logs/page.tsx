import { requireAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDateTime } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function AdminAuditLogsPage() {
  await requireAdmin();
  const admin = createAdminClient();

  const { data } = await admin
    .from('audit_logs')
    .select('id, action, entity_type, entity_id, metadata, created_at, profiles(full_name, email)')
    .order('created_at', { ascending: false })
    .limit(150);

  const logs = (data ?? []) as unknown as Array<{
    id: string;
    action: string;
    entity_type: string;
    entity_id: string | null;
    metadata: Record<string, unknown> | null;
    created_at: string;
    profiles: { full_name: string | null; email: string | null } | null;
  }>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text)]">
          Audit Logs
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Immutable log of the latest 150 administrative, content publishing, and
          role-management actions.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Platform Activity ({logs.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--muted)]">
              No audit log entries recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border)] text-[var(--muted)]">
                  <tr>
                    <th className="py-2.5 pr-4">Timestamp</th>
                    <th className="py-2.5 pr-4">Actor</th>
                    <th className="py-2.5 pr-4">Action</th>
                    <th className="py-2.5 pr-4">Entity</th>
                    <th className="py-2.5">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td className="whitespace-nowrap py-3 pr-4 text-[var(--muted)]">
                        {formatDateTime(log.created_at)}
                      </td>
                      <td className="py-3 pr-4 font-medium text-[var(--text)]">
                        {log.profiles?.full_name || log.profiles?.email || 'System'}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant="secondary" className="font-mono text-[10px]">
                          {log.action}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 capitalize text-[var(--muted)]">
                        {log.entity_type}
                      </td>
                      <td className="max-w-xs truncate py-3 font-mono text-[11px] text-[var(--muted)]">
                        {log.metadata ? JSON.stringify(log.metadata) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
