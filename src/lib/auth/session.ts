import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { AppRole, Profile, StudentProfile } from '@/types/database';

const VALID_ROLES: AppRole[] = [
  'super_admin',
  'admin',
  'content_manager',
  'question_reviewer',
  'part_b_evaluator',
  'reviewer',
  'student',
];

export interface SessionContext {
  userId: string;
  email: string;
  profile: Profile | null;
  studentProfile: StudentProfile | null;
  roles: AppRole[];
  isSuperAdmin: boolean;
  isAdmin: boolean;
  isContentManager: boolean;
  isQuestionReviewer: boolean;
  isPartBEvaluator: boolean;
  isReviewer: boolean;
}

export async function getSessionContext(): Promise<SessionContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [{ data: profile }, { data: studentProfile }, { data: roleRows }] =
    await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      supabase
        .from('student_profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle(),
      supabase.from('user_roles').select('roles(name)').eq('user_id', user.id),
    ]);

  const roles: AppRole[] = (roleRows ?? [])
    .map((row: { roles: { name: string } | { name: string }[] | null }) => {
      if (!row.roles) return null;
      return Array.isArray(row.roles) ? row.roles[0]?.name : row.roles.name;
    })
    .filter((r): r is AppRole => Boolean(r) && VALID_ROLES.includes(r as AppRole));

  if (roles.length === 0) {
    roles.push('student');
  }

  const isSuperAdmin = roles.includes('super_admin');
  const isAdmin = isSuperAdmin || roles.includes('admin');
  const isContentManager = isAdmin || roles.includes('content_manager');
  const isQuestionReviewer =
    isAdmin || roles.includes('question_reviewer') || roles.includes('reviewer');
  const isPartBEvaluator =
    isAdmin || roles.includes('part_b_evaluator') || roles.includes('reviewer');
  const isReviewer = isContentManager || isQuestionReviewer || isPartBEvaluator;

  return {
    userId: user.id,
    email: user.email ?? '',
    profile: (profile as Profile | null) ?? null,
    studentProfile: (studentProfile as StudentProfile | null) ?? null,
    roles,
    isSuperAdmin,
    isAdmin,
    isContentManager,
    isQuestionReviewer,
    isPartBEvaluator,
    isReviewer,
  };
}

export async function requireUser(): Promise<SessionContext> {
  const session = await getSessionContext();
  if (!session) {
    redirect('/login');
  }
  return session;
}

export async function requireReviewerOrAdmin(): Promise<SessionContext> {
  const session = await requireUser();
  if (!session.isReviewer && !session.isAdmin) {
    redirect('/dashboard?error=unauthorized');
  }
  return session;
}

export async function requireContentManager(): Promise<SessionContext> {
  const session = await requireUser();
  if (!session.isContentManager && !session.isAdmin) {
    redirect('/dashboard?error=unauthorized');
  }
  return session;
}

export async function requireAdmin(): Promise<SessionContext> {
  const session = await requireUser();
  if (!session.isAdmin) {
    redirect('/dashboard?error=admin_required');
  }
  return session;
}
