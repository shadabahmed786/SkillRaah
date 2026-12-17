'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function AuthBackButton({
  label = 'Back',
  fallbackHref = '/',
}: {
  label?: string;
  fallbackHref?: string;
}) {
  const router = useRouter();

  function handleBack() {
    if (typeof window !== 'undefined') {
      const ref = document.referrer;
      const sameOrigin = ref && ref.startsWith(window.location.origin);
      const isAuthLoop =
        ref.includes('/login') ||
        ref.includes('/register') ||
        ref.includes('/forgot-password') ||
        ref.includes('/reset-password') ||
        ref.includes('/verify-email');

      if (sameOrigin && !isAuthLoop && window.history.length > 1) {
        router.back();
        return;
      }
    }
    router.push(fallbackHref);
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={handleBack}
      className="-ml-2 gap-1.5 text-[var(--muted)] hover:text-[var(--text)]"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      <span>{label}</span>
    </Button>
  );
}
