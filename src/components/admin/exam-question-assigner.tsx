'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Plus, Trash2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export interface AssignableQuestion {
  id: string;
  statement: string;
  difficulty: string;
  course_id: string;
  course_code: string;
  course_category: string;
}

export function ExamQuestionAssigner({
  examId,
  actorId,
  courses,
  publishedQuestions,
  initialAssignedIds,
}: {
  examId: string;
  actorId: string;
  courses: Array<{ id: string; code: string; title: string }>;
  publishedQuestions: AssignableQuestion[];
  initialAssignedIds: string[];
}) {
  const router = useRouter();
  const [assigned, setAssigned] = useState<Set<string>>(
    () => new Set(initialAssignedIds)
  );
  const [courseFilter, setCourseFilter] = useState('');
  const [diffFilter, setDiffFilter] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      publishedQuestions.filter((q) => {
        if (courseFilter && q.course_id !== courseFilter) return false;
        if (diffFilter && q.difficulty !== diffFilter) return false;
        return true;
      }),
    [publishedQuestions, courseFilter, diffFilter]
  );

  const assignedQuestions = publishedQuestions.filter((q) => assigned.has(q.id));
  const commonCount = assignedQuestions.filter(
    (q) => q.course_category === 'common_core'
  ).length;
  const domainCount = assignedQuestions.filter(
    (q) => q.course_category === 'domain_core'
  ).length;

  async function toggleQuestion(questionId: string) {
    setBusyId(questionId);
    const supabase = createClient();
    try {
      if (assigned.has(questionId)) {
        await supabase
          .from('exam_questions')
          .delete()
          .eq('exam_id', examId)
          .eq('question_id', questionId);
        setAssigned((prev) => {
          const next = new Set(prev);
          next.delete(questionId);
          return next;
        });
      } else {
        await supabase.from('exam_questions').insert({
          exam_id: examId,
          question_id: questionId,
          marks: 1,
          display_order: assigned.size + 1,
        });
        setAssigned((prev) => new Set(prev).add(questionId));
      }
      await supabase.from('audit_logs').insert({
        actor_id: actorId,
        action: assigned.has(questionId)
          ? 'remove_exam_question'
          : 'assign_exam_question',
        entity_type: 'exams',
        entity_id: examId,
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant="default">Total Assigned: {assigned.size}</Badge>
        <Badge variant="secondary">Common Core: {commonCount}</Badge>
        <Badge variant="accent">Domain Core: {domainCount}</Badge>
      </div>

      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2">
          <Select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
          >
            <option value="">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} &mdash; {c.title}
              </option>
            ))}
          </Select>
          <Select value={diffFilter} onChange={(e) => setDiffFilter(e.target.value)}>
            <option value="">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Published Question Bank ({filtered.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {filtered.map((q) => {
            const isAssigned = assigned.has(q.id);
            return (
              <div
                key={q.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm ${
                  isAssigned ? 'border-green-300 bg-green-50/40' : 'border-slate-200'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex gap-1.5">
                    <Badge variant="secondary" className="font-mono text-[11px]">
                      {q.course_code}
                    </Badge>
                    <Badge variant="outline" className="text-[11px]">
                      {q.difficulty}
                    </Badge>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-800">
                    {q.statement}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant={isAssigned ? 'outline' : 'default'}
                  disabled={busyId === q.id}
                  onClick={() => toggleQuestion(q.id)}
                >
                  {isAssigned ? (
                    <>
                      <Trash2 className="h-3.5 w-3.5 text-red-500" />
                      Remove
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" />
                      Assign
                    </>
                  )}
                </Button>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <p className="py-4 text-center text-sm text-slate-500">
              No published questions match these filters.
            </p>
          )}
        </CardContent>
      </Card>
      <div className="flex justify-end">
        <Badge variant="success" className="gap-1">
          <Check className="h-3.5 w-3.5" />
          Changes are saved automatically to the examination blueprint
        </Badge>
      </div>
    </div>
  );
}
