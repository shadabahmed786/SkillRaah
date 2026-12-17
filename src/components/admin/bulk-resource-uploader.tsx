'use client';

import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface TopicOption {
  id: string;
  title: string;
  course_id: string;
  course_code: string;
}

interface QueuedFile {
  id: string;
  file: File;
  title: string;
  description: string;
  allowDownload: boolean;
  publishNow: boolean;
  status: 'queued' | 'uploading' | 'done' | 'error';
  error?: string;
}

const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB
const ALLOWED_EXTS = ['.pdf', '.md', '.txt', '.doc', '.docx', '.ppt', '.pptx'];

export function BulkResourceUploader({
  actorId,
  topics,
  selectedTopicId,
  onUploaded,
}: {
  actorId: string;
  topics: TopicOption[];
  selectedTopicId?: string;
  onUploaded?: (count: number) => void;
}) {
  const supabase = createClient();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [topicId, setTopicId] = useState(selectedTopicId || topics[0]?.id || '');
  const [topicSearch, setTopicSearch] = useState('');
  const [dragging, setDragging] = useState(false);
  const [queue, setQueue] = useState<QueuedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);

  const filteredTopics = topics.filter((t) => {
    const q = topicSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      t.title.toLowerCase().includes(q) ||
      t.course_code.toLowerCase().includes(q)
    );
  });

  function addFiles(files: FileList | File[]) {
    setSummary(null);
    const next: QueuedFile[] = [];
    for (const file of Array.from(files)) {
      const lower = file.name.toLowerCase();
      const validExt = ALLOWED_EXTS.some((ext) => lower.endsWith(ext));
      const tooLarge = file.size > MAX_FILE_BYTES;
      const cleanTitle = file.name
        .replace(/\.[^/.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .trim();

      next.push({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        title: cleanTitle || file.name,
        description: '',
        allowDownload: true,
        publishNow: false,
        status: !validExt || tooLarge ? 'error' : 'queued',
        error: !validExt
          ? `Unsupported file type. Allowed: ${ALLOWED_EXTS.join(', ')}`
          : tooLarge
          ? 'File exceeds 15 MB limit.'
          : undefined,
      });
    }
    setQueue((prev) => [...prev, ...next]);
  }

  function updateItem(id: string, patch: Partial<QueuedFile>) {
    setQueue((prev) => prev.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  }

  function removeItem(id: string) {
    setQueue((prev) => prev.filter((q) => q.id !== id));
  }

  async function uploadAll() {
    if (!topicId) return;
    const ready = queue.filter((q) => q.status === 'queued');
    if (ready.length === 0) return;

    setUploading(true);
    setSummary(null);
    let uploadedCount = 0;

    for (const item of ready) {
      updateItem(item.id, { status: 'uploading', error: undefined });
      try {
        const safeName = item.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const storagePath = `topics/${topicId}/${Date.now()}-${safeName}`;

        const { error: uploadErr } = await supabase.storage
          .from('learning-materials')
          .upload(storagePath, item.file, { upsert: false });

        if (uploadErr) {
          throw new Error(uploadErr.message);
        }

        const { data: doc, error: docErr } = await supabase
          .from('documents')
          .insert({
            title: item.title.trim() || item.file.name,
            file_path: storagePath,
            file_name: item.file.name,
            mime_type: item.file.type || 'application/octet-stream',
            file_size_bytes: item.file.size,
            uploaded_by: actorId,
          })
          .select('id')
          .single();

        if (docErr || !doc) {
          throw new Error(docErr?.message ?? 'Failed to record document metadata.');
        }

        const resourceType = item.file.name.toLowerCase().endsWith('.pdf')
          ? 'pdf'
          : 'note';

        const { error: resErr } = await supabase.from('topic_resources').insert({
          topic_id: topicId,
          resource_type: resourceType,
          title: item.title.trim() || item.file.name,
          description: item.description.trim() || null,
          document_id: doc.id,
          allow_download: item.allowDownload,
          is_published: item.publishNow,
          created_by: actorId,
        });

        if (resErr) {
          throw new Error(resErr.message);
        }

        uploadedCount++;
        updateItem(item.id, { status: 'done' });
      } catch (err) {
        updateItem(item.id, {
          status: 'error',
          error: err instanceof Error ? err.message : 'Upload failed.',
        });
      }
    }

    setUploading(false);
    setSummary(
      `Uploaded ${uploadedCount} of ${ready.length} file${ready.length === 1 ? '' : 's'} to Supabase Storage.`
    );
    if (uploadedCount > 0 && onUploaded) {
      onUploaded(uploadedCount);
    }
  }

  const readyCount = queue.filter((q) => q.status === 'queued').length;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="bulk-topic-search" className="text-xs">
            Filter Topics
          </Label>
          <Input
            id="bulk-topic-search"
            value={topicSearch}
            onChange={(e) => setTopicSearch(e.target.value)}
            placeholder="Search by course code or topic name..."
            className="h-9 text-xs"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="bulk-topic-select" className="text-xs">
            Assign to Topic <span className="text-[var(--error)]">*</span>
          </Label>
          <select
            id="bulk-topic-select"
            value={topicId}
            onChange={(e) => setTopicId(e.target.value)}
            className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--text)]"
          >
            {filteredTopics.map((t) => (
              <option key={t.id} value={t.id}>
                [{t.course_code}] {t.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-colors',
          dragging
            ? 'border-[var(--primary)] bg-[var(--primary-soft)]'
            : 'border-[var(--border)] bg-[var(--bg)] hover:border-[var(--primary)]/50'
        )}
      >
        <UploadCloud className="h-9 w-9 text-[var(--primary)]" />
        <p className="mt-2 text-sm font-semibold text-[var(--text)]">
          Drag &amp; drop multiple PDFs or documents here
        </p>
        <p className="mt-1 text-xs text-[var(--muted)]">
          or click to browse &bull; PDF, MD, TXT, DOCX, PPTX &bull; Max 15 MB each
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ALLOWED_EXTS.join(',')}
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) addFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      {/* File Queue */}
      {queue.length > 0 && (
        <div className="space-y-2.5">
          {queue.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text)]">
                  <FileText className="h-4 w-4 shrink-0 text-[var(--primary)]" />
                  <span className="truncate max-w-[240px]">{item.file.name}</span>
                  <span className="font-normal text-[var(--muted)]">
                    ({(item.file.size / 1024).toFixed(0)} KB)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {item.status === 'uploading' && (
                    <Badge variant="default" className="gap-1">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Uploading
                    </Badge>
                  )}
                  {item.status === 'done' && (
                    <Badge variant="success" className="gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      Uploaded
                    </Badge>
                  )}
                  {item.status === 'error' && (
                    <Badge variant="destructive" className="gap-1">
                      <AlertCircle className="h-3 w-3" />
                      Error
                    </Badge>
                  )}
                  {item.status !== 'uploading' && (
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.file.name}`}
                      className="text-[var(--muted)] hover:text-[var(--error)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {item.error && (
                <p className="mt-1.5 text-xs text-[var(--error)]">{item.error}</p>
              )}

              {item.status === 'queued' && (
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  <Input
                    value={item.title}
                    onChange={(e) => updateItem(item.id, { title: e.target.value })}
                    placeholder="Resource title"
                    className="h-8 text-xs"
                  />
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--muted)]">
                    <label className="inline-flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={item.allowDownload}
                        onChange={(e) =>
                          updateItem(item.id, { allowDownload: e.target.checked })
                        }
                      />
                      Allow download
                    </label>
                    <label className="inline-flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={item.publishNow}
                        onChange={(e) =>
                          updateItem(item.id, { publishNow: e.target.checked })
                        }
                      />
                      Publish immediately
                    </label>
                  </div>
                </div>
              )}
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading}
              onClick={() => setQueue([])}
            >
              Clear Queue
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={uploading || readyCount === 0 || !topicId}
              onClick={uploadAll}
            >
              {uploading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <UploadCloud className="h-3.5 w-3.5" />
                  Upload {readyCount} File{readyCount === 1 ? '' : 's'}
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {summary && (
        <div
          role="status"
          className="rounded-xl border border-[var(--success)]/30 bg-[var(--success-soft)] px-4 py-2.5 text-xs font-medium text-[var(--text)]"
        >
          {summary}
        </div>
      )}
    </div>
  );
}
