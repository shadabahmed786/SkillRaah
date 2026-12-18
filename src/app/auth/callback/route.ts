import { NextResponse } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  'signup',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
  'email',
]);

function getSafeNextPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith('/') || rawNext.startsWith('//')) {
    return '/dashboard';
  }
  return rawNext;
}

function getRedirectOrigin(request: Request): string {
  const url = new URL(request.url);
  const isLocal =
    url.hostname === 'localhost' ||
    url.hostname === '127.0.0.1' ||
    url.hostname === '[::1]';

  if (isLocal) {
    return url.origin;
  }

  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, '');
  if (
    envUrl &&
    /^https?:\/\//i.test(envUrl) &&
    !envUrl.includes('localhost') &&
    !envUrl.includes('127.0.0.1')
  ) {
    return envUrl;
  }

  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto') ?? 'https';
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  return url.origin;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const typeParam = searchParams.get('type');
  const safeNext = getSafeNextPath(searchParams.get('next'));
  const origin = getRedirectOrigin(request);

  const supabase = await createClient();

  // 1. PKCE authorization code exchange (default Supabase SSR flow)
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
  }

  // 2. Token hash verification (supports cross-device email template links)
  if (tokenHash && typeParam && ALLOWED_OTP_TYPES.has(typeParam as EmailOtpType)) {
    const { error } = await supabase.auth.verifyOtp({
      type: typeParam as EmailOtpType,
      token_hash: tokenHash,
    });
    if (!error) {
      const target =
        typeParam === 'recovery' && safeNext === '/dashboard'
          ? '/reset-password'
          : safeNext;
      return NextResponse.redirect(`${origin}${target}`);
    }
  }

  // 3. Graceful error redirects by flow
  if (safeNext.startsWith('/reset-password') || typeParam === 'recovery') {
    return NextResponse.redirect(
      `${origin}/reset-password?error=expired_or_invalid`
    );
  }

  if (safeNext.includes('verify-email')) {
    return NextResponse.redirect(`${origin}/verify-email?status=error`);
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
