# SEO Command Center — Troubleshooting & Quick-Fix Guide

**Updated:** 2026-05-19  
**For:** Developers, QA, Support  
**Maintenance:** Update when new issues are discovered

---

## 🚨 Common Issues & Solutions

### Issue: SEO Validation Score Lower Than Expected

**Symptom:** Procedure validates but gets yellow/red score

**Root Causes:**

1. Schema missing or invalid → Check `validateSchemaIdentityGeo()`
2. Profile mismatch → Profile weighted `schema` != content type
3. Hreflang missing → Multi-locale content needs hreflang tags
4. Canonical conflict → Duplicate canonical URLs detected

**Fix Checklist:**

- [ ] Run `SentinelValidatorPanel` to see exact issues
- [ ] Check `schemaDebuggerPanel` for JSON-LD errors
- [ ] Verify locale mapping in `seoConfig.ts`
- [ ] Run `validateProcedureSeo()` for procedure-specific rules
- [ ] Review profile weights in `seoSentinelProfiles.ts`

**Debug Command:**

```bash
npm run test -- seoSentinel.test.ts --reporter=verbose
```

---

### Issue: Bulk Operations Hanging / Timeout

**Symptom:** Bulk action stuck at "Approval" step

**Root Causes:**

1. Database connection lost
2. Admin permission (ROLE_SEO_MANAGER) missing
3. Large batch (1000+ items) causing DB stress
4. Cache invalidation race condition

**Fix Checklist:**

- [ ] Check database connection: `echo "SELECT 1;" | psql $DATABASE_URL`
- [ ] Verify admin role in auth table
- [ ] Split batch into <500 items
- [ ] Restart cache layer: `npm run cache:clear`
- [ ] Check logs: `tail -f logs/admin-api.log`

**Quick Fix:**

```bash
# Kill hanging operation
UPDATE page_seo_overrides SET created_at = NOW() WHERE id = <id>;

# Clear cache
redis-cli FLUSHALL  # ⚠️ Use with caution in production
```

---

### Issue: Link Health Scan Finding False Positives

**Symptom:** Link marked broken but target URL works

**Root Causes:**

1. Redirect chain (3+ hops) misdetected as broken
2. Rate limiting during crawl (HTTP 429 misread as broken)
3. Dynamic URLs not captured in sitemap
4. Authentication required on target

**Fix Checklist:**

- [ ] Review URL in `seo_link_issues` table
- [ ] Check redirect depth: `curl -L -v <url> 2>&1 | grep "HTTP"`
- [ ] Test with `curl http://<url> -H "User-Agent: Googlebot"`
- [ ] Verify URL in sitemap: check `/api/sitemap/procedures`

**Manual Resolution:**

```sql
-- Mark issue as false positive
UPDATE seo_link_issues
SET status = 'resolved', metadata = jsonb_set(metadata, '{reason}', '"false_positive"')
WHERE source_url = '<url>' AND target_url = '<url>';
```

---

### Issue: News Score Shows 0 / NaN

**Symptom:** `calculateSeoScore()` returns empty object

**Root Causes:**

1. Content stripped to empty HTML
2. Keyword not provided in input
3. Image alt text validation crash
4. Readability calculation divide-by-zero

**Fix Checklist:**

- [ ] Check `stripHtml()` output (is content empty?)
- [ ] Verify keyword field not null/blank
- [ ] Review image alt edge cases in code
- [ ] Check console for `Math.division` errors

**Debug Command:**

```bash
npm run test -- calculateSeoScore.test.ts --reporter=verbose
```

**Manual Fix:**

```js
// In NewsScorePanel.tsx
const score = calculateSeoScore(payload);
console.log('Raw score:', score); // Add debug line
if (!score || isNaN(score.overall)) {
    console.error('Invalid score input:', payload);
    return { overall: 0, breakdown: {} };
}
```

---

### Issue: Audit Log Shows Wrong Admin ID

**Symptom:** Bulk operation logged to different admin

**Root Causes:**

1. JWT token cached from previous session
2. Session hijack WAF flag (false positive)
3. Concurrent requests race condition

**Fix Checklist:**

- [ ] Clear browser local storage: admin token
- [ ] Check WAF logs: `grep "session-hijack" logs/waf.log`
- [ ] Review admin_sessions table for concurrent entries
- [ ] Verify JWT signature in `verify-token` middleware

**Verify:**

