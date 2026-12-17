import { NextResponse } from 'next/server';
import { createAdminClient, isSupabaseConfigured } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const startedAt = Date.now();

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        status: 'degraded',
        database: 'unconfigured',
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }

  try {
    const admin = createAdminClient();
    const { error } = await admin
      .from('programmes')
      .select('id', { count: 'exact', head: true });

    if (error) {
      return NextResponse.json(
        {
          status: 'error',
          database: 'unreachable',
          latency_ms: Date.now() - startedAt,
          timestamp: new Date().toISOString(),
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        status: 'ok',
        service: 'SkillRaah',
        database: 'connected',
        latency_ms: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        status: 'error',
        database: 'error',
        latency_ms: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
