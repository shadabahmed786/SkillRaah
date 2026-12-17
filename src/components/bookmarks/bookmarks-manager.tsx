'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookMarked, BookOpen, HelpCircle, Trash2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDate } from '@/lib/utils';

export interface UnifiedBookmarkItem {
  id: string;
  entity_type: 'question' | 'resource' | 'topic';
  revision_list: string;
  created_at: string;
  title: string;
  subtitle: string;
  href: string;
  badge: string;
}

export function BookmarksManager({
  items,
}: {
  items: UnifiedBookmarkItem[];
}) {
  const router = useRouter();
  const [list, setList] = useState(items);
  const [removingId, setRemovingId] = useState<string | null>(null);

  async function removeBookmark(id: string) {
    setRemovingId(id);
    try {
      const supabase = createClient();
      await supabase.from('bookmarks').delete().eq('id', id);
      setList((prev) => prev.filter((x) => x.id !== id));
      router.refresh();
    } finally {
      setRemovingId(null);
    }
  }

  const questions = list.filter((i) => i.entity_type === 'question');
  const resources = list.filter((i) => i.entity_type === 'resource');
  const topics = list.filter((i) => i.entity_type === 'topic');

  function renderList(rows: UnifiedBookmarkItem[], emptyText: string) {
    if (rows.length === 0) {
      return (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-slate-500">
            {emptyText}
          </CardContent>
        </Card>
      );
    }

    return (
      <div className="space-y-3">
        {rows.map((item) => (
          <Card key={item.id}>
            <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="default" className="text-[11px]">
                    {item.badge}
                  </Badge>
                  <Badge variant="secondary" className="text-[11px]">
                    {item.revision_list}
                  </Badge>
                  <span className="text-xs text-slate-400">
                    Saved {formatDate(item.created_at)}
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-sm font-medium text-slate-900">
                  {item.title}
                </p>
                <p className="text-xs text-slate-500">{item.subtitle}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" asChild>
                  <Link href={item.href}>Open</Link>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={removingId === item.id}
                  onClick={() => removeBookmark(item.id)}
                  title="Remove bookmark"
                >
                  <Trash2 className="h-4 w-4 text-slate-400 hover:text-red-600" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <Tabs defaultValue="all">
      <TabsList className="flex-wrap">
        <TabsTrigger value="all">All ({list.length})</TabsTrigger>
        <TabsTrigger value="question" className="gap-1.5">
          <HelpCircle className="h-3.5 w-3.5" />
          Questions ({questions.length})
        </TabsTrigger>
        <TabsTrigger value="resource" className="gap-1.5">
          <BookMarked className="h-3.5 w-3.5" />
          Materials ({resources.length})
        </TabsTrigger>
        <TabsTrigger value="topic" className="gap-1.5">
          <BookOpen className="h-3.5 w-3.5" />
          Topics ({topics.length})
        </TabsTrigger>
      </TabsList>

      <TabsContent value="all">
        {renderList(list, 'You have no bookmarks yet. Bookmark questions, topics, or learning resources while studying.')}
      </TabsContent>
      <TabsContent value="question">
        {renderList(questions, 'No bookmarked questions yet.')}
      </TabsContent>
      <TabsContent value="resource">
        {renderList(resources, 'No bookmarked learning materials yet.')}
      </TabsContent>
      <TabsContent value="topic">
        {renderList(topics, 'No bookmarked topics yet.')}
      </TabsContent>
    </Tabs>
  );
}
