import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { requireAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/server';
import { ExamBuilderForm } from '@/components/admin/exam-builder-form';

export default async function AdminCreateExamPage() {
  const session = await requireAdmin();
  const admin = createAdminClient();
  const { data: programmes } = await admin
    .from('programmes')
    .select('id, code, name')
    .order('display_order');

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/exams"
          className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#2563EB]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Examinations
        </Link>
        <h1 className="text-2xl font-bold text-[#0F172A]">Create Examination</h1>
      </div>

      <ExamBuilderForm actorId={session.userId} programmes={programmes ?? []} />
    </div>
  );
}