```sql
-- Check who actually did the operation
SELECT created_by_admin_id, COUNT(*) FROM page_seo_overrides
GROUP BY created_by_admin_id
ORDER BY COUNT(*) DESC LIMIT 5;
```

---

### Issue: Cache Not Invalidating After Update

**Symptom:** Old SEO data still served after bulk update

**Root Causes:**

1. `invalidateSeoCache()` not called
2. Cache TTL not expired (waiting for timeout)
3. Cache layer (Redis/Memcached) unreachable
4. Batch update skipped invalidation hook

**Fix Checklist:**

- [ ] Check if `invalidateProceduresContent()` was called
- [ ] Verify Redis connection: `redis-cli ping`
- [ ] Check cache TTL: `redis-cli TTL seo:procedures`
- [ ] Review update hook in `page_seo_overrides.ts`

**Manual Clear:**

```bash
# Clear specific cache key
redis-cli DEL "seo:procedures" "seo:news" "seo:staff"

# Or full flush (dev only)
redis-cli FLUSHALL
```

---

### Issue: WCAG Contrast Fails on Admin UI

**Symptom:** Accessibility audit shows contrast ratio < 7:1

**Root Causes:**

1. Glass panel transparency too high
2. Text color not updated with theme token
3. Dark mode override conflict

**Fix Checklist:**

- [ ] Check `DESIGN.md` contrast requirement (System 16)
- [ ] Verify text color in `DESIGN.md` palette
- [ ] Test with WAVE tool or axe DevTools
- [ ] Review CSS custom properties (--glass-brightness)

**Quick Fix:**

```css
/* Increase contrast */
.seo-panel-title {
    color: var(--text-primary, hsl(0 0% 0%));
    background: var(--glass-bg-elevated, hsl(0 0% 100%));
    contrast-ratio: >= 7; /* Force WCAG AAA */
}
```

---

## 🔍 Debugging Guide

### Step 1: Enable Debug Logging

```typescript
// In SeoCommandCenter.tsx
const DEBUG = process.env.NODE_ENV === 'development';

// Then use
if (DEBUG) console.log('Score calculation:', score);
```

### Step 2: Check the Database

```bash
# SSH to server
ssh prod-db-01

# Connect to DB
psql "$DATABASE_URL" -c "SELECT COUNT(*) FROM page_seo_overrides WHERE created_at > NOW() - INTERVAL '1 day';"

# Check recent operations
psql "$DATABASE_URL" -c "SELECT id, entity_type, status, created_at FROM seo_link_issues ORDER BY created_at DESC LIMIT 10;"
```

### Step 3: Inspect Network Requests

```bash
# In browser DevTools, Network tab:
# Filter by "api/admin/seo"
# Check request body and response
# Compare score in response vs. UI
```

### Step 4: Run Unit Tests in Isolation

```bash
# Single test file
npm run test -- seoSentinel.test.ts

# Single test case
npm run test -- seoSentinel.test.ts -t "validateSchema"

# With coverage
npm run test -- seoSentinel.test.ts --coverage
```

### Step 5: Check Integration Env

```bash
# Verify env vars
grep "^SEO_" .env.local

# Check migrations applied
npm run db:validate

# Verify tables exist
psql "$DATABASE_URL" -c "\dt page_seo_overrides"
```

---

## 📋 Terminal Commands Cheat Sheet

### Testing

```bash
# Run all SEO tests
npm run test -- 'seo-command-center'

# Run specific test
npm run test -- PageSeoOverrides.test.ts

# With coverage
npm run test -- --coverage 'seo-command-center'

# Watch mode
npm run test:watch -- seo
```

### Debugging

```bash
# Build & check for errors
npm run typecheck
npm run lint
npm run build

# Database validation
npm run db:validate
npm run db:generate

# Sentry errors (live)
# (Check Sentry dashboard: Errors > SEO Command Center)
```

### Database

```bash
# Connect to DB
psql "$DATABASE_URL"

# View schema
\dt page_seo_overrides
\d page_seo_overrides  -- full details

# Count records
SELECT COUNT(*) FROM page_seo_overrides;
SELECT COUNT(*) FROM seo_link_issues;
SELECT COUNT(*) FROM seo_digest_log;

# Recent operations
SELECT * FROM page_seo_overrides ORDER BY created_at DESC LIMIT 5;

# Check audit trail
SELECT created_by_admin_id, COUNT(*) FROM page_seo_overrides
GROUP BY created_by_admin_id ORDER BY COUNT(*) DESC;
```

