'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { PasswordInput } from '@/components/ui/password-input';
import {
  evaluatePasswordStrength,
  PasswordStrength,
} from '@/components/ui/password-strength';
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

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const urlError = searchParams.get('error');
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const typeParam = searchParams.get('type');

  const [sessionStatus, setSessionStatus] = useState<
    'verifying' | 'valid' | 'invalid'
  >(urlError ? 'invalid' : 'verifying');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [updated, setUpdated] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    const supabase = createClient();

    // Check hash error params (e.g., #error=access_denied&error_code=otp_expired)
    if (typeof window !== 'undefined' && window.location.hash.includes('error=')) {
      setSessionStatus('invalid');
      return;
    }

    if (urlError) {
      setSessionStatus('invalid');
      return;
    }

    async function verifyRecoverySession() {
      try {
        // 1. Exchange PKCE code if redirected directly to /reset-password?code=...
        if (code) {
          const { error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(code);
          if (!mounted) return;
          if (exchangeError) {
            setSessionStatus('invalid');
            return;
          }
          // Clean sensitive code parameter from URL without reloading
          if (typeof window !== 'undefined') {
            window.history.replaceState({}, '', '/reset-password');
          }
        } else if (tokenHash && typeParam === 'recovery') {
          // 2. Verify token_hash if email template links directly with token_hash
          const { error: otpError } = await supabase.auth.verifyOtp({
            type: 'recovery',
            token_hash: tokenHash,
          });
          if (!mounted) return;
          if (otpError) {
            setSessionStatus('invalid');
            return;
          }
          if (typeof window !== 'undefined') {
            window.history.replaceState({}, '', '/reset-password');
          }
        }

        // 3. Server-verified user check (never trusts URL parameters alone)
        const { data, error: userError } = await supabase.auth.getUser();
        if (!mounted) return;
        if (!userError && data.user) {
          setSessionStatus('valid');
        } else {
          setSessionStatus('invalid');
        }
      } catch {
        if (mounted) setSessionStatus('invalid');
      }
    }

    // Listen for PASSWORD_RECOVERY or SIGNED_IN event if session is established asynchronously
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if ((event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') && session?.user) {
        setSessionStatus('valid');
      }
    });

    verifyRecoverySession();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [urlError, code, tokenHash, typeParam]);

  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch =
    confirmPassword.length > 0 && password !== confirmPassword;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading || updated || sessionStatus !== 'valid') return;

    const strength = evaluatePasswordStrength(password);
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (strength.score < 3) {
      setError(
        'Please choose a stronger password that meets at least 3 of the security rules.'
      );
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter both fields.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();

      // Re-verify active recovery session right before updating
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData.user) {
        setSessionStatus('invalid');
        setError(
          'Your recovery session has expired. Please request a new password reset link.'
        );
        setLoading(false);
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        const msg = updateError.message.toLowerCase();
        if (msg.includes('same password') || msg.includes('different from the old')) {
          setError(
            'Your new password must be different from your current password.'
          );
        } else if (msg.includes('session') || msg.includes('expired')) {
          setSessionStatus('invalid');
          setError(
            'Your password reset link has expired. Please request a new one.'
          );
        } else {
          setError(updateError.message);
        }
        setLoading(false);
        return;
      }

      // Sign out the temporary recovery session so the user signs in cleanly with their new password
      await supabase.auth.signOut();
      setPassword('');
      setConfirmPassword('');
      setUpdated(true);
    } catch {
      setError('Unable to update password. Your reset link may have expired.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="rounded-2xl border-[var(--border)] shadow-[0_12px_36px_-18px_rgba(15,23,42,0.16)]">
      {!updated && (
        <CardHeader className="space-y-4">
          <div>
            <AuthBackButton label="Back to Sign In" fallbackHref="/login" />
          </div>
          <div className="space-y-1.5">
            <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle className="font-heading text-2xl font-bold tracking-tight">
              Create a New Password
            </CardTitle>
            <CardDescription className="text-sm leading-relaxed">
              Choose a strong password to secure your account.
            </CardDescription>
          </div>
        </CardHeader>
      )}

      {sessionStatus === 'verifying' ? (
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <Loader2
            className="h-6 w-6 animate-spin text-[var(--primary)]"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-[var(--muted)]">
            Verifying your recovery link...
          </p>
        </CardContent>
      ) : updated ? (
        <CardContent className="space-y-6 p-7 text-center sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--success-soft)] text-[var(--success)]">
            <ShieldCheck className="h-7 w-7" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="font-heading text-2xl font-bold tracking-tight text-[var(--text)]">
              Password Updated Successfully!
            </h1>
            <p className="text-sm leading-relaxed text-[var(--muted)]">
              Your password has been changed. You can now securely sign in using
              your new password.
            </p>
          </div>
          <Button
            asChild
            className="group h-11 w-full rounded-full font-semibold shadow-[0_2px_8px_rgba(37,99,235,0.2)] transition-all hover:shadow-[0_6px_16px_rgba(37,99,235,0.26)]"
          >
            <Link href="/login?reset=success">
              Continue to Login
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </Button>
        </CardContent>
      ) : sessionStatus === 'invalid' ? (
        <CardContent className="space-y-4">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <p>
              This password reset link is invalid, already used, or has expired.
              Please request a new recovery link.
            </p>
          </Alert>
          <Button
            asChild
            className="h-11 w-full rounded-full font-semibold shadow-[0_2px_8px_rgba(37,99,235,0.2)]"
          >
            <Link href="/forgot-password">Request New Reset Link</Link>
          </Button>
        </CardContent>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <p>{error}</p>
              </Alert>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="newPassword">
                New Password{' '}
                <span className="text-[var(--error)]" aria-hidden="true">
                  *
                </span>
              </Label>
              <PasswordInput
                id="newPassword"
                required
                autoComplete="new-password"
                placeholder="Enter new password (min. 8 characters)"
                value={password}
                disabled={loading}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                className="h-11 rounded-xl"
              />
              <PasswordStrength password={password} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmNewPassword">
                Confirm New Password{' '}
                <span className="text-[var(--error)]" aria-hidden="true">
                  *
                </span>
              </Label>
              <PasswordInput
                id="confirmNewPassword"
                required
                autoComplete="new-password"
                placeholder="Re-enter new password"
                value={confirmPassword}
                disabled={loading}
                error={passwordsMismatch}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError(null);
                }}
                className="h-11 rounded-xl"
              />
              {passwordsMismatch && (
                <p role="alert" className="text-xs font-medium text-[var(--error)]">
                  Passwords do not match.
                </p>
              )}
              {passwordsMatch && (
                <p className="inline-flex items-center gap-1 text-xs font-medium text-[var(--success)]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Passwords match
                </p>
              )}
            </div>
          </CardContent>

          <CardFooter>
            <Button
              type="submit"
              className="h-11 w-full rounded-full font-semibold shadow-[0_2px_8px_rgba(37,99,235,0.2)] transition-all hover:shadow-[0_6px_16px_rgba(37,99,235,0.26)]"
              disabled={loading || passwordsMismatch}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Updating Password...
                </>
              ) : (
                'Update Password'
              )}
            </Button>
          </CardFooter>
        </form>
      )}
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <Card className="rounded-2xl border-[var(--border)] shadow-[0_12px_36px_-18px_rgba(15,23,42,0.16)]">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <Loader2
              className="h-6 w-6 animate-spin text-[var(--primary)]"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-[var(--muted)]">
              Loading password recovery...
            </p>
          </CardContent>
        </Card>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
