-- SkillRaah - Storage Bucket Limits, MIME Whitelists & RPC Hardening
UPDATE storage.buckets
SET
  file_size_limit = 2097152, -- 2 MB
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
WHERE id = 'avatars';

UPDATE storage.buckets
SET
  file_size_limit = 15728640, -- 15 MB
  allowed_mime_types = ARRAY[
    'application/pdf',
    'text/plain',
    'text/markdown',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ]
WHERE id = 'learning-materials';

-- Restrict admin-only score correction RPC to service_role only
REVOKE EXECUTE ON FUNCTION public.admin_correct_attempt_score(UUID, TEXT, INTEGER, NUMERIC) FROM authenticated;
