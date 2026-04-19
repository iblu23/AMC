# XML Sitemap to Google Search Console: End-to-End Playbook (PL origin + EN/DE)

## 1. Why the sitemap matters

A sitemap is not a ranking boost by itself. It is a controlled discovery map that tells Google which URLs are eligible to be crawled and indexed.

For a multilingual medical platform, the sitemap is critical because it:

- Reduces discovery delay for new or updated pages
- Signals canonical and alternate language relationships (pl, en, de)
- Protects crawl budget by excluding low-value URL patterns
- Helps Search Console validate indexing health at scale

If your sitemap includes weak pages, Google spends crawl budget on noise instead of high-value treatment and trust pages.

## 2. Index-worthy URL policy (mandatory criteria)

Only include URLs that satisfy all rules below.

### Include URL if all are true

- Returns HTTP 200
- Is canonical (self-canonical or canonical target)
- Is indexable (no noindex, not blocked by robots)
- Has unique, substantial content (not thin template pages)
- Is published/active in CMS state
- Is intended for organic acquisition

### Exclude URL if any are true

- Duplicate variant of another canonical page
- Thin page (insufficient unique text)
- Non-canonical URL pointing elsewhere
- Draft/unpublished/archived/deleted content
- Filter/facet/session/search parameter pages
- Utility/admin/auth/API endpoints

## 3. Multilingual strategy for this project

Primary origin is Poland with language support for English and German.

- Primary origin: PL
- Locales: pl, en, de
- x-default points to EN public route
- Locale-aware canonical and hreflang must align between page metadata and sitemap entries

In this repository, sitemap generation is split into:

- Master index: src/app/sitemap.xml/route.ts
- Locale files: src/app/sitemap-pl.xml/route.ts, src/app/sitemap-en.xml/route.ts, src/app/sitemap-de.xml/route.ts
- Shared generator: src/app/sitemap-shared.ts
- Dynamic entity sitemap: src/app/api/sitemap/procedures/route.ts (plus staff/news/patients)
- Robots: src/app/robots.ts

## 4. What was implemented for crawl-budget hygiene

The sitemap logic now enforces index-worthiness at generation time.

### 4.1 Locale sitemap filtering (src/app/sitemap-shared.ts)

- Excludes archived procedures (is_archived = 1)
- Excludes non-canonical procedure/staff URLs (canonical mismatch)
- Excludes thin pages by minimum word-count thresholds:
    - Procedures: 80 words
    - News: 120 words
    - Patient content: 80 words
    - Staff profiles: 35 words
- Removes duplicate slugs after translation mapping to avoid duplicate URL entries

### 4.2 Procedure-location sitemap controls (src/app/api/sitemap/procedures/route.ts)

- Excludes archived procedures
- Excludes deleted/unpublished location variants
- Excludes URLs with robots noindex directives
- Excludes non-canonical location variants
- Excludes thin location variants (< 80 words of combined variant content)
- Deduplicates intersection URLs
- Caps location URLs per procedure to preserve crawl budget
    - Env var: SITEMAP_MAX_LOCATION_URLS_PER_PROCEDURE
    - Default: 12

## 5. Pre-submission audit workflow

Run this workflow before submitting or resubmitting sitemap files.

### Step 1: Validate technical quality

- Confirm pages are indexable (no noindex)
- Confirm canonical target equals indexed URL intent
- Confirm each URL returns 200
- Confirm hreflang cluster completeness for pl, en, de, x-default

### Step 2: Validate sitemap files

Check each sitemap endpoint in browser or curl:

- /sitemap.xml
- /sitemap-pl.xml
- /sitemap-en.xml
- /sitemap-de.xml
- /sitemap-international.xml
- /api/sitemap/procedures
- /api/sitemap/staff
- /api/sitemap/news
- /api/sitemap/patients

### Step 3: Remove duplicate and weak pages before inclusion

Use operational checks:

- Duplicate clusters from duplicate_content_groups
- Canonical correctness from indexation_status
- Low-value intersections from content_locations

Suggested SQL checks:

