import { NextRequest } from 'next/server';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import {
    isPageSeoKey,
    parsePageHreflangOverrides,
    parsePageSchemaMarkup,
    scorePageSeoOverride,
    PAGE_SEO_LOCALES,
    type PageSeoKey,
    type PageSeoLocale,
} from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/pages/[key]/audit';

interface Params {
    params: Promise<{ key: string }>;
}

type IssueSeverity = 'error' | 'warning' | 'info';

interface AuditIssue {
    severity: IssueSeverity;
    code: string;
    message: string;
    locale: PageSeoLocale;
}

function auditLocale(override: Awaited<ReturnType<typeof loadPageSeoOverride>>): AuditIssue[] {
    const issues: AuditIssue[] = [];
    const locale = override.locale as PageSeoLocale;

    if (!override.titleTag) {
        issues.push({ severity: 'error', code: 'missing_title', message: 'Title tag is empty', locale });
    } else if (override.titleTag.length > 60) {
        issues.push({
            severity: 'warning',
            code: 'title_too_long',
            message: `Title is ${override.titleTag.length} chars (≤60 recommended)`,
            locale,
        });
    } else if (override.titleTag.length < 20) {
        issues.push({
            severity: 'warning',
            code: 'title_too_short',
            message: `Title is ${override.titleTag.length} chars (≥20 recommended)`,
            locale,
        });
    }

    if (!override.metaDescription) {
        issues.push({
            severity: 'error',
            code: 'missing_description',
            message: 'Meta description is empty',
            locale,
        });
    } else if (override.metaDescription.length > 160) {
        issues.push({
            severity: 'warning',
            code: 'description_too_long',
            message: `Description is ${override.metaDescription.length} chars (≤160 recommended)`,
            locale,
        });
    } else if (override.metaDescription.length < 70) {
        issues.push({
            severity: 'warning',
            code: 'description_too_short',
            message: `Description is ${override.metaDescription.length} chars (≥70 recommended)`,
            locale,
        });
    }

    if (!override.canonicalUrl) {
        issues.push({
            severity: 'info',
            code: 'missing_canonical',
            message: 'No canonical URL override (framework default will apply)',
            locale,
        });
    }

    if (!override.ogTitle || !override.ogDescription) {
        issues.push({
            severity: 'info',
            code: 'missing_og',
            message: 'Open Graph title/description incomplete',
            locale,
        });
    }
    if (!override.ogImageUrl) {
        issues.push({
            severity: 'info',
            code: 'missing_og_image',
            message: 'No Open Graph image — page will use the global default',
            locale,
        });
    }

    if (override.schemaMarkup.trim().length > 0 && parsePageSchemaMarkup(override.schemaMarkup) === null) {
        issues.push({
            severity: 'error',
            code: 'invalid_schema',
            message: 'Schema markup is not valid JSON',
            locale,
        });
    }
    if (
        override.hreflangOverrides.trim().length > 0 &&
        parsePageHreflangOverrides(override.hreflangOverrides) === null
    ) {
        issues.push({
            severity: 'error',
            code: 'invalid_hreflang',
            message: 'Hreflang overrides is not valid JSON',
            locale,
        });
    }

    return issues;
}

async function GETHandler(request: NextRequest, ctx: Params) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { key } = await ctx.params;
    if (!isPageSeoKey(key)) {
        return error(`Unknown pageKey: ${key}`, 400);
    }

    try {
        const overrides = await Promise.all(
            PAGE_SEO_LOCALES.map((locale) =>
                loadPageSeoOverride(key as PageSeoKey, locale as PageSeoLocale)
            )
        );

        const issues: AuditIssue[] = [];
        const scoreByLocale: Record<string, number> = {};

        for (const override of overrides) {
            issues.push(...auditLocale(override));
            scoreByLocale[override.locale] = override.seoScore ?? scorePageSeoOverride(override);
        }

        // Cross-locale duplicate titles
        const titleByLocale = overrides.map((o) => ({ locale: o.locale, title: o.titleTag.trim() }));
        for (let i = 0; i < titleByLocale.length; i++) {
            for (let j = i + 1; j < titleByLocale.length; j++) {
                if (
                    titleByLocale[i].title &&
                    titleByLocale[i].title === titleByLocale[j].title
                ) {
                    issues.push({
                        severity: 'warning',
                        code: 'duplicate_title_across_locales',
                        message: `Title is identical across ${titleByLocale[i].locale} and ${titleByLocale[j].locale}`,
                        locale: titleByLocale[j].locale as PageSeoLocale,
                    });
                }
            }
        }

        const errorCount = issues.filter((i) => i.severity === 'error').length;
        const warningCount = issues.filter((i) => i.severity === 'warning').length;
        const averageScore = Math.round(
            overrides.reduce((acc, o) => acc + (o.seoScore ?? scorePageSeoOverride(o)), 0) /
                Math.max(1, overrides.length)
        );

        return success({
            pageKey: key,
            scoreByLocale,
            averageScore,
            issues,
            errorCount,
            warningCount,
        });
    } catch (e) {
        log.error('Failed to audit page SEO', { route: ROUTE, key, error: e });
        return error('Failed to audit page SEO', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
