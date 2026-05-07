-- Migration: partners table for admin-managed partner records (homepage shows copy-only band).

CREATE TABLE IF NOT EXISTS "partners" (
    "id"          serial        PRIMARY KEY,
    "name"        text          NOT NULL,
    "logo_url"    text          NOT NULL,
    "logo_alt"    text,
    "website_url" text,
    "is_active"   integer       NOT NULL DEFAULT 1,
    "order_index" integer       NOT NULL DEFAULT 0,
    "created_at"  timestamp     NOT NULL DEFAULT now(),
    "updated_at"  timestamp     NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "partners_active_order_idx"
    ON "partners" ("is_active", "order_index");

-- Seed static partners once (empty table only) so the homepage matches pre-migration behaviour
INSERT INTO "partners" ("name", "logo_url", "logo_alt", "is_active", "order_index")
SELECT v.name, v.logo_url, v.logo_alt, v.is_active, v.order_index
FROM (VALUES
    ('EACS',                       '/partners/EACS.jpg',                           'European Academy of Cosmetic Surgery',                                         1, 0),
    ('Aesthetik Institut Berlin',  '/partners/Logo-3-Aesthetik-Institut-Berlin.png', 'Aesthetik Institut Berlin',                                               1, 1),
    ('PTLO',                       '/partners/PTLO.png',                           'PTLO',                                                                         1, 2),
    ('IPRAS',                      '/partners/ipras.jpg',                          'International Confederation for Plastic Reconstructive and Aesthetic Surgery', 1, 3),
    ('SICPRE',                     '/partners/logo-orizzontale.svg',               'SICPRE - Italian Society of Plastic Reconstructive and Aesthetic Surgery',     1, 4),
    ('Partner',                    '/partners/logo.png',                           'Partner Organization',                                                         1, 5),
    ('PTChPRiE',                   '/partners/logo.svg',                           'Polish Society of Plastic, Reconstructive and Aesthetic Surgery',             1, 6),
    ('Orthosport',                 '/partners/orthosport-logo-poziom.png',         'Orthosport',                                                                   1, 7)
) AS v(name, logo_url, logo_alt, is_active, order_index)
WHERE NOT EXISTS (SELECT 1 FROM "partners" LIMIT 1);
