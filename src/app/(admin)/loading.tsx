import { Card, CardContent } from '@/components/ui/card';

export default function AdminLoadingSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading admin view">
      <div className="h-12 w-1/3 animate-pulse rounded-xl bg-[var(--surface-subtle)]" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardContent className="animate-pulse space-y-3 p-5">
              <div className="h-3 w-1/2 rounded bg-[var(--surface-subtle)]" />
              <div className="h-7 w-1/3 rounded bg-[var(--surface-subtle)]" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardContent className="animate-pulse space-y-3 p-6">
          {[1, 2, 3, 4, 5].map((r) => (
            <div key={r} className="h-10 w-full rounded bg-[var(--surface-subtle)]" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
