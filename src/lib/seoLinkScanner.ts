/**
 * seoLinkScanner.ts
 *
 * Internal link health scanner. Performs two passes:
 *   1. Broken-link detection — extract <a href> from HTML content columns across
 *      procedures, staff.bio, news.content, patient_content.content, and
 *      content_locations.ai_generated_content. Validates every /…-prefixed href
 *      against known live slugs collected from the DB.
 *   2. Orphan-page detection — for content_locations (generated local-SEO pages),
 *      find rows that are published but have zero inbound references from any
 *      other content body.
 *
 * Design constraints:
 *   - Pure DB queries, no HTTP fetches (safe for serverless)
 *   - Upserts results into seo_link_issues; marks stale rows resolved if no longer detected
 *   - Returns a structured ScanResult for immediate API response
 */

import { eq, and } from 'drizzle-orm';

import { db } from '@/db/drizzle';
import {
    procedures,
    staff,
    news,
    patientContent,
    contentLocations,
    locations,
    procedureCategories,
    seoLinkIssues,
} from '@/db/schema';
import { log } from '@/lib/logger';

export type IssueType = 'broken_internal_link' | 'soft_404' | 'orphan_page';

export interface LinkIssue {
    sourceEntity: string;
    sourceId: number;
    sourceSlug: string | null;
    sourceTitle: string | null;
    issueType: IssueType;
    href: string | null;
    httpStatus: number | null;
}

export interface ScanResult {
    scannedAt: string;
    durationMs: number;
    brokenLinks: number;
    orphanPages: number;
    totalIssues: number;
    newIssues: number;
    resolvedIssues: number;
    issues: LinkIssue[];
}

const INTERNAL_LINK_RE = /href=["'](\/(zabiegi|aktualnosci|zespol|dla-pacjentow|galeria|cennik|nasze-centrum|rezerwacja|konsultacja|lokalizacja)[^"']*?)["']/gi;

function extractInternalHrefs(html: string | null | undefined): string[] {
    if (!html) return [];
    const hrefs: string[] = [];
    let m: RegExpExecArray | null;
    INTERNAL_LINK_RE.lastIndex = 0;
    while ((m = INTERNAL_LINK_RE.exec(html)) !== null) {
        hrefs.push(m[1]);
    }
    return [...new Set(hrefs)];
}

async function buildKnownPaths(): Promise<Set<string>> {
    const known = new Set<string>();

    const [procRows, staffRows, newsRows, patientRows, catRows, locationRows, clRows] =
        await Promise.all([
            db.select({ slug: procedures.slug }).from(procedures).where(eq(procedures.isActive, 1)),
            db.select({ slug: staff.slug }).from(staff).where(eq(staff.isActive, 1)),
            db.select({ slug: news.slug }).from(news).where(eq(news.isPublished, 1)),
            db.select({ slug: patientContent.slug }).from(patientContent).where(eq(patientContent.isPublished, 1)),
            db.select({ slug: procedureCategories.slug }).from(procedureCategories).where(eq(procedureCategories.isActive, 1)),
            db.select({ slug: locations.slug }).from(locations).where(eq(locations.isActive, 1)),
            db
                .select({ slug: contentLocations.canonicalUrl })
                .from(contentLocations)
                .where(and(eq(contentLocations.isPublished, 1), eq(contentLocations.isDeleted, 0))),
        ]);

    for (const r of procRows) {
        if (r.slug) {
            known.add(`/zabiegi/${r.slug}`);
            known.add(`/pl/zabiegi/${r.slug}`);
            known.add(`/en/zabiegi/${r.slug}`);
            known.add(`/de/zabiegi/${r.slug}`);
        }
    }
    for (const r of staffRows) {
        if (r.slug) {
            known.add(`/zespol/${r.slug}`);
            known.add(`/pl/zespol/${r.slug}`);
        }
    }
    for (const r of newsRows) {
        if (r.slug) {
            known.add(`/aktualnosci/${r.slug}`);
            known.add(`/pl/aktualnosci/${r.slug}`);
        }
    }
    for (const r of patientRows) {
        if (r.slug) {
            known.add(`/dla-pacjentow/${r.slug}`);
        }
    }
    for (const r of catRows) {
        if (r.slug) {
            known.add(`/zabiegi/kategoria/${r.slug}`);
        }
    }
    for (const r of locationRows) {
        if (r.slug) {
            known.add(`/lokalizacja/${r.slug}`);
        }
    }
    for (const r of clRows) {
        if (r.slug) {
            known.add(r.slug);
        }
    }

    // Static routes always valid
    for (const path of [
        '/', '/zabiegi', '/aktualnosci', '/zespol', '/galeria', '/cennik',
        '/kontakt', '/nasze-centrum', '/dla-pacjentow', '/rezerwacja', '/konsultacja',
        '/pl', '/en', '/de',
    ]) {
        known.add(path);
    }

    return known;
}

