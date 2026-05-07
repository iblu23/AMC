CREATE INDEX IF NOT EXISTS "procedures_local_seo_virtual_idx"
ON "procedures" ("is_active", "is_archived", "slug", "order_index");

CREATE INDEX IF NOT EXISTS "locations_local_seo_virtual_idx"
ON "locations" ("is_active", "slug", "is_primary", "distance_from_clinic_km", "order_index");

CREATE INDEX IF NOT EXISTS "content_locations_runtime_lookup_idx"
ON "content_locations" ("entity_type", "entity_id", "location_id", "is_deleted", "is_published");

CREATE INDEX IF NOT EXISTS "content_locations_sitemap_scan_idx"
ON "content_locations" ("entity_type", "is_deleted", "is_published", "updated_at");
