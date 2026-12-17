'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { Programme } from '@/types/database';

interface ProfileFormProps {
  userId: string;
  email: string;
  initialFullName: string;
  initialAvatarUrl: string | null;
  initialUniversityName: string;
  initialProgrammeId: string;
  initialSemester: number | null;
  initialGraduationYear: number | null;
  programmes: Pick<Programme, 'id' | 'code' | 'name'>[];
}

export function ProfileForm({
  userId,
  email,
  initialFullName,
  initialAvatarUrl,
  initialUniversityName,
  initialProgrammeId,
  initialSemester,
  initialGraduationYear,
  programmes,
}: ProfileFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialFullName);
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl ?? '');
  const [universityName, setUniversityName] = useState(initialUniversityName);
  const [programmeId, setProgrammeId] = useState(initialProgrammeId);
  const [semester, setSemester] = useState(initialSemester ? String(initialSemester) : '');
  const [graduationYear, setGraduationYear] = useState(
    initialGraduationYear ? String(initialGraduationYear) : ''
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'destructive'; text: string } | null>(
    null
  );

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setMessage({ type: 'destructive', text: 'Profile picture must be under 2 MB.' });
      return;
    }

    setUploading(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const ext = file.name.split('.').pop() || 'png';
      const filePath = `${userId}/avatar-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from('avatars').getPublicUrl(filePath);

      await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', userId);

      setAvatarUrl(publicUrl);
      setMessage({ type: 'success', text: 'Profile picture updated.' });
      router.refresh();
    } catch (err) {
      setMessage({
        type: 'destructive',
        text: err instanceof Error ? err.message : 'Failed to upload image.',
      });
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const supabase = createClient();

      const { error: profileError } = await supabase
        .from('profiles')
        .update({ full_name: fullName.trim() })
        .eq('id', userId);

      if (profileError) throw profileError;

      const { error: studentError } = await supabase
        .from('student_profiles')
        .upsert(
          {
            user_id: userId,
            university_name: universityName.trim() || null,
            programme_id: programmeId || null,
            semester: semester ? Number(semester) : null,
            graduation_year: graduationYear ? Number(graduationYear) : null,
          },
          { onConflict: 'user_id' }
        );

      if (studentError) throw studentError;

      setMessage({ type: 'success', text: 'Profile saved successfully.' });
      router.refresh();
    } catch (err) {
      setMessage({
        type: 'destructive',
        text: err instanceof Error ? err.message : 'Failed to update profile.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Student Profile</CardTitle>
        <CardDescription>
          Manage your academic information, degree programme, and profile picture.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-5">
          {message && <Alert variant={message.type}>{message.text}</Alert>}

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-blue-50 text-lg font-bold text-[#2563EB]">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt={fullName || 'Avatar'}
                  className="h-full w-full object-cover"
                />
              ) : (
                (fullName || email).slice(0, 2).toUpperCase()
              )}
            </div>
            <div>
              <Label htmlFor="avatarUpload" className="block">
                Profile Picture
              </Label>
              <Input
                id="avatarUpload"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarUpload}
                disabled={uploading}
                className="mt-1.5 max-w-xs"
              />
              <p className="mt-1 text-xs text-slate-500">
                PNG, JPG, or WebP up to 2 MB.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="fullName">Full Name</Label>
              <Input
                id="fullName"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">Email Address</Label>
              <Input id="email" value={email} disabled className="bg-slate-50" />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="programme">Degree Programme</Label>
              <Select
                id="programme"
                value={programmeId}
                onChange={(e) => setProgrammeId(e.target.value)}
              >
                <option value="">Select degree programme</option>
                {programmes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="university">University</Label>
              <Input
                id="university"
                placeholder="e.g., NUST, FAST-NUCES, PUCIT"
                value={universityName}
                onChange={(e) => setUniversityName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="semester">Current Semester</Label>
              <Select
                id="semester"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
              >
                <option value="">Select semester</option>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((s) => (
                  <option key={s} value={s}>
                    Semester {s}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gradYear">Expected Graduation Year</Label>
              <Input
                id="gradYear"
                type="number"
                min={2024}
                max={2036}
                placeholder="2027"
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
              />
            </div>
          </div>

          <Button type="submit" disabled={saving}>
            {saving ? 'Saving Changes...' : 'Save Profile'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
