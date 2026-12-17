'use client';

import { useState } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { CheckCircle2, Download, Upload, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const TEMPLATE_HEADERS = [
  'question_text',
  'option_a',
  'option_b',
  'option_c',
  'option_d',
  'correct_option',
  'explanation',
  'programme_code',
  'course_code',
  'topic_name',
  'difficulty',
  'cognitive_level',
  'graduate_attribute',
  'competency',
  'source_reference',
];

const SAMPLE_CSV = `${TEMPLATE_HEADERS.join(',')}
"Which SQL clause filters grouped aggregate rows?",WHERE,HAVING,ORDER BY,DISTINCT,B,"HAVING filters groups created by GROUP BY, whereas WHERE filters individual rows prior to grouping.",BSCS,CC-DB,"Normalization & ACID Transactions",Easy,Understand,GA-1,SQL,"Silberschatz Ch. 3"
`;

interface ParsedRow {
  rowNumber: number;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: string;
  explanation: string;
  programme_code: string;
  course_code: string;
  topic_name: string;
  difficulty: string;
  cognitive_level: string;
  graduate_attribute: string;
  competency: string;
  source_reference: string;
  errors: string[];
}

export function BulkQuestionImporter({
  validCourseCodes,
}: {
  validCourseCodes: string[];
}) {
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [summary, setSummary] = useState<{
    imported: number;
    errors: Array<{ row: number; reason: string }>;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const courseSet = new Set(validCourseCodes.map((c) => c.toUpperCase()));

  function downloadTemplate() {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nsct-prep-mcq-import-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  function validateRawRows(rawList: Record<string, unknown>[]) {
    const validated: ParsedRow[] = rawList.map((raw, idx) => {
      const get = (k: string) => String(raw[k] ?? '').trim();
      const question_text = get('question_text');
      const option_a = get('option_a');
      const option_b = get('option_b');
      const option_c = get('option_c');
      const option_d = get('option_d');
      const correct_option = get('correct_option').toUpperCase();
      const explanation = get('explanation');
      const programme_code = get('programme_code');
      const course_code = get('course_code').toUpperCase();
      const topic_name = get('topic_name');
      const difficulty = get('difficulty') || 'Medium';
      const cognitive_level = get('cognitive_level') || 'Understand';
      const graduate_attribute = get('graduate_attribute');
      const competency = get('competency');
      const source_reference = get('source_reference');

      const errs: string[] = [];
      if (question_text.length < 10) errs.push('question_text must be >= 10 chars');
      if (!option_a || !option_b || !option_c || !option_d)
        errs.push('All 4 options (A–D) are required');
      if (!['A', 'B', 'C', 'D'].includes(correct_option))
        errs.push('correct_option must be A, B, C, or D');
      if (explanation.length < 5) errs.push('explanation is required');
      if (!course_code || !courseSet.has(course_code))
        errs.push(`Unknown course_code "${course_code}"`);
      if (!['Easy', 'Medium', 'Hard'].includes(difficulty))
        errs.push('difficulty must be Easy, Medium, or Hard');
      if (!['Understand', 'Apply', 'Analyze', 'Evaluate'].includes(cognitive_level))
        errs.push('cognitive_level must be Understand, Apply, Analyze, or Evaluate');

      return {
        rowNumber: idx + 2,
        question_text,
        option_a,
        option_b,
        option_c,
        option_d,
        correct_option,
        explanation,
        programme_code,
        course_code,
        topic_name,
        difficulty,
        cognitive_level,
        graduate_attribute,
        competency,
        source_reference,
        errors: errs,
      };
    });
    setRows(validated);
    setSummary(null);
    setError(null);
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setSummary(null);

    try {
      if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, {
          defval: '',
        });
        validateRawRows(json);
      } else {
        const text = await file.text();
        const parsed = Papa.parse<Record<string, unknown>>(text, {
          header: true,
          skipEmptyLines: true,
        });
        validateRawRows(parsed.data);
      }
    } catch {
      setError('Could not parse file. Ensure it is a valid CSV or Excel (.xlsx) file.');
    } finally {
      e.target.value = '';
    }
  }

  const validRows = rows.filter((r) => r.errors.length === 0);
  const invalidRows = rows.filter((r) => r.errors.length > 0);

  async function handleImportValid() {
    if (validRows.length === 0) return;
    setImporting(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/questions/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: validRows }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Import failed.');
      } else {
        setSummary(data);
        setRows([]);
      }
    } catch {
      setError('Network error during import.');
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Upload className="h-4 w-4 text-[#2563EB]" />
            Upload CSV or Excel (.xlsx) Question Sheet
          </CardTitle>
          <CardDescription>
            All imported questions are created in <strong>Draft</strong> status
            for human verification before publishing. Invalid rows are highlighted
            and never silently discarded.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="outline" size="sm" onClick={downloadTemplate}>
              <Download className="h-4 w-4" />
              Download CSV Template
            </Button>
            <Input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileChange}
              className="max-w-sm"
            />
          </div>

          <p className="text-xs text-slate-500">
            Valid course codes: <span className="font-mono">{validCourseCodes.join(', ')}</span>
          </p>
        </CardContent>
      </Card>

      {error && <Alert variant="destructive">{error}</Alert>}

      {summary && (
        <Alert variant="success">
          <p className="font-semibold">
            Import Complete: {summary.imported} question(s) imported as Draft.
          </p>
          {summary.errors.length > 0 && (
            <ul className="mt-2 list-disc pl-5 text-xs">
              {summary.errors.map((e) => (
                <li key={e.row}>
                  Row {e.row}: {e.reason}
                </li>
              ))}
            </ul>
          )}
        </Alert>
      )}

      {rows.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">
                  Import Preview ({rows.length} rows)
                </CardTitle>
                <CardDescription>
                  {validRows.length} valid &bull; {invalidRows.length} with errors
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setRows([])}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  variant="success"
                  disabled={validRows.length === 0 || importing}
                  onClick={handleImportValid}
                >
                  {importing
                    ? 'Importing...'
                    : `Import ${validRows.length} Valid Row(s) as Draft`}
                </Button>
              </div>
            </div>
          </CardHeader>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Row</th>
                  <th className="px-3 py-2.5">Course</th>
                  <th className="px-3 py-2.5">Question Text</th>
                  <th className="px-3 py-2.5">Ans</th>
                  <th className="px-3 py-2.5">Validation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr
                    key={r.rowNumber}
                    className={r.errors.length > 0 ? 'bg-red-50/50' : undefined}
                  >
                    <td className="px-3 py-2.5 font-mono">{r.rowNumber}</td>
                    <td className="px-3 py-2.5 font-mono text-[#2563EB]">
                      {r.course_code || '—'}
                    </td>
                    <td className="max-w-md px-3 py-2.5">
                      <p className="line-clamp-2 text-slate-900">{r.question_text}</p>
                    </td>
                    <td className="px-3 py-2.5 font-mono font-bold">
                      {r.correct_option || '—'}
                    </td>
                    <td className="px-3 py-2.5">
                      {r.errors.length === 0 ? (
                        <Badge variant="success" className="gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          Valid
                        </Badge>
                      ) : (
                        <div className="space-y-1 text-red-700">
                          {r.errors.map((err) => (
                            <p key={err} className="flex items-center gap-1">
                              <XCircle className="h-3 w-3 shrink-0" />
                              {err}
                            </p>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
