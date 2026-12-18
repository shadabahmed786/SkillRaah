'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { getAuthCallbackUrl } from '@/lib/auth/redirect';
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

const GENERIC_SUCCESS_MESSAGE =
  "If an account exists with this email address, you'll receive a password reset link shortly. Please check your inbox.";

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
      const redirectTo = getAuthCallbackUrl('/reset-password');

      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        trimmed,
        { redirectTo }
      );

      if (resetError) {
        const msg = resetError.message.toLowerCase();
        if (msg.includes('rate limit') || msg.includes('too many') || msg.includes('seconds')) {
          setError(
            'Too many reset requests. Please wait a minute before trying again.'
          );
        } else {
          // Never reveal whether an email address is registered
          setSuccess(GENERIC_SUCCESS_MESSAGE);
          setCooldown(60);
        }
      } else {
        setSuccess(GENERIC_SUCCESS_MESSAGE);
        setCooldown(60);
      }
    } catch {
      setError('Unable to send reset email right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="rounded-2xl border-[var(--border)] shadow-[0_12px_36px_-18px_rgba(15,23,42,0.16)]">
      <CardHeader className="space-y-4">
        <div>
          <AuthBackButton label="Back to Sign In" fallbackHref="/login" />
        </div>
        <div className="space-y-1.5">
          <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
            <Mail className="h-5 w-5" aria-hidden="true" />
          </div>
          <CardTitle className="font-heading text-2xl font-bold tracking-tight">
            Reset your password
          </CardTitle>
          <CardDescription className="text-sm leading-relaxed">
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
              Email address{' '}
              <span className="text-[var(--error)]" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              placeholder="student@university.edu.pk"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              disabled={loading}
              className="h-11 rounded-xl"
            />
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3">
          <Button
            type="submit"
            className="h-11 w-full rounded-full font-semibold shadow-[0_2px_8px_rgba(37,99,235,0.2)] transition-all hover:shadow-[0_6px_16px_rgba(37,99,235,0.26)]"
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
