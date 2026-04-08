'use client';

import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
    BookOpen,
    Download,
    HelpCircle,
    Keyboard,
    LayoutGrid,
    LineChart,
    Map,
    RefreshCw,
    Search,
    Settings2,
    Sparkles,
} from 'lucide-react';
import type { AnalyticsAiReport, WebAnalyticsData } from '@/services/adminApi';
import {
    DASHBOARD_TEMPLATES,
    FAQ_ITEMS,
    GLOSSARY_ITEMS,
    LENS_COPY,
    NAV_ITEMS,
    buildAiNarrative,
    buildForecastComparison,
    buildHealthStatuses,
    buildKpiCards,
    filterByRegion,
    formatCompactNumber,
    formatPercent,
    formatTrafficSource,
    getRegionOptions,
    type DetailPanelId,
    type SectionId,
    type SegmentFilter,
    type UserRoleLens,
} from './analyticsModel';
import {
    DetailTable,
    DonutChart,
    DualLineChart,
    FilterChip,
    HeatGrid,
    HorizontalBarList,
    KpiCard,
    SectionHeading,
    Surface,
} from './AnalyticsPrimitives';

const DEFAULT_VISIBLE_SECTIONS: SectionId[] = [
    'overview',
    'trends',
    'acquisition',
    'audience',
    'geography',
    'retention',
    'quality',
    'templates',
];

const SEGMENT_COPY: Record<SegmentFilter, { title: string; description: string }> = {
    all: {
        title: 'Complete executive narrative',
        description:
            'A balanced view across acquisition, engagement, retention, and operational confidence.',
    },
    acquisition: {
        title: 'Acquisition focus',
        description: 'Highlights the channels and landing points bringing qualified attention.',
    },
    engagement: {
        title: 'Engagement focus',
        description: 'Shows how deeply visitors explore and where interest starts to drop.',
    },
    retention: {
        title: 'Retention focus',
        description: 'Emphasises repeat behaviour, churn pressure, and return-path quality.',
    },
    operations: {
        title: 'Operational focus',
        description: 'Keeps watch on realtime load, tracking completeness, and regional anomalies.',
    },
};

interface AnalyticsDashboardViewProps {
    analytics: WebAnalyticsData;
    refreshing: boolean;
    startDate: string;
    endDate: string;
    onStartDateChange: (value: string) => void;
    onEndDateChange: (value: string) => void;
    onQuickRange: (days: number) => void;
    onRefresh: () => void;
    onGenerateAiReport: () => void;
    onExportCsv: () => void;
    onExportPdf: () => void;
    onCopyAiReport: () => void;
    onExportAiReport: () => void;
    aiLoading: boolean;
    aiError: string | null;
    aiReport: AnalyticsAiReport | null;
    aiGeneratedAt: string | null;
}

function shouldIgnoreShortcut(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName.toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
}

