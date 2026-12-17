'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading || cooldown > 0) return;

    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address.');
      return;
    }

    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const origin =
        typeof window !== 'undefined'
          ? window.location.origin
          : process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        trimmed,
        {
          redirectTo: `${origin}/auth/callback?next=/reset-password`,
        }
      );

      if (resetError) {
        setError(resetError.message);
      } else {
        setSuccess(
          'If an account exists for that email, a password reset link has been sent. Please check your inbox and spam folder.'
        );
        setCooldown(60);
      }
    } catch {
      setError('Unable to send reset email right now. Please try again.');
    } finally {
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
          <CardTitle className="text-2xl">Reset your password</CardTitle>
          <CardDescription className="mt-1">
            Enter your registered email address and we will send a secure recovery link.
          </CardDescription>
        </div>
      </CardHeader>

      <form onSubmit={handleSubmit} noValidate>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <p>{error}</p>
            </Alert>
          )}
          {success && (
            <Alert variant="success">
              <CheckCircle2 className="h-4 w-4" />
              <p>{success}</p>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="email">
              Email address <span className="text-[var(--error)]" aria-hidden="true">*</span>
            </Label>
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              placeholder="student@university.edu.pk"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3">
          <Button
            type="submit"
            className="w-full"
            disabled={loading || cooldown > 0}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Sending link...
              </>
            ) : cooldown > 0 ? (
              `Resend available in ${cooldown}s`
            ) : success ? (
              'Resend Reset Link'
            ) : (
              'Send Reset Link'
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
