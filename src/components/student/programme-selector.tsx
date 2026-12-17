'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';

export function ProgrammeSelectButton({
  userId,
  programmeId,
  isSelected,
}: {
  userId: string;
  programmeId: string;
  isSelected: boolean;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  async function handleSelect() {
    setSaving(true);
    try {
      const supabase = createClient();
      await supabase
        .from('student_profiles')
        .upsert(
          { user_id: userId, programme_id: programmeId },
          { onConflict: 'user_id' }
        );
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  if (isSelected) {
    return (
      <Button variant="success" size="sm" disabled>
        <Check className="h-4 w-4" />
        Active Programme
      </Button>
    );
  }

  return (
    <Button variant="outline" size="sm" onClick={handleSelect} disabled={saving}>
      {saving ? 'Selecting...' : 'Set as My Programme'}
    </Button>
  );
}
