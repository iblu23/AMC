DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'medical_entity_type') THEN
        CREATE TYPE medical_entity_type AS ENUM (
            'patient_profiles',
            'clinic_directories',
            'travel_itineraries',
            'recovery_plans',
            'insurance_details',
            'mobility_mappings'
        );
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'audit_operation') THEN
        CREATE TYPE audit_operation AS ENUM ('create', 'read', 'update', 'delete');
    END IF;
END
$$;

CREATE TABLE IF NOT EXISTS medical_travel_audit_log (
    id BIGSERIAL PRIMARY KEY,
    entity_type medical_entity_type NOT NULL,
    entity_id INTEGER NOT NULL,
    operation audit_operation NOT NULL,
    actor_admin_user_id INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
    actor_email TEXT,
    actor_role TEXT,
    ip_address TEXT,
    before_state JSON,
    after_state JSON,
    state_diff JSON,
    session_metadata JSON,
    occurred_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS medical_travel_audit_entity_idx ON medical_travel_audit_log (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS medical_travel_audit_operation_idx ON medical_travel_audit_log (operation);
CREATE INDEX IF NOT EXISTS medical_travel_audit_actor_idx ON medical_travel_audit_log (actor_admin_user_id);
CREATE INDEX IF NOT EXISTS medical_travel_audit_occurred_idx ON medical_travel_audit_log (occurred_at DESC);
CREATE INDEX IF NOT EXISTS medical_travel_audit_occurred_brin_idx ON medical_travel_audit_log USING BRIN (occurred_at);

CREATE TABLE IF NOT EXISTS medical_travel_audit_archive (
    id BIGSERIAL PRIMARY KEY,
    source_audit_id BIGINT NOT NULL,
    entity_type medical_entity_type NOT NULL,
    entity_id INTEGER NOT NULL,
    operation audit_operation NOT NULL,
    actor_admin_user_id INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
    actor_email TEXT,
    actor_role TEXT,
    ip_address TEXT,
    before_state JSON,
    after_state JSON,
    state_diff JSON,
    session_metadata JSON,
    occurred_at TIMESTAMP NOT NULL,
    archived_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS medical_travel_audit_archive_source_idx ON medical_travel_audit_archive (source_audit_id);
CREATE INDEX IF NOT EXISTS medical_travel_audit_archive_entity_idx ON medical_travel_audit_archive (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS medical_travel_audit_archive_occurred_brin_idx ON medical_travel_audit_archive USING BRIN (occurred_at);

CREATE OR REPLACE FUNCTION archive_medieval_travel_audit(retention_days INTEGER DEFAULT 180)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    moved_count INTEGER := 0;
BEGIN
    WITH moved AS (
        INSERT INTO medical_travel_audit_archive (
            source_audit_id,
            entity_type,
            entity_id,
            operation,
            actor_admin_user_id,
            actor_email,
            actor_role,
            ip_address,
            before_state,
            after_state,
            state_diff,
            session_metadata,
            occurred_at,
            archived_at
        )
        SELECT
            l.id,
            l.entity_type,
            l.entity_id,
            l.operation,
            l.actor_admin_user_id,
            l.actor_email,
            l.actor_role,
            l.ip_address,
            l.before_state,
            l.after_state,
            l.state_diff,
            l.session_metadata,
            l.occurred_at,
            NOW()
        FROM medical_travel_audit_log l
        WHERE l.occurred_at < NOW() - make_interval(days => retention_days)
        ON CONFLICT (source_audit_id) DO NOTHING
        RETURNING source_audit_id
    )
    DELETE FROM medical_travel_audit_log
    WHERE id IN (SELECT source_audit_id FROM moved);

    GET DIAGNOSTICS moved_count = ROW_COUNT;
    RETURN moved_count;
END;
$$;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
        BEGIN
            PERFORM cron.schedule(
                'medieval_travel_audit_archive_daily',
                '17 2 * * *',
                $$SELECT archive_medieval_travel_audit(180);$$
            );
        EXCEPTION
            WHEN unique_violation THEN
                NULL;
            WHEN OTHERS THEN
                NULL;
        END;
    END IF;
END
$$;
