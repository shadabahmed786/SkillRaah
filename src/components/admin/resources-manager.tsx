'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Archive, Eye, EyeOff, Trash2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { MaterialsManager } from '@/components/admin/materials-manager';

export interface AdminResourceRow {
  id: string;
  title: string;
  resource_type: string;
  is_published: boolean;
  is_archived: boolean;
  allow_download: boolean;
  topic_title: string;
  course_code: string;
}

export function AdminResourcesManager({
  actorId,
  topics,
  resources,
}: {
  actorId: string;
  topics: Array<{ id: string; title: string; course_code: string }>;
  resources: AdminResourceRow[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function updateResource(id: string, patch: Record<string, boolean>, action: string) {
    setBusyId(id);
    try {
      const supabase = createClient();
      await supabase.from('topic_resources').update(patch).eq('id', id);
      await supabase.from('audit_logs').insert({
        actor_id: actorId,
        action,
        entity_type: 'topic_resources',
        entity_id: id,
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function deleteResource(id: string) {
    if (!confirm('Delete this learning resource permanently?')) return;
    setBusyId(id);
    try {
      const supabase = createClient();
      await supabase.from('topic_resources').delete().eq('id', id);
      await supabase.from('audit_logs').insert({
        actor_id: actorId,
        action: 'delete_resource',
        entity_type: 'topic_resources',
        entity_id: id,
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <MaterialsManager actorId={actorId} topics={topics} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Managed Learning Resources ({resources.length})
          </CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Course / Topic</th>
                <th className="px-4 py-3">Title &amp; Type</th>
                <th className="px-4 py-3">Visibility</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {resources.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 text-xs">
                    <span className="font-mono font-semibold text-[#2563EB]">
                      {r.course_code}
                    </span>
                    <p className="text-slate-500">{r.topic_title}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{r.title}</p>
                    <Badge variant="secondary" className="mt-1 text-[10px] uppercase">
                      {r.resource_type.replace('_', ' ')}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      <Badge variant={r.is_published ? 'success' : 'warning'}>
                        {r.is_published ? 'Published' : 'Unpublished'}
                      </Badge>
                      {r.is_archived && <Badge variant="secondary">Archived</Badge>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === r.id}
                        onClick={() =>
                          updateResource(
                            r.id,
                            { is_published: !r.is_published },
                            r.is_published ? 'unpublish_resource' : 'publish_resource'
                          )
                        }
                      >
                        {r.is_published ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            Unpublish
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            Publish
                          </>
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busyId === r.id}
                        onClick={() =>
                          updateResource(
                            r.id,
                            { is_archived: !r.is_archived },
                            r.is_archived ? 'restore_resource' : 'archive_resource'
                          )
                        }
                        title={r.is_archived ? 'Unarchive' : 'Archive'}
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busyId === r.id}
                        onClick={() => deleteResource(r.id)}
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
