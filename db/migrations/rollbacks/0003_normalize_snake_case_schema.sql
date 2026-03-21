-- Rollback for 0003_normalize_snake_case_schema.sql
-- This migration only drops duplicate columns and renames existing ones.
-- Rollback is a no-op: the snake_case columns are canonical and should remain.
-- If needed, re-create camelCase aliases manually.

-- No-op: snake_case is the canonical format. Reverting would re-introduce the problem.
SELECT 1;
