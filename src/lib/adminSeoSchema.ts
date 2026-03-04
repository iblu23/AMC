import { getSiteUrlForLocale } from './seoConfig';

interface BuildAdminSeoSchemaInput {
    locale: string;
    pagePath: string;
    pageName: string;
    pageDescription: string;
    includeSeoSettings?: boolean;
    activeSection?: {
        key: string;
        name: string;
        description: string;
    };
}

function normalizeLocale(locale: string): 'pl' | 'en' | 'de' {
    if (locale === 'en' || locale === 'de') {
        return locale;
    }

    return 'pl';
}

export function buildAdminSeoSchema(input: BuildAdminSeoSchemaInput) {
    const locale = normalizeLocale(input.locale);
    const siteUrl = getSiteUrlForLocale(locale);
    const pageUrl = `${siteUrl}/${locale}${input.pagePath}`;
    const [pageUrlBase, pageAnchorRaw] = pageUrl.split('#');
    const pageAnchor = pageAnchorRaw ? `#${pageAnchorRaw}` : '';
    const pageEntityId = pageAnchorRaw
        ? `${pageUrlBase}#webpage-${pageAnchorRaw}`
        : `${pageUrlBase}#webpage`;
    const adminAppId = `${siteUrl}/#admin-dashboard`;

    const graph: Record<string, unknown>[] = [
        {
            '@type': 'WebSite',
            '@id': `${siteUrl}/#website`,
            url: `${siteUrl}/`,
            name: 'Art Medical Center',
            inLanguage: locale,
        },
        {
            '@type': 'SoftwareApplication',
            '@id': adminAppId,
            name: 'AMC Admin Dashboard',
            applicationCategory: 'BusinessApplication',
            operatingSystem: 'Web',
            isAccessibleForFree: false,
            publisher: {
                '@type': 'Organization',
                name: 'Art Medical Center AMC',
                url: `${siteUrl}/`,
            },
            featureList: [
                'Content management',
                'Procedure SEO management',
                'Local SEO implementation settings',
                'Schema markup overrides',
            ],
        },
        {
            '@type': 'WebPage',
            '@id': pageEntityId,
            url: pageUrl,
            name: input.pageName,
            description: input.pageDescription,
            inLanguage: locale,
            isPartOf: {
                '@id': `${siteUrl}/#website`,
            },
            about: {
                '@id': adminAppId,
            },
        },
    ];

    if (input.includeSeoSettings) {
        graph.push({
            '@type': 'WebPageElement',
            '@id': `${pageUrlBase}#seo-implementation-settings${pageAnchor}`,
            name: 'SEO Implementation Settings',
            description:
                'Local SEO settings, canonical controls, schema markup configuration and QA monitoring.',
            isPartOf: {
                '@id': pageEntityId,
            },
        });
    }

    if (input.activeSection) {
        graph.push({
            '@type': 'WebPageElement',
            '@id': `${pageUrlBase}#admin-section-${input.activeSection.key}${pageAnchor}`,
            name: input.activeSection.name,
            description: input.activeSection.description,
            isPartOf: {
                '@id': pageEntityId,
            },
        });
    }

    return {
        '@context': 'https://schema.org',
        '@graph': graph,
    };
}
