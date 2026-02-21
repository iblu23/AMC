# Staff Certifications System - Implementation Summary

## Overview
Implemented a complete staff certification management system with multilingual support, photo uploads, and public-facing display. The system removes hardcoded certification data from staff descriptions and provides a dedicated database-backed solution.

## Database Schema

### New Tables Created

#### 1. `staff_certifications`
```sql
CREATE TABLE staff_certifications (
  id SERIAL PRIMARY KEY,
  staff_id INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  institution TEXT,
  year INTEGER,
  order_index INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Purpose**: Stores certification records for each staff member
**Key Features**:
- Links to staff via `staff_id` (CASCADE delete)
- Supports ordering via `order_index`
- Can be activated/deactivated via `is_active`
- Multilingual support via `content_translations` table

#### 2. `certification_photos`
```sql
CREATE TABLE certification_photos (
  id SERIAL PRIMARY KEY,
  certification_id INTEGER NOT NULL REFERENCES staff_certifications(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  original_name TEXT NOT NULL,
  url TEXT NOT NULL,
  alt_text TEXT,
  order_index INTEGER DEFAULT 0,
  size INTEGER,
  mime_type TEXT,
  width INTEGER,
  height INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Purpose**: Stores certificate document photos (scans, images)
**Key Features**:
- **Isolated storage** - NOT shared with gallery or profiles_media
- Supports multiple photos per certification
- Ordered display via `order_index`
- Stores metadata (size, dimensions, mime type)

### Indexes Created
```sql
CREATE INDEX idx_staff_certifications_staff ON staff_certifications(staff_id);
CREATE INDEX idx_staff_certifications_order ON staff_certifications(staff_id, order_index);
CREATE INDEX idx_certification_photos_cert ON certification_photos(certification_id);
CREATE INDEX idx_certification_photos_order ON certification_photos(certification_id, order_index);
```

## Backend Implementation

### API Endpoints

**Base Route**: `/api/staff/:staffId/certifications`

#### Public Endpoints
- `GET /api/staff/:staffId/certifications` - Get all certifications for a staff member
  - Query params: `active_only` (default: true), `lang` (pl/en/de)
  - Returns certifications with photos array
  
- `GET /api/staff/:staffId/certifications/:id` - Get single certification
  - Query params: `lang` (pl/en/de)

#### Admin Endpoints (require authentication)
- `POST /api/staff/:staffId/certifications` - Create certification
  - Body: `{ name, institution?, year?, order_index? }`
  
- `PUT /api/staff/:staffId/certifications/:id` - Update certification
  - Body: `{ name?, institution?, year?, order_index?, is_active? }`
  
- `DELETE /api/staff/:staffId/certifications/:id` - Delete certification
  - Also deletes all associated photos
  
- `PATCH /api/staff/:staffId/certifications/reorder` - Reorder certifications
  - Body: `{ order: [id1, id2, id3, ...] }`

#### Photo Management Endpoints (admin only)
- `POST /api/staff/:staffId/certifications/:id/photos` - Upload photo
  - Multipart form data with `photo` file
  - Body: `alt_text` (optional)
  
- `DELETE /api/staff/:staffId/certifications/:id/photos/:photoId` - Delete photo
  
- `PATCH /api/staff/:staffId/certifications/:id/photos/reorder` - Reorder photos
  - Body: `{ order: [photoId1, photoId2, ...] }`

### File Structure

**Controllers**:
- `/home/iblu/AMC/server/controllers/staffCertificationsController.js`
  - All CRUD operations
  - Photo upload/delete with file cleanup
  - Multilingual support via `applyTranslationsToRows/Row`

**Routes**:
- `/home/iblu/AMC/server/routes/staffCertifications.js`
  - Mounted under staff routes with `mergeParams: true`
  - Full REST API with proper auth middleware

**Integration**:
- `/home/iblu/AMC/server/routes/staff.js` - Mounts certification routes
- `/home/iblu/AMC/server/middleware/upload.js` - Added `certifications` directory

## Frontend Implementation

### Admin Components

#### 1. StaffCertificationsManager
**Location**: `/home/iblu/AMC/src/components/admin/StaffCertificationsManager.tsx`

**Features**:
- Create/edit/delete certifications
- Inline editing with save/cancel
- Upload multiple photos per certification
- Delete individual photos
- Multilingual translation tabs (PL/EN/DE)
- Drag-and-drop photo upload
- Photo grid display with hover delete

**Integration**: Embedded in StaffManager edit form (only shows when editing existing staff)

#### 2. StaffManager Updates
**Location**: `/home/iblu/AMC/src/pages/admin/StaffManager.tsx`

**Changes**:
- Imported `StaffCertificationsManager`
- Added certification section in edit modal
- Appears after TranslationTabs, before consultation status
- Only renders when `editingStaff?.id` exists

### Public-Facing Components

#### 1. CertificationsModal
**Location**: `/home/iblu/AMC/src/components/CertificationsModal.tsx`

**Features**:
- Full-screen modal overlay
- Lists all active certifications for a staff member
- Photo grid with click-to-view
- Full-screen photo viewer with navigation
- Keyboard navigation (Arrow keys, Escape)
- Responsive design (mobile-friendly)
- Loading states and error handling

**UI Elements**:
- Certification cards with name, institution, year
- Photo grid (2-4 columns responsive)
- Lightbox viewer with prev/next buttons
- Photo counter (e.g., "2 / 5")

#### 2. StaffModal Updates
**Location**: `/home/iblu/AMC/src/components/StaffModal.tsx`

**Changes**:
- Added "View Certifications" button with Award icon
- Button only shows if staff member has an ID
- Opens CertificationsModal on click
- Positioned before "Close" button

#### 3. Staff Page Updates
**Location**: `/home/iblu/AMC/src/pages/Staff.tsx`

**Changes**:
- Updated `StaffMember` interface to include `id?: number`
- Staff mapping now includes `id: member.id`
- Enables certification functionality for all staff

## Multilingual Support

### Translation System
Certifications support multilingual content via the existing `content_translations` table:

**Entity Type**: `staff_certification`
**Translatable Fields**:
- `name` - Certification name
- `institution` - Issuing institution

**Languages Supported**: PL (Polish), EN (English), DE (German)

**Admin Interface**:
- TranslationTabs component integrated in StaffCertificationsManager
- Auto-translate button using Gemini AI
- Manual translation editing
- Source language: Polish (default)

## Photo Storage Architecture

### Isolated Storage
Certification photos are stored **separately** from:
- Gallery photos (`gallery_section_photos`)
- Staff profile photos (`profiles_media`)
- Procedure images (`images`)

### Storage Paths
- **Local**: `/public/uploads/certifications/`
- **R2/Cloud**: `certifications/` prefix

### Upload Flow
1. Admin uploads photo via StaffCertificationsManager
2. File processed by `upload.js` middleware
3. Stored via `persistFile(file, 'certifications')`
4. Database record created in `certification_photos`
5. URL returned (local path or R2 public URL)

### Cleanup
- When certification deleted: all photos deleted (CASCADE + file cleanup)
- When photo deleted: file removed from storage + DB record deleted

## API Integration

### Data Flow

**Public View**:
```
User clicks "View Certifications" 
→ CertificationsModal opens
→ Fetches GET /api/staff/:staffId/certifications?active_only=true&lang=en
→ Displays certifications with photos
→ User clicks photo → Full-screen viewer
```

**Admin Management**:
```
Admin edits staff member
→ StaffCertificationsManager loads
→ Fetches GET /api/staff/:staffId/certifications?active_only=false
→ Admin creates/edits/deletes certifications
→ Admin uploads photos
→ Changes saved via PUT/POST/DELETE endpoints
```

### Response Format

**Certification with Photos**:
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "staff_id": 5,
      "name": "Board Certification in Plastic Surgery",
      "institution": "European Board of Plastic Surgery",
      "year": 2015,
      "order_index": 0,
      "is_active": 1,
      "photos": [
        {
          "id": 1,
          "url": "https://pub-xxx.r2.dev/certifications/cert-abc123.jpg",
          "alt_text": "Board Certification certificate",
          "filename": "cert-abc123.jpg",
          "order_index": 0,
          "size": 245678,
          "mime_type": "image/jpeg",
          "width": 1200,
          "height": 1600
        }
      ]
    }
  ]
}
```

## Key Features

### ✅ Hardcoded Data Removal
- Removed hardcoded certifications from `src/data/staffData.ts`
- Staff descriptions (`bio` field) should no longer contain certification lists
- All certification data now managed via database

### ✅ Multilingual Support
- Certification names translatable to PL/EN/DE
- Institution names translatable
- Auto-translate functionality via Gemini AI
- Fallback to source language if translation missing

### ✅ Photo Management
- Multiple photos per certification
- Drag-and-drop upload
- Photo reordering
- Individual photo deletion
- Metadata storage (size, dimensions, mime type)

### ✅ Public Display
- "View Certifications" button on staff profiles
- Modal with certification list
- Photo gallery with lightbox viewer
- Keyboard navigation support
- Mobile-responsive design

### ✅ Admin Interface
- Integrated into existing StaffManager
- Create/edit/delete certifications
- Upload/manage photos
- Translation management
- Reordering support

## Database Migrations

The new tables are created automatically via the idempotent DDL in `server/config/database.js`:
- Tables created with `CREATE TABLE IF NOT EXISTS`
- Indexes created with `CREATE INDEX IF NOT EXISTS`
- No manual migration required

## Security

### Authentication
- All admin endpoints require JWT authentication
- Uses existing `requireAuth` and `requireAdmin` middleware
- Public endpoints are read-only

### File Upload
- File type validation (images only)
- Size limits enforced by multer
- Unique filenames generated (prevents overwrites)
- Stored in isolated directory

### Data Validation
- Required fields validated on backend
- Foreign key constraints ensure data integrity
- CASCADE delete prevents orphaned records

## Testing Checklist

### Backend
- [ ] Database tables created successfully
- [ ] Indexes created
- [ ] GET endpoints return correct data
- [ ] POST creates certifications
- [ ] PUT updates certifications
- [ ] DELETE removes certifications and photos
- [ ] Photo upload works (local and R2)
- [ ] Photo deletion removes files
- [ ] Multilingual translations work

### Frontend - Admin
- [ ] StaffCertificationsManager loads in edit modal
- [ ] Can create new certification
- [ ] Can edit certification inline
- [ ] Can delete certification
- [ ] Can upload photos
- [ ] Can delete photos
- [ ] Translation tabs work
- [ ] Auto-translate works

### Frontend - Public
- [ ] "View Certifications" button appears
- [ ] CertificationsModal opens
- [ ] Certifications display correctly
- [ ] Photos display in grid
- [ ] Photo viewer opens on click
- [ ] Keyboard navigation works
- [ ] Modal closes properly
- [ ] Works on mobile devices

## Files Modified/Created

### Backend
**Created**:
- `server/controllers/staffCertificationsController.js`
- `server/routes/staffCertifications.js`

**Modified**:
- `server/config/database.js` (added tables, indexes)
- `server/routes/staff.js` (mounted certification routes)
- `server/middleware/upload.js` (added certifications directory)

### Frontend
**Created**:
- `src/components/admin/StaffCertificationsManager.tsx`
- `src/components/CertificationsModal.tsx`
- `STAFF_CERTIFICATIONS_IMPLEMENTATION.md` (this file)

**Modified**:
- `src/pages/admin/StaffManager.tsx` (integrated certifications manager)
- `src/components/StaffModal.tsx` (added certifications button and modal)
- `src/pages/Staff.tsx` (added id to staff mapping)

## Next Steps

1. **Remove Hardcoded Data**: Clean up any remaining hardcoded certification text from staff `bio` fields in the database
2. **Add Translation Keys**: Add `staff.viewCertifications` to i18n translation files (pl.json, en.json, de.json)
3. **Test Build**: Run `npm run build` to verify no TypeScript errors
4. **Test Deployment**: Deploy to staging and verify R2 storage works
5. **Migrate Existing Data**: If staff have certifications in their bio text, manually create certification records via admin panel

## Notes

- Photo storage is **completely isolated** from gallery and other media systems
- Certifications are **optional** - staff without certifications won't show the button
- The system supports **unlimited photos** per certification (no hard limit)
- Photos are displayed in **order_index** order (can be reordered via admin)
- All API responses include **multilingual support** via `?lang=` query parameter
- The modal uses **React portals** for proper z-index layering
- Keyboard shortcuts: **Arrow keys** (navigate photos), **Escape** (close modal)
