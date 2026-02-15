# Quick Start Guide - AMC Backend-Frontend Integration

## Starting the Application

### 1. Start the Backend Server
```bash
cd /home/iblu/AMC
npm run dev:server
```
This starts the backend API server on **http://localhost:3001**

### 2. Start the Frontend Development Server
```bash
cd /home/iblu/AMC
npm run dev
```
This starts the frontend on **http://localhost:5174** (or 5173 if available)

### 3. Start Both Simultaneously
```bash
npm run dev:all
```
This runs both backend and frontend concurrently.

## Accessing the Application

- **Frontend:** http://localhost:5174
- **Backend API:** http://localhost:3001/api
- **Health Check:** http://localhost:3001/health

## Key URLs

### Frontend Pages
- Home: http://localhost:5174/
- Procedures: http://localhost:5174/procedures
- Gallery: http://localhost:5174/gallery
- Price List: http://localhost:5174/price-list
- Staff: http://localhost:5174/staff
- News: http://localhost:5174/news
- Contact: http://localhost:5174/contact

### Admin Dashboard
- Login: http://localhost:5174/admin/login
- Dashboard: http://localhost:5174/admin/dashboard

## Testing APIs Directly

### Test Procedures
```bash
curl http://localhost:3001/api/procedures | jq '.data | length'
```

### Test Gallery Sections
```bash
curl http://localhost:3001/api/gallery-sections | jq '.data'
```

### Test Price List
```bash
curl http://localhost:3001/api/procedures/price-list | jq '.data[0]'
```

### Run Full API Test Suite
```bash
./scripts/test-api-integration.sh
```

## Current Data Statistics

- **Procedures:** 44 active procedures
- **Gallery Sections:** 4 sections (home_team, team, academy, interiors)
- **Gallery Photos:** 17 photos total
- **Staff Members:** 6 active staff
- **News Articles:** 6 articles
- **Specialties:** 6 medical specialties
- **Price Categories:** 7 categories

## Database Access

### PostgreSQL Connection
```bash
psql -h localhost -U amc_user -d amc
Password: localpass
```

### Quick Database Queries
```sql
-- Count procedures
SELECT COUNT(*) FROM procedures;

-- View gallery sections
SELECT section_key, title, is_active FROM gallery_sections;

-- Check staff
SELECT id, name, title FROM staff WHERE is_active = 1;
```

## Environment Variables

### Backend (.env)
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=amc
DB_USER=amc_user
DB_PASSWORD=localpass
PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173,http://localhost:5174
STORAGE_DRIVER=local
JWT_SECRET=your-super-secret-jwt-key-change-in-production
```

### Frontend (.env)
```env
VITE_API_URL=/api
```

## Common Tasks

### Add New Procedure
Use the admin dashboard at http://localhost:5174/admin/procedures-manager or:
```bash
curl -X POST http://localhost:3001/api/procedures \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "name": "New Procedure",
    "category": "Chirurgia plastyczna",
    "price": 10000,
    "duration_minutes": 120
  }'
```

### Upload Gallery Photo
1. Navigate to Admin Dashboard → Gallery Manager
2. Select a section (e.g., "team")
3. Click "Upload Photos"
4. Select images and submit

### Update Price
Prices are automatically tracked in `price_history` table when updated:
```bash
curl -X PUT http://localhost:3001/api/procedures/{id} \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"price": 12000}'
```

## Troubleshooting

### Port Already in Use
```bash
# Kill process on port 3001
lsof -ti:3001 | xargs kill -9

# Kill process on port 5173/5174
lsof -ti:5173 | xargs kill -9
```

### Database Connection Issues
```bash
# Check if PostgreSQL is running
sudo systemctl status postgresql

# Restart PostgreSQL
sudo systemctl restart postgresql

# Check connection
psql -h localhost -U amc_user -d amc -c "SELECT version();"
```

### Frontend Not Loading Data
1. Check backend is running: `curl http://localhost:3001/health`
2. Check proxy configuration in `vite.config.ts`
3. Check browser console for errors
4. Verify API_URL in browser: Open DevTools → Network tab

### Clear Cache and Restart
```bash
# Clean all build artifacts
npm run clean

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Restart servers
npm run dev:all
```

## File Structure Reference

### Backend
```
server/
├── config/
│   └── database.js          # Database configuration and initialization
├── controllers/
│   ├── proceduresController.js
│   ├── gallerySectionsController.js
│   ├── staffController.js
│   └── ...
├── routes/
│   ├── procedures.js
│   ├── gallerySections.js
│   └── ...
├── middleware/
│   ├── auth.js              # JWT authentication
│   └── upload.js            # File upload handling
└── index.js                 # Main server file
```

### Frontend
```
src/
├── components/
│   ├── DetailedProcedures.tsx   # Uses procedures API
│   ├── Gallery.tsx              # Uses gallery API
│   └── Pricing.tsx              # Uses price list API
├── hooks/
│   ├── useGallerySections.ts
│   ├── useApi.ts
│   └── ...
├── services/
│   ├── api.ts                   # Public API client
│   └── adminApi.ts              # Admin API client
└── pages/
    ├── Procedures.tsx
    ├── Gallery.tsx
    └── ...
```

## Development Workflow

1. **Make Changes to Backend:**
   - Edit files in `server/`
   - Server auto-restarts (nodemon)
   - Test with `curl` or browser

2. **Make Changes to Frontend:**
   - Edit files in `src/`
   - Hot reload in browser (Vite HMR)
   - Changes appear instantly

3. **Database Changes:**
   - Update `server/config/database.js` initialization
   - Or run SQL directly: `psql -U amc_user -d amc`

## Support

For issues or questions:
1. Check [INTEGRATION_STATUS_REPORT.md](./INTEGRATION_STATUS_REPORT.md)
2. Review API documentation in [docs/](./docs/)
3. Test APIs with `./scripts/test-api-integration.sh`
