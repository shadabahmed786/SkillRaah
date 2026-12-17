'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Play } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function StartMockExamButton({
  examId,
  label = 'Start Mock Examination',
  redirectBase = '/dashboard/exams/attempt',
  disabled = false,
}: {
  examId: string;
  label?: string;
  redirectBase?: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStart() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/exams/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'mock_exam', examId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to start examination.');
        setLoading(false);
        return;
      }
      router.push(`${redirectBase}/${data.attemptId}`);
    } catch {
      setError('Network error while starting examination.');
      setLoading(false);
    }
  }

  return (
    <div className="space-y-1.5">
      <Button onClick={handleStart} disabled={loading || disabled}>
        <Play className="h-4 w-4" />
        {loading ? 'Starting Examination...' : label}
      </Button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