1. Duplicate clusters not resolved:
   SELECT id, canonical_url, similarity_score, resolution
   FROM duplicate_content_groups
   WHERE resolved_at IS NULL
   ORDER BY similarity_score DESC;

2. Potential non-canonical indexation issues:
   SELECT url, canonical_url, is_canonical_correct, http_status
   FROM indexation_status
   WHERE is_canonical_correct = 0 OR (http_status IS NOT NULL AND http_status <> 200)
   ORDER BY updated_at DESC
   LIMIT 200;

3. Thin location variants:
   SELECT entity_type, entity_id, location_id,
   LENGTH(TRIM(COALESCE(description_variant, '') || ' ' || COALESCE(content_variant, '') || ' ' || COALESCE(ai_generated_content, ''))) AS text_len
   FROM content_locations
   WHERE entity_type = 'procedure'
   AND COALESCE(is_deleted, 0) = 0
   AND COALESCE(is_published, 1) = 1
   ORDER BY text_len ASC
   LIMIT 200;

## 6. Google Search Console submission (production)

### Step 1: Choose property type correctly

For PL-origin with EN/DE supported, use both where possible:

- Domain Property (recommended): captures all protocols/subdomains
- URL-prefix properties (operational):
    - https://your-pl-origin-domain
    - https://your-en-origin-domain (if separate origin)
    - https://your-de-origin-domain (if separate origin)

### Step 2: Submit only the master sitemap index

In each relevant property:

1. Open Search Console
2. Navigate to Sitemaps
3. Enter sitemap URL: https://<origin>/sitemap.xml
4. Click Submit

The sitemap index references locale and entity sitemaps. Do not manually submit every child sitemap unless troubleshooting.

### Step 3: Verify discovery and processing

After submission, confirm:

- Status: Success
- Discovered URLs trend increases
- No parsing or fetch errors
- Last read timestamp updates

### Step 4: Trigger faster recrawl for critical URLs

For high-priority updated pages:

1. Use URL Inspection
2. Enter canonical URL
3. Click Request Indexing

Use this for priority treatment pages, physician profiles, and key trust pages only.

## 7. Post-submission monitoring cadence

### Daily (light)

- Check sitemap fetch status and processing errors
- Check indexing spikes/drops for critical sections

### Weekly (operational)

- Review excluded URLs by reason
- Review canonical mismatch reports
- Review duplicate content clusters
- Recalculate crawl-budget allocation for intersections

### Monthly (governance)

- Tune thin-content thresholds if quality drift appears
- Tune SITEMAP_MAX_LOCATION_URLS_PER_PROCEDURE based on crawl stats and index quality
- Revalidate hreflang clusters across pl/en/de/x-default

## 8. Troubleshooting matrix

### Sitemap submitted but URLs not indexed

Check:

- URL is canonical target
- URL is not thin or duplicate
- URL is not blocked/noindex
- Internal linking to URL exists
- Page quality and trust signals are sufficient

### Wrong language URL indexed

Check:

- hreflang cluster for pl/en/de/x-default
- canonical is self-referential per locale version
- sitemap hreflang entries match page head alternates

### Too many low-value URLs discovered

Check:

- Intersection cap (SITEMAP_MAX_LOCATION_URLS_PER_PROCEDURE)
- thin-content threshold effectiveness
- duplicate slug generation from translation layer

## 9. End-to-end execution checklist

- [ ] Ensure production env is correct for locale origins (PL primary, EN/DE supported)
- [ ] Validate sitemap index and all child sitemap endpoints
- [ ] Confirm only index-worthy URLs are emitted
- [ ] Submit /sitemap.xml in GSC properties
- [ ] Validate processing status and discovered URL trend
- [ ] Request indexing only for top-priority pages
- [ ] Monitor weekly and tune thresholds/caps

## 10. Operational references

- Sitemap index: src/app/sitemap.xml/route.ts
- Shared locale sitemap filters: src/app/sitemap-shared.ts
- Procedure-location budget control: src/app/api/sitemap/procedures/route.ts
- Robots directives: src/app/robots.ts
- Canonical/hreflang URL builders: src/lib/localePublicPaths.ts, src/lib/seoConfig.ts
