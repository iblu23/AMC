import type { AnalyticsAiReport, WebAnalyticsData } from '@/services/adminApi';

export type SegmentFilter = 'all' | 'acquisition' | 'engagement' | 'retention' | 'operations';
export type UserRoleLens = 'executive' | 'marketing' | 'operations' | 'product';
export type SectionId =
    | 'overview'
    | 'trends'
    | 'acquisition'
    | 'audience'
    | 'geography'
    | 'retention'
    | 'quality'
    | 'templates';
export type DetailPanelId =
    | 'overview'
    | 'trends'
    | 'acquisition'
    | 'audience'
    | 'geography'
    | 'retention'
    | 'quality'
    | 'insights';

export interface GlossaryItem {
    term: string;
    definition: string;
}

export interface FaqItem {
    question: string;
    answer: string;
}

export interface DashboardTemplate {
    id: string;
    title: string;
    audience: string;
    scenario: string;
    metrics: string[];
}

export interface DashboardLens {
    title: string;
    subtitle: string;
    emphasis: string[];
}

export interface ForecastComparison {
    forecast: number;
    actual: number;
    delta: number;
    direction: 'up' | 'down' | 'flat';
}

export interface HealthStatusItem {
    id: string;
    label: string;
    value: string;
    tone: 'good' | 'watch' | 'critical';
    helper: string;
}

export interface AnalyticsKpiCard {
    id: string;
    label: string;
    value: string;
    helper: string;
    tone: 'plum' | 'champagne' | 'emerald' | 'rose';
    sparkline: number[];
}

export const NAV_ITEMS: Array<{ id: SectionId; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'trends', label: 'Trend story' },
    { id: 'acquisition', label: 'Acquisition' },
    { id: 'audience', label: 'Audience' },
    { id: 'geography', label: 'Geography' },
    { id: 'retention', label: 'Retention' },
    { id: 'quality', label: 'Health' },
    { id: 'templates', label: 'Templates' },
];

export const GLOSSARY_ITEMS: GlossaryItem[] = [
    {
        term: 'Bounce rate',
        definition:
            'The share of visits that ended after one page. Higher values usually signal weaker landing-page relevance or slower page performance.',
    },
    {
        term: 'Conversion rate',
        definition:
            'The percentage of sessions that reached a conversion event. It helps compare channels fairly, even when traffic volume differs.',
    },
    {
        term: 'Retention',
        definition:
            'How many people return after their first visit. It indicates whether your content and follow-up journeys are persuasive enough to bring visitors back.',
    },
    {
        term: 'Completeness score',
        definition:
            'A quality score based on how consistently important tracking fields are populated. Low scores reduce confidence in the dashboard.',
    },
];

export const FAQ_ITEMS: FaqItem[] = [
    {
        question: 'Which numbers should executives review first?',
        answer: 'Start with people reached, pages explored, time per visit, and quick exits. Then read the trend story and health cards before drilling into channels or geography.',
    },
    {
        question: 'How do the filters work?',
        answer: 'Time range reloads the live dataset. Segment, region, and user role adjust which stories are emphasised in the interface so non-technical users can stay focused.',
    },
    {
        question: 'What should I do when a card turns critical?',
        answer: 'Open the drill-down panel for that section. The table view explains what changed, highlights the affected rows, and lists the next recommended action.',
    },
];

export const DASHBOARD_TEMPLATES: DashboardTemplate[] = [
    {
        id: 'revenue-product',
        title: 'Revenue by product',
        audience: 'Executive template',
        scenario: 'Ready for finance-led reporting when revenue dimensions are connected.',
        metrics: ['Revenue mix', 'Top categories', 'Forecast vs actuals'],
    },
    {
        id: 'engagement-segment',
        title: 'Engagement by segment',
        audience: 'Marketing template',
        scenario: 'Highlights traffic quality and conversion differences by audience segment.',
        metrics: ['Visitors', 'Pages per session', 'Conversions'],
    },
    {
        id: 'ops-health',
        title: 'Operational health',
        audience: 'Operations template',
        scenario: 'Keeps watch on realtime activity, tracking quality, and geography anomalies.',
        metrics: ['Realtime users', 'Tracking quality', 'Regional changes'],
    },
    {
        id: 'forecast-actuals',
        title: 'Forecast vs actuals',
        audience: 'Product template',
        scenario:
            'Compares the recent forecast baseline against the actual trend from the last seven days.',
        metrics: ['Expected traffic', 'Actual traffic', 'Variance'],
    },
];

export const LENS_COPY: Record<UserRoleLens, DashboardLens> = {
    executive: {
        title: 'Executive overview',
        subtitle: 'A concise readout of performance, trend direction, and operational confidence.',
        emphasis: ['Outcome metrics', 'Forecast variance', 'Operational confidence'],
    },
    marketing: {
        title: 'Marketing performance',
        subtitle:
            'Traffic quality, channel effectiveness, and audience behaviour in one narrative.',
        emphasis: ['Traffic sources', 'Landing pages', 'Audience mix'],
    },
    operations: {
        title: 'Operations health',
        subtitle: 'Tracking reliability, realtime demand, and geography shifts with safe defaults.',
        emphasis: ['Realtime activity', 'Tracking completeness', 'Regional changes'],
    },
    product: {
        title: 'Product and journey lens',
        subtitle: 'Retention, bounce behaviour, and session depth across the experience.',
        emphasis: ['Retention', 'Bounce trend', 'Session duration'],
    },
};

