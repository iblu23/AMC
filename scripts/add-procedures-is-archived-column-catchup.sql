-- Catch-up migration: ensure procedures.is_archived exists in environments
-- where older migrations were partially applied.

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'procedures'
          AND column_name = 'is_archived'
    ) THEN
        ALTER TABLE public.procedures
            ADD COLUMN is_archived INTEGER DEFAULT 0 NOT NULL;
    END IF;
END
$$;

CREATE INDEX IF NOT EXISTS procedures_archived_idx
    ON public.procedures (is_archived);
