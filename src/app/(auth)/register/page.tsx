'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import {
  evaluatePasswordStrength,
  PasswordStrength,
} from '@/components/ui/password-strength';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Alert } from '@/components/ui/alert';
import { AuthBackButton } from '@/components/ui/back-button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

interface ProgrammeOption {
  id: string;
  name: string;
  code: string;
}

interface FieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
}

export default function RegisterPage() {
  const router = useRouter();
  const fullNameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [universityName, setUniversityName] = useState('');
  const [programmeId, setProgrammeId] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [programmes, setProgrammes] = useState<ProgrammeOption[]>([]);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadProgrammes() {
      try {
        const supabase = createClient();
        const { data } = await supabase
          .from('programmes')
          .select('id, name, code')
          .eq('is_active', true)
          .order('display_order');
        if (data && data.length > 0) {
          setProgrammes(data);
        }
      } catch {
        // Ignore if offline
      }
    }
    loadProgrammes();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const strength = evaluatePasswordStrength(password);

    const errs: FieldErrors = {};
    if (trimmedName.length < 2) {
      errs.fullName = 'Please enter your full name (at least 2 characters).';
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errs.email = 'Please enter a valid email address.';
    }
    if (password.length < 8 || strength.score < 3) {
      errs.password =
        'Password must be at least 8 characters and meet at least 3 of the rules below.';
    }
    if (confirmPassword !== password) {
      errs.confirmPassword = 'Passwords do not match.';
    }
    if (!agreedTerms) {
      errs.terms = 'You must agree to the Terms of Use and Privacy Policy.';
    }

    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      if (errs.fullName) fullNameRef.current?.focus();
      else if (errs.email) emailRef.current?.focus();
      else if (errs.password) passwordRef.current?.focus();
      else if (errs.confirmPassword) confirmRef.current?.focus();
      return;
    }

    setFormError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const origin =
        typeof window !== 'undefined'
          ? window.location.origin
          : process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

      const { error: signUpError } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          emailRedirectTo: `${origin}/auth/callback?next=/verify-email?status=success`,
          data: {
            full_name: trimmedName,
            programme_id: programmeId || null,
            university_name: universityName.trim() || null,
          },
        },
      });

      if (signUpError) {
        setFormError(signUpError.message);
        setLoading(false);
        return;
      }

      router.push(`/verify-email?email=${encodeURIComponent(trimmedEmail)}`);
    } catch {
      setFormError('Unable to create account right now. Please try again.');
      setLoading(false);
    }
  }

  return (
    <Card className="shadow-md">
      <CardHeader className="space-y-3">
        <div>
          <AuthBackButton label="Back" fallbackHref="/" />
        </div>
        <div>
          <CardTitle className="text-2xl">Create your free account</CardTitle>
          <CardDescription className="mt-1">
            100% free NSCT preparation across all 10 computing degree programmes.
          </CardDescription>
        </div>
      </CardHeader>

      <form onSubmit={handleSubmit} noValidate>
        <CardContent className="space-y-4">
          {formError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <p>{formError}</p>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="fullName">
              Full name <span className="text-[var(--error)]" aria-hidden="true">*</span>
            </Label>
            <Input
              ref={fullNameRef}
              id="fullName"
              required
              autoComplete="name"
              placeholder="Ayesha Khan"
              aria-invalid={Boolean(fieldErrors.fullName)}
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: undefined }));
              }}
              className={fieldErrors.fullName ? 'border-[var(--error)]' : undefined}
            />
            {fieldErrors.fullName && (
              <p role="alert" className="text-xs text-[var(--error)]">
                {fieldErrors.fullName}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">
              Email address <span className="text-[var(--error)]" aria-hidden="true">*</span>
            </Label>
            <Input
              ref={emailRef}
              id="email"
              type="email"
              required
              autoComplete="email"
              placeholder="ayesha@university.edu.pk"
              aria-invalid={Boolean(fieldErrors.email)}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
              }}
              className={fieldErrors.email ? 'border-[var(--error)]' : undefined}
            />
            {fieldErrors.email && (
              <p role="alert" className="text-xs text-[var(--error)]">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="programme">Degree programme</Label>
              <Select
                id="programme"
                value={programmeId}
                onChange={(e) => setProgrammeId(e.target.value)}
              >
                <option value="">Select programme</option>
                {programmes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} &mdash; {p.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="university">University</Label>
              <Input
                id="university"
                placeholder="e.g., NUST, FAST, PUCIT"
                value={universityName}
                onChange={(e) => setUniversityName(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">
              Password <span className="text-[var(--error)]" aria-hidden="true">*</span>
            </Label>
            <PasswordInput
              ref={passwordRef}
              id="password"
              required
              autoComplete="new-password"
              placeholder="Create a strong password"
              error={Boolean(fieldErrors.password)}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
              }}
            />
            {fieldErrors.password && (
              <p role="alert" className="text-xs text-[var(--error)]">
                {fieldErrors.password}
              </p>
            )}
            <PasswordStrength password={password} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword">
              Confirm password <span className="text-[var(--error)]" aria-hidden="true">*</span>
            </Label>
            <PasswordInput
              ref={confirmRef}
              id="confirmPassword"
              required
              autoComplete="new-password"
              placeholder="Re-enter your password"
              error={Boolean(fieldErrors.confirmPassword)}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (fieldErrors.confirmPassword)
                  setFieldErrors((p) => ({ ...p, confirmPassword: undefined }));
              }}
            />
            {fieldErrors.confirmPassword && (
              <p role="alert" className="text-xs text-[var(--error)]">
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[var(--muted)]">
              <input
                type="checkbox"
                checked={agreedTerms}
                onChange={(e) => {
                  setAgreedTerms(e.target.checked);
                  if (fieldErrors.terms) setFieldErrors((p) => ({ ...p, terms: undefined }));
                }}
                className="mt-0.5 h-4 w-4 rounded border-[var(--border)] accent-[var(--primary)]"
              />
              <span>
                I agree to the{' '}
                <span className="font-semibold text-[var(--text)]">Terms of Use</span>{' '}
                and{' '}
                <span className="font-semibold text-[var(--text)]">Privacy Policy</span>,
                and understand SkillRaah is an independent, free learning and preparation platform.
              </span>
            </label>
            {fieldErrors.terms && (
              <p role="alert" className="text-xs text-[var(--error)]">
                {fieldErrors.terms}
              </p>
            )}
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3">
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Creating account...
              </>
            ) : (
              'Create Account'
            )}
          </Button>
          <p className="text-center text-sm text-[var(--muted)]">
            Already have an account?{' '}
            <Link
              href="/login"
              className="font-semibold text-[var(--primary)] hover:underline"
            >
              Sign In
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
