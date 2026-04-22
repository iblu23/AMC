import type {
    GlobalSeoConfigResponse,
    RobotsTxtConfigResponse,
    SeoCommandCenterOverview,
    SitemapSummaryResponse,
} from '@/services/adminApi/modules/seo';

export interface PanelProps {
    canManage: boolean;
    locale: 'pl' | 'en' | 'de';
    overview: SeoCommandCenterOverview | null;
    globals: GlobalSeoConfigResponse | null;
    robots: RobotsTxtConfigResponse | null;
    sitemap: SitemapSummaryResponse | null;
    refreshAll: () => Promise<void>;
    setStatusMessage: (msg: string | null) => void;
    setErrorMessage: (msg: string | null) => void;
}
