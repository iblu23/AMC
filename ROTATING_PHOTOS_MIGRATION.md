# Rotating Photos Migration - From Hardcoded to Database

## Summary
Migrated Artur Śliwiński's hardcoded rotating portrait photos to the database-backed `profiles_media` system. The photos are now managed via the admin panel instead of being hardcoded in the component.

## What Changed

### Before
- **Hardcoded array** in `StaffModal.tsx`:
  ```typescript
  const arturImages = [
    '/portrait rotation images/artur sliwinski2.jpg',
    '/portrait rotation images/artursliwinski3.jpg',
    '/portrait rotation images/artursliwinski4.jpg',
    '/portrait rotation images/artursliwinski5.jpg',
    '/portrait rotation images/artursliwinski7.jpg',
    '/portrait rotation images/artursliwinski36.jpg',
  ];
  ```
- Photos stored in `/public/portrait rotation images/` directory
- Only worked for Artur Śliwiński (hardcoded check: `isArturSliwinski`)

### After
- **Dynamic loading** from `profiles_media` table (`desc` type photos)
- Photos uploaded via admin panel (StaffManager → Edit Staff → "Description Photos" section)
- Works for **any staff member** who has multiple desc photos uploaded
- Photos ordered by `order_index` in database

## Technical Implementation

### StaffModal.tsx Changes

**Added State**:
```typescript
const [rotatingImages, setRotatingImages] = useState<string[]>([]);
```

**Added Effect to Load Photos**:
```typescript
useEffect(() => {
    const loadRotatingImages = async () => {
        if (!selectedItem?.id) return;
        
        try {
            const response = await fetch(`/api/profiles-media/staff/${selectedItem.id}`);
            const data = await response.json();
            
            if (data.success && data.data?.descPhotos) {
                const imageUrls = data.data.descPhotos
                    .sort((a: any, b: any) => a.order_index - b.order_index)
                    .map((photo: any) => photo.url);
                setRotatingImages(imageUrls);
            }
        } catch (error) {
            console.error('Failed to load rotating images:', error);
        }
    };

    loadRotatingImages();
}, [selectedItem?.id]);
```

**Updated Rendering Logic**:
```typescript
// Before: checked isArturSliwinski flag
{selectedItem.isArturSliwinski ? (
    <RotatingImages images={arturImages} ... />
) : ...}

// After: checks if rotatingImages array has photos
{rotatingImages.length > 0 ? (
    <RotatingImages images={rotatingImages} ... />
) : ...}
```

## How to Upload Rotating Photos

### Via Admin Panel

1. **Login to Admin Dashboard**
   - Navigate to `/admin`
   - Login with admin credentials

2. **Edit Staff Member**
   - Go to "Zarządzanie zespołem" (Staff Management)
   - Click edit button on the staff member (e.g., Artur Śliwiński)

3. **Upload Description Photos**
   - Scroll to "Isolated Media (profile + description photos)" section
   - Under "Description Photos (max 10)", click "Upload Photos" or drag-and-drop
   - Upload multiple photos (these will rotate in the modal)
   - Photos will auto-order by upload sequence

4. **Reorder Photos** (optional)
   - Drag photos to reorder them
   - The order determines rotation sequence
   - First photo = first in rotation

5. **Save**
   - Click "Zapisz" (Save) at the bottom of the form

### API Endpoint Used
```
GET /api/profiles-media/staff/:staffId
```

Returns:
```json
{
  "success": true,
  "data": {
    "profile": { ... },
    "descPhotos": [
      {
        "id": 1,
        "url": "https://...",
        "order_index": 0
      },
      ...
    ]
  }
}
```

## Database Schema

Uses existing `profiles_media` table:
```sql
CREATE TABLE profiles_media (
  id SERIAL PRIMARY KEY,
  entity_type TEXT NOT NULL,        -- 'staff'
  entity_id INTEGER NOT NULL,       -- staff.id
  media_type TEXT NOT NULL,         -- 'desc' for rotating photos
  url TEXT NOT NULL,
  alt_text TEXT,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Behavior

### Single Photo
- If staff has 0 desc photos → shows single profile image (no rotation)
- If staff has 1 desc photo → shows that photo (no rotation)

### Multiple Photos (Rotating)
- If staff has 2+ desc photos → shows RotatingImages component
- Photos rotate every 3 seconds (interval: 3000ms)
- Photos display in `order_index` order
- Smooth fade transitions between photos

## Migration Steps for Existing Photos

If you want to migrate the existing hardcoded photos for Artur Śliwiński:

### Option 1: Upload Manually (Recommended)
1. Locate the original photos in `/public/portrait rotation images/`
2. Upload them via admin panel as described above
3. Delete the old directory after confirming they work

### Option 2: Keep Hardcoded Photos as Fallback
The old photos are still accessible at their original paths. You can:
1. Upload new photos via admin panel
2. Leave old directory in place as backup
3. The new database photos will take precedence

## Files Modified

**Modified**:
- `src/components/StaffModal.tsx`
  - Removed hardcoded `arturImages` array
  - Added dynamic loading from API
  - Updated rendering logic to use `rotatingImages.length > 0`

**No Database Changes Required**:
- Uses existing `profiles_media` table
- Uses existing API endpoints
- Uses existing admin UI (ProfilesMediaUploader)

## Benefits

✅ **No hardcoded data** - All photos managed via database  
✅ **Works for any staff** - Not limited to one person  
✅ **Admin-friendly** - Upload/reorder via UI, no code changes  
✅ **Flexible** - Can add/remove photos without deployment  
✅ **Ordered** - Photos rotate in specified sequence  
✅ **Scalable** - Each staff member can have their own rotating photos  

## Testing

1. **Test with no photos**:
   - Edit staff member, don't upload desc photos
   - View their profile → should show single profile image

2. **Test with single photo**:
   - Upload 1 desc photo
   - View profile → should show that photo (no rotation)

3. **Test with multiple photos**:
   - Upload 3+ desc photos
   - View profile → should rotate through photos every 3 seconds

4. **Test reordering**:
   - Upload photos in order: A, B, C
   - Reorder to: C, A, B
   - View profile → should rotate in new order

## Rollback (if needed)

If you need to revert to hardcoded photos:

```typescript
// In StaffModal.tsx, replace the useEffect with:
const arturImages = [
    '/portrait rotation images/artur sliwinski2.jpg',
    '/portrait rotation images/artursliwinski3.jpg',
    '/portrait rotation images/artursliwinski4.jpg',
    '/portrait rotation images/artursliwinski5.jpg',
    '/portrait rotation images/artursliwinski7.jpg',
    '/portrait rotation images/artursliwinski36.jpg',
];

// And change rendering condition back to:
{selectedItem.isArturSliwinski ? (
    <RotatingImages images={arturImages} ... />
) : ...}
```

## Notes

- The `isArturSliwinski` flag is still present in the data model but no longer used for photo rotation
- Any staff member can now have rotating photos by uploading multiple desc photos
- The rotation interval is fixed at 3000ms (3 seconds) - can be made configurable if needed
- Maximum 10 photos per staff member (enforced by ProfilesMediaUploader)