export function AnalyticsDashboardView({
    analytics,
    refreshing,
    startDate,
    endDate,
    onStartDateChange,
    onEndDateChange,
    onQuickRange,
    onRefresh,
    onGenerateAiReport,
    onExportCsv,
    onExportPdf,
    onCopyAiReport,
    onExportAiReport,
    aiLoading,
    aiError,
    aiReport,
    aiGeneratedAt,
}: AnalyticsDashboardViewProps) {
    const [segment, setSegment] = useState<SegmentFilter>('all');
    const [region, setRegion] = useState<string>('all');
    const [roleLens, setRoleLens] = useState<UserRoleLens>('executive');
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [helpOpen, setHelpOpen] = useState(true);
    const [highContrast, setHighContrast] = useState(false);
    const [fontScale, setFontScale] = useState<'comfortable' | 'large'>('comfortable');
    const [searchQuery, setSearchQuery] = useState('');
    const [activeDetail, setActiveDetail] = useState<DetailPanelId>('overview');
    const [visibleSections, setVisibleSections] = useState<SectionId[]>(DEFAULT_VISIBLE_SECTIONS);
    const searchRef = useRef<HTMLInputElement | null>(null);
    const filtersRef = useRef<HTMLDivElement | null>(null);
    const deferredSearch = useDeferredValue(searchQuery.trim().toLowerCase());

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (shouldIgnoreShortcut(event.target)) return;

            if (event.key === '/') {
                event.preventDefault();
                searchRef.current?.focus();
            }
            if (event.key === '?') {
                event.preventDefault();
                setHelpOpen((prev) => !prev);
            }
            if (event.key.toLowerCase() === 'r') {
                event.preventDefault();
                onRefresh();
            }
            if (event.key.toLowerCase() === 'f') {
                event.preventDefault();
                filtersRef.current?.focus();
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [onRefresh]);

    const regionalAnalytics = useMemo(() => filterByRegion(analytics, region), [analytics, region]);
    const regionOptions = useMemo(() => ['all', ...getRegionOptions(analytics)], [analytics]);
    const lensCopy = LENS_COPY[roleLens];
    const segmentCopy = SEGMENT_COPY[segment];
    const forecast = useMemo(() => buildForecastComparison(analytics.trends), [analytics.trends]);
    const healthStatuses = useMemo(
        () => buildHealthStatuses(regionalAnalytics),
        [regionalAnalytics]
    );
    const kpiCards = useMemo(() => buildKpiCards(regionalAnalytics), [regionalAnalytics]);
    const aiNarrative = useMemo(() => buildAiNarrative(aiReport), [aiReport]);

    const trafficRows = useMemo(() => {
        return regionalAnalytics.trafficSources
            .map((item) => ({
                label: formatTrafficSource(item.source),
                sessions: item.sessions,
                conversions: item.conversions,
                conversionRate: item.conversionRate,
            }))
            .filter((row) => !deferredSearch || row.label.toLowerCase().includes(deferredSearch))
            .slice(0, 8);
    }, [deferredSearch, regionalAnalytics.trafficSources]);

    const landingRows = useMemo(() => {
        return regionalAnalytics.advanced.journeys.landingPages
            .map((item) => ({
                label: item.name,
                sessions: item.sessions,
                conversions: item.conversions,
                conversionRate: item.conversionRate,
            }))
            .filter((row) => !deferredSearch || row.label.toLowerCase().includes(deferredSearch))
            .slice(0, 8);
    }, [deferredSearch, regionalAnalytics.advanced.journeys.landingPages]);

    const geographyRows = useMemo(() => {
        return regionalAnalytics.geography.heatMap
            .map((item) => ({
                name: item.country,
                sublabel: item.city,
                intensity: Math.round(item.intensity),
            }))
            .filter((row) => !deferredSearch || row.name.toLowerCase().includes(deferredSearch))
            .slice(0, 12);
    }, [deferredSearch, regionalAnalytics.geography.heatMap]);

    const audienceDeviceRows = useMemo(
        () =>
            regionalAnalytics.browserDevice.devices.slice(0, 5).map((item) => ({
                name: item.name,
                percentage: item.percentage,
            })),
        [regionalAnalytics.browserDevice.devices]
    );

    const audienceBrowserRows = useMemo(
        () =>
            regionalAnalytics.browserDevice.browsers.slice(0, 5).map((item) => ({
                name: item.name,
                percentage: item.percentage,
            })),
        [regionalAnalytics.browserDevice.browsers]
    );

    const retentionRows = useMemo(
        () => regionalAnalytics.retention.weekly.rows.slice(-6),
        [regionalAnalytics.retention.weekly.rows]
    );

    const detailTable = useMemo(() => {
        switch (activeDetail) {
            case 'overview':
                return {
                    title: 'Summary drill-down',
                    description:
                        'A quick reference table for the headline metrics visible to non-technical users.',
                    columns: ['Metric', 'Value', 'Meaning'],
                    rows: [
                        [
                            'People reached',
                            analytics.overview.totalVisitors.toLocaleString(),
                            'Unique visitors in the selected period',
                        ],
                        [
                            'Pages explored',
                            analytics.overview.pageViews.toLocaleString(),
                            'Total page views',
                        ],
                        [
                            'Time per visit',
                            `${analytics.overview.averageSessionDurationSeconds}s`,
                            'Average session duration',
                        ],
                        [
                            'Quick exits',
                            formatPercent(analytics.overview.bounceRate),
                            'Single-page sessions',
                        ],
                    ],
                };
            case 'trends':
                return {
                    title: 'Trend drill-down',
                    description: 'Daily traffic values used to build the primary trend story.',
                    columns: ['Date', 'Visitors', 'Page views'],
                    rows: analytics.trends
                        .slice(-10)
                        .map((item) => [item.date, `${item.visitors}`, `${item.pageViews}`]),
                };
            case 'acquisition':
                return {
                    title: 'Acquisition drill-down',
                    description:
                        'Traffic source performance with sessions, conversions, and conversion rate.',
                    columns: ['Source', 'Sessions', 'Conversions', 'Conversion rate'],
                    rows: regionalAnalytics.trafficSources
                        .slice(0, 10)
                        .map((item) => [
                            formatTrafficSource(item.source),
                            `${item.sessions}`,
                            `${item.conversions}`,
                            formatPercent(item.conversionRate),
                        ]),
                };
            case 'audience':
                return {
                    title: 'Audience drill-down',
                    description: 'Top device categories and browser mix for the current period.',
                    columns: ['Audience attribute', 'Name', 'Visitors', 'Share'],
                    rows: [
                        ...regionalAnalytics.browserDevice.devices
                            .slice(0, 5)
                            .map((item) => [
                                'Device',
                                item.name,
                                `${item.visitors}`,
                                formatPercent(item.percentage),
                            ]),
                        ...regionalAnalytics.browserDevice.browsers
                            .slice(0, 5)
                            .map((item) => [
                                'Browser',
                                item.name,
                                `${item.visitors}`,
                                formatPercent(item.percentage),
                            ]),
                    ],
                };
            case 'geography':
                return {
                    title: 'Geography drill-down',
                    description: 'Country and city activity for the chosen region lens.',
                    columns: ['Country', 'City', 'Users'],
                    rows: regionalAnalytics.geography.cities
                        .slice(0, 10)
                        .map((item) => [item.country, item.city, `${item.users}`]),
                };
            case 'retention':
                return {
                    title: 'Retention drill-down',
                    description: 'Weekly cohort retention and churn for return-path monitoring.',
                    columns: ['Cohort', 'Users', 'Week 1 retention', 'Churn'],
                    rows: regionalAnalytics.retention.weekly.rows
                        .slice(-8)
                        .map((item) => [
                            item.cohort,
                            `${item.users}`,
                            formatPercent(item.retention[1] ?? 0),
                            formatPercent(item.churnRate),
                        ]),
                };
            case 'quality':
                return {
                    title: 'Health drill-down',
                    description: 'Field completeness used to assess dashboard trustworthiness.',
                    columns: ['Field', 'Present', 'Missing', 'Completeness'],
                    rows: regionalAnalytics.dataQuality.fields
                        .slice(0, 10)
                        .map((item) => [
                            item.field,
                            `${item.present}`,
                            `${item.missing}`,
                            formatPercent(item.completeness),
                        ]),
                };
            case 'insights':
            default:
                return {
                    title: 'Guided insights',
                    description: 'Onboarding guidance, glossary, and AI-generated recommendations.',
                    columns: ['Item', 'Detail'],
                    rows: [
                        ...aiNarrative.map((item) => ['AI insight', item]),
                        ...GLOSSARY_ITEMS.slice(0, 3).map((item) => [item.term, item.definition]),
                    ],
                };
        }
    }, [activeDetail, aiNarrative, analytics.overview, analytics.trends, regionalAnalytics]);

    const wrapperClass = highContrast
        ? 'bg-[#FFFDF9] text-[#2E192B]'
        : 'bg-[radial-gradient(circle_at_top_right,rgba(255,248,235,0.45),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(234,228,236,0.5),transparent_28%),linear-gradient(180deg,#FFFDFA_0%,#FAF5EE_100%)] text-[#2E192B]';
    const copyScaleClass = fontScale === 'large' ? 'text-[1.04rem]' : 'text-base';

    const toggleSection = (section: SectionId) => {
        setVisibleSections((prev) =>
            prev.includes(section) ? prev.filter((item) => item !== section) : [...prev, section]
        );
    };

    return (
        <div className={`${wrapperClass} ${copyScaleClass} rounded-[2rem] p-1`}>
            <div className="space-y-6">
                <Surface className="p-6 sm:p-8">
                    <SectionHeading
                        eyebrow="Premium admin analytics"
                        title={lensCopy.title}
                        description={`${lensCopy.subtitle} ${segmentCopy.description}`}
                        help="Designed for executives and non-technical operators."
                        actions={
                            <>
                                <FilterChip
                                    active={highContrast}
                                    onClick={() => setHighContrast((prev) => !prev)}
                                >
                                    High contrast
                                </FilterChip>
                                <FilterChip
                                    active={fontScale === 'large'}
                                    onClick={() =>
                                        setFontScale((prev) =>
                                            prev === 'large' ? 'comfortable' : 'large'
                                        )
                                    }
                                >
                                    Scalable type
                                </FilterChip>
                            </>
                        }
                    />

                    <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(300px,0.9fr)]">
                        <div className="space-y-4">
                            <div
                                ref={filtersRef}
                                tabIndex={-1}
                                className="grid gap-3 rounded-[1.5rem] border border-white/60 bg-white/70 p-4 shadow-sm sm:grid-cols-2 xl:grid-cols-6"
                            >
                                <label className="flex items-center gap-2 rounded-full border border-[rgba(206,163,120,0.24)] bg-white px-3 py-2 xl:col-span-2">
                                    <Search className="h-4 w-4 text-[#B8845A]" aria-hidden="true" />
                                    <input
                                        ref={searchRef}
                                        type="search"
                                        value={searchQuery}
                                        onChange={(event) => setSearchQuery(event.target.value)}
                                        placeholder="Search channels, geographies, or terms"
                                        className="w-full bg-transparent text-sm outline-none placeholder:text-[rgba(46,25,43,0.45)]"
                                        aria-label="Search dashboard terms"
                                    />
                                </label>
                                <select
                                    aria-label="Segment filter"
                                    value={segment}
                                    onChange={(event) =>
                                        setSegment(event.target.value as SegmentFilter)
                                    }
                                    className="rounded-full border border-[rgba(206,163,120,0.24)] bg-white px-3 py-2 text-sm text-[#2E192B] outline-none"
                                >
                                    <option value="all">All summaries</option>
                                    <option value="acquisition">Acquisition</option>
                                    <option value="engagement">Engagement</option>
                                    <option value="retention">Retention</option>
                                    <option value="operations">Operations</option>
                                </select>
                                <select
                                    aria-label="Region filter"
                                    value={region}
                                    onChange={(event) => setRegion(event.target.value)}
                                    className="rounded-full border border-[rgba(206,163,120,0.24)] bg-white px-3 py-2 text-sm text-[#2E192B] outline-none"
                                >
                                    {regionOptions.map((option) => (
                                        <option key={option} value={option}>
                                            {option === 'all' ? 'All regions' : option}
                                        </option>
                                    ))}
                                </select>
                                <select
                                    aria-label="User role lens"
                                    value={roleLens}
                                    onChange={(event) =>
                                        setRoleLens(event.target.value as UserRoleLens)
                                    }
                                    className="rounded-full border border-[rgba(206,163,120,0.24)] bg-white px-3 py-2 text-sm text-[#2E192B] outline-none"
                                >
                                    <option value="executive">Executive lens</option>
                                    <option value="marketing">Marketing lens</option>
                                    <option value="operations">Operations lens</option>
                                    <option value="product">Product lens</option>
                                </select>
                                <button
                                    type="button"
                                    onClick={() => setShowAdvanced((prev) => !prev)}
                                    className="inline-flex items-center justify-center gap-2 rounded-full border border-[rgba(206,163,120,0.24)] bg-white px-3 py-2 text-sm text-[#2E192B] transition-colors hover:bg-[rgba(206,163,120,0.08)]"
                                >
                                    <Settings2 className="h-4 w-4" aria-hidden="true" />
                                    Advanced
                                </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                {[7, 30, 90].map((days) => (
                                    <FilterChip key={days} onClick={() => onQuickRange(days)}>
                                        {days} days
                                    </FilterChip>
                                ))}
                                <label className="inline-flex items-center gap-2 rounded-full border border-[rgba(206,163,120,0.24)] bg-white px-3 py-2 text-sm text-[#2E192B]">
                                    <span>From</span>
                                    <input
                                        type="date"
                                        value={startDate}
                                        onChange={(event) => onStartDateChange(event.target.value)}
                                        className="bg-transparent outline-none"
                                    />
                                </label>
                                <label className="inline-flex items-center gap-2 rounded-full border border-[rgba(206,163,120,0.24)] bg-white px-3 py-2 text-sm text-[#2E192B]">
                                    <span>To</span>
                                    <input
                                        type="date"
                                        value={endDate}
                                        onChange={(event) => onEndDateChange(event.target.value)}
                                        className="bg-transparent outline-none"
                                    />
                                </label>
                            </div>

                            {showAdvanced ? (
                                <div className="grid gap-4 rounded-[1.5rem] border border-[rgba(206,163,120,0.18)] bg-white/75 p-4 lg:grid-cols-[minmax(0,1fr)_260px]">
                                    <div>
                                        <p className="text-sm font-medium text-[#2E192B]">
                                            Dashboard customization
                                        </p>
                                        <p className="mt-1 text-sm text-[rgba(46,25,43,0.62)]">
                                            Choose which sections stay visible. Changes are safe,
                                            reversible, and preserve the global design system.
                                        </p>
                                        <div className="mt-4 grid gap-2 sm:grid-cols-2">
                                            {NAV_ITEMS.map((item) => (
                                                <label
                                                    key={item.id}
                                                    className="inline-flex items-center gap-2 rounded-2xl border border-[rgba(206,163,120,0.18)] bg-white px-3 py-2 text-sm"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={visibleSections.includes(item.id)}
                                                        onChange={() => toggleSection(item.id)}
                                                        className="h-4 w-4 rounded border-[rgba(206,163,120,0.38)] text-[#775262] focus:ring-[#B8845A]"
                                                    />
                                                    {item.label}
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="space-y-3 rounded-[1.5rem] border border-white/80 bg-[rgba(119,82,98,0.06)] p-4">
                                        <p className="text-sm font-medium text-[#2E192B]">
                                            Safe actions
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setVisibleSections(DEFAULT_VISIBLE_SECTIONS)
                                            }
                                            className="w-full rounded-full border border-[rgba(206,163,120,0.28)] bg-white px-4 py-2 text-sm text-[#2E192B]"
                                        >
                                            Restore default layout
                                        </button>
                                        <button
                                            type="button"
                                            onClick={onExportCsv}
                                            className="w-full rounded-full border border-[rgba(206,163,120,0.28)] bg-white px-4 py-2 text-sm text-[#2E192B]"
                                        >
                                            Export CSV snapshot
                                        </button>
                                        <button
                                            type="button"
                                            onClick={onExportPdf}
                                            className="w-full rounded-full border border-[rgba(206,163,120,0.28)] bg-white px-4 py-2 text-sm text-[#2E192B]"
                                        >
                                            Export PDF summary
                                        </button>
                                    </div>
                                </div>
                            ) : null}
                        </div>

                        <div className="rounded-[1.75rem] border border-[rgba(206,163,120,0.18)] bg-white/75 p-5">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[rgba(46,25,43,0.55)]">
                                At a glance
                            </p>
                            <div className="mt-3 flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-3xl font-semibold tracking-[-0.03em] text-[#2E192B]">
                                        {formatCompactNumber(forecast.actual)}
                                    </p>
                                    <p className="mt-1 text-sm text-[rgba(46,25,43,0.62)]">
                                        Actual visitors in the recent seven-day window
                                    </p>
                                </div>
                                <div className="rounded-full bg-[rgba(206,163,120,0.12)] px-3 py-2 text-sm text-[#2E192B]">
                                    {forecast.direction === 'up'
                                        ? 'Ahead of forecast'
                                        : forecast.direction === 'down'
                                          ? 'Below forecast'
                                          : 'On forecast'}
                                </div>
                            </div>
                            <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-[rgba(46,25,43,0.68)]">
                                <div className="rounded-2xl bg-[rgba(119,82,98,0.06)] p-3">
                                    <p className="text-[11px] uppercase tracking-[0.18em]">
                                        Forecast
                                    </p>
                                    <p className="mt-2 text-xl font-semibold text-[#2E192B]">
                                        {formatCompactNumber(forecast.forecast)}
                                    </p>
                                </div>
                                <div className="rounded-2xl bg-[rgba(206,163,120,0.12)] p-3">
                                    <p className="text-[11px] uppercase tracking-[0.18em]">
                                        Variance
                                    </p>
                                    <p className="mt-2 text-xl font-semibold text-[#2E192B]">
                                        {forecast.delta > 0 ? '+' : ''}
                                        {formatCompactNumber(forecast.delta)}
                                    </p>
                                </div>
                            </div>
                            <div className="mt-4 space-y-2 text-sm text-[rgba(46,25,43,0.68)]">
                                {lensCopy.emphasis.map((item) => (
                                    <div key={item} className="flex items-center gap-2">
                                        <span
                                            className="h-2 w-2 rounded-full bg-[#CEA378]"
                                            aria-hidden="true"
                                        />
                                        {item}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </Surface>

                {visibleSections.includes('overview') ? (
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                        {kpiCards.map((card) => (
                            <KpiCard
                                key={card.id}
                                label={card.label}
                                value={card.value}
                                helper={card.helper}
                                sparkline={card.sparkline}
                                tone={card.tone}
                                onClick={() => setActiveDetail('overview')}
                            />
                        ))}
                    </div>
                ) : null}

                <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,0.85fr)]">
                    <div className="space-y-6">
                        {visibleSections.includes('trends') ? (
                            <Surface className="p-6 sm:p-7">
                                <SectionHeading
                                    eyebrow="Trend story"
                                    title={segmentCopy.title}
                                    description="A restrained line and area view of visitor momentum and page depth over time."
                                    actions={
                                        <button
                                            type="button"
                                            onClick={() => setActiveDetail('trends')}
                                            className="rounded-full border border-[rgba(206,163,120,0.28)] bg-white px-3 py-2 text-sm text-[#2E192B]"
                                        >
                                            View details
                                        </button>
                                    }
                                />
                                <div className="mt-6">
                                    <DualLineChart
                                        data={analytics.trends.map((item) => ({
                                            date: item.date,
                                            visitors: item.visitors,
                                            pageViews: item.pageViews,
                                        }))}
                                        firstKey="visitors"
                                        secondKey="pageViews"
                                        firstLabel="Visitors"
                                        secondLabel="Page views"
                                        firstColor="#775262"
                                        secondColor="#CEA378"
                                    />
                                </div>
                            </Surface>
                        ) : null}

                        {visibleSections.includes('acquisition') ? (
                            <Surface className="p-6 sm:p-7">
                                <SectionHeading
                                    eyebrow="Acquisition and landing"
                                    title="Channel quality and landing intent"
                                    description="Traffic sources, landing pages, and organic momentum arranged for quick scanning."
                                    actions={
                                        <button
                                            type="button"
                                            onClick={() => setActiveDetail('acquisition')}
                                            className="rounded-full border border-[rgba(206,163,120,0.28)] bg-white px-3 py-2 text-sm text-[#2E192B]"
                                        >
                                            View details
                                        </button>
                                    }
                                />
                                <div className="mt-6 grid gap-6 lg:grid-cols-2">
                                    <div className="space-y-4">
                                        <p className="text-sm font-medium text-[#2E192B]">
                                            Top traffic sources
                                        </p>
                                        <HorizontalBarList rows={trafficRows} valueKey="sessions" />
                                    </div>
                                    <div className="space-y-4">
                                        <p className="text-sm font-medium text-[#2E192B]">
                                            Top landing pages
                                        </p>
                                        <HorizontalBarList rows={landingRows} valueKey="sessions" />
                                    </div>
                                </div>
                                <div className="mt-6 rounded-[1.5rem] border border-white/70 bg-white/70 p-4">
                                    <DualLineChart
                                        data={regionalAnalytics.organicTraffic.map((item) => ({
                                            date: item.date,
                                            sessions: item.sessions,
                                            conversions: item.conversions,
                                        }))}
                                        firstKey="sessions"
                                        secondKey="conversions"
                                        firstLabel="Organic sessions"
                                        secondLabel="Organic conversions"
                                        firstColor="#5B3B4A"
                                        secondColor="#C9935A"
                                    />
                                </div>
                            </Surface>
                        ) : null}

                        {visibleSections.includes('geography') ? (
                            <Surface className="p-6 sm:p-7">
                                <SectionHeading
                                    eyebrow="Geography"
                                    title="Regional distribution and intensity"
                                    description="A clean heat-style overview of where attention is concentrated, with a regional filter for contextual drill-downs."
                                    actions={
                                        <button
                                            type="button"
                                            onClick={() => setActiveDetail('geography')}
                                            className="rounded-full border border-[rgba(206,163,120,0.28)] bg-white px-3 py-2 text-sm text-[#2E192B]"
                                        >
                                            View details
                                        </button>
                                    }
                                />
                                <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
                                    <HeatGrid rows={geographyRows} label="Activity heatmap" />
                                    <div className="rounded-[1.5rem] border border-white/70 bg-white/75 p-4">
                                        <p className="text-sm font-medium text-[#2E192B]">
                                            Top countries
                                        </p>
                                        <div className="mt-4 space-y-3">
                                            {regionalAnalytics.geography.countries
                                                .slice(0, 6)
                                                .map((item) => (
                                                    <div
                                                        key={item.country}
                                                        className="flex items-center justify-between gap-3 text-sm"
                                                    >
                                                        <span>{item.country}</span>
                                                        <span className="text-[rgba(46,25,43,0.68)]">
                                                            {item.users.toLocaleString()} users ·{' '}
                                                            {formatPercent(item.percentage)}
                                                        </span>
                                                    </div>
                                                ))}
                                        </div>
                                    </div>
                                </div>
                            </Surface>
                        ) : null}
                    </div>

                    <div className="space-y-6">
                        {visibleSections.includes('quality') ? (
                            <Surface className="p-6">
                                <SectionHeading
                                    eyebrow="Health indicators"
                                    title="Confidence and operational health"
                                    description="Simple status language with clear accents for good, watch, and critical states."
                                    actions={
                                        <button
                                            type="button"
                                            onClick={() => setActiveDetail('quality')}
                                            className="rounded-full border border-[rgba(206,163,120,0.28)] bg-white px-3 py-2 text-sm text-[#2E192B]"
                                        >
                                            View details
                                        </button>
                                    }
                                />
                                <div className="mt-5 space-y-3">
                                    {healthStatuses.map((item) => {
                                        const toneClasses =
                                            item.tone === 'good'
                                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                                : item.tone === 'watch'
                                                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                                                  : 'border-rose-200 bg-rose-50 text-rose-800';
                                        return (
                                            <div
                                                key={item.id}
                                                className={`rounded-[1.5rem] border p-4 ${toneClasses}`}
                                            >
                                                <div className="flex items-center justify-between gap-3">
                                                    <p className="font-medium">{item.label}</p>
                                                    <p className="text-lg font-semibold">
                                                        {item.value}
                                                    </p>
                                                </div>
                                                <p className="mt-2 text-sm opacity-85">
                                                    {item.helper}
                                                </p>
                                            </div>
                                        );
                                    })}
                                </div>
                                <div className="mt-6 rounded-[1.5rem] border border-white/80 bg-white/80 p-4">
                                    <p className="text-sm font-medium text-[#2E192B]">
                                        Realtime activity
                                    </p>
                                    <div className="mt-3 space-y-2">
                                        {regionalAnalytics.realtime.activePages
                                            .slice(0, 6)
                                            .map((item) => (
                                                <div
                                                    key={item.path}
                                                    className="flex items-center justify-between gap-3 text-sm text-[rgba(46,25,43,0.72)]"
                                                >
                                                    <span className="truncate">{item.path}</span>
                                                    <span className="font-medium text-[#2E192B]">
                                                        {item.users}
                                                    </span>
                                                </div>
                                            ))}
                                    </div>
                                </div>
                            </Surface>
                        ) : null}

                        {visibleSections.includes('audience') ? (
                            <Surface className="p-6">
                                <SectionHeading
                                    eyebrow="Audience mix"
                                    title="Device and browser distribution"
                                    description="A calm, readable distribution view for device and browser composition."
                                    actions={
                                        <button
                                            type="button"
                                            onClick={() => setActiveDetail('audience')}
                                            className="rounded-full border border-[rgba(206,163,120,0.28)] bg-white px-3 py-2 text-sm text-[#2E192B]"
                                        >
                                            View details
                                        </button>
                                    }
                                />
                                <div className="mt-6 space-y-6">
                                    <DonutChart title="Devices" data={audienceDeviceRows} />
                                    <DonutChart title="Browsers" data={audienceBrowserRows} />
                                </div>
                            </Surface>
                        ) : null}

                        {visibleSections.includes('retention') ? (
                            <Surface className="p-6">
                                <SectionHeading
                                    eyebrow="Retention"
                                    title="Weekly cohort retention"
                                    description="Cohort rows highlight where repeat attention is strengthening or fading."
                                    actions={
                                        <button
                                            type="button"
                                            onClick={() => setActiveDetail('retention')}
                                            className="rounded-full border border-[rgba(206,163,120,0.28)] bg-white px-3 py-2 text-sm text-[#2E192B]"
                                        >
                                            View details
                                        </button>
                                    }
                                />
                                <div className="mt-6 space-y-3">
                                    {retentionRows.map((item) => (
                                        <div
                                            key={item.cohort}
                                            className="space-y-2 rounded-[1.5rem] border border-white/80 bg-white/80 p-4"
                                        >
                                            <div className="flex items-center justify-between gap-3 text-sm">
                                                <span className="font-medium text-[#2E192B]">
                                                    {item.cohort}
                                                </span>
                                                <span className="text-[rgba(46,25,43,0.62)]">
                                                    {item.users} users
                                                </span>
                                            </div>
                                            <div className="grid grid-cols-4 gap-2">
                                                {item.retention.slice(0, 4).map((value, index) => (
                                                    <div
                                                        key={`${item.cohort}-${index}`}
                                                        className="rounded-xl px-2 py-3 text-center text-xs font-medium text-white"
                                                        style={{
                                                            backgroundColor: `rgba(119,82,98,${(0.22 + value / 120).toFixed(2)})`,
                                                        }}
                                                    >
                                                        <div>W{index}</div>
                                                        <div className="mt-1">
                                                            {formatPercent(value)}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </Surface>
                        ) : null}
                    </div>
                </div>

                {visibleSections.includes('templates') ? (
                    <Surface className="p-6 sm:p-7">
                        <SectionHeading
                            eyebrow="Ready-to-use dashboards"
                            title="Templates and sample scenarios"
                            description="Prepared templates help teams expand the system safely when more business data bindings become available."
                            actions={
                                <button
                                    type="button"
                                    onClick={() => setActiveDetail('insights')}
                                    className="rounded-full border border-[rgba(206,163,120,0.28)] bg-white px-3 py-2 text-sm text-[#2E192B]"
                                >
                                    View details
                                </button>
                            }
                        />
                        <div className="mt-6 grid gap-4 lg:grid-cols-4">
                            {DASHBOARD_TEMPLATES.map((template) => (
                                <article
                                    key={template.id}
                                    className="rounded-[1.75rem] border border-white/80 bg-white/80 p-5 shadow-sm"
                                >
                                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[rgba(46,25,43,0.55)]">
                                        {template.audience}
                                    </p>
                                    <h3 className="mt-3 text-lg font-semibold tracking-[-0.02em] text-[#2E192B]">
                                        {template.title}
                                    </h3>
                                    <p className="mt-2 text-sm leading-6 text-[rgba(46,25,43,0.68)]">
                                        {template.scenario}
                                    </p>
                                    <ul className="mt-4 space-y-2 text-sm text-[rgba(46,25,43,0.72)]">
                                        {template.metrics.map((metric) => (
                                            <li key={metric} className="flex items-center gap-2">
                                                <span
                                                    className="h-2 w-2 rounded-full bg-[#CEA378]"
                                                    aria-hidden="true"
                                                />
                                                {metric}
                                            </li>
                                        ))}
                                    </ul>
                                </article>
                            ))}
                        </div>
                    </Surface>
                ) : null}

                <Surface className="p-6 sm:p-7">
                    <SectionHeading
                        eyebrow="Contextual drill-down"
                        title={detailTable.title}
                        description={detailTable.description}
                        actions={
                            <div className="flex flex-wrap gap-2">
                                {(
                                    [
                                        'overview',
                                        'trends',
                                        'acquisition',
                                        'audience',
                                        'geography',
                                        'retention',
                                        'quality',
                                        'insights',
                                    ] as DetailPanelId[]
                                ).map((item) => (
                                    <FilterChip
                                        key={item}
                                        active={activeDetail === item}
                                        onClick={() => setActiveDetail(item)}
                                    >
                                        {item}
                                    </FilterChip>
                                ))}
                            </div>
                        }
                    />
                    <div className="mt-6">
                        <DetailTable
                            caption={detailTable.title}
                            columns={detailTable.columns}
                            rows={detailTable.rows}
                        />
                    </div>
                </Surface>

                <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
                    <Surface className="p-6 sm:p-7">
                        <SectionHeading
                            eyebrow="Onboarding and inline help"
                            title="Guided setup for non-technical admins"
                            description="A progressive help layer covering setup, tooltips, keyboard shortcuts, glossary, FAQs, and safe defaults."
                            actions={
                                <button
                                    type="button"
                                    onClick={() => setHelpOpen((prev) => !prev)}
                                    className="inline-flex items-center gap-2 rounded-full border border-[rgba(206,163,120,0.28)] bg-white px-3 py-2 text-sm text-[#2E192B]"
                                >
                                    <HelpCircle className="h-4 w-4" aria-hidden="true" />
                                    {helpOpen ? 'Hide help' : 'Show help'}
                                </button>
                            }
                        />
                        <div className="mt-6 grid gap-4 lg:grid-cols-2">
                            <div className="rounded-[1.5rem] border border-white/80 bg-white/80 p-5">
                                <p className="text-sm font-medium text-[#2E192B]">Guided setup</p>
                                <ol className="mt-4 space-y-3 text-sm text-[rgba(46,25,43,0.72)]">
                                    <li>
                                        1. Pick the time range that matches your reporting window.
                                    </li>
                                    <li>
                                        2. Choose a role lens so the narrative matches your decision
                                        context.
                                    </li>
                                    <li>
                                        3. Use the region filter for local drill-downs or keep “All
                                        regions” for totals.
                                    </li>
                                    <li>
                                        4. Open the advanced panel only when you need exports or
                                        layout customization.
                                    </li>
                                </ol>
                            </div>
                            <div className="rounded-[1.5rem] border border-white/80 bg-white/80 p-5">
                                <p className="text-sm font-medium text-[#2E192B]">
                                    Keyboard shortcuts
                                </p>
                                <div className="mt-4 space-y-2 text-sm text-[rgba(46,25,43,0.72)]">
                                    <div className="flex items-center justify-between gap-3">
                                        <span>Search</span>
                                        <kbd className="rounded bg-[rgba(46,25,43,0.08)] px-2 py-1 text-xs">
                                            /
                                        </kbd>
                                    </div>
                                    <div className="flex items-center justify-between gap-3">
                                        <span>Refresh</span>
                                        <kbd className="rounded bg-[rgba(46,25,43,0.08)] px-2 py-1 text-xs">
                                            R
                                        </kbd>
                                    </div>
                                    <div className="flex items-center justify-between gap-3">
                                        <span>Toggle help</span>
                                        <kbd className="rounded bg-[rgba(46,25,43,0.08)] px-2 py-1 text-xs">
                                            ?
                                        </kbd>
                                    </div>
                                    <div className="flex items-center justify-between gap-3">
                                        <span>Focus filters</span>
                                        <kbd className="rounded bg-[rgba(46,25,43,0.08)] px-2 py-1 text-xs">
                                            F
                                        </kbd>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {helpOpen ? (
                            <div className="mt-6 grid gap-4 lg:grid-cols-2">
                                <div className="rounded-[1.5rem] border border-white/80 bg-white/80 p-5">
                                    <div className="flex items-center gap-2">
                                        <BookOpen
                                            className="h-4 w-4 text-[#B8845A]"
                                            aria-hidden="true"
                                        />
                                        <p className="text-sm font-medium text-[#2E192B]">
                                            Glossary
                                        </p>
                                    </div>
                                    <div className="mt-4 space-y-3 text-sm text-[rgba(46,25,43,0.72)]">
                                        {GLOSSARY_ITEMS.map((item) => (
                                            <details
                                                key={item.term}
                                                className="rounded-2xl border border-[rgba(206,163,120,0.18)] bg-white px-4 py-3"
                                            >
                                                <summary className="cursor-pointer font-medium text-[#2E192B]">
                                                    {item.term}
                                                </summary>
                                                <p className="mt-2 leading-6">{item.definition}</p>
                                            </details>
                                        ))}
                                    </div>
                                </div>
                                <div className="rounded-[1.5rem] border border-white/80 bg-white/80 p-5">
                                    <div className="flex items-center gap-2">
                                        <Keyboard
                                            className="h-4 w-4 text-[#B8845A]"
                                            aria-hidden="true"
                                        />
                                        <p className="text-sm font-medium text-[#2E192B]">FAQ</p>
                                    </div>
                                    <div className="mt-4 space-y-3 text-sm text-[rgba(46,25,43,0.72)]">
                                        {FAQ_ITEMS.map((item) => (
                                            <details
                                                key={item.question}
                                                className="rounded-2xl border border-[rgba(206,163,120,0.18)] bg-white px-4 py-3"
                                            >
                                                <summary className="cursor-pointer font-medium text-[#2E192B]">
                                                    {item.question}
                                                </summary>
                                                <p className="mt-2 leading-6">{item.answer}</p>
                                            </details>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ) : null}
                    </Surface>

                    <Surface className="p-6 sm:p-7">
                        <SectionHeading
                            eyebrow="Insight companion"
                            title="AI, status cues, and next actions"
                            description="A refined side panel for guided interpretation, safe defaults, and exportable insight summaries."
                        />
                        <div className="mt-6 space-y-4">
                            <div className="rounded-[1.5rem] border border-[rgba(206,163,120,0.18)] bg-white/80 p-5">
                                <div className="flex items-center justify-between gap-3">
                                    <div>
                                        <p className="text-sm font-medium text-[#2E192B]">
                                            AI summary
                                        </p>
                                        <p className="mt-1 text-sm text-[rgba(46,25,43,0.62)]">
                                            Use as a guided interpretation layer, not a replacement
                                            for the raw numbers.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={onGenerateAiReport}
                                        disabled={aiLoading}
                                        className="inline-flex items-center gap-2 rounded-full border border-[rgba(206,163,120,0.28)] bg-white px-3 py-2 text-sm text-[#2E192B] disabled:opacity-60"
                                    >
                                        <Sparkles
                                            className="h-4 w-4 text-[#B8845A]"
                                            aria-hidden="true"
                                        />
                                        {aiLoading ? 'Generating…' : 'Generate'}
                                    </button>
                                </div>
                                {aiError ? (
                                    <p className="mt-4 text-sm text-rose-700">{aiError}</p>
                                ) : aiNarrative.length ? (
                                    <div className="mt-4 space-y-3 text-sm text-[rgba(46,25,43,0.72)]">
                                        {aiNarrative.map((item, index) => (
                                            <p
                                                key={`${item}-${index}`}
                                                className="rounded-2xl bg-[rgba(206,163,120,0.08)] px-4 py-3"
                                            >
                                                {item}
                                            </p>
                                        ))}
                                        <div className="flex flex-wrap gap-2 pt-2">
                                            <button
                                                type="button"
                                                onClick={onCopyAiReport}
                                                className="rounded-full border border-[rgba(206,163,120,0.28)] bg-white px-3 py-2 text-sm text-[#2E192B]"
                                            >
                                                Copy summary
                                            </button>
                                            <button
                                                type="button"
                                                onClick={onExportAiReport}
                                                className="rounded-full border border-[rgba(206,163,120,0.28)] bg-white px-3 py-2 text-sm text-[#2E192B]"
                                            >
                                                Export AI brief
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <p className="mt-4 text-sm text-[rgba(46,25,43,0.55)]">
                                        No AI summary yet. Generate one when you need an
                                        executive-ready narrative.
                                    </p>
                                )}
                                {aiGeneratedAt ? (
                                    <p className="mt-3 text-xs text-[rgba(46,25,43,0.55)]">
                                        Generated {aiGeneratedAt}
                                    </p>
                                ) : null}
                            </div>

                            <div className="rounded-[1.5rem] border border-[rgba(206,163,120,0.18)] bg-white/80 p-5">
                                <p className="text-sm font-medium text-[#2E192B]">
                                    Navigation taxonomy
                                </p>
                                <div className="mt-4 flex flex-wrap gap-2">
                                    {NAV_ITEMS.map((item) => (
                                        <FilterChip
                                            key={item.id}
                                            onClick={() =>
                                                setActiveDetail(
                                                    item.id === 'quality'
                                                        ? 'quality'
                                                        : item.id === 'templates'
                                                          ? 'insights'
                                                          : item.id
                                                )
                                            }
                                        >
                                            {item.label}
                                        </FilterChip>
                                    ))}
                                </div>
                            </div>

                            <div className="rounded-[1.5rem] border border-[rgba(206,163,120,0.18)] bg-white/80 p-5">
                                <p className="text-sm font-medium text-[#2E192B]">Status accents</p>
                                <div className="mt-4 space-y-2 text-sm text-[rgba(46,25,43,0.72)]">
                                    <div className="flex items-center gap-2">
                                        <span className="h-3 w-3 rounded-full bg-emerald-500" />{' '}
                                        Good: performing within healthy bounds
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="h-3 w-3 rounded-full bg-amber-500" />{' '}
                                        Watch: requires attention, not urgent
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="h-3 w-3 rounded-full bg-rose-500" />{' '}
                                        Critical: likely needs immediate follow-up
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-[1.5rem] border border-[rgba(206,163,120,0.18)] bg-white/80 p-5">
                                <p className="text-sm font-medium text-[#2E192B]">Quick actions</p>
                                <div className="mt-4 grid gap-2">
                                    <button
                                        type="button"
                                        onClick={onRefresh}
                                        className="inline-flex items-center justify-center gap-2 rounded-full border border-[rgba(206,163,120,0.28)] bg-white px-4 py-2 text-sm text-[#2E192B]"
                                    >
                                        <RefreshCw
                                            className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
                                            aria-hidden="true"
                                        />{' '}
                                        Refresh data
                                    </button>
                                    <button
                                        type="button"
                                        onClick={onExportCsv}
                                        className="inline-flex items-center justify-center gap-2 rounded-full border border-[rgba(206,163,120,0.28)] bg-white px-4 py-2 text-sm text-[#2E192B]"
                                    >
                                        <Download className="h-4 w-4" aria-hidden="true" /> Export
                                        CSV
                                    </button>
                                    <button
                                        type="button"
                                        onClick={onExportPdf}
                                        className="inline-flex items-center justify-center gap-2 rounded-full border border-[rgba(206,163,120,0.28)] bg-white px-4 py-2 text-sm text-[#2E192B]"
                                    >
                                        <LineChart className="h-4 w-4" aria-hidden="true" /> Export
                                        PDF
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setActiveDetail('geography')}
                                        className="inline-flex items-center justify-center gap-2 rounded-full border border-[rgba(206,163,120,0.28)] bg-white px-4 py-2 text-sm text-[#2E192B]"
                                    >
                                        <Map className="h-4 w-4" aria-hidden="true" /> Open
                                        geography drill-down
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowAdvanced((prev) => !prev)}
                                        className="inline-flex items-center justify-center gap-2 rounded-full border border-[rgba(206,163,120,0.28)] bg-white px-4 py-2 text-sm text-[#2E192B]"
                                    >
                                        <LayoutGrid className="h-4 w-4" aria-hidden="true" />{' '}
                                        {showAdvanced ? 'Hide' : 'Show'} advanced options
                                    </button>
                                </div>
                            </div>
                        </div>
                    </Surface>
                </div>
            </div>
        </div>
    );
}
