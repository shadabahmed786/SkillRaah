-- ============================================================================
-- NSCT Prep - Phase 4 Security Audit Hardening Migration
-- Fixes Supabase Security Advisor warnings:
--   1. Pins search_path = public on all trigger functions
--   2. Revokes EXECUTE from anon/PUBLIC on SECURITY DEFINER functions
-- ============================================================================

ALTER FUNCTION public.set_updated_at() SET search_path = public;
ALTER FUNCTION public.validate_published_question() SET search_path = public;
ALTER FUNCTION public.guard_published_question_options() SET search_path = public;
ALTER FUNCTION public.guard_submitted_exam_attempt() SET search_path = public;
ALTER FUNCTION public.guard_submitted_attempt_response() SET search_path = public;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_correct_attempt_score(UUID, TEXT, INTEGER, NUMERIC) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.publish_question(UUID) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.has_active_mock_exam(UUID) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.has_role(UUID, TEXT) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_admin(UUID) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_reviewer_or_admin(UUID) FROM PUBLIC, anon;
