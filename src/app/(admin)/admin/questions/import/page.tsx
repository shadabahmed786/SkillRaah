import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { requireReviewerOrAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import { BulkQuestionImporter } from '@/components/admin/bulk-question-importer';

export default async function AdminQuestionsImportPage() {
  await requireReviewerOrAdmin();
  const admin = createAdminClient();
  const { data: courses } = await admin
    .from('courses')
    .select('code')
    .order('display_order');

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/questions"
          className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#2563EB]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Questions
        </Link>
        <h1 className="text-2xl font-bold text-[#0F172A]">
          Bulk MCQ Import (CSV &amp; Excel)
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Validate, preview, and import verified MCQs into Draft status.
        </p>
      </div>

      <BulkQuestionImporter
        validCourseCodes={(courses ?? []).map((c) => c.code)}
      />
    </div>
  );
}
