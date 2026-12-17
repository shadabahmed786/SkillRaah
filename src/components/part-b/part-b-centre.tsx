'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  FilePenLine,
  Search,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { OFFICIAL_PART_B_RUBRIC } from '@/types/database';
import { formatDateTime } from '@/lib/utils';

export interface PartBScenarioItem {
  id: string;
  title: string;
  category: string;
  context_description: string;
  difficulty: string;
  suggested_min_words: number;
  suggested_max_words: number;
  estimated_minutes: number;
  competencies: string[];
  is_demo_content: boolean;
}

export interface PartBGuideItem {
  id: string;
  category: string;
  title: string;
  summary: string | null;
  content_markdown: string;
  is_demo_content: boolean;
}

export interface PartBAttemptSummary {
  id: string;
  scenario_id: string;
  scenario_title: string;
  word_count: number;
  status: string;
  updated_at: string;
  official_score: number | null;
  official_band: string | null;
  self_score: number | null;
}

export function PartBPreparationCentre({
  userId,
  scenarios,
  guides,
  attempts,
  initialSavedIds,
}: {
  userId: string;
  scenarios: PartBScenarioItem[];
  guides: PartBGuideItem[];
  attempts: PartBAttemptSummary[];
  initialSavedIds: string[];
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [savedSet, setSavedSet] = useState<Set<string>>(
    () => new Set(initialSavedIds)
  );

  const categories = useMemo(
    () => Array.from(new Set(scenarios.map((s) => s.category))).sort(),
    [scenarios]
  );

  const filteredScenarios = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scenarios.filter((s) => {
      if (savedOnly && !savedSet.has(s.id)) return false;
      if (category && s.category !== category) return false;
      if (difficulty && s.difficulty !== difficulty) return false;
      if (q) {
        const hay = `${s.title} ${s.category} ${s.context_description} ${s.competencies.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scenarios, savedOnly, savedSet, category, difficulty, search]);

  async function toggleSaveScenario(scenarioId: string) {
    const supabase = createClient();
    const isSaved = savedSet.has(scenarioId);
    const next = new Set(savedSet);
    if (isSaved) {
      next.delete(scenarioId);
      setSavedSet(next);
      await supabase
        .from('saved_scenarios')
        .delete()
        .eq('user_id', userId)
        .eq('scenario_id', scenarioId);
    } else {
      next.add(scenarioId);
      setSavedSet(next);
      await supabase
        .from('saved_scenarios')
        .upsert(
          { user_id: userId, scenario_id: scenarioId },
          { onConflict: 'user_id,scenario_id' }
        );
    }
  }

  return (
    <Tabs defaultValue="scenarios" className="space-y-6">
      <TabsList className="flex-wrap">
        <TabsTrigger value="scenarios">
          Scenario Library ({scenarios.length})
        </TabsTrigger>
        <TabsTrigger value="guides">
          Learning Guides ({guides.length})
        </TabsTrigger>
        <TabsTrigger value="history">
          My Submissions ({attempts.length})
        </TabsTrigger>
        <TabsTrigger value="rubric">Official Rubric &amp; Format</TabsTrigger>
      </TabsList>

      {/* Scenario Library */}
      <TabsContent value="scenarios" className="space-y-4">
        <Card>
          <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search scenarios or competencies..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            <Select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>

            <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
              <option value="">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </Select>

            <Button
              type="button"
              variant={savedOnly ? 'default' : 'outline'}
              onClick={() => setSavedOnly(!savedOnly)}
            >
              <Bookmark className="h-4 w-4" />
              Saved Only ({savedSet.size})
            </Button>
          </CardContent>
        </Card>

        {filteredScenarios.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-8 text-center text-sm text-slate-500">
              No Part B scenarios match your selected filters.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {filteredScenarios.map((s) => {
              const isSaved = savedSet.has(s.id);
              return (
                <Card key={s.id} className="flex flex-col justify-between">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="default">{s.category}</Badge>
                        <Badge
                          variant={
                            s.difficulty === 'Hard'
                              ? 'destructive'
                              : s.difficulty === 'Medium'
                              ? 'warning'
                              : 'success'
                          }
                        >
                          {s.difficulty}
                        </Badge>
                        <Badge variant="outline">~{s.estimated_minutes} min</Badge>
                        {s.is_demo_content && (
                          <Badge variant="warning">Sample Scenario</Badge>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant={isSaved ? 'default' : 'ghost'}
                        size="icon"
                        onClick={() => toggleSaveScenario(s.id)}
                        title={isSaved ? 'Remove from saved' : 'Save scenario'}
                      >
                        <Bookmark className="h-4 w-4" />
                      </Button>
                    </div>
                    <CardTitle className="mt-2">{s.title}</CardTitle>
                    <CardDescription className="line-clamp-3">
                      {s.context_description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {s.competencies.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {s.competencies.map((comp) => (
                          <Badge key={comp} variant="secondary" className="text-[11px]">
                            {comp}
                          </Badge>
                        ))}
                      </div>
                    )}
                    <Button asChild className="w-full">
                      <Link href={`/part-b/${s.id}`}>
                        <FilePenLine className="h-4 w-4" />
                        Open Writing Workspace
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </TabsContent>

      {/* Part B Learning Guides */}
      <TabsContent value="guides" className="space-y-4">
        {guides.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-8 text-center text-sm text-slate-500">
              No Part B learning guides published yet.
            </CardContent>
          </Card>
        ) : (
          guides.map((g) => (
            <Card key={g.id}>
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="accent">{g.category}</Badge>
                  {g.is_demo_content && <Badge variant="warning">Sample Guide</Badge>}
                </div>
                <CardTitle className="mt-1 flex items-center gap-2 text-lg">
                  <BookOpen className="h-4 w-4 text-[#2563EB]" />
                  {g.title}
                </CardTitle>
                {g.summary && <CardDescription>{g.summary}</CardDescription>}
              </CardHeader>
              <CardContent>
                <div className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-700">
                  {g.content_markdown}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </TabsContent>

      {/* Submission History */}
      <TabsContent value="history" className="space-y-3">
        {attempts.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-8 text-center text-sm text-slate-500">
              No Part B drafts or submissions yet. Open a scenario to begin writing!
            </CardContent>
          </Card>
        ) : (
          attempts.map((a) => (
            <Card key={a.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div>
                  <p className="font-semibold text-slate-900">{a.scenario_title}</p>
                  <p className="text-xs text-slate-500">
                    {a.word_count} words &bull; Updated {formatDateTime(a.updated_at)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {a.self_score !== null && (
                    <Badge variant="outline">
                      Self-Check: {a.self_score}/100 (Unofficial)
                    </Badge>
                  )}
                  {a.official_score !== null ? (
                    <>
                      {a.official_band && (
                        <Badge variant="accent">{a.official_band}</Badge>
                      )}
                      <Badge variant="success" className="gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Official: {a.official_score}/100
                      </Badge>
                    </>
                  ) : a.status === 'submitted' || a.status === 'under_review' ? (
                    <Badge variant="warning" className="gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      Pending Manual Review
                    </Badge>
                  ) : (
                    <Badge variant="secondary">Draft</Badge>
                  )}
                  <Button size="sm" variant="outline" asChild>
                    <Link href={`/part-b/${a.scenario_id}`}>Open</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </TabsContent>

      {/* Official Rubric & Format */}
      <TabsContent value="rubric" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Award className="h-5 w-5 text-[#14B8A6]" />
              Part B Format &amp; Official 5-Criterion Rubric (100 Marks)
            </CardTitle>
            <CardDescription>
              Target length: 300&ndash;600 words. Performance Bands: Distinguished
              (85–100), Proficient (70–84), Competent (50–69), Not Yet Competent (&lt;50).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {OFFICIAL_PART_B_RUBRIC.map((c) => (
              <div
                key={c.key}
                className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 p-3.5 text-sm"
              >
                <div>
                  <p className="font-semibold text-slate-900">{c.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{c.description}</p>
                </div>
                <Badge variant="default" className="shrink-0 font-bold">
                  {c.weight} Marks
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
