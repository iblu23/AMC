-- Migration: add schema_markup column to procedures table
ALTER TABLE "procedures" ADD COLUMN IF NOT EXISTS "schema_markup" json;
