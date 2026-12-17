'use client';

import { Suspense, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Label } from '@/components/ui/label';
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

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/dashboard';
  const callbackError = searchParams.get('error');
  const resetSuccess = searchParams.get('reset') === 'success';

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(
    callbackError === 'auth_callback_failed'
      ? 'Your verification or recovery link has expired or is invalid. Please try again.'
      : null
  );
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;

    const trimmedEmail = email.trim();
    const errs: { email?: string; password?: string } = {};
    if (!trimmedEmail) {
      errs.email = 'Please enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errs.email = 'Please enter a valid email address.';
    }
    if (!password) {
      errs.password = 'Please enter your password.';
    }

    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      if (errs.email) emailRef.current?.focus();
      else if (errs.password) passwordRef.current?.focus();
      return;
    }

    setFormError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (signInError) {
        const msg = signInError.message.toLowerCase();
        if (msg.includes('invalid login credentials')) {
          setFormError('Incorrect email or password. Please check your credentials and try again.');
        } else if (msg.includes('email not confirmed')) {
          setFormError(
            'Your email address is not verified yet. Please check your inbox or request a new verification link.'
          );
        } else {
          setFormError('Unable to sign in right now. Please try again.');
        }
        setLoading(false);
        return;
      }

      const safeNext = nextPath.startsWith('/') ? nextPath : '/dashboard';
      router.push(safeNext);
      router.refresh();
    } catch {
      setFormError('Network error while signing in. Please check your connection and retry.');
      setLoading(false);
    }
  }

  return (
    <Card className="shadow-md">
      <CardHeader className="space-y-3">
        <div className="flex items-center justify-between">
          <AuthBackButton label="Back" fallbackHref="/" />
        </div>
        <div>
          <CardTitle className="text-2xl">Welcome back</CardTitle>
          <CardDescription className="mt-1">
            Sign in to continue your preparation.
          </CardDescription>
        </div>
      </CardHeader>

      <form onSubmit={handleSubmit} noValidate>
        <CardContent className="space-y-4">
          {resetSuccess && (
            <Alert variant="success">
              <CheckCircle2 className="h-4 w-4" />
              <p>Your password has been updated. Sign in with your new password.</p>
            </Alert>
          )}

          {formError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <p>{formError}</p>
            </Alert>
          )}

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
              placeholder="student@university.edu.pk"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'email-error' : undefined}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
              }}
              className={fieldErrors.email ? 'border-[var(--error)]' : undefined}
            />
            {fieldErrors.email && (
              <p id="email-error" role="alert" className="text-xs text-[var(--error)]">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">
                Password <span className="text-[var(--error)]" aria-hidden="true">*</span>
              </Label>
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-[var(--primary)] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              ref={passwordRef}
              id="password"
              required
              autoComplete="current-password"
              placeholder="Enter your password"
              error={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? 'password-error' : undefined}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password)
                  setFieldErrors((p) => ({ ...p, password: undefined }));
              }}
            />
            {fieldErrors.password && (
              <p id="password-error" role="alert" className="text-xs text-[var(--error)]">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between pt-0.5">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--muted)]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--border)] accent-[var(--primary)]"
              />
              <span>Remember me on this device</span>
            </label>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3">
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Signing in...
              </>
            ) : (
              'Sign In'
            )}
          </Button>
          <p className="text-center text-sm text-[var(--muted)]">
            New to SkillRaah?{' '}
            <Link
              href="/register"
              className="font-semibold text-[var(--primary)] hover:underline"
            >
              Create an account
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <Card>
          <CardContent className="p-8 text-center text-sm text-[var(--muted)]">
            Loading sign in...
          </CardContent>
        </Card>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
