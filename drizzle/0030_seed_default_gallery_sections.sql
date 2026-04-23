-- Migration: Seed default gallery sections for homepage team carousel and other sections
-- These sections are required by the frontend components (Hero.tsx, GalleryAboutSection, etc.)

-- Insert default gallery sections if they don't exist
INSERT INTO gallery_sections (section_key, title, description, order_index, is_active, created_at, updated_at)
VALUES 
    ('home_team', 'Team Photos', 'Team photos displayed on the homepage hero carousel', 0, 1, NOW(), NOW()),
    ('home_featured', 'Featured Gallery', 'Featured photos for homepage gallery section', 1, 1, NOW(), NOW()),
    ('our_center', 'Our Center', 'Clinic facility and equipment photos', 2, 1, NOW(), NOW()),
    ('gallery_main', 'Main Gallery', 'General gallery photos', 3, 1, NOW(), NOW())
ON CONFLICT (section_key) DO NOTHING;
