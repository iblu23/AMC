# Seed Data Management Workflow

## Overview

This document explains how to keep seed data synchronized with production changes made through the admin dashboard.

## How Data Persistence Works

### ✅ Admin Dashboard Changes Are Automatically Saved

All changes made in the admin dashboard are **immediately persisted to the database**:

- **Staff Management** → `staff` table
- **Procedures** → `procedures`, `staff_procedures`, `procedure_steps` tables
- **News Articles** → `news` table
- **Gallery Photos** → `gallery_section_photos` table
- **Section Backgrounds** → `section_backgrounds` table
- **Certifications** → `staff_certifications`, `certification_photos` tables
- **Testimonials** → `testimonials` table
- **Translations** → `content_translations` table
- **Theme Presets** → `theme_presets` table (via `site_settings`)
- **Site Settings** → `site_settings` table

**No additional action is needed for data to persist in production.**

---

## The Seed Data Problem

### What is Seed Data?

Seed data is the **initial content** loaded when deploying to a **fresh database** (e.g., new Vercel preview deployment, local development setup, or database reset).

Location: `server/data/content-seed.json`

### When Does Seeding Happen?

Seeding runs automatically during database initialization (`server/config/database.js`) when:

1. Server starts (local or Vercel)
2. Database tables are empty (`COUNT(*) = 0`)
3. `content-seed.json` exists

### The Synchronization Gap

**Problem:** When you make changes in the admin dashboard (production), those changes are saved to the **production database** but **NOT automatically reflected** in `content-seed.json`.

**Result:** Fresh deployments will load **outdated seed data** instead of your latest changes.

---

## Solution: Export Seed Data After Admin Changes

### Step 1: Make Changes in Admin Dashboard

Use the admin dashboard normally:
- Add/edit staff members
- Create/update procedures
- Upload gallery photos
- Manage news articles
- Configure translations
- etc.

**All changes are automatically saved to the database.**

### Step 2: Export Current Database State to Seed File

After making significant changes, export the current database state:

#### Option A: Export from Local Database

```bash
npm run export:seed
```

This exports from your local database (configured in `.env`).

#### Option B: Export from Production Database

```bash
# Set DATABASE_URL to your production Neon database
export DATABASE_URL="postgresql://user:pass@host/db?sslmode=require"

# Run export
npm run export:seed:production
```

Or inline:

```bash
DATABASE_URL="postgresql://..." npm run export:seed:production
```

### Step 3: Review Exported Data

The script creates/updates:

- `server/data/content-seed.json` - Full seed data
- `server/data/seed-metadata.json` - Export metadata (timestamp, record counts)

**Review the changes:**

```bash
git diff server/data/content-seed.json
```

### Step 4: Commit and Deploy

```bash
git add server/data/content-seed.json server/data/seed-metadata.json
git commit -m "chore: update seed data from production"
git push
```

**Next deployment will use the updated seed data.**

---

## What Gets Exported?

The export script captures:

| Table | Filter | Notes |
|-------|--------|-------|
| `staff` | `is_active = 1` | Active staff only |
| `procedures` | `is_active = 1` | Active procedures only |
| `news` | `is_published = 1` | Published articles only |
| `staff_procedures` | All | Many-to-many relationships |
| `staff_calendar` | All | Staff availability schedules |
| `gallery_section_photos` | All | All gallery photos |
| `section_backgrounds` | All | Page intro backgrounds |
| `patients` | `is_active = 1` (anonymized) | Demo patients (first 5, anonymized) |
| `procedure_steps` | All | Procedure step-by-step instructions |
| `testimonials` | `is_visible = 1` | Visible testimonials only |
| `staff_certifications` | `is_active = 1` | Active certifications only |
| `content_translations` | All | All translations (PL/EN/DE) |

---

## Export Script Details

### Location
`scripts/export-seed-data.js`

### What It Does

