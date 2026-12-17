import { Card, CardContent } from '@/components/ui/card';

export default function StudentLoadingSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading page content">
      <div className="h-24 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardContent className="animate-pulse space-y-3 p-5">
              <div className="h-3 w-1/2 rounded bg-[var(--surface-subtle)]" />
              <div className="h-7 w-1/3 rounded bg-[var(--surface-subtle)]" />
              <div className="h-2 w-full rounded bg-[var(--surface-subtle)]" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {[1, 2].map((i) => (
          <Card key={i}>
            <CardContent className="animate-pulse space-y-3 p-6">
              <div className="h-5 w-1/3 rounded bg-[var(--surface-subtle)]" />
              <div className="h-48 w-full rounded-lg bg-[var(--surface-subtle)]" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
