'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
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

export default function ResetPasswordPage() {
  const [hasSession, setHasSession] = useState<boolean | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [updated, setUpdated] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function checkSession() {
      try {
        const supabase = createClient();
        const { data } = await supabase.auth.getSession();
        setHasSession(Boolean(data.session));
      } catch {
        setHasSession(false);
      }
    }
    checkSession();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;

    const strength = evaluatePasswordStrength(password);
    if (password.length < 8 || strength.score < 3) {
      setError('Password must be at least 8 characters and meet at least 3 security rules.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        setError(updateError.message);
        setLoading(false);
        return;
      }

      setUpdated(true);
      setLoading(false);
    } catch {
      setError('Unable to update password. Your reset link may have expired.');
      setLoading(false);
    }
  }

  return (
    <Card className="shadow-md">
      <CardHeader className="space-y-3">
        <div>
          <AuthBackButton label="Back to Sign In" fallbackHref="/login" />
        </div>
        <div>
          <CardTitle className="text-2xl">Set a new password</CardTitle>
          <CardDescription className="mt-1">
            Choose a strong password for your SkillRaah account.
          </CardDescription>
        </div>
      </CardHeader>

      {hasSession === null ? (
        <CardContent className="py-8 text-center text-sm text-[var(--muted)]">
          Verifying your recovery link...
        </CardContent>
      ) : updated ? (
        <CardContent className="space-y-4">
          <Alert variant="success">
            <CheckCircle2 className="h-4 w-4" />
            <p>Your password has been updated successfully.</p>
          </Alert>
          <Button asChild className="w-full">
            <Link href="/login?reset=success">Return to Sign In</Link>
          </Button>
        </CardContent>
      ) : !hasSession ? (
        <CardContent className="space-y-4">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <p>
              This password reset link is invalid or has expired. Please request a
              new recovery link.
            </p>
          </Alert>
          <Button asChild className="w-full">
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
                New password <span className="text-[var(--error)]" aria-hidden="true">*</span>
              </Label>
              <PasswordInput
                id="newPassword"
                required
                autoComplete="new-password"
                placeholder="Enter new password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <PasswordStrength password={password} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmNewPassword">
                Confirm new password{' '}
                <span className="text-[var(--error)]" aria-hidden="true">*</span>
              </Label>
              <PasswordInput
                id="confirmNewPassword"
                required
                autoComplete="new-password"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          </CardContent>

          <CardFooter>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Updating password...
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
