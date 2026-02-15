# Deployment Troubleshooting Guide

## Build Status: ✅ WORKING

The local build is now working correctly with no errors or warnings.

## Recent Fixes Applied

### 1. Fixed Circular Chunk Dependency (RESOLVED ✅)
**Issue**: Build was showing warning: "Circular chunk: vendor -> react-vendor -> vendor"
**Solution**: Removed the generic 'vendor' fallback in manual chunks configuration
**Status**: Fixed in commit `fbccfa4`

### 2. TypeScript Compilation (VERIFIED ✅)
**Status**: No TypeScript errors
**Command**: `npx tsc --noEmit` - passes successfully

### 3. Build Output (VERIFIED ✅)
**Status**: Build completes successfully
**Command**: `npm run build` - completes in ~5-6 seconds
**Output**: All chunks generated correctly

## Deployment Platform Specific Guides

### For Vercel Deployment

1. **Build Command**: `npm run build`
2. **Output Directory**: `dist`
3. **Install Command**: `npm install`
4. **Node Version**: 18.x or higher

**vercel.json** (if needed):
```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "framework": "vite",
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

### For Netlify Deployment

1. **Build Command**: `npm run build`
2. **Publish Directory**: `dist`
3. **Node Version**: 18 or higher

**netlify.toml**:
```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[build.environment]
  NODE_VERSION = "18"
```

### For GitHub Pages

1. Add to `vite.config.ts`:
```typescript
export default defineConfig({
  base: '/your-repo-name/', // Replace with your repo name
  // ... rest of config
})
```

2. **Build Command**: `npm run build`
3. **Deploy from**: `dist` folder

### For Custom Server / VPS

1. **Build**: `npm run build`
2. **Serve**: Use a static file server like `serve` or nginx
3. **Example with serve**:
```bash
npm install -g serve
serve -s dist -l 3000
```

4. **Nginx Configuration**:
```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /path/to/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

## Common Deployment Issues & Solutions

### Issue 1: "Module not found" errors
**Cause**: Missing dependencies
**Solution**:
```bash
rm -rf node_modules package-lock.json
npm install
npm run build
```

### Issue 2: Build fails on deployment platform
**Possible Causes**:
- Node version mismatch
- Memory limits
- Missing environment variables

**Solutions**:
1. Set Node version to 18.x or higher
2. Increase memory limit: `NODE_OPTIONS=--max-old-space-size=4096 npm run build`
3. Check deployment platform logs for specific errors

### Issue 3: Routes not working (404 on refresh)
**Cause**: SPA routing not configured on server
**Solution**: Add rewrites/redirects (see platform-specific guides above)

### Issue 4: Images not loading
**Cause**: Incorrect base path
**Solution**: 
- Check `vite.config.ts` base setting
- Ensure images are in `public` folder or imported correctly
- Verify image paths in deployment

### Issue 5: Fonts not loading
**Cause**: CSP or CORS issues
**Solution**: 
- Check Content Security Policy headers
- Ensure Google Fonts domains are allowed
- Verify preconnect links in index.html

## Build Verification Checklist

Before deploying, verify:

- [ ] `npm install` completes without errors
- [ ] `npm run build` completes successfully
- [ ] `npx tsc --noEmit` shows no TypeScript errors
- [ ] `dist` folder is generated with all assets
- [ ] `dist/index.html` exists and references correct assets
- [ ] No console errors in `npm run preview`
- [ ] All routes work in preview mode
- [ ] Images load correctly
- [ ] Fonts load correctly

## Testing the Build Locally

```bash
# Clean install
rm -rf node_modules dist
npm install

# Build
npm run build

# Preview (test the production build)
npm run preview
# Then visit http://localhost:4173
```

## Environment Variables

This project uses environment variables in both frontend and backend.

1. Frontend (`.env.production` or Vercel project env):

```env
VITE_API_URL=/api
```

2. Backend (Vercel project env):

```env
DATABASE_URL=postgres://...
JWT_SECRET=...
CORS_ORIGIN=https://your-domain.com,https://www.your-domain.com
STORAGE_DRIVER=blob
BLOB_READ_WRITE_TOKEN=...
```

3. For local development backend:

```env
CORS_ORIGIN=http://localhost:5173,http://localhost:5174
STORAGE_DRIVER=local
```

4. Access in code:
```typescript
const apiUrl = import.meta.env.VITE_API_URL;
```

5. Set server-side env vars in your hosting provider dashboard (not in Vite-only env files)

## Performance Monitoring

After deployment, monitor:
- Lighthouse scores (aim for 90+ in all categories)
- Core Web Vitals
- Bundle size (current: ~51 kB main bundle gzipped)
- Load times

## Support

If deployment still fails:
1. Check deployment platform logs
2. Verify Node version (18.x+)
3. Ensure all dependencies are in `package.json`
4. Try building locally first
5. Check for platform-specific limitations (memory, timeout, etc.)

## Current Build Stats

```
✓ Build completed successfully
✓ No TypeScript errors
✓ No circular dependencies
✓ All chunks optimized
✓ Total build time: ~5-6 seconds

Main bundles (gzipped):
- CSS: 8.87 kB
- React vendor: 61.57 kB
- Animation vendor: 35.39 kB
- i18n vendor: 15.67 kB
- Main app: 17.70 kB
- Route chunks: 0.23 kB - 4.50 kB each
```

## Last Updated
2026-01-28 - All build issues resolved ✅