interface ContentRow {
    entity: string;
    id: number;
    slug: string | null;
    title: string;
    html: string | null;
}

async function collectContentRows(): Promise<ContentRow[]> {
    const rows: ContentRow[] = [];

    const procRows = await db
        .select({
            id: procedures.id,
            slug: procedures.slug,
            name: procedures.name,
            description: procedures.description,
            detailedDescription: procedures.detailedDescription,
            requirements: procedures.requirements,
            preparations: procedures.preparations,
            contraindications: procedures.contraindications,
        })
        .from(procedures)
        .where(and(eq(procedures.isActive, 1), eq(procedures.isArchived, 0)));

    for (const r of procRows) {
        const combined = [r.description, r.detailedDescription, r.requirements, r.preparations, r.contraindications]
            .filter(Boolean)
            .join(' ');
        rows.push({ entity: 'procedures', id: r.id, slug: r.slug, title: r.name, html: combined });
    }

    const staffRows = await db
        .select({ id: staff.id, slug: staff.slug, name: staff.name, bio: staff.bio })
        .from(staff)
        .where(eq(staff.isActive, 1));

    for (const r of staffRows) {
        rows.push({ entity: 'staff', id: r.id, slug: r.slug, title: r.name, html: r.bio });
    }

    const newsRows = await db
        .select({ id: news.id, slug: news.slug, title: news.title, content: news.content })
        .from(news)
        .where(eq(news.isPublished, 1));

    for (const r of newsRows) {
        rows.push({ entity: 'news', id: r.id, slug: r.slug, title: r.title, html: r.content });
    }

    const patientRows = await db
        .select({ id: patientContent.id, slug: patientContent.slug, title: patientContent.title, content: patientContent.content })
        .from(patientContent)
        .where(eq(patientContent.isPublished, 1));

    for (const r of patientRows) {
        rows.push({ entity: 'patient_content', id: r.id, slug: r.slug, title: r.title, html: r.content });
    }

    const clRows = await db
        .select({
            id: contentLocations.id,
            canonicalUrl: contentLocations.canonicalUrl,
            titleVariant: contentLocations.titleVariant,
            aiGeneratedContent: contentLocations.aiGeneratedContent,
            contentVariant: contentLocations.contentVariant,
        })
        .from(contentLocations)
        .where(and(eq(contentLocations.isPublished, 1), eq(contentLocations.isDeleted, 0)));

    for (const r of clRows) {
        const combined = [r.aiGeneratedContent, r.contentVariant].filter(Boolean).join(' ');
        rows.push({
            entity: 'content_locations',
            id: r.id,
            slug: r.canonicalUrl,
            title: r.titleVariant ?? `content_location:${r.id}`,
            html: combined,
        });
    }

    return rows;
}

async function detectOrphanContentLocations(_knownPaths: Set<string>): Promise<LinkIssue[]> {
    const clRows = await db
        .select({
            id: contentLocations.id,
            canonicalUrl: contentLocations.canonicalUrl,
            titleVariant: contentLocations.titleVariant,
            entityType: contentLocations.entityType,
            entityId: contentLocations.entityId,
        })
        .from(contentLocations)
        .where(and(eq(contentLocations.isPublished, 1), eq(contentLocations.isDeleted, 0)));

    if (clRows.length === 0) return [];

    // Build a set of all hrefs found across all body content
    const allContentRows = await collectContentRows();
    const allHrefs = new Set<string>();
    for (const r of allContentRows) {
        for (const h of extractInternalHrefs(r.html)) {
            allHrefs.add(h);
        }
    }

    const orphans: LinkIssue[] = [];
    for (const cl of clRows) {
        const url = cl.canonicalUrl;
        if (!url) continue;
        const isReferenced = allHrefs.has(url) || [...allHrefs].some((h) => h.startsWith(url));
        if (!isReferenced) {
            orphans.push({
                sourceEntity: 'content_locations',
                sourceId: cl.id,
                sourceSlug: url,
                sourceTitle: cl.titleVariant ?? null,
                issueType: 'orphan_page',
                href: null,
                httpStatus: null,
            });
        }
    }

    return orphans;
}