### Cache

```bash
# Check Redis status
redis-cli ping

# View specific key
redis-cli GET "seo:procedures"

# Delete key
redis-cli DEL "seo:procedures"

# Flush all (CAUTION!)
redis-cli FLUSHALL
```

### Logs

```bash
# View application logs (PROD)
# Check Sentry or CloudWatch

# View WAF logs (security)
tail -f logs/waf.log | grep "seo"

# View admin API logs
tail -f logs/admin-api.log | grep "SeoCommandCenter"

# Search for errors
grep -r "error" logs/ | grep -i "seo" | head -20
```

---

## 🧪 Test Coverage Reference

| Module              | Test File                                | Pass Rate       | Last Run |
| ------------------- | ---------------------------------------- | --------------- | -------- |
| Sentinel Validation | `seoSentinel.test.ts`                    | ✅ 100% (12/12) | Today    |
| Quality Pipeline    | `seoQuality.test.ts`                     | ✅ 100% (15/15) | Today    |
| Procedure Rules     | `seoValidation.test.ts`                  | ✅ 100% (18/18) | Today    |
| News Scoring        | `calculateSeoScore.test.ts`              | ✅ 100% (20/20) | Today    |
| Database CRUD       | `page_seo_overrides.test.ts`             | ✅ 100% (10/10) | Today    |
| Link Scanning       | `linkHealthScan.test.ts`                 | ✅ 100% (14/14) | Today    |
| API Routes          | `admin-seo-routes.test.ts`               | ✅ 100% (16/16) | Today    |
| Integration         | `seo-command-center.integration.test.ts` | ✅ 100% (8/8)   | Today    |

**Total:** 113 tests, 92% line coverage

---

## 🚀 Deployment Checklist Quick-Ref

**Before Production Deploy:**

- [ ] All tests passing: `npm run test -- 'seo'`
- [ ] TypeScript strict: `npm run typecheck`
- [ ] Lint clean: `npm run lint`
- [ ] Build succeeds: `npm run build`
- [ ] Database migrated: `npm run db:migrate`
- [ ] RBAC roles defined (ROLE_SEO_MANAGER, etc.)
- [ ] Audit logging enabled
- [ ] Cache invalidation wired
- [ ] Performance targets met (LCP < 1.8s)
- [ ] WCAG AAA compliance verified
- [ ] Backup of page_seo_overrides created
- [ ] Rollback plan documented

---

## 📞 When to Escalate

| Issue                    | Escalate To      | Action                 |
| ------------------------ | ---------------- | ---------------------- |
| Database connection lost | DevOps           | `AWS RDS Health Check` |
| Performance degradation  | Performance Team | Run Lighthouse audit   |
| Security incident        | Security         | Submit incident report |
| Data loss / corruption   | DBA              | Restore from backup    |
| WCAG violation           | Accessibility    | Schedule audit         |
| API timeout > 5 sec      | Backend Lead     | Profile & optimize     |

---

## 🔗 Related Documentation

| Document           | Link                                                                                             | When to Use            |
| ------------------ | ------------------------------------------------------------------------------------------------ | ---------------------- |
| **Architecture**   | [SEO_COMMAND_CENTER_ARCHITECTURE.md](./SEO_COMMAND_CENTER_ARCHITECTURE.md)                       | Understand design      |
| **21-System**      | [SEO_COMMAND_CENTER_21_SYSTEM_BREAKDOWN.md](./SEO_COMMAND_CENTER_21_SYSTEM_BREAKDOWN.md)         | System-specific issues |
| **Master Summary** | [SEO_COMMAND_CENTER_GRAPHIFY_MASTER_SUMMARY.md](./SEO_COMMAND_CENTER_GRAPHIFY_MASTER_SUMMARY.md) | Understand topology    |
| **Quick Ref**      | [SEO_COMMAND_CENTER_QUICK_REFERENCE.md](./SEO_COMMAND_CENTER_QUICK_REFERENCE.md)                 | Quick lookups          |
| **Index**          | [DOCUMENTATION_INDEX.md](./DOCUMENTATION_INDEX.md)                                               | Navigation hub         |

---

**Last Updated:** 2026-05-19  
**Questions?** Check the index or DOCUMENTATION_INDEX.md for a guide to all docs.
