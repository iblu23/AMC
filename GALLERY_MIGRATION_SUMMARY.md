# Gallery Migration Summary

## Changes Made

### 1. Removed Static Gallery Images

**Files Modified:**
- `src/components/FeaturedGallery.tsx` - Now uses dynamic API via `useGallery` hook
- `src/components/OurCenter/CenterGallery.tsx` - Now uses dynamic API via `useGallery` hook

**Static Images Removed:**
- Removed hardcoded array of 15 static image paths from `/Gallery/` folder
- Both components now fetch images dynamically from the backend API

### 2. Updated Components to Use Dynamic API

**FeaturedGallery.tsx:**
- Added `useGallery()` hook to fetch images from API
- Added loading state with spinner
- Returns null if no images available
- Maps API response to image URLs for carousel

**CenterGallery.tsx:**
- Added `useGallery()` hook to fetch images from API
- Added loading state with spinner
- Returns null if no images available
- Cycles through dynamic images instead of static array

### 3. Admin Panel Upload Functionality

**Location:** `/admin` → Galeria tab

**Features:**
- ✅ Drag & drop image upload
- ✅ File selection via button
- ✅ Multiple image upload support
- ✅ Category filtering and organization
- ✅ Image preview and deletion
- ✅ Real-time gallery updates

**API Endpoints Used:**
- `GET /api/images` - Fetch gallery images
- `GET /api/images/categories` - Fetch image categories
- `POST /api/images/upload` - Upload single image
- `POST /api/images/upload-multiple` - Upload multiple images
- `DELETE /api/images/:id` - Delete image

**Upload Process:**
1. Admin logs into `/admin/login`
2. Navigate to "Galeria" tab
3. Drag & drop images or click "Wybierz pliki"
4. Images are uploaded to backend with optional category
5. Gallery automatically refreshes to show new images
6. Images immediately appear on public gallery page

### 4. Gallery Component (Main Gallery Page)

**Location:** `src/components/Gallery.tsx`

Already using dynamic API:
- ✅ Fetches images via `useGallery` hook
- ✅ Category filtering
- ✅ Loading states
- ✅ Error handling
- ✅ Responsive grid layout

## API Configuration

**Base URL:** Configured via `VITE_API_URL` environment variable
- Default: `http://localhost:3001/api`
- Production: Set via environment variable

**Authentication:**
- Admin endpoints require Bearer token
- Token stored in localStorage as `admin_token`
- Automatically cleared on 401 responses

## Testing Checklist

### Frontend:
- [ ] Gallery page loads and displays images from API
- [ ] FeaturedGallery carousel shows dynamic images
- [ ] CenterGallery shows dynamic rotating images
- [ ] Loading states display correctly
- [ ] Empty states handled gracefully

### Admin Panel:
- [ ] Login to admin panel works
- [ ] Navigate to Galeria tab
- [ ] Upload single image via file picker
- [ ] Upload multiple images via drag & drop
- [ ] Images appear in gallery grid
- [ ] Delete image functionality works
- [ ] Category filtering works
- [ ] Uploaded images appear on public gallery immediately

### Backend Requirements:
- [ ] Backend API server running on configured port
- [ ] Database configured for image storage
- [ ] File upload directory writable
- [ ] CORS configured for frontend domain
- [ ] Image serving endpoint functional

## Files That Can Be Removed

**Static Image Data:**
- `src/data/galleryImages.ts` - No longer used (can be deleted)
- `public/Gallery/*.jpg` - Static images (can be removed after migration)

**Note:** Keep the static images temporarily until you verify all uploaded images are in the database.

## Environment Setup

Ensure `.env` file contains:
```
VITE_API_URL=http://localhost:3001/api
```

For production:
```
VITE_API_URL=https://your-api-domain.com/api
```

## Next Steps

1. **Start Backend Server** - Ensure API is running
2. **Test Upload** - Upload images via admin panel
3. **Verify Display** - Check images appear on gallery page
4. **Remove Static Files** - Delete `galleryImages.ts` and static images after verification
5. **Deploy** - Deploy both frontend and backend changes together
