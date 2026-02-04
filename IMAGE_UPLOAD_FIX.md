# Image Upload and Display Fix

## Problem
Images were not displaying after upload due to multiple issues:
1. Files were being saved to the wrong directory
2. CORS/helmet was blocking cross-origin resource loading
3. Frontend was using absolute URLs that didn't work with the browser preview proxy

## Root Causes
1. **Wrong directory**: Multer's `destination` callback couldn't access `req.body.category` because multer processes files before parsing body fields
2. **CORS blocking**: Helmet's `crossOriginResourcePolicy` was set to `same-origin`, blocking images loaded from a different port
3. **URL mismatch**: Frontend was constructing absolute URLs to `localhost:3001` which didn't work through the Vite dev server

## Solution

### 1. Modified Upload Middleware (`server/middleware/upload.js`)
- Changed storage to save files to a temporary directory first
- Added `moveToCategory()` helper function to move files from temp to the correct category folder after body fields are parsed

### 2. Updated Image Routes (`server/routes/images.js`)
- Added `moveToCategory()` import
- Modified both single and multiple upload endpoints to move files from temp to the correct category folder after upload

### 3. Fixed Helmet Configuration (`server/index.js`)
- Set `crossOriginResourcePolicy: { policy: 'cross-origin' }` to allow cross-origin image loading
- Disabled `crossOriginEmbedderPolicy` for compatibility

### 4. Added Vite Proxy (`vite.config.ts`)
- Added proxy configuration to forward `/uploads` and `/api` requests to the backend server
- This allows the frontend to use relative URLs that work in both development and production

### 5. Updated Frontend API Services
- `src/services/galleryApi.ts` - Changed to use relative URLs (`/api` instead of `http://localhost:3001/api`)
- `src/services/adminApi.ts` - Changed to use relative URLs
- `getImageUrl()` now returns relative URLs that work with the Vite proxy

## Files Modified
- `server/middleware/upload.js` - Updated storage configuration and added file movement helper
- `server/routes/images.js` - Updated upload handlers to move files to correct category folders
- `server/index.js` - Fixed helmet configuration to allow cross-origin resource loading
- `vite.config.ts` - Added proxy configuration for `/uploads` and `/api`
- `src/services/galleryApi.ts` - Updated to use relative URLs
- `src/services/adminApi.ts` - Updated to use relative URLs

## How It Works Now
1. Image upload goes to `/uploads/temp/` temporarily
2. After body parsing, file is moved to `/uploads/{category}/` (e.g., `/uploads/gallery/`)
3. Database stores relative URL like `/uploads/gallery/image.png`
4. Frontend requests image via relative URL
5. Vite proxy forwards request to backend on port 3001
6. Image is served with proper CORS headers

## Servers
- Backend: http://localhost:3001
- Frontend: http://localhost:5173