async function upsertIssues(detected: LinkIssue[]): Promise<{ newIssues: number; resolvedIssues: number }> {
    const now = new Date();

    const existingRows = await db
        .select({
            id: seoLinkIssues.id,
            sourceEntity: seoLinkIssues.sourceEntity,
            sourceId: seoLinkIssues.sourceId,
            issueType: seoLinkIssues.issueType,
            href: seoLinkIssues.href,
            isResolved: seoLinkIssues.isResolved,
        })
        .from(seoLinkIssues);

    const existingMap = new Map<string, typeof existingRows[number]>();
    for (const r of existingRows) {
        const k = `${r.sourceEntity}:${r.sourceId}:${r.issueType}:${r.href ?? ''}`;
        existingMap.set(k, r);
    }

    const detectedKeys = new Set<string>();
    let newIssues = 0;

    for (const issue of detected) {
        const k = `${issue.sourceEntity}:${issue.sourceId}:${issue.issueType}:${issue.href ?? ''}`;
        detectedKeys.add(k);

        const existing = existingMap.get(k);
        if (!existing) {
            await db.insert(seoLinkIssues).values({
                sourceEntity: issue.sourceEntity,
                sourceId: issue.sourceId,
                sourceSlug: issue.sourceSlug,
                sourceTitle: issue.sourceTitle,
                issueType: issue.issueType,
                href: issue.href,
                httpStatus: issue.httpStatus,
                isResolved: 0,
                firstSeenAt: now,
                lastSeenAt: now,
                lastScanAt: now,
            });
            newIssues++;
        } else if (existing.isResolved === 1) {
            await db
                .update(seoLinkIssues)
                .set({ isResolved: 0, resolvedAt: null, resolvedBy: null, lastSeenAt: now, lastScanAt: now, updatedAt: now })
                .where(eq(seoLinkIssues.id, existing.id));
            newIssues++;
        } else {
            await db
                .update(seoLinkIssues)
                .set({ lastSeenAt: now, lastScanAt: now, updatedAt: now })
                .where(eq(seoLinkIssues.id, existing.id));
        }
    }

    let resolvedIssues = 0;
    for (const [k, existing] of existingMap.entries()) {
        if (!detectedKeys.has(k) && existing.isResolved === 0) {
            await db
                .update(seoLinkIssues)
                .set({ isResolved: 1, resolvedAt: now, lastScanAt: now, updatedAt: now })
                .where(eq(seoLinkIssues.id, existing.id));
            resolvedIssues++;
        }
    }

    return { newIssues, resolvedIssues };
}

export async function runLinkScan(): Promise<ScanResult> {
    const start = Date.now();
    const detected: LinkIssue[] = [];

    try {
        const [knownPaths, contentRows] = await Promise.all([
            buildKnownPaths(),
            collectContentRows(),
        ]);

        for (const row of contentRows) {
            const hrefs = extractInternalHrefs(row.html);
            for (const href of hrefs) {
                const pathOnly = href.split('?')[0].split('#')[0];
                if (!knownPaths.has(pathOnly)) {
                    detected.push({
                        sourceEntity: row.entity,
                        sourceId: row.id,
                        sourceSlug: row.slug,
                        sourceTitle: row.title,
                        issueType: 'broken_internal_link',
                        href,
                        httpStatus: null,
                    });
                }
            }
        }

        const orphans = await detectOrphanContentLocations(knownPaths);
        detected.push(...orphans);

        const { newIssues, resolvedIssues } = await upsertIssues(detected);

        const durationMs = Date.now() - start;
        return {
            scannedAt: new Date().toISOString(),
            durationMs,
            brokenLinks: detected.filter((i) => i.issueType === 'broken_internal_link').length,
            orphanPages: detected.filter((i) => i.issueType === 'orphan_page').length,
            totalIssues: detected.length,
            newIssues,
            resolvedIssues,
            issues: detected,
        };
    } catch (e) {
        log.error('seoLinkScanner: scan failed', { error: e });
        throw e;
    }
}
