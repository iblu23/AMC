-- ============================================================================
-- PROCEDURE EDITOR DATABASE SCHEMA
-- Art Medical Center - Procedure Builder with Steps & Cennik Integration
-- ============================================================================

-- ============================================================================
-- 1. PROCEDURES TABLE (Updated with service_id for Cennik connection)
-- ============================================================================
-- The procedures table stores all medical procedures with their details.
-- The service_id field links to the services (Cennik) table for financial reporting.

CREATE TABLE IF NOT EXISTS procedures (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  category TEXT,
  subcategory TEXT,
  description TEXT,
  requirements TEXT,                    -- Pre-procedure requirements (e.g., "Na czczo")
  price REAL NOT NULL DEFAULT 0,
  duration_minutes INTEGER DEFAULT 60,
  image_url TEXT,                       -- Main procedure image
  staff_ids TEXT,                       -- JSON array of assigned staff IDs
  service_id INTEGER,                   -- FK to services table (Cennik connection)
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL
);

-- Indexes for procedures
CREATE INDEX IF NOT EXISTS idx_procedures_slug ON procedures(slug);
CREATE INDEX IF NOT EXISTS idx_procedures_category ON procedures(category);
CREATE INDEX IF NOT EXISTS idx_procedures_service ON procedures(service_id);
CREATE INDEX IF NOT EXISTS idx_procedures_active ON procedures(is_active);


-- ============================================================================
-- 2. PROCEDURE_STEPS TABLE (New - for detailed procedure steps)
-- ============================================================================
-- Each procedure can have multiple steps, each with its own instructions and image.
-- Images uploaded to steps are automatically tagged and visible in the Galeria module.

CREATE TABLE IF NOT EXISTS procedure_steps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  procedure_id INTEGER NOT NULL,        -- FK to procedures table
  order_index INTEGER NOT NULL DEFAULT 0, -- Step order (0-indexed)
  title TEXT,                           -- Optional step title
  instructions TEXT,                    -- Detailed instructions for this step
  image_id INTEGER,                     -- FK to images table (Galeria connection)
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (procedure_id) REFERENCES procedures(id) ON DELETE CASCADE,
  FOREIGN KEY (image_id) REFERENCES images(id) ON DELETE SET NULL
);

-- Indexes for procedure_steps
CREATE INDEX IF NOT EXISTS idx_procedure_steps_procedure ON procedure_steps(procedure_id);
CREATE INDEX IF NOT EXISTS idx_procedure_steps_order ON procedure_steps(procedure_id, order_index);
CREATE INDEX IF NOT EXISTS idx_procedure_steps_image ON procedure_steps(image_id);


-- ============================================================================
-- 3. IMAGES TABLE (Existing - for Galeria integration)
-- ============================================================================
-- Images uploaded within procedure steps are stored here with procedure-specific
-- category tags (e.g., "procedure-{id}") for easy filtering in Galeria.

CREATE TABLE IF NOT EXISTS images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filename TEXT NOT NULL,
  original_name TEXT NOT NULL,
  url TEXT NOT NULL,
  alt_text TEXT,
  category TEXT,                        -- e.g., "procedure-123" for procedure images
  size INTEGER,
  mime_type TEXT,
  width INTEGER,
  height INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_images_category ON images(category);


-- ============================================================================
-- 4. SERVICES TABLE (Cennik - for price list connection)
-- ============================================================================
-- The services table represents the price list (Cennik).
-- Procedures can be linked to services via the service_id field.

CREATE TABLE IF NOT EXISTS services (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  duration_minutes INTEGER DEFAULT 60,
  price REAL NOT NULL,
  category TEXT,
  image_url TEXT,
  is_active INTEGER DEFAULT 1,
  requires_consultation INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_services_slug ON services(slug);
CREATE INDEX IF NOT EXISTS idx_services_category ON services(category);


-- ============================================================================
-- 5. STAFF_PROCEDURES TABLE (Many-to-Many relationship)
-- ============================================================================
-- Links staff members to procedures they can perform.

CREATE TABLE IF NOT EXISTS staff_procedures (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  staff_id INTEGER NOT NULL,
  procedure_id INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
  FOREIGN KEY (procedure_id) REFERENCES procedures(id) ON DELETE CASCADE,
  UNIQUE(staff_id, procedure_id)
);


-- ============================================================================
-- 6. PRICE_HISTORY TABLE (Price tracking for procedures)
-- ============================================================================
-- Tracks price changes for procedures over time.

CREATE TABLE IF NOT EXISTS price_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  procedure_id INTEGER NOT NULL,
  old_price REAL NOT NULL,
  new_price REAL NOT NULL,
  changed_by INTEGER,                   -- FK to admin_users
  changed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (procedure_id) REFERENCES procedures(id) ON DELETE CASCADE,
  FOREIGN KEY (changed_by) REFERENCES admin_users(id)
);

CREATE INDEX IF NOT EXISTS idx_price_history_procedure ON price_history(procedure_id);


-- ============================================================================
-- RELATIONSHIP DIAGRAM
-- ============================================================================
/*
                    ┌─────────────────┐
                    │   admin_users   │
                    └────────┬────────┘
                             │ changed_by
                             ▼
┌──────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   services   │◄───│   procedures    │───►│  price_history  │
│   (Cennik)   │    └────────┬────────┘    └─────────────────┘
└──────────────┘             │
     service_id              │ procedure_id
                             │
              ┌──────────────┼──────────────┐
              │              │              │
              ▼              ▼              ▼
    ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐
    │ procedure_steps │  │ staff_procedures│  │     staff       │
    └────────┬────────┘  └─────────────────┘  └─────────────────┘
             │ image_id
             ▼
    ┌─────────────────┐
    │     images      │
    │   (Galeria)     │
    └─────────────────┘
*/


-- ============================================================================
-- SAMPLE QUERIES
-- ============================================================================

-- Get procedure with all steps and linked service
SELECT 
  p.*,
  s.name as service_name,
  s.price as service_price,
  GROUP_CONCAT(ps.id || ':' || COALESCE(ps.title, '') || ':' || ps.order_index) as steps_info
FROM procedures p
LEFT JOIN services s ON p.service_id = s.id
LEFT JOIN procedure_steps ps ON p.id = ps.procedure_id
WHERE p.id = ?
GROUP BY p.id;

-- Get all images for a specific procedure (for Galeria filtering)
SELECT i.*
FROM images i
WHERE i.category = 'procedure-' || ?
ORDER BY i.created_at DESC;

-- Get procedure steps with image details
SELECT 
  ps.*,
  i.url as image_url,
  i.filename as image_filename,
  i.alt_text as image_alt
FROM procedure_steps ps
LEFT JOIN images i ON ps.image_id = i.id
WHERE ps.procedure_id = ?
ORDER BY ps.order_index ASC;

-- Count active procedures (for dashboard stats)
SELECT COUNT(*) as active_procedures
FROM procedures
WHERE is_active = 1;

-- Get procedures linked to a specific service (Cennik)
SELECT p.*
FROM procedures p
WHERE p.service_id = ?
ORDER BY p.name;
