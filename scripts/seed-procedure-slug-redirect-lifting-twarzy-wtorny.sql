-- Idempotent: map retired slug lifting-twarzy-wtorny → lifting-twarzy (GSC redirect URL cleanup).
-- Run against production when the row is missing; next.config.ts also 301s this path at the edge.

INSERT INTO procedure_slug_redirects (procedure_id, old_slug, new_slug, created_at, updated_at)
SELECT p.id, 'lifting-twarzy-wtorny', 'lifting-twarzy', NOW(), NOW()
FROM procedures p
WHERE p.slug = 'lifting-twarzy'
  AND p.is_active = 1
ON CONFLICT (old_slug) DO UPDATE SET
    new_slug = EXCLUDED.new_slug,
    procedure_id = EXCLUDED.procedure_id,
    updated_at = NOW();
