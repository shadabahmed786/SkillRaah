'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertCircle, CheckCircle2, Loader2, MailCheck } from 'lucide-react';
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

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get('email') || '';
  const status = searchParams.get('status'); // 'success' | 'error' | null

  const [email, setEmail] = useState(initialEmail);
  const [cooldown, setCooldown] = useState(0);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'destructive';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  async function handleResend(e: React.FormEvent) {
    e.preventDefault();
    if (sending || cooldown > 0) return;

    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setFeedback({ type: 'destructive', text: 'Please enter a valid email address.' });
      return;
    }

    setSending(true);
    setFeedback(null);
    try {
      const supabase = createClient();
      const origin =
        typeof window !== 'undefined'
          ? window.location.origin
          : process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: trimmed,
        options: {
          emailRedirectTo: `${origin}/auth/callback?next=/verify-email?status=success`,
        },
      });

      if (error) {
        setFeedback({ type: 'destructive', text: error.message });
      } else {
        setFeedback({
          type: 'success',
          text: 'Verification email resent. Please check your inbox and spam folder.',
        });
        setCooldown(60);
      }
    } catch {
      setFeedback({
        type: 'destructive',
        text: 'Unable to resend verification email right now.',
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <Card className="shadow-md">
      <CardHeader className="space-y-3">
        <div>
          <AuthBackButton label="Back to Sign In" fallbackHref="/login" />
        </div>

        {status === 'success' ? (
          <div>
            <CardTitle className="flex items-center gap-2 text-2xl text-[var(--success)]">
              <CheckCircle2 className="h-6 w-6" />
              Email verified
            </CardTitle>
            <CardDescription className="mt-1">
              Your email address has been confirmed. You can now access your SkillRaah workspace.
            </CardDescription>
          </div>
        ) : status === 'error' ? (
          <div>
            <CardTitle className="flex items-center gap-2 text-2xl text-[var(--error)]">
              <AlertCircle className="h-6 w-6" />
              Verification link expired
            </CardTitle>
            <CardDescription className="mt-1">
              Your confirmation link is invalid or expired. Enter your email below to request a new link.
            </CardDescription>
          </div>
        ) : (
          <div>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <MailCheck className="h-6 w-6 text-[var(--primary)]" />
              Verify your email
            </CardTitle>
            <CardDescription className="mt-1">
              We sent a verification link to{' '}
              <strong className="text-[var(--text)]">
                {initialEmail || 'your registered email address'}
              </strong>
              . Click the link in your inbox to activate your account.
            </CardDescription>
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {status === 'success' ? (
          <Button asChild className="w-full">
            <Link href="/dashboard">Continue to Dashboard</Link>
          </Button>
        ) : (
          <form onSubmit={handleResend} className="space-y-4">
            {feedback && <Alert variant={feedback.type}>{feedback.text}</Alert>}

            <div className="space-y-1.5">
              <Label htmlFor="verifyEmail">Registered email address</Label>
              <Input
                id="verifyEmail"
                type="email"
                required
                placeholder="student@university.edu.pk"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <Button
              type="submit"
              variant="outline"
              className="w-full"
              disabled={sending || cooldown > 0}
            >
              {sending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Resending...
                </>
              ) : cooldown > 0 ? (
                `Resend available in ${cooldown}s`
              ) : (
                'Resend Verification Email'
              )}
            </Button>
          </form>
        )}
      </CardContent>

      <CardFooter className="justify-center">
        <Link
          href="/login"
          className="text-sm font-semibold text-[var(--primary)] hover:underline"
        >
          Return to Sign In
        </Link>
      </CardFooter>
    </Card>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <Card>
          <CardContent className="p-8 text-center text-sm text-[var(--muted)]">
            Loading verification status...
          </CardContent>
        </Card>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
