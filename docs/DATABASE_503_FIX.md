# Database 503 Error - Troubleshooting & Fix

## Problem

Production deployment returns:
```
503 Service Unavailable
Service temporarily unavailable — database initialization failed
```

This prevents all API access and makes the application unusable.

## Root Causes

### 1. Missing DATABASE_URL in Vercel
The most common cause - the `DATABASE_URL` environment variable is not configured in Vercel.

### 2. Incorrect DATABASE_URL Format
The connection string format is incorrect or contains invalid credentials.

### 3. Database Not Accessible from Vercel
Firewall rules or network restrictions blocking Vercel's IP ranges.

### 4. Cold Start Timeout
Serverless functions timing out during database initialization on cold starts.

## Immediate Solution - Check Vercel Environment Variables

### Step 1: Verify DATABASE_URL is Set

1. Go to https://vercel.com/dashboard
2. Select your project: `artmedicalcenter-vision`
3. Go to **Settings** → **Environment Variables**
4. Check if `DATABASE_URL` exists

### Step 2: Get Your Database URL

If using **Neon** (recommended for Vercel):
1. Go to https://console.neon.tech
2. Select your project
3. Click **Connection Details**
4. Copy the connection string (should look like):
   ```
   postgresql://user:password@ep-xxx-xxx.us-east-2.aws.neon.tech/neondb?sslmode=require
   ```

If using **another PostgreSQL provider**:
```
postgresql://username:password@host:port/database?sslmode=require
```

### Step 3: Add to Vercel

1. In Vercel → Settings → Environment Variables
2. Click **Add New**
3. Name: `DATABASE_URL`
4. Value: Your connection string
5. Environment: Select **Production**, **Preview**, and **Development**
6. Click **Save**

### Step 4: Redeploy

After adding the environment variable:
```bash
git commit --allow-empty -m "trigger redeploy after env var update"
git push origin main
```

Or use Vercel dashboard:
- Go to **Deployments**
- Click the three dots on the latest deployment
- Click **Redeploy**

## Fixes Applied to Code

### 1. Enhanced Error Logging (`server/config/database.js`)

Added detailed logging to identify the exact failure point:
- Connection attempt logging
- Environment detection
- Configuration validation
- Detailed error messages with stack traces

### 2. Retry Logic (`server/index.js`)

Added automatic retry with exponential backoff:
- 3 retry attempts for database initialization
- Progressive delays: 1s, 2s, 3s
- Handles serverless cold start issues
- Better error reporting

### 3. Connection Validation

Added pre-connection checks:
- Validates DATABASE_URL exists
- Logs connection configuration (without exposing credentials)
- Reports specific connection errors

## Verification Steps

### 1. Check Vercel Logs

```bash
vercel logs --follow
```

Look for:
- ✅ `Database connection established`
- ✅ `Database initialized successfully`

Or errors:
- ❌ `Database connection failed`
- ❌ `DATABASE_URL configured: false`

### 2. Test Health Endpoint

```bash
curl https://artmedicalcenter-vision.vercel.app/health
```

Should return:
```json
{
  "status": "ok",
  "timestamp": "2026-02-15T21:00:00.000Z"
}
```

If still 503, check logs for specific error.

### 3. Test API Endpoint

```bash
curl https://artmedicalcenter-vision.vercel.app/api/staff
```

Should return staff data or empty array, not 503.

## Common Issues & Solutions

### Issue: "Connection timeout"

**Cause:** Database is not accessible from Vercel's IP ranges.

**Solution:**
1. Check your database provider's firewall settings
2. For Neon: No action needed (allows all connections)
3. For other providers: Add Vercel's IP ranges to allowlist

### Issue: "password authentication failed"

**Cause:** Incorrect credentials in DATABASE_URL.

**Solution:**
1. Verify username and password in connection string
2. Reset database password if needed
3. Update DATABASE_URL in Vercel
4. Redeploy

### Issue: "database does not exist"

**Cause:** Database name in URL doesn't match actual database.

**Solution:**
1. Check database name in your provider's dashboard
2. Update DATABASE_URL with correct database name
3. Redeploy

### Issue: "SSL connection required"

**Cause:** Database requires SSL but connection string doesn't specify it.

**Solution:**
Add `?sslmode=require` to the end of your DATABASE_URL:
```
postgresql://user:pass@host:5432/db?sslmode=require
```

## Required Environment Variables in Vercel

### Critical (Must Have)
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret for JWT tokens (any random string, 32+ chars)

### Recommended
- `BLOB_READ_WRITE_TOKEN` - For image uploads (from Vercel Blob Storage)
- `OPENAI_API_KEY` or `GEMINI_API_KEY` - For chatbot (if enabled)

### Optional
- `STRIPE_SECRET_KEY` - For payments
- `STRIPE_WEBHOOK_SECRET` - For payment webhooks
- `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` - For email notifications

## Database Provider Setup

### Using Neon (Recommended)

1. Create account at https://neon.tech
2. Create new project
3. Copy connection string from dashboard
4. Add to Vercel as `DATABASE_URL`
5. No additional configuration needed

**Advantages:**
- Serverless-native (perfect for Vercel)
- Automatic scaling
- Free tier available
- No IP allowlisting needed

### Using Other Providers

If using Railway, Render, Supabase, etc.:
1. Ensure database is publicly accessible OR
2. Add Vercel's IP ranges to allowlist
3. Enable SSL connections
4. Use connection pooling if available

## Monitoring & Debugging

### View Real-time Logs

```bash
# Install Vercel CLI if not already
npm i -g vercel

# Login
vercel login

# View logs
vercel logs --follow
```

### Check Specific Deployment

```bash
vercel logs [deployment-url]
```

### Common Log Messages

**Success:**
```
🔄 Starting database initialization...
✅ Database connection established
✅ Database initialized successfully
```

**Failure:**
```
❌ Database connection failed: connection timeout
❌ All database initialization attempts failed
```

## Emergency Recovery

If database is completely inaccessible:

### Option 1: Use Local Database Temporarily

1. Set up local PostgreSQL
2. Update `DATABASE_URL` in Vercel to point to your local DB
3. Use ngrok or similar to expose local DB
4. **Not recommended for production** - only for emergency testing

### Option 2: Create New Database

1. Create new database on Neon/Railway/etc.
2. Update `DATABASE_URL` in Vercel
3. Redeploy - schema will auto-create
4. Migrate data from old database if needed

## Prevention

1. **Always set environment variables before first deployment**
2. **Test in Vercel Preview deployments first**
3. **Monitor Vercel logs after each deployment**
4. **Use Vercel's built-in PostgreSQL or Neon for best compatibility**
5. **Keep DATABASE_URL in password manager** - don't lose it!

## Support

If issues persist:

1. Check Vercel logs for specific error
2. Verify DATABASE_URL format is correct
3. Test database connection from another tool (psql, pgAdmin)
4. Check database provider's status page
5. Contact database provider support if connection fails from everywhere
