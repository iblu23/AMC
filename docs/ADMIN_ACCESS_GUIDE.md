# Admin Dashboard Access Guide

## Quick Start

### Login Credentials
- **URL**: http://localhost:5174/admin/login
- **Email**: `admin@amc.com`
- **Password**: `admin123`

## Common Issues & Solutions

### "Invalid credentials" Error

If you're getting "Invalid credentials", try these solutions:

#### 1. Reset Password (Recommended)
```bash
npm run admin:create admin@amc.com admin123 "Admin User"
```

This will reset the password to the default (`admin123`).

#### 2. Create New Admin User
```bash
npm run admin:create newemail@amc.com mypassword "Your Name"
```

#### 3. List All Admin Users
```bash
npm run admin:list
```

This shows all admin users, their status, and last login.

### Server Not Running

If the login page doesn't load:

```bash
# Start both servers
npm run dev:all

# Or start them separately:
# Terminal 1:
npm run dev:server

# Terminal 2:
npm run dev
```

## Utility Scripts

### View Admin Help
```bash
npm run admin:help
```

Shows quick reference with all admin commands and URLs.

### Test Admin System
```bash
npm run admin:test
```

Runs comprehensive tests on:
- Backend server status
- Frontend server status
- Database connectivity
- Authentication flow
- API endpoints

## Manual Database Access

### Check Admin Users
```bash
PGPASSWORD=localpass psql -h localhost -U amc_user -d amc -c "SELECT id, email, name, role, is_active FROM admin_users;"
```

### Create Admin User Manually
```bash
# Use the create-admin script (recommended)
node scripts/create-admin.js <email> <password> "<name>"
```

## Admin Dashboard Features

Once logged in, you have access to:

- **Dashboard**: Overview stats and analytics
- **Rezerwacje**: Booking management
- **Pacjenci**: Patient records
- **Personel**: Staff management
- **Aktualności**: News articles
- **Zdjęcia**: Image gallery
- **Usługi**: Services catalog
- **Cennik**: Price management
- **Zabiegi**: Procedures
- **Czcionki**: Font customization
- **Galeria**: Gallery sections
- **Ustawienia**: Account settings

## Security Notes

### Default Credentials
⚠️ **Important**: Change the default password before deploying to production!

```bash
# After first login, go to Settings > Change Password
# Or use the script:
npm run admin:create admin@amc.com YOUR_SECURE_PASSWORD "Admin User"
```

### JWT Token
- Tokens expire after 24 hours
- Stored in localStorage as `admin_token`
- Clear browser data if experiencing auth issues

### Password Requirements
- Passwords are hashed with bcrypt (12 rounds)
- No minimum length enforced (add validation as needed)
- Special characters are allowed

## Troubleshooting

### Login Page Redirects Immediately
This happens in production mode (demo mode). To test authentication:

1. Ensure you're in development mode:
   ```bash
   npm run dev
   npm run dev:server
   ```

2. Check `.env` file has:
   ```
   VITE_API_URL=/api
   ```

### Can't Access `/admin` Routes
Make sure both servers are running:
- Frontend (Vite): http://localhost:5174
- Backend (Express): http://localhost:3001

### Database Connection Issues
Check PostgreSQL is running:
```bash
sudo systemctl status postgresql
```

Start if needed:
```bash
sudo systemctl start postgresql
```

### Port Already in Use
If ports 3001 or 5174 are in use:

```bash
# Find and kill process on port 3001
lsof -ti:3001 | xargs kill -9

# Find and kill process on port 5174
lsof -ti:5174 | xargs kill -9
```

## API Endpoints

All admin endpoints require authentication header:
```
Authorization: Bearer <token>
```

### Authentication
- `POST /api/auth/login` - Login
- `POST /api/auth/register` - Create admin
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/password` - Change password

### Dashboard
- `GET /api/dashboard/stats` - Dashboard statistics
- `GET /api/dashboard/revenue-report` - Revenue analytics

### Resources
- `GET|POST|PUT|DELETE /api/staff` - Staff management
- `GET|POST|PUT|DELETE /api/news` - News articles
- `GET|POST|PUT|DELETE /api/images` - Image management
- `GET|POST|PUT|DELETE /api/bookings` - Booking management
- And more...

## Development

### Adding New Admin Users
```bash
# Create superadmin
node scripts/create-admin.js super@amc.com password123 "Super Admin"

# Create regular admin
node scripts/create-admin.js admin@amc.com password123 "Admin User"

# Create staff user (need to modify script for staff role)
node scripts/create-admin.js staff@amc.com password123 "Staff User"
```

### Roles & Permissions
- **superadmin**: All permissions (*)
- **admin**: Most permissions except admin management
- **staff**: Limited to bookings view and news

See [server/middleware/auth.js](../server/middleware/auth.js) for full permission matrix.

## Support

For additional help:
1. Check server logs: `npm run dev:server`
2. Check browser console: F12 → Console tab
3. Run diagnostics: `npm run admin:test`
4. Review [ADMIN_DASHBOARD_IMPLEMENTATION.md](../ADMIN_DASHBOARD_IMPLEMENTATION.md)

---

Last updated: February 10, 2026
