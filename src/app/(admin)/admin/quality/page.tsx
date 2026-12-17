import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  CopyCheck,
  Download,
  FileWarning,
  ShieldCheck,
} from 'lucide-react';
import { requireReviewerOrAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const STOPWORDS = new Set([
  'the', 'is', 'in', 'of', 'to', 'a', 'an', 'and', 'or', 'for', 'which', 'what',
  'when', 'that', 'this', 'with', 'are', 'be', 'by', 'on', 'as', 'from', 'it', 'demo',
]);

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOPWORDS.has(w))
  );
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export default async function AdminQualityPage() {
  await requireReviewerOrAdmin();
  const admin = createAdminClient();

  const [
    { data: courses },
    { data: topics },
    { data: questions },
    { data: reviews },
    { count: scenarioCount },
  ] = await Promise.all([
    admin.from('courses').select('id, code, title, category').order('display_order'),
    admin.from('topics').select('id, course_id'),
    admin
      .from('questions')
      .select('id, course_id, statement, explanation, source_reference, review_status, publication_status, courses(code)')
      .order('created_at', { ascending: false })
      .limit(500),
    admin
      .from('question_reviews')
      .select('id, decision, created_at, profiles(full_name, email)')
      .order('created_at', { ascending: false })
      .limit(15),
    admin
      .from('scenarios')
      .select('id', { count: 'exact', head: true })
      .eq('is_published', true),
  ]);

  const qList = (questions ?? []) as unknown as Array<{
    id: string;
    course_id: string;
    statement: string;
    explanation: string;
    source_reference: string | null;
    review_status: string;
    publication_status: string;
    courses: { code: string } | null;
  }>;

  const awaitingReview = qList.filter(
    (q) => q.publication_status === 'unpublished' && q.review_status === 'in_review'
  );
  const rejected = qList.filter((q) => q.review_status === 'rejected');
  const weakExplanation = qList.filter((q) => (q.explanation ?? '').trim().length < 20);
  const missingRef = qList.filter((q) => !(q.source_reference ?? '').trim());

  // Non-AI Duplicate Detection via normalized token Jaccard similarity (>= 0.60)
  const tokenized = qList.slice(0, 250).map((q) => ({
    q,
    tokens: tokenize(q.statement),
  }));
  const duplicatePairs: Array<{
    a: (typeof qList)[number];
    b: (typeof qList)[number];
    similarity: number;
  }> = [];

  for (let i = 0; i < tokenized.length; i++) {
    for (let j = i + 1; j < tokenized.length; j++) {
      const sim = jaccardSimilarity(tokenized[i].tokens, tokenized[j].tokens);
      if (sim >= 0.6) {
        duplicatePairs.push({
          a: tokenized[i].q,
          b: tokenized[j].q,
          similarity: Math.round(sim * 100),
        });
      }
    }
  }

  // Missing syllabus coverage
  const topicCounts = new Map<string, number>();
  for (const t of topics ?? []) {
    topicCounts.set(t.course_id, (topicCounts.get(t.course_id) ?? 0) + 1);
  }
  const pubMcqCounts = new Map<string, number>();
  for (const q of qList) {
    if (q.publication_status === 'published') {
      pubMcqCounts.set(q.course_id, (pubMcqCounts.get(q.course_id) ?? 0) + 1);
    }
  }
  const lowCoverageCourses = (courses ?? []).filter(
    (c) => (topicCounts.get(c.id) ?? 0) === 0 || (pubMcqCounts.get(c.id) ?? 0) < 5
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-[#0F172A]">
            <ShieldCheck className="h-6 w-6 text-[#2563EB]" />
            Content Quality &amp; Coverage Audit
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Identify syllabus gaps, missing explanations or references, and
            potential duplicate MCQs using deterministic non-AI text similarity.
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="/api/admin/questions/export">
              <Download className="h-4 w-4" />
              Export Questions (CSV)
            </a>
          </Button>
          <Button size="sm" asChild>
            <Link href="/admin/reviews">Open Review Queue</Link>
          </Button>
        </div>
      </div>

      {/* Quality KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs uppercase text-slate-500">Awaiting Review</p>
            <p className="mt-1 text-2xl font-bold text-[#F59E0B]">
              {awaitingReview.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs uppercase text-slate-500">Rejected MCQs</p>
            <p className="mt-1 text-2xl font-bold text-red-600">{rejected.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs uppercase text-slate-500">Weak Explanations</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {weakExplanation.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs uppercase text-slate-500">Missing References</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {missingRef.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs uppercase text-slate-500">Part B Scenarios</p>
            <p className="mt-1 text-2xl font-bold text-[#14B8A6]">
              {scenarioCount ?? 0}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Non-AI Duplicate Detection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CopyCheck className="h-4 w-4 text-[#2563EB]" />
            Potential Duplicate MCQs (Non-AI Token Similarity &ge; 60%)
          </CardTitle>
          <CardDescription>
            Detected purely using normalized text tokenization and Jaccard similarity.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {duplicatePairs.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-[#16A34A]">
              <CheckCircle2 className="h-4 w-4" />
              No duplicate question pairs detected across the question bank.
            </p>
          ) : (
            <div className="space-y-3">
              {duplicatePairs.slice(0, 10).map((pair, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5 text-xs"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <Badge variant="warning">{pair.similarity}% Token Overlap</Badge>
                    <div className="flex gap-2">
                      <Link
                        href={`/admin/questions/${pair.a.id}`}
                        className="font-medium text-[#2563EB] hover:underline"
                      >
                        Inspect #1
                      </Link>
                      <Link
                        href={`/admin/questions/${pair.b.id}`}
                        className="font-medium text-[#2563EB] hover:underline"
                      >
                        Inspect #2
                      </Link>
                    </div>
                  </div>
                  <p className="text-slate-800">
                    <strong>1.</strong> {pair.a.statement}
                  </p>
                  <p className="mt-1 text-slate-800">
                    <strong>2.</strong> {pair.b.statement}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Coverage Gaps & Recent Reviewer Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileWarning className="h-4 w-4 text-[#F59E0B]" />
              Courses Needing More Content (&lt; 5 Published MCQs)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {lowCoverageCourses.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs"
              >
                <span className="font-medium text-slate-800">
                  <span className="mr-1.5 font-mono text-[#2563EB]">{c.code}</span>
                  {c.title}
                </span>
                <Badge variant="warning">
                  {pubMcqCounts.get(c.id) ?? 0} MCQs &bull; {topicCounts.get(c.id) ?? 0} topics
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4 text-[#2563EB]" />
              Recent Reviewer Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {(reviews ?? []).length === 0 ? (
              <p className="text-sm text-slate-500">No review decisions logged yet.</p>
            ) : (
              (
                reviews as unknown as Array<{
                  id: string;
                  decision: string;
                  created_at: string;
                  profiles: { full_name: string; email: string } | null;
                }>
              ).map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs"
                >
                  <span className="text-slate-700">
                    {r.profiles?.full_name || r.profiles?.email || 'Reviewer'}
                  </span>
                  <Badge
                    variant={
                      r.decision === 'approved'
                        ? 'success'
                        : r.decision === 'rejected'
                        ? 'destructive'
                        : 'warning'
                    }
                  >
                    {r.decision}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
