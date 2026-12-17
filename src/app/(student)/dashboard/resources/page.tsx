import Link from 'next/link';
import { BookMarked, Clock } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ResourceActionBar } from '@/components/learn/resource-action-bar';
import { formatDateTime } from '@/lib/utils';

export default async function StudentResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ courseId?: string; type?: string }>;
}) {
  const { courseId, type } = await searchParams;
  const session = await requireUser();
  const supabase = await createClient();

  const [
    { data: courses },
    { data: resources },
    { data: progressRows },
    { data: bookmarkRows },
  ] = await Promise.all([
    supabase.from('courses').select('id, code, title').order('display_order'),
    supabase
      .from('topic_resources')
      .select('*, topics(id, title, course_id, courses(id, code, title))')
      .eq('is_published', true)
      .eq('is_archived', false)
      .order('created_at', { ascending: false }),
    supabase
      .from('resource_progress')
      .select('resource_id, is_completed, last_accessed_at')
      .eq('user_id', session.userId)
      .order('last_accessed_at', { ascending: false }),
    supabase
      .from('bookmarks')
      .select('resource_id')
      .eq('user_id', session.userId)
      .eq('entity_type', 'resource'),
  ]);

  const progressMap = new Map(
    (progressRows ?? []).map((p) => [p.resource_id, p])
  );
  const bookmarkedSet = new Set(
    (bookmarkRows ?? []).map((b) => b.resource_id)
  );

  const allResources = (resources ?? []) as unknown as Array<{
    id: string;
    resource_type: string;
    title: string;
    description: string | null;
    external_url: string | null;
    book_author: string | null;
    book_edition: string | null;
    chapter_reference: string | null;
    document_id: string | null;
    allow_download: boolean;
    topics: {
      id: string;
      title: string;
      course_id: string;
      courses: { id: string; code: string; title: string } | null;
    } | null;
  }>;

  const filtered = allResources.filter((r) => {
    if (courseId && r.topics?.course_id !== courseId) return false;
    if (type && r.resource_type !== type) return false;
    return true;
  });

  const recentIds = (progressRows ?? []).slice(0, 4).map((p) => p.resource_id);
  const recentResources = recentIds
    .map((id) => allResources.find((r) => r.id === id))
    .filter((r): r is NonNullable<typeof r> => Boolean(r));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">Learning Resources Library</h1>
        <p className="mt-1 text-sm text-slate-600">
          Browse PDFs, textbook references, lecture notes, and curated external links—100% free.
        </p>
      </div>

      {/* Recently Accessed */}
      {recentResources.length > 0 && (
        <Card className="border-teal-100 bg-teal-50/40">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-4 w-4 text-[#14B8A6]" />
              Recently Accessed Materials
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recentResources.map((r) => (
              <div key={r.id} className="rounded-xl border border-teal-200/70 bg-white p-3.5">
                <Badge variant="secondary" className="text-[10px] uppercase">
                  {r.resource_type.replace('_', ' ')}
                </Badge>
                <p className="mt-1.5 line-clamp-2 text-sm font-medium text-slate-900">
                  {r.title}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {formatDateTime(progressMap.get(r.id)?.last_accessed_at)}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <Link
          href="/dashboard/resources"
          className={`rounded-full border px-3 py-1 text-xs font-medium ${
            !courseId && !type
              ? 'border-[#2563EB] bg-[#2563EB] text-white'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          All Resources ({allResources.length})
        </Link>
        {['pdf', 'book_reference', 'external_link', 'lecture_note'].map((t) => (
          <Link
            key={t}
            href={`/dashboard/resources?type=${t}${courseId ? `&courseId=${courseId}` : ''}`}
            className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${
              type === t
                ? 'border-[#2563EB] bg-[#2563EB] text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.replace('_', ' ')}
          </Link>
        ))}
        {(courses ?? []).slice(0, 10).map((c) => (
          <Link
            key={c.id}
            href={`/dashboard/resources?courseId=${c.id}${type ? `&type=${type}` : ''}`}
            className={`rounded-full border px-3 py-1 font-mono text-xs ${
              courseId === c.id
                ? 'border-[#14B8A6] bg-[#14B8A6] text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {c.code}
          </Link>
        ))}
      </div>

      {/* Resource Cards */}
      {filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-slate-500">
            No learning resources match the selected filter.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((res) => (
            <Card key={res.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="default" className="font-mono text-[11px]">
                    {res.topics?.courses?.code ?? 'CORE'}
                  </Badge>
                  <Badge variant="secondary" className="text-[11px] uppercase">
                    {res.resource_type.replace('_', ' ')}
                  </Badge>
                </div>
                <CardTitle className="mt-2 flex items-start gap-2 text-base">
                  <BookMarked className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                  {res.title}
                </CardTitle>
                <CardDescription>
                  {res.topics?.title}
                  {res.book_author ? ` • ${res.book_author}` : ''}
                  {res.book_edition ? ` (${res.book_edition})` : ''}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {res.description && (
                  <p className="text-xs text-slate-600">{res.description}</p>
                )}
                <ResourceActionBar
                  userId={session.userId}
                  resourceId={res.id}
                  documentId={res.document_id}
                  externalUrl={res.external_url}
                  allowDownload={res.allow_download}
                  initialCompleted={Boolean(progressMap.get(res.id)?.is_completed)}
                  initialBookmarked={bookmarkedSet.has(res.id)}
                />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
