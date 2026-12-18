/**
 * Resolves the canonical application base URL for Supabase Auth redirects.
 *
 * - In local development (localhost / 127.0.0.1), uses the active local origin
 *   so developers can test full auth flows locally.
 * - In deployed environments, prefers NEXT_PUBLIC_APP_URL (your canonical
 *   production domain, e.g. https://skillraah.vercel.app) so users are never
 *   redirected to temporary or deployment-protected Vercel preview URLs.
 */
export function getAuthBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, '');

  if (typeof window !== 'undefined') {
    const { hostname, origin } = window.location;
    const isLocalHost =
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '[::1]';

    if (isLocalHost) {
      return origin;
    }

    if (
      envUrl &&
      /^https?:\/\//i.test(envUrl) &&
      !envUrl.includes('localhost') &&
      !envUrl.includes('127.0.0.1')
    ) {
      return envUrl;
    }

    return origin;
  }

  return envUrl || 'http://localhost:3000';
}

/**
 * Builds the Supabase Auth callback URL with a safe internal `next` path.
 */
export function getAuthCallbackUrl(nextPath: string): string {
  const safeNext =
    nextPath.startsWith('/') && !nextPath.startsWith('//')
      ? nextPath
      : '/dashboard';
  return `${getAuthBaseUrl()}/auth/callback?next=${encodeURIComponent(safeNext)}`;
}
