'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BookMarked, FileText, Upload } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function MaterialsManager({
  actorId,
  topics,
}: {
  actorId: string;
  topics: Array<{ id: string; title: string; course_code: string }>;
}) {
  const router = useRouter();
  const [noteTopicId, setNoteTopicId] = useState(topics[0]?.id ?? '');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');

  const [resTopicId, setResTopicId] = useState(topics[0]?.id ?? '');
  const [resType, setResType] = useState<'pdf' | 'book_reference' | 'external_link'>('book_reference');
  const [resTitle, setResTitle] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookEdition, setBookEdition] = useState('');
  const [chapterRef, setChapterRef] = useState('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'destructive'; text: string } | null>(null);

  async function handleSaveNote(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.from('learning_notes').insert({
        topic_id: noteTopicId,
        title: noteTitle.trim(),
        content_markdown: noteBody.trim(),
        author_id: actorId,
        is_published: true,
      });
      if (error) throw error;
      setNoteTitle('');
      setNoteBody('');
      setMessage({ type: 'success', text: 'Study note published to topic.' });
      router.refresh();
    } catch (err) {
      setMessage({
        type: 'destructive',
        text: err instanceof Error ? err.message : 'Failed to save study note.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveResource(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const supabase = createClient();
      let documentId: string | null = null;

      if (resType === 'pdf') {
        if (!pdfFile) throw new Error('Please choose a PDF file to upload.');
        const filePath = `${resTopicId}/${Date.now()}-${pdfFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const { error: upErr } = await supabase.storage
          .from('learning-materials')
          .upload(filePath, pdfFile);
        if (upErr) throw upErr;

        const { data: doc, error: docErr } = await supabase
          .from('documents')
          .insert({
            title: resTitle.trim(),
            file_path: filePath,
            bucket_name: 'learning-materials',
            mime_type: pdfFile.type || 'application/pdf',
            file_size_bytes: pdfFile.size,
            uploaded_by: actorId,
          })
          .select('id')
          .single();
        if (docErr || !doc) throw docErr ?? new Error('Document record failed');
        documentId = doc.id;
      }

      const { error } = await supabase.from('topic_resources').insert({
        topic_id: resTopicId,
        document_id: documentId,
        resource_type: resType,
        title: resTitle.trim(),
        external_url: resType === 'external_link' ? resUrl.trim() : null,
        book_author: resType === 'book_reference' ? bookAuthor.trim() : null,
        book_edition: resType === 'book_reference' ? bookEdition.trim() : null,
        chapter_reference: resType === 'book_reference' ? chapterRef.trim() : null,
        created_by: actorId,
      });
      if (error) throw error;

      setResTitle('');
      setResUrl('');
      setBookAuthor('');
      setBookEdition('');
      setChapterRef('');
      setPdfFile(null);
      setMessage({ type: 'success', text: 'Learning resource attached to topic.' });
      router.refresh();
    } catch (err) {
      setMessage({
        type: 'destructive',
        text: err instanceof Error ? err.message : 'Failed to save resource.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {message && <Alert variant={message.type}>{message.text}</Alert>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="h-4 w-4 text-[#2563EB]" />
              Publish Study Notes
            </CardTitle>
            <CardDescription>
              Author structured study notes directly for any syllabus topic.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveNote} className="space-y-3">
              <div>
                <Label>Topic</Label>
                <Select
                  value={noteTopicId}
                  onChange={(e) => setNoteTopicId(e.target.value)}
                >
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      [{t.course_code}] {t.title}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Note Title</Label>
                <Input
                  required
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                />
              </div>
              <div>
                <Label>Markdown / Study Content</Label>
                <Textarea
                  required
                  rows={6}
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={saving}>
                Publish Study Note
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookMarked className="h-4 w-4 text-[#14B8A6]" />
              Upload PDF / Add Reference Resource
            </CardTitle>
            <CardDescription>
              PDFs are stored securely in Supabase Storage and served via signed URLs.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveResource} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Topic</Label>
                  <Select
                    value={resTopicId}
                    onChange={(e) => setResTopicId(e.target.value)}
                  >
                    {topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        [{t.course_code}] {t.title}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>Resource Type</Label>
                  <Select
                    value={resType}
                    onChange={(e) =>
                      setResType(
                        e.target.value as 'pdf' | 'book_reference' | 'external_link'
                      )
                    }
                  >
                    <option value="book_reference">Book Reference</option>
                    <option value="pdf">PDF Upload</option>
                    <option value="external_link">External Learning Link</option>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Resource Title</Label>
                <Input
                  required
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                />
              </div>

              {resType === 'pdf' && (
                <div>
                  <Label>PDF File</Label>
                  <Input
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
                  />
                </div>
              )}

              {resType === 'external_link' && (
                <div>
                  <Label>External URL</Label>
                  <Input
                    type="url"
                    required
                    placeholder="https://..."
                    value={resUrl}
                    onChange={(e) => setResUrl(e.target.value)}
                  />
                </div>
              )}

              {resType === 'book_reference' && (
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <Label>Author(s)</Label>
                    <Input
                      value={bookAuthor}
                      onChange={(e) => setBookAuthor(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Edition</Label>
                    <Input
                      value={bookEdition}
                      onChange={(e) => setBookEdition(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Chapters</Label>
                    <Input
                      value={chapterRef}
                      onChange={(e) => setChapterRef(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <Button type="submit" disabled={saving}>
                <Upload className="h-4 w-4" />
                Save Resource
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
