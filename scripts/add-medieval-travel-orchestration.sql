DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'medieval_entity_type') THEN
        CREATE TYPE medieval_entity_type AS ENUM (
            'merchant_caravans',
            'pilgrimage_itineraries',
            'feudal_waypoints',
            'trade_routes',
            'seasonal_hazards',
            'currency_exchanges',
            'supply_chains',
            'permit_authorities',
            'traveler_manifests'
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

CREATE TABLE IF NOT EXISTS permit_authorities (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    jurisdiction TEXT NOT NULL,
    authority_code TEXT NOT NULL,
    permit_type TEXT NOT NULL,
    contact_email TEXT,
    contact_phone TEXT,
    office_location TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    metadata JSON,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS permit_authorities_code_idx ON permit_authorities (authority_code);
CREATE INDEX IF NOT EXISTS permit_authorities_jurisdiction_idx ON permit_authorities (jurisdiction);

CREATE TABLE IF NOT EXISTS feudal_waypoints (
    id SERIAL PRIMARY KEY,
    waypoint_code TEXT NOT NULL,
    name TEXT NOT NULL,
    territory TEXT NOT NULL,
    waypoint_type TEXT NOT NULL,
    latitude NUMERIC(10, 6),
    longitude NUMERIC(10, 6),
    toll_currency TEXT,
    toll_amount NUMERIC(12, 2),
    permit_authority_id INTEGER REFERENCES permit_authorities(id) ON DELETE SET NULL,
    risk_level TEXT NOT NULL DEFAULT 'low',
    metadata JSON,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS feudal_waypoints_code_idx ON feudal_waypoints (waypoint_code);
CREATE INDEX IF NOT EXISTS feudal_waypoints_territory_idx ON feudal_waypoints (territory);

CREATE TABLE IF NOT EXISTS trade_routes (
    id SERIAL PRIMARY KEY,
    route_code TEXT NOT NULL,
    name TEXT NOT NULL,
    origin_waypoint_id INTEGER NOT NULL REFERENCES feudal_waypoints(id) ON DELETE RESTRICT,
    destination_waypoint_id INTEGER NOT NULL REFERENCES feudal_waypoints(id) ON DELETE RESTRICT,
    expected_duration_days INTEGER NOT NULL,
    seasonal_window TEXT,
    checkpoint_count INTEGER NOT NULL DEFAULT 0,
    active_flag INTEGER NOT NULL DEFAULT 1,
    metadata JSON,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT trade_routes_distinct_waypoints_chk CHECK (origin_waypoint_id <> destination_waypoint_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS trade_routes_code_idx ON trade_routes (route_code);
CREATE INDEX IF NOT EXISTS trade_routes_origin_idx ON trade_routes (origin_waypoint_id);
CREATE INDEX IF NOT EXISTS trade_routes_destination_idx ON trade_routes (destination_waypoint_id);

CREATE TABLE IF NOT EXISTS merchant_caravans (
    id SERIAL PRIMARY KEY,
    caravan_code TEXT NOT NULL,
    merchant_guild TEXT NOT NULL,
    primary_commodity TEXT NOT NULL,
    caravan_master TEXT NOT NULL,
    route_id INTEGER REFERENCES trade_routes(id) ON DELETE SET NULL,
    current_waypoint_id INTEGER REFERENCES feudal_waypoints(id) ON DELETE SET NULL,
    total_wagons INTEGER NOT NULL DEFAULT 1,
    guard_count INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'assembled',
    departed_at TIMESTAMP,
    expected_arrival_at TIMESTAMP,
    metadata JSON,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS merchant_caravans_code_idx ON merchant_caravans (caravan_code);
CREATE INDEX IF NOT EXISTS merchant_caravans_route_idx ON merchant_caravans (route_id);

CREATE TABLE IF NOT EXISTS pilgrimage_itineraries (
    id SERIAL PRIMARY KEY,
    itinerary_code TEXT NOT NULL,
    caravan_id INTEGER NOT NULL REFERENCES merchant_caravans(id) ON DELETE CASCADE,
    patron_saint TEXT,
    destination_shrine TEXT NOT NULL,
    departure_date TIMESTAMP NOT NULL,
    return_date TIMESTAMP,
    route_notes TEXT,
    status TEXT NOT NULL DEFAULT 'draft',
    metadata JSON,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS pilgrimage_itineraries_code_idx ON pilgrimage_itineraries (itinerary_code);
CREATE INDEX IF NOT EXISTS pilgrimage_itineraries_caravan_idx ON pilgrimage_itineraries (caravan_id);

CREATE TABLE IF NOT EXISTS seasonal_hazards (
    id SERIAL PRIMARY KEY,
    route_id INTEGER NOT NULL REFERENCES trade_routes(id) ON DELETE CASCADE,
    hazard_type TEXT NOT NULL,
    severity INTEGER NOT NULL DEFAULT 1,
    starts_on TIMESTAMP NOT NULL,
    ends_on TIMESTAMP NOT NULL,
    mitigation_protocol TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    metadata JSON,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT seasonal_hazards_period_chk CHECK (ends_on >= starts_on)
);
CREATE INDEX IF NOT EXISTS seasonal_hazards_route_idx ON seasonal_hazards (route_id);
CREATE INDEX IF NOT EXISTS seasonal_hazards_period_idx ON seasonal_hazards (starts_on, ends_on);

CREATE TABLE IF NOT EXISTS currency_exchanges (
    id SERIAL PRIMARY KEY,
    waypoint_id INTEGER NOT NULL REFERENCES feudal_waypoints(id) ON DELETE CASCADE,
    base_currency VARCHAR(3) NOT NULL,
    quote_currency VARCHAR(3) NOT NULL,
    rate_value NUMERIC(14, 6) NOT NULL,
    spread_bps INTEGER NOT NULL DEFAULT 0,
    valid_from TIMESTAMP NOT NULL DEFAULT NOW(),
    valid_to TIMESTAMP,
    source_ledger TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT currency_exchanges_pair_chk CHECK (base_currency <> quote_currency)
);
CREATE INDEX IF NOT EXISTS currency_exchanges_waypoint_idx ON currency_exchanges (waypoint_id);
CREATE INDEX IF NOT EXISTS currency_exchanges_pair_idx ON currency_exchanges (base_currency, quote_currency);

CREATE TABLE IF NOT EXISTS supply_chains (
    id SERIAL PRIMARY KEY,
    chain_code TEXT NOT NULL,
    caravan_id INTEGER NOT NULL REFERENCES merchant_caravans(id) ON DELETE CASCADE,
    route_id INTEGER REFERENCES trade_routes(id) ON DELETE SET NULL,
    supplier_name TEXT NOT NULL,
    supply_category TEXT NOT NULL,
    quantity_units INTEGER NOT NULL DEFAULT 0,
    unit_cost_amount NUMERIC(12, 2),
    currency_code VARCHAR(3) NOT NULL DEFAULT 'DEN',
    last_replenished_at TIMESTAMP,
    metadata JSON,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS supply_chains_code_idx ON supply_chains (chain_code);
CREATE INDEX IF NOT EXISTS supply_chains_caravan_idx ON supply_chains (caravan_id);

CREATE TABLE IF NOT EXISTS traveler_manifests (
    id SERIAL PRIMARY KEY,
    manifest_code TEXT NOT NULL,
    caravan_id INTEGER NOT NULL REFERENCES merchant_caravans(id) ON DELETE CASCADE,
    itinerary_id INTEGER REFERENCES pilgrimage_itineraries(id) ON DELETE SET NULL,
    traveler_name TEXT NOT NULL,
    traveler_role TEXT NOT NULL,
    home_fief TEXT,
    permit_authority_id INTEGER REFERENCES permit_authorities(id) ON DELETE SET NULL,
    permit_number TEXT,
    permit_issued_at TIMESTAMP,
    permit_expires_at TIMESTAMP,
    medical_notes TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    metadata JSON,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS traveler_manifests_code_idx ON traveler_manifests (manifest_code);
CREATE INDEX IF NOT EXISTS traveler_manifests_caravan_idx ON traveler_manifests (caravan_id);
CREATE INDEX IF NOT EXISTS traveler_manifests_itinerary_idx ON traveler_manifests (itinerary_id);

CREATE TABLE IF NOT EXISTS medieval_travel_audit_log (
    id BIGSERIAL PRIMARY KEY,
    entity_type medieval_entity_type NOT NULL,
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
CREATE INDEX IF NOT EXISTS medieval_travel_audit_entity_idx ON medieval_travel_audit_log (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS medieval_travel_audit_operation_idx ON medieval_travel_audit_log (operation);
CREATE INDEX IF NOT EXISTS medieval_travel_audit_actor_idx ON medieval_travel_audit_log (actor_admin_user_id);
CREATE INDEX IF NOT EXISTS medieval_travel_audit_occurred_idx ON medieval_travel_audit_log (occurred_at DESC);
CREATE INDEX IF NOT EXISTS medieval_travel_audit_occurred_brin_idx ON medieval_travel_audit_log USING BRIN (occurred_at);

CREATE TABLE IF NOT EXISTS medieval_travel_audit_archive (
    id BIGSERIAL PRIMARY KEY,
    source_audit_id BIGINT NOT NULL,
    entity_type medieval_entity_type NOT NULL,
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
CREATE UNIQUE INDEX IF NOT EXISTS medieval_travel_audit_archive_source_idx ON medieval_travel_audit_archive (source_audit_id);
CREATE INDEX IF NOT EXISTS medieval_travel_audit_archive_entity_idx ON medieval_travel_audit_archive (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS medieval_travel_audit_archive_occurred_brin_idx ON medieval_travel_audit_archive USING BRIN (occurred_at);

CREATE OR REPLACE FUNCTION archive_medieval_travel_audit(retention_days INTEGER DEFAULT 180)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    moved_count INTEGER := 0;
BEGIN
    WITH moved AS (
        INSERT INTO medieval_travel_audit_archive (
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
        FROM medieval_travel_audit_log l
        WHERE l.occurred_at < NOW() - make_interval(days => retention_days)
        ON CONFLICT (source_audit_id) DO NOTHING
        RETURNING source_audit_id
    )
    DELETE FROM medieval_travel_audit_log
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
