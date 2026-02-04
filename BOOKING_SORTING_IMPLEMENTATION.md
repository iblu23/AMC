# Booking Sorting Implementation

## Overview
Added comprehensive sorting options to the bookings backend API to allow flexible organization of booking data.

## Backend Changes

### File: `/home/iblu/AMC/server/controllers/bookingsController.js`

#### Updated `getAllBookings` function with new query parameters:

**New Query Parameters:**
- `sort_by`: Sorting field (default: `created`)
  - `date` - Sort by booking date and time together
  - `specialist` - Sort by staff member name (nulls last)
  - `status` - Sort by booking status (pending → confirmed → completed → cancelled → no-show)
  - `payment_status` - Sort by payment status (unpaid → paid → refunded)
  - `created` - Sort by creation order (booking ID)

- `sort_order`: Sort direction (default: `desc`)
  - `asc` - Ascending order
  - `desc` - Descending order

**Sorting Logic:**

1. **Date Sorting** (`sort_by=date`):
   - Sorts by `booking_date` and `booking_time` together
   - Ensures proper chronological ordering including time of day

2. **Specialist Sorting** (`sort_by=specialist`):
   - Sorts by staff member name
   - Bookings without assigned specialist appear last
   - Secondary sort by booking date

3. **Status Sorting** (`sort_by=status`):
   - Custom priority order: pending → confirmed → completed → cancelled → no-show
   - Secondary sort by booking date
   - Useful for workflow management

4. **Payment Status Sorting** (`sort_by=payment_status`):
   - Order: unpaid → paid → refunded
   - Secondary sort by booking date
   - Helps track payment processing

5. **Created Sorting** (`sort_by=created`, default):
   - Sorts by booking ID (order of incoming bookings)
   - Default view showing newest bookings first (desc) or oldest first (asc)

## Frontend Changes

### File: `/home/iblu/AMC/src/services/adminApi.ts`

Updated `getBookings` method signature to accept new sorting parameters:

```typescript
async getBookings(params?: { 
  status?: string; 
  date_from?: string; 
  date_to?: string; 
  sort_by?: 'date' | 'specialist' | 'status' | 'payment_status' | 'created';
  sort_order?: 'asc' | 'desc';
  page?: number; 
  limit?: number;
})
```

## API Usage Examples

### 1. Get bookings sorted by date (newest first):
```bash
GET /api/bookings?sort_by=date&sort_order=desc
```

### 2. Get bookings sorted by specialist (A-Z):
```bash
GET /api/bookings?sort_by=specialist&sort_order=asc
```

### 3. Get pending bookings sorted by date:
```bash
GET /api/bookings?status=pending&sort_by=date&sort_order=asc
```

### 4. Get bookings by payment status:
```bash
GET /api/bookings?sort_by=payment_status&sort_order=asc
```

### 5. Default view (incoming order, newest first):
```bash
GET /api/bookings
# or explicitly:
GET /api/bookings?sort_by=created&sort_order=desc
```

## Response Format

The API response includes sorting information in the pagination object:

```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "totalPages": 5,
    "sort_by": "date",
    "sort_order": "desc"
  }
}
```

## Implementation Notes

- All sorting includes secondary sorts to ensure consistent ordering
- NULL values are handled appropriately (e.g., bookings without specialists)
- Status and payment status use custom ordering for logical workflow
- Backward compatible - existing API calls work without changes
- Default behavior maintains original functionality (newest bookings first by ID)

## Testing

To test the sorting functionality:

```bash
# Test date sorting
curl "http://localhost:3001/api/bookings?sort_by=date&sort_order=asc"

# Test specialist sorting
curl "http://localhost:3001/api/bookings?sort_by=specialist&sort_order=asc"

# Test status sorting
curl "http://localhost:3001/api/bookings?sort_by=status&sort_order=asc"

# Test payment status sorting
curl "http://localhost:3001/api/bookings?sort_by=payment_status&sort_order=asc"

# Test default (created) sorting
curl "http://localhost:3001/api/bookings?sort_by=created&sort_order=desc"
```

## Next Steps for Frontend Integration

To use these sorting options in the admin booking manager:

1. Add sorting dropdown/buttons in `BookingManager.tsx`
2. Update state to track current sort settings
3. Pass sort parameters to `adminApi.getBookings()`
4. Add visual indicators for current sort column/direction
5. Consider adding table column headers that are clickable for sorting

Example implementation:
```typescript
const [sortBy, setSortBy] = useState<'date' | 'specialist' | 'status' | 'payment_status' | 'created'>('created');
const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

const loadBookings = async () => {
  const response = await adminApi.getBookings({
    sort_by: sortBy,
    sort_order: sortOrder,
    page: currentPage,
    limit: 20
  });
  // ... handle response
};
```