1. Connects to database (local or production via `DATABASE_URL`)
2. Queries all relevant tables with appropriate filters
3. Anonymizes sensitive data (patient records)
4. Writes to `server/data/content-seed.json`
5. Creates metadata file with export timestamp and record counts

### Output Format

```json
{
  "staff": [...],
  "procedures": [...],
  "news": [...],
  "staff_procedures": [...],
  "staff_calendar": [...],
  "gallery_section_photos": [...],
  "section_backgrounds": [...],
  "patients": [...],
  "procedure_steps": [...],
  "testimonials": [...],
  "staff_certifications": [...],
  "content_translations": [...]
}
```

---

## Best Practices

### When to Export Seed Data

Export after:
- ✅ Adding/editing staff members
- ✅ Creating/updating procedures
- ✅ Publishing new news articles
- ✅ Uploading gallery photos
- ✅ Changing section backgrounds
- ✅ Adding translations
- ✅ Major content updates

**Don't export after:**
- ❌ Patient bookings (transactional data)
- ❌ Payment records (sensitive data)
- ❌ Admin user changes (security)
- ❌ Chatbot conversations (logs)

### Recommended Workflow

1. **Make changes in production admin dashboard**
2. **Test changes in production** (verify everything works)
3. **Export seed data** from production database
4. **Review git diff** to ensure only intended changes
5. **Commit and push** to update seed data for future deployments

### Automation Considerations

You could automate this with:
- **GitHub Actions** - Weekly cron job to export from production
- **Vercel Deploy Hook** - Export after successful deployment
- **Admin Dashboard Button** - "Export Current State to Seed Data"

---

## Troubleshooting

### Export Script Fails with Connection Error

**Problem:** Cannot connect to database

**Solution:**
```bash
# Verify DATABASE_URL is set correctly
echo $DATABASE_URL

# Test connection manually
psql $DATABASE_URL -c "SELECT COUNT(*) FROM staff;"
```

### Seed Data Not Loading in Fresh Deployment

**Problem:** Fresh deployment shows empty content

**Possible causes:**

1. **Tables not empty** - Seeding only runs when `COUNT(*) = 0`
   - Solution: Drop and recreate database, or manually delete records

2. **Missing media files** - Seeding skips rows with missing `/uploads/` or `/media/` files
   - Solution: Ensure all media is in R2 storage (run `npm run migrate:media:blob`)

3. **content-seed.json missing** - File not in deployment
   - Solution: Verify file exists in `server/data/` and is committed to git

### Exported Data Contains Outdated Information

**Problem:** Export doesn't reflect recent admin changes

**Solution:**
- Verify you're exporting from the correct database (production vs local)
- Check that admin changes were actually saved (check database directly)
- Ensure export script has correct table/column names

---

## Database Initialization Flow

```
Server Starts
    ↓
ensureDbReady() called
    ↓
initializeDatabase() runs
    ↓
Create tables if missing
    ↓
Check if tables are empty
    ↓
If empty → Load content-seed.json
    ↓
Insert seed data
    ↓
Database ready ✅
    ↓
API endpoints available
```

---

## File Locations

```
/home/iblu/AMC/
├── server/
│   ├── config/
│   │   └── database.js          # DB init + seeding logic
│   └── data/
│       ├── content-seed.json    # Seed data (auto-generated)
│       └── seed-metadata.json   # Export metadata
├── scripts/
│   └── export-seed-data.js      # Export script
└── package.json                 # npm scripts
```

---

## Quick Reference

```bash
# Export from local database
npm run export:seed

# Export from production database
DATABASE_URL="postgresql://..." npm run export:seed:production

# Review changes
git diff server/data/content-seed.json

# Commit and deploy
git add server/data/
git commit -m "chore: update seed data"
git push
```

---

## Summary

1. **Admin changes are automatically saved** to the database ✅
2. **Seed data is separate** and must be manually exported
3. **Run export script** after major content changes
4. **Commit updated seed file** to git
5. **Fresh deployments** will use the new seed data

This ensures consistency between production content and fresh deployments.
