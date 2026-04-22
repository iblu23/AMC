-- Migration: 0022_module_registry.sql
-- Module Registry: centralised catalogue of application modules + role-access mapping
--
-- Tables:
--   app_modules        — single source of truth for all admin panel modules
--   role_module_access — RBAC mapping: role → module → allowed actions
--
-- Initial seed:
--   16 application modules (Dashboard → Account)
--   superadmin role receives wildcard ["*"] access for every module

-- ── app_modules ───────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "app_modules" (
    "id"          serial PRIMARY KEY,
    "slug"        text NOT NULL,
    "label"       text NOT NULL,
    "description" text,
    "icon"        text,
    "route"       text,
    "sort_order"  integer NOT NULL DEFAULT 0,
    "is_active"   integer NOT NULL DEFAULT 1,
    "created_at"  timestamp NOT NULL DEFAULT now(),
    "updated_at"  timestamp NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS "app_modules_slug_idx"   ON "app_modules" ("slug");
CREATE INDEX        IF NOT EXISTS "app_modules_sort_idx"   ON "app_modules" ("sort_order");
CREATE INDEX        IF NOT EXISTS "app_modules_active_idx" ON "app_modules" ("is_active");

-- ── role_module_access ────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "role_module_access" (
    "id"              serial PRIMARY KEY,
    "role"            text NOT NULL,
    "module_slug"     text NOT NULL,
    "allowed_actions" json NOT NULL DEFAULT '[]'::json,
    "created_at"      timestamp NOT NULL DEFAULT now(),
    "updated_at"      timestamp NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS "role_module_access_role_slug_idx"
    ON "role_module_access" ("role", "module_slug");
CREATE INDEX IF NOT EXISTS "role_module_access_role_idx"
    ON "role_module_access" ("role");
CREATE INDEX IF NOT EXISTS "role_module_access_slug_idx"
    ON "role_module_access" ("module_slug");

-- Enforce valid role values (mirrors admin_users_role_valid_check)
ALTER TABLE "role_module_access"
    ADD CONSTRAINT "role_module_access_role_check"
    CHECK (role IN ('superadmin', 'admin', 'user'));

-- ── Seed: 16 application modules ─────────────────────────────────────────────

INSERT INTO "app_modules" ("slug", "label", "description", "icon", "route", "sort_order") VALUES
    ('dashboard',       'Dashboard',            'Platform overview, key metrics and quick-access cards.',                          'LayoutDashboard', '/admin',                   1),
    ('analytics',       'Analytics',            'Traffic, conversion and behavioural analytics.',                                  'BarChart2',       '/admin/analytics',         2),
    ('messages',        'Wiadomości klientów',  'Incoming patient and client contact messages.',                                   'MessageSquare',   '/admin/messages',          3),
    ('team',            'Team',                 'Doctor and staff profile management.',                                            'Users',           '/admin/team',              4),
    ('procedures',      'Procedures',           'Medical procedure catalogue, descriptions and structured content.',               'Stethoscope',     '/admin/procedures',        5),
    ('price-list',      'Price List',           'Unified pricing catalogue with currency and exchange-rate management.',           'Receipt',         '/admin/price-list',        6),
    ('news',            'News',                 'Editorial news articles and clinic announcements.',                               'Newspaper',       '/admin/news',              7),
    ('gallery',         'Gallery',              'Photo and video media library.',                                                  'Image',           '/admin/gallery',           8),
    ('gallery-sections','Gallery Sections',     'Gallery organisation — section grouping and ordering.',                          'Layers',          '/admin/gallery/sections',  9),
    ('admin-users',     'Użytkownicy admin',    'Admin user accounts, roles and session management.',                             'ShieldCheck',     '/admin/users',             10),
    ('ai-chatbot',      'AI Chatbot',           'Conversational AI assistant configuration and conversation history.',            'Bot',             '/admin/ai/chatbot',        11),
    ('agent-platform',  'Agent Platform',       'AMC agent orchestration, sub-agent registry and task history.',                  'Cpu',             '/admin/agents',            12),
    ('testimonials',    'Testimonials',         'Patient testimonial management, moderation and schema markup.',                  'Star',            '/admin/testimonials',      13),
    ('patient-content', 'Treści pacjentów',     'Patient-facing content pages — recovery guides, FAQs and procedure articles.',  'FileText',        '/admin/patient-content',   14),
    ('local-seo',       'Local SEO',            'Procedure-location pages, schema markup and local search optimisation.',         'MapPin',          '/admin/seo/local',         15),
    ('account',         'Account',              'Current user account settings, password, 2FA and preferences.',                  'UserCircle',      '/admin/account',           16)
ON CONFLICT ("slug") DO NOTHING;

-- ── Seed: superadmin wildcard access for all 16 modules ──────────────────────

INSERT INTO "role_module_access" ("role", "module_slug", "allowed_actions") VALUES
    ('superadmin', 'dashboard',        '["*"]'::json),
    ('superadmin', 'analytics',        '["*"]'::json),
    ('superadmin', 'messages',         '["*"]'::json),
    ('superadmin', 'team',             '["*"]'::json),
    ('superadmin', 'procedures',       '["*"]'::json),
    ('superadmin', 'price-list',       '["*"]'::json),
    ('superadmin', 'news',             '["*"]'::json),
    ('superadmin', 'gallery',          '["*"]'::json),
    ('superadmin', 'gallery-sections', '["*"]'::json),
    ('superadmin', 'admin-users',      '["*"]'::json),
    ('superadmin', 'ai-chatbot',       '["*"]'::json),
    ('superadmin', 'agent-platform',   '["*"]'::json),
    ('superadmin', 'testimonials',     '["*"]'::json),
    ('superadmin', 'patient-content',  '["*"]'::json),
    ('superadmin', 'local-seo',        '["*"]'::json),
    ('superadmin', 'account',          '["*"]'::json)
ON CONFLICT ("role", "module_slug") DO UPDATE
    SET "allowed_actions" = EXCLUDED."allowed_actions",
        "updated_at"      = now();