export function formatCompactNumber(value: number): string {
    return new Intl.NumberFormat('en', { maximumFractionDigits: 1, notation: 'compact' }).format(
        value
    );
}

export function formatPercent(value: number): string {
    return `${value.toFixed(value >= 10 ? 0 : 1)}%`;
}

export function formatDuration(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.round(seconds % 60);
    if (minutes <= 0) return `${remainingSeconds}s`;
    if (remainingSeconds === 0) return `${minutes}m`;
    return `${minutes}m ${remainingSeconds}s`;
}

export function getRegionOptions(analytics: WebAnalyticsData): string[] {
    return analytics.geography.countries.map((item) => item.country).filter(Boolean);
}

export function filterByRegion(analytics: WebAnalyticsData, region: string) {
    if (region === 'all') return analytics;

    return {
        ...analytics,
        geography: {
            countries: analytics.geography.countries.filter((item) => item.country === region),
            cities: analytics.geography.cities.filter((item) => item.country === region),
            heatMap: analytics.geography.heatMap.filter((item) => item.country === region),
        },
        geographicGrowth: analytics.geographicGrowth.map((entry) => ({
            ...entry,
            countries: entry.countries.filter((country) => country.country === region),
        })),
    };
}

export function buildForecastComparison(trends: WebAnalyticsData['trends']): ForecastComparison {
    if (trends.length < 4) {
        return { forecast: 0, actual: 0, delta: 0, direction: 'flat' };
    }

    const recent = trends.slice(-7);
    const previous = trends.slice(-14, -7);
    const actual = recent.reduce((sum, row) => sum + row.visitors, 0);
    const forecastBase = previous.length
        ? previous
        : trends.slice(0, Math.max(1, trends.length - 7));
    const dailyAverage =
        forecastBase.reduce((sum, row) => sum + row.visitors, 0) / forecastBase.length;
    const forecast = Math.round(dailyAverage * recent.length);
    const delta = actual - forecast;

    return {
        forecast,
        actual,
        delta,
        direction: delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat',
    };
}

export function buildHealthStatuses(analytics: WebAnalyticsData): HealthStatusItem[] {
    const retention = analytics.retention.weekly.averageChurnRate;
    const completeness = analytics.dataQuality.completenessScore;
    const bounce = analytics.overview.bounceRate;

    return [
        {
            id: 'quality',
            label: 'Tracking quality',
            value: formatPercent(completeness),
            tone: completeness >= 90 ? 'good' : completeness >= 75 ? 'watch' : 'critical',
            helper: 'Based on field completeness across tracked events.',
        },
        {
            id: 'realtime',
            label: 'Realtime attention',
            value: `${analytics.realtime.activeUsers}`,
            tone:
                analytics.realtime.activeUsers >= 10
                    ? 'good'
                    : analytics.realtime.activeUsers >= 3
                      ? 'watch'
                      : 'critical',
            helper: 'People active in the last five minutes.',
        },
        {
            id: 'bounce',
            label: 'Quick exits',
            value: formatPercent(bounce),
            tone: bounce <= 35 ? 'good' : bounce <= 55 ? 'watch' : 'critical',
            helper: 'High values suggest weak landing relevance or friction.',
        },
        {
            id: 'retention',
            label: 'Weekly churn',
            value: formatPercent(retention),
            tone: retention <= 35 ? 'good' : retention <= 55 ? 'watch' : 'critical',
            helper: 'The average weekly drop-off after first visit.',
        },
    ];
}

export function buildKpiCards(analytics: WebAnalyticsData): AnalyticsKpiCard[] {
    const visitorsSpark = analytics.trends.map((entry) => entry.visitors);
    const pageViewsSpark = analytics.trends.map((entry) => entry.pageViews);
    const bounceSpark = analytics.bounceRateTrend.map((entry) => entry.bounceRate);
    const durationSpark = analytics.sessionDurationTrend.map((entry) => entry.avgDurationSeconds);

    return [
        {
            id: 'people-reached',
            label: 'People reached',
            value: analytics.overview.totalVisitors.toLocaleString(),
            helper: 'Unique visitors in the selected period.',
            tone: 'plum',
            sparkline: visitorsSpark,
        },
        {
            id: 'pages-explored',
            label: 'Pages explored',
            value: analytics.overview.pageViews.toLocaleString(),
            helper: 'Total page views across all visits.',
            tone: 'champagne',
            sparkline: pageViewsSpark,
        },
        {
            id: 'time-per-visit',
            label: 'Time per visit',
            value: formatDuration(analytics.overview.averageSessionDurationSeconds),
            helper: 'Average session length.',
            tone: 'emerald',
            sparkline: durationSpark,
        },
        {
            id: 'quick-exits',
            label: 'Quick exits',
            value: formatPercent(analytics.overview.bounceRate),
            helper: 'Visits that ended after one page.',
            tone: 'rose',
            sparkline: bounceSpark,
        },
    ];
}

export function formatTrafficSource(source: string): string {
    return source
        .split(/[_\s-]+/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
}

export function buildAiNarrative(report: AnalyticsAiReport | null): string[] {
    if (!report) return [];
    return [report.summary, ...report.keyInsights, ...report.recommendations].slice(0, 5);
}
