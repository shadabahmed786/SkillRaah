'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Bookmark, CheckCircle2, Eye, Search, XCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export interface QuestionBankItem {
  id: string;
  course_id: string;
  primary_topic_id: string | null;
  statement: string;
  explanation: string;
  difficulty: string;
  cognitive_level: string;
  source_reference: string | null;
  is_demo_content: boolean;
  course_code: string;
  course_title: string;
  topic_title: string | null;
  options: Array<{
    id: string;
    option_label: string;
    option_text: string;
    is_correct: boolean;
  }>;
}

interface QuestionBankBrowserProps {
  userId: string;
  questions: QuestionBankItem[];
  courses: Array<{ id: string; code: string; title: string }>;
  topics: Array<{ id: string; course_id: string; title: string }>;
  initialBookmarkedIds: string[];
  initialRevisionLists: Record<string, string>;
  incorrectQuestionIds: string[];
  defaultTab?: string;
}

export function QuestionBankBrowser({
  userId,
  questions,
  courses,
  topics,
  initialBookmarkedIds,
  initialRevisionLists,
  incorrectQuestionIds,
  defaultTab = 'all',
}: QuestionBankBrowserProps) {
  const [tab, setTab] = useState(defaultTab);
  const [search, setSearch] = useState('');
  const [courseId, setCourseId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [cognitiveLevel, setCognitiveLevel] = useState('');
  const [bookmarked, setBookmarked] = useState<Set<string>>(
    () => new Set(initialBookmarkedIds)
  );
  const [revisionLists, setRevisionLists] = useState<Record<string, string>>(
    initialRevisionLists
  );
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [activeRevisionList, setActiveRevisionList] = useState('General Revision');

  const incorrectSet = useMemo(() => new Set(incorrectQuestionIds), [incorrectQuestionIds]);

  const filteredTopics = useMemo(
    () => (courseId ? topics.filter((t) => t.course_id === courseId) : topics),
    [courseId, topics]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return questions.filter((item) => {
      if (tab === 'bookmarks' && !bookmarked.has(item.id)) return false;
      if (tab === 'incorrect' && !incorrectSet.has(item.id)) return false;
      if (courseId && item.course_id !== courseId) return false;
      if (topicId && item.primary_topic_id !== topicId) return false;
      if (difficulty && item.difficulty !== difficulty) return false;
      if (cognitiveLevel && item.cognitive_level !== cognitiveLevel) return false;
      if (q) {
        const matchText = `${item.statement} ${item.course_title} ${item.topic_title ?? ''}`.toLowerCase();
        if (!matchText.includes(q)) return false;
      }
      return true;
    });
  }, [
    tab,
    bookmarked,
    incorrectSet,
    courseId,
    topicId,
    difficulty,
    cognitiveLevel,
    search,
    questions,
  ]);

  async function toggleBookmark(questionId: string) {
    const supabase = createClient();
    const isMarked = bookmarked.has(questionId);
    const next = new Set(bookmarked);

    if (isMarked) {
      next.delete(questionId);
      setBookmarked(next);
      await supabase
        .from('bookmarks')
        .delete()
        .eq('user_id', userId)
        .eq('question_id', questionId);
    } else {
      next.add(questionId);
      setBookmarked(next);
      setRevisionLists((prev) => ({ ...prev, [questionId]: activeRevisionList }));
      await supabase.from('bookmarks').upsert(
        {
          user_id: userId,
          question_id: questionId,
          revision_list: activeRevisionList,
        },
        { onConflict: 'user_id,question_id' }
      );
    }
  }

  return (
    <div className="space-y-5">
      {/* Tabs & Revision List */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="all">All Questions ({questions.length})</TabsTrigger>
            <TabsTrigger value="bookmarks">
              Bookmarked ({bookmarked.size})
            </TabsTrigger>
            <TabsTrigger value="incorrect">
              Incorrect Review ({incorrectSet.size})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2">
          <Input
            value={activeRevisionList}
            onChange={(e) => setActiveRevisionList(e.target.value)}
            placeholder="Revision list name"
            className="h-9 w-48 text-xs"
            title="New bookmarks will be saved under this revision list"
          />
          <Button size="sm" asChild>
            <Link href="/practice">Launch Timed Practice</Link>
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search question text, course, or topic..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select
            value={courseId}
            onChange={(e) => {
              setCourseId(e.target.value);
              setTopicId('');
            }}
          >
            <option value="">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} &mdash; {c.title}
              </option>
            ))}
          </Select>

          <Select value={topicId} onChange={(e) => setTopicId(e.target.value)}>
            <option value="">All Topics</option>
            {filteredTopics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </Select>

          <div className="grid grid-cols-2 gap-2">
            <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
              <option value="">Difficulty</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </Select>
            <Select
              value={cognitiveLevel}
              onChange={(e) => setCognitiveLevel(e.target.value)}
            >
              <option value="">Level</option>
              <option value="Understand">Understand</option>
              <option value="Apply">Apply</option>
              <option value="Analyze">Analyze</option>
              <option value="Evaluate">Evaluate</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Question Cards */}
      {filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-slate-500">
            No questions match your current filters.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((q, idx) => {
            const isBookmarked = bookmarked.has(q.id);
            const isRevealed = Boolean(revealed[q.id]);
            const picked = selectedAnswers[q.id];

            return (
              <Card key={q.id}>
                <CardContent className="space-y-4 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="default" className="font-mono text-xs">
                        {q.course_code}
                      </Badge>
                      {q.topic_title && (
                        <Badge variant="outline" className="text-xs">
                          {q.topic_title}
                        </Badge>
                      )}
                      <Badge
                        variant={
                          q.difficulty === 'Hard'
                            ? 'destructive'
                            : q.difficulty === 'Medium'
                            ? 'warning'
                            : 'success'
                        }
                      >
                        {q.difficulty}
                      </Badge>
                      <Badge variant="secondary">{q.cognitive_level}</Badge>
                      {q.is_demo_content && (
                        <Badge variant="warning">Demo Question</Badge>
                      )}
                      {isBookmarked && revisionLists[q.id] && (
                        <Badge variant="accent">{revisionLists[q.id]}</Badge>
                      )}
                    </div>

                    <Button
                      variant={isBookmarked ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => toggleBookmark(q.id)}
                    >
                      <Bookmark className="h-4 w-4" />
                      {isBookmarked ? 'Saved' : 'Bookmark'}
                    </Button>
                  </div>

                  <p className="text-base font-medium leading-relaxed text-slate-900">
                    <span className="mr-2 font-mono text-sm text-slate-400">
                      Q{idx + 1}.
                    </span>
                    {q.statement}
                  </p>

                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt) => {
                      const isPicked = picked === opt.id;
                      const showStatus = isRevealed || Boolean(picked);
                      let style =
                        'border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/30';

                      if (showStatus && opt.is_correct) {
                        style = 'border-green-500 bg-green-50 text-green-900';
                      } else if (showStatus && isPicked && !opt.is_correct) {
                        style = 'border-red-400 bg-red-50 text-red-900';
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setSelectedAnswers((prev) => ({
                              ...prev,
                              [q.id]: opt.id,
                            }));
                            setRevealed((prev) => ({ ...prev, [q.id]: true }));
                          }}
                          className={`flex items-start gap-2.5 rounded-lg border p-3 text-left text-sm transition-colors ${style}`}
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-current/20 font-mono text-xs font-bold">
                            {opt.option_label}
                          </span>
                          <span className="flex-1">{opt.option_text}</span>
                          {showStatus && opt.is_correct && (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                          )}
                          {showStatus && isPicked && !opt.is_correct && (
                            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setRevealed((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                      }
                    >
                      <Eye className="h-4 w-4" />
                      {isRevealed ? 'Hide Explanation' : 'Show Answer & Explanation'}
                    </Button>
                    {q.source_reference && (
                      <span className="text-xs text-slate-400">
                        Ref: {q.source_reference}
                      </span>
                    )}
                  </div>

                  {isRevealed && (
                    <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-3.5 text-sm text-slate-800">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#2563EB]">
                        Verified Explanation
                      </p>
                      <p className="mt-1 leading-relaxed">{q.explanation}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
