-- ============================================================================
-- Migration 003: Add preferred_language to profiles for Multilingual UI
-- ============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS preferred_language text NOT NULL DEFAULT 'en'
  CHECK (preferred_language IN ('en', 'hi', 'bn', 'mr', 'ta', 'te', 'gu', 'kn'));
