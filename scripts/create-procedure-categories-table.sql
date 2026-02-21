-- Create procedure_categories table if it doesn't exist
CREATE TABLE IF NOT EXISTS procedure_categories (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  icon_url TEXT,
  background_image_url TEXT,
  order_index INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index on slug for faster lookups
CREATE INDEX IF NOT EXISTS idx_procedure_categories_slug ON procedure_categories(slug);
CREATE INDEX IF NOT EXISTS idx_procedure_categories_active ON procedure_categories(is_active);
