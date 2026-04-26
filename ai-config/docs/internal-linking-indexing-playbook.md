# Internal Linking Strategy for Faster Crawlability and Indexing

## Objective

Create a deterministic internal-linking hierarchy that:

- Pushes crawl discovery from highest-authority routes
- Lowers click depth for strategic pages
- Uses descriptive, keyword-rich anchors for semantic clarity
- Accelerates indexing for newly published content

## 1. Linking hierarchy model

Use a tiered architecture with explicit crawl pathways.

### Tier 0: Authority roots

- Homepage
- Global footer links

Role: distribute crawl equity to hubs and newly updated pages.

### Tier 1: Primary hubs

- Procedures hub
- News hub
- Patient-information hub
- Medical-team hub

Role: link to deep pages and cross-link horizontally to other hubs.

### Tier 2: Established indexed pages

- High-traffic treatment pages
- Strongly indexed educational pages
- Staff profile pages with stable indexation

Role: contextual links to newly published/updated pages in same topic cluster.

### Tier 3: New or updated target pages

- Newly published procedures
- Freshly updated news articles
- New patient guides/checklists
- Updated physician/staff profiles

Role: receive links from Tiers 0–2 until indexing stabilizes.

## 2. URL eligibility before linking

Only promote pages that pass all checks:

- Canonical and indexable
- Published/active
- Not archived/deleted
- Substantial unique content
- Returns 200

Do not promote:

- Duplicates/non-canonical variants
- Thin pages
- noindex pages
- Utility/admin/API pages

## 3. Anchor text framework

Every internal link should communicate intent and topical semantics.

### Anchor patterns

- Procedure pages: "Explore [Procedure Name] procedure details and consultation pathway"
- News pages: "Read expert update: [Article Title]"
- Patient guides: "Review patient guide: [Guide Title]"
- Staff pages: "Meet [Doctor Name] and clinical profile"
- Hub links: "Browse all plastic surgery and aesthetic procedures"

### Rules

- Use natural language, not keyword stuffing
- Keep anchors unique where possible
- Match destination topic exactly
- Avoid generic anchors like "click here"

## 4. Click-depth targets

Target depth from homepage:

- Priority new pages: <= 2 clicks
- Strategic commercial/clinical pages: <= 2 clicks
- Secondary editorial pages: <= 3 clicks

If a page is deeper than target, add links from relevant hubs, persistent navigation routes, and at least one contextual page.

## 5. Implementation baseline

Current baseline:

- Internal-link discovery relies on static hub navigation, footer legal/navigation routes, and contextual links inside page content.
- No dedicated index-priority panel is currently active across homepage or hub routes.
- Priority crawl promotion should be handled through sitemap freshness, contextual links, and selective hub-link updates.

## 6. Operational publishing workflow

When new content is published:

1. Confirm page passes index-worthiness checks
2. Confirm it is discoverable from relevant hub routes and sitemap entries
3. Verify at least one contextual link from related hub content
4. Verify footer/hub routes remain accessible and indexable
5. Submit sitemap index in Search Console and request indexing for top-priority pages

## 7. Monitoring and tuning cadence

### Weekly

- Review newly indexed pages vs published pages
- Validate click depth for top-priority URLs
- Check internal link coverage from hubs/footer/contextual pages

### Monthly

- Refresh anchor templates if repetition increases
- Audit pages with low impressions but high business value
- Promote under-discovered pages by adding more Tier 2 contextual links

## 8. KPI targets

Track outcomes by URL segment:

- Time-to-first-crawl after publish
- Time-to-index after publish
- Indexed/Submitted ratio
- Average click depth of priority pages
- Internal link count to priority pages

## 9. Expansion roadmap

Next iteration can add:

- Entity-aware related-link modules on procedure and article detail pages
- Automatic orphan-page detection with link recommendations
- Internal linking QA in CI (coverage + click-depth budget checks)
