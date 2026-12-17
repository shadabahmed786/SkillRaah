import { requireAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDateTime } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  await requireAdmin();
  const admin = createAdminClient();

  const { data } = await admin
    .from('platform_settings')
    .select('id, setting_key, setting_value, description, updated_at')
    .order('setting_key');

  const settings = (data ?? []) as Array<{
    id: string;
    setting_key: string;
    setting_value: Record<string, unknown>;
    description: string | null;
    updated_at: string;
  }>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text)]">
          Platform Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Live configuration stored in <code className="font-mono">public.platform_settings</code>.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {settings.map((row) => (
          <Card key={row.id}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="font-mono text-sm">{row.setting_key}</CardTitle>
                <Badge variant="success">Active</Badge>
              </div>
              {row.description && (
                <CardDescription>{row.description}</CardDescription>
              )}
            </CardHeader>
            <CardContent className="space-y-2">
              <pre className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 text-xs text-[var(--text)]">
                {JSON.stringify(row.setting_value, null, 2)}
              </pre>
              <p className="text-[11px] text-[var(--muted)]">
                Last updated: {formatDateTime(row.updated_at)}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
