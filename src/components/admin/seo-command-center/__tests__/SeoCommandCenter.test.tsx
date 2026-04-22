import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';

import SeoCommandCenter from '@/components/admin/seo-command-center/SeoCommandCenter';

const {
    getOverviewMock,
    getGlobalsMock,
    getRobotsMock,
    getSitemapMock,
} = vi.hoisted(() => ({
    getOverviewMock: vi.fn(),
    getGlobalsMock: vi.fn(),
    getRobotsMock: vi.fn(),
    getSitemapMock: vi.fn(),
}));

vi.mock('@/services/adminApi', () => ({
    adminApi: {
        getSeoCommandCenterOverview: getOverviewMock,
        getGlobalSeoConfig: getGlobalsMock,
        getRobotsTxtConfig: getRobotsMock,
        getSitemapSummary: getSitemapMock,
        getPageSeoOverride: vi.fn(),
        updatePageSeoOverride: vi.fn(),
        deletePageSeoOverride: vi.fn(),
        updateGlobalSeoConfig: vi.fn(),
        updateRobotsTxtConfig: vi.fn(),
        updateSitemapConfig: vi.fn(),
        getSchemaDefaults: vi.fn(),
        updateSchemaDefaults: vi.fn(),
        runSeoBulkAction: vi.fn(),
    },
}));

beforeEach(() => {
    getOverviewMock.mockResolvedValue({
        success: true,
        data: {
            summary: {
                averageScore: 72,
                pagesCoverage: 60,
                totalOverrides: 6,
                expectedOverrides: 10,
                duplicateTitleCount: 0,
                totalMissingTitles: 1,
                totalMissingDescriptions: 2,
                globalsConfigured: true,
                robotsRulesCount: 1,
            },
            entityHealth: [
                {
                    entity: 'procedures',
                    total: 10,
                    missingTitle: 1,
                    missingDescription: 2,
                    missingSchema: 3,
                },
            ],
            schemaCoverageByEntity: [],
            duplicateTitles: [],
            overrides: [],
        },
    });
    getGlobalsMock.mockResolvedValue({
        success: true,
        data: {
            config: {
                defaultOgImageUrl: '',
                defaultTwitterCard: 'summary_large_image',
                twitterSite: '',
                titleTemplate: '',
                defaultKeywords: '',
                googleSiteVerification: '',
                bingSiteVerification: '',
                yandexSiteVerification: '',
                organizationSchemaJsonLd: '',
                defaultBreadcrumbsEnabled: true,
                updatedAt: null,
            },
        },
    });
    getRobotsMock.mockResolvedValue({
        success: true,
        data: {
            config: {
                rules: [
                    { userAgent: '*', allow: ['/'], disallow: ['/admin/'], crawlDelay: null },
                ],
                sitemaps: [],
                host: '',
                customBody: '',
                updatedAt: null,
            },
            preview: 'User-agent: *\nAllow: /',
        },
    });
    getSitemapMock.mockResolvedValue({
        success: true,
        data: {
            config: {
                enabledSegments: ['root', 'procedures'],
                lastmodStrategy: 'updatedAt',
                priorityOverrides: {},
                updatedAt: null,
            },
            counts: { root: 5, procedures: 20 },
            total: 25,
        },
    });
});

describe('SeoCommandCenter', () => {
    it('renders the overview panel with the health score after loading', async () => {
        render(<SeoCommandCenter userRole="superadmin" />);
        await waitFor(() => {
            expect(screen.getByText(/Health score:/i)).toBeInTheDocument();
        });
        expect(screen.getByText('72/100')).toBeInTheDocument();
        expect(screen.getByText(/Entity SEO health/i)).toBeInTheDocument();
    });

    it('shows the read-only lock badge when the user is not a superadmin', async () => {
        render(<SeoCommandCenter userRole="admin" />);
        await waitFor(() => {
            expect(screen.getByText(/Read-only/i)).toBeInTheDocument();
        });
    });
});
