import { useEffect, useMemo, useState } from 'react';
import {
    Activity,
    AlertCircle,
    Calendar,
    Copy,
    Download,
    RefreshCw,
    Sparkles,
    Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { adminApi, type AnalyticsAiReport, type WebAnalyticsData } from '@/services/adminApi';

type RetentionPeriodKey = 'daily' | 'weekly' | 'monthly';

function formatDuration(totalSeconds: number): string {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}m ${seconds}s`;
}

function formatSourceName(source: string): string {
    return source
        .split(/[_\s-]+/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
}

function OverviewCard({
    label,
    value,
    description,
    icon: Icon,
}: {
    label: string;
    value: string;
    description?: string;
    icon: typeof Users;
}) {
    return (
        <div className="bg-white border border-[#E8ECF0] rounded-xl p-4 shadow-[0_1px_4px_rgba(45,65,90,0.08)]">
            <div className="flex items-center justify-between">
                <p className="text-xs uppercase tracking-widest text-[#5A6A7E] font-semibold">
                    {label}
                </p>
                <Icon className="w-4 h-4 text-[#1D5394]" />
            </div>
            <p className="text-2xl font-bold text-[#1A2332] mt-3">{value}</p>
            {description ? <p className="text-xs text-[#8FA0B4] mt-1">{description}</p> : null}
        </div>
    );
}

function LineChart({
    data,
}: {
    data: Array<{ date: string; visitors: number; pageViews: number }>;
}) {
    if (!data.length) {
        return <div className="text-sm text-[#8FA0B4]">No trend data available.</div>;
    }

    const width = 760;
    const height = 220;
    const padding = 24;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;
    const maxValue = Math.max(1, ...data.flatMap((entry) => [entry.visitors, entry.pageViews]));

    const toPath = (selector: 'visitors' | 'pageViews') =>
        data
            .map((entry, index) => {
                const x = padding + (index / Math.max(1, data.length - 1)) * chartWidth;
                const y = padding + chartHeight - (entry[selector] / maxValue) * chartHeight;
                return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
            })
            .join(' ');

    return (
        <div>
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-[220px]">
                <rect x="0" y="0" width={width} height={height} fill="transparent" />
                <path d={toPath('visitors')} fill="none" stroke="#1D5394" strokeWidth="2.5" />
                <path d={toPath('pageViews')} fill="none" stroke="#CEA277" strokeWidth="2.5" />
            </svg>
            <div className="mt-3 flex items-center gap-4 text-xs text-[#5A6A7E]">
                <span className="inline-flex items-center gap-2">
                    <span className="w-3 h-[2px] bg-[#1D5394]" /> Visitors
                </span>
                <span className="inline-flex items-center gap-2">
                    <span className="w-3 h-[2px] bg-[#CEA277]" /> Page Views
                </span>
            </div>
        </div>
    );
}

function BarChart({
    data,
}: {
    data: Array<{ source: string; sessions: number; conversions: number; conversionRate: number }>;
}) {
    const maxSessions = Math.max(1, ...data.map((item) => item.sessions));

    return (
        <div className="space-y-3">
            {data.map((item) => (
                <div key={item.source}>
                    <div className="flex items-center justify-between text-sm mb-1">
                        <span className="text-[#1A2332] font-medium">
                            {formatSourceName(item.source)}
                        </span>
                        <span className="text-[#5A6A7E]">
                            {item.sessions} sessions · {item.conversionRate}% CR
                        </span>
                    </div>
                    <div className="h-2.5 bg-[#EAF1FB] rounded-full overflow-hidden">
                        <div
                            className="h-full bg-[#1D5394] rounded-full"
                            style={{
                                width: `${Math.max(6, (item.sessions / maxSessions) * 100)}%`,
                            }}
                        />
                    </div>
                </div>
            ))}
        </div>
    );
}

function DonutChart({
    data,
    title,
}: {
    data: Array<{ name: string; percentage: number }>;
    title: string;
}) {
    if (!data.length) {
        return (
            <div className="bg-white border border-[#E8ECF0] rounded-xl p-4">
                <h4 className="text-sm font-semibold text-[#1A2332] mb-2">{title}</h4>
                <p className="text-sm text-[#8FA0B4]">No data</p>
            </div>
        );
    }

    const colors = ['#1D5394', '#CEA277', '#5A6A7E', '#6B7280', '#9CA3AF', '#A78BFA'];
    let currentAngle = 0;

    const slices = data.slice(0, 6).map((item, index) => {
        const angle = (item.percentage / 100) * 360;
        const start = currentAngle;
        currentAngle += angle;

        const radius = 56;
        const innerRadius = 34;
        const cx = 70;
        const cy = 70;

        const startRadians = (Math.PI / 180) * start;
        const endRadians = (Math.PI / 180) * currentAngle;
        const x1 = cx + radius * Math.cos(startRadians);
        const y1 = cy + radius * Math.sin(startRadians);
        const x2 = cx + radius * Math.cos(endRadians);
        const y2 = cy + radius * Math.sin(endRadians);
        const x3 = cx + innerRadius * Math.cos(endRadians);
        const y3 = cy + innerRadius * Math.sin(endRadians);
        const x4 = cx + innerRadius * Math.cos(startRadians);
        const y4 = cy + innerRadius * Math.sin(startRadians);
        const largeArc = angle > 180 ? 1 : 0;

        return (
            <path
                key={item.name}
                d={`M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} L ${x3} ${y3} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${x4} ${y4} Z`}
                fill={colors[index % colors.length]}
            />
        );
    });

    return (
        <div className="bg-white border border-[#E8ECF0] rounded-xl p-4">
            <h4 className="text-sm font-semibold text-[#1A2332] mb-3">{title}</h4>
            <div className="flex items-center gap-4">
                <svg viewBox="0 0 140 140" className="w-[120px] h-[120px] flex-shrink-0">
                    {slices}
                </svg>
                <div className="space-y-1.5 text-xs">
                    {data.slice(0, 5).map((item, index) => (
                        <div key={item.name} className="flex items-center gap-2 text-[#5A6A7E]">
                            <span
                                className="w-2.5 h-2.5 rounded-full"
                                style={{ backgroundColor: colors[index % colors.length] }}
                            />
                            <span>{item.name}</span>
                            <span className="text-[#1A2332] font-medium">{item.percentage}%</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

function AdvancedListCard({
    title,
    description,
    data,
}: {
    title: string;
    description?: string;
    data: Array<{ name: string; sessions: number; conversions: number; conversionRate: number }>;
}) {
    return (
        <div className="bg-white border border-[#E8ECF0] rounded-xl p-4">
            <h4 className="text-sm font-semibold text-[#1A2332] mb-3">{title}</h4>
            {description ? <p className="text-xs text-[#8FA0B4] mb-3">{description}</p> : null}
            <div className="space-y-2">
                {data.length ? (
                    data.slice(0, 8).map((item) => (
                        <div
                            key={item.name}
                            className="flex items-center justify-between text-sm bg-[#F7F9FB] rounded-lg px-3 py-2"
                        >
                            <span className="text-[#1A2332] truncate pr-3">{item.name}</span>
                            <span className="text-[#5A6A7E] whitespace-nowrap">
                                {item.sessions} · {item.conversionRate}%
                            </span>
                        </div>
                    ))
                ) : (
                    <p className="text-sm text-[#8FA0B4]">No data</p>
                )}
            </div>
        </div>
    );
}

function SectionNote({ text }: { text: string }) {
    return <p className="text-xs text-[#8FA0B4] mt-1 mb-3">{text}</p>;
}

function DataQualityCard({
    data,
}: {
    data: {
        totalEvents: number;
        completenessScore: number;
        fields: Array<{ field: string; present: number; missing: number; completeness: number }>;
    };
}) {
    const getCompletenessClass = (value: number) => {
        if (value < 70) return 'text-red-600';
        if (value < 90) return 'text-amber-600';
        return 'text-emerald-600';
    };

    const sortedFields = [...data.fields].sort((a, b) => a.completeness - b.completeness);

    return (
        <div className="bg-white border border-[#E8ECF0] rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-semibold uppercase tracking-widest text-[#5A6A7E]">
                    Data Quality
                </h3>
                <div className="text-sm text-[#5A6A7E]">
                    <span
                        className={`font-semibold ${getCompletenessClass(data.completenessScore)}`}
                    >
                        {data.completenessScore}%
                    </span>{' '}
                    completeness
                </div>
            </div>
            <p className="text-xs text-[#8FA0B4] mb-3">
                Tracked page-view events: {data.totalEvents}
            </p>
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-left text-[#5A6A7E] border-b border-[#E8ECF0]">
                            <th className="py-2 pr-3">Field</th>
                            <th className="py-2 pr-3">Present</th>
                            <th className="py-2 pr-3">Missing</th>
                            <th className="py-2">Completeness</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sortedFields.map((row) => (
                            <tr key={row.field} className="border-b border-[#F0F3F6]">
                                <td className="py-2 pr-3 font-medium text-[#1A2332]">
                                    {row.field}
                                </td>
                                <td className="py-2 pr-3 text-[#5A6A7E]">{row.present}</td>
                                <td className="py-2 pr-3 text-[#5A6A7E]">{row.missing}</td>
                                <td
                                    className={`py-2 font-medium ${getCompletenessClass(row.completeness)}`}
                                >
                                    {row.completeness}%
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default function WebAnalyticsDashboard() {
    const { t } = useTranslation();
    const [analytics, setAnalytics] = useState<WebAnalyticsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [retentionPeriod, setRetentionPeriod] = useState<RetentionPeriodKey>('weekly');
    const [aiLoading, setAiLoading] = useState(false);
    const [aiError, setAiError] = useState<string | null>(null);
    const [aiReport, setAiReport] = useState<AnalyticsAiReport | null>(null);
    const [aiGeneratedAt, setAiGeneratedAt] = useState<string | null>(null);
    const [startDate, setStartDate] = useState<string>(() => {
        const end = new Date();
        const start = new Date();
        start.setDate(end.getDate() - 29);
        return start.toISOString().split('T')[0];
    });
    const [endDate, setEndDate] = useState<string>(() => new Date().toISOString().split('T')[0]);

    const loadAnalytics = async (isBackgroundRefresh = false) => {
        try {
            setError(null);
            if (isBackgroundRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            const response = await adminApi.getWebAnalytics({
                startDate,
                endDate,
                bypassCache: isBackgroundRefresh,
            });
            if (response.data) {
                setAnalytics(response.data);
            }
        } catch (loadError) {
            const message =
                loadError instanceof Error ? loadError.message : 'Failed to load analytics';
            setError(message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        void loadAnalytics();
    }, [startDate, endDate]);

    useEffect(() => {
        const timer = window.setInterval(() => {
            void loadAnalytics(true);
        }, 30_000);

        return () => window.clearInterval(timer);
    }, [startDate, endDate]);

    const retentionRows = useMemo(() => {
        if (!analytics) return [];
        return analytics.retention[retentionPeriod].rows;
    }, [analytics, retentionPeriod]);

    const onQuickRange = (days: number) => {
        const end = new Date();
        const start = new Date();
        start.setDate(end.getDate() - (days - 1));
        setStartDate(start.toISOString().split('T')[0]);
        setEndDate(end.toISOString().split('T')[0]);
    };

    const generateAiReport = async () => {
        if (!analytics) return;

        try {
            setAiError(null);
            setAiLoading(true);

            const response = await adminApi.generateAnalyticsReport({
                analytics,
                startDate,
                endDate,
                lang: 'en',
            });

            if (response.data?.report) {
                setAiReport(response.data.report);
                setAiGeneratedAt(response.data.generatedAt ?? new Date().toISOString());
            }
        } catch (error) {
            const message =
                error instanceof Error ? error.message : 'Failed to generate AI analytics report';
            setAiError(message);
        } finally {
            setAiLoading(false);
        }
    };

    const buildAiReportText = (report: AnalyticsAiReport) => {
        return [
            `AI Analytics Report (${startDate} - ${endDate})`,
            '',
            `Summary: ${report.summary}`,
            '',
            'Key insights:',
            ...report.keyInsights.map((item) => `- ${item}`),
            '',
            'Anomalies:',
            ...report.anomalies.map((item) => `- ${item}`),
            '',
            'Recommendations:',
            ...report.recommendations.map((item) => `- ${item}`),
            '',
            'Action plan:',
            ...report.actionPlan.map((item) => `- ${item}`),
        ].join('\n');
    };

    const copyAiReport = async () => {
        if (!aiReport) return;

        const text = buildAiReportText(aiReport);
        try {
            await navigator.clipboard.writeText(text);
        } catch {
            setAiError('Failed to copy AI report to clipboard');
        }
    };

    const exportAiReportPdf = () => {
        if (!aiReport) return;

        const win = window.open('', '_blank', 'noopener,noreferrer,width=1024,height=768');
        if (!win) return;

        const renderList = (items: string[]) =>
            items
                .map((item) => `<li>${item.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</li>`)
                .join('');

        const html = `
            <html>
                <head>
                    <title>AI Analytics Report</title>
                    <style>
                        body { font-family: Arial, sans-serif; padding: 24px; color: #1A2332; }
                        h1, h2 { margin: 0 0 10px 0; }
                        p { margin: 0 0 12px 0; line-height: 1.5; }
                        ul { margin: 0 0 14px 18px; }
                        li { margin-bottom: 6px; }
                        .meta { color: #5A6A7E; font-size: 12px; margin-bottom: 16px; }
                    </style>
                </head>
                <body>
                    <h1>AI Analytics Report</h1>
                    <p class="meta">${startDate} - ${endDate}${aiGeneratedAt ? ` · Generated: ${aiGeneratedAt}` : ''}</p>
                    <h2>Summary</h2>
                    <p>${aiReport.summary.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>
                    <h2>Key insights</h2>
                    <ul>${renderList(aiReport.keyInsights)}</ul>
                    <h2>Anomalies</h2>
                    <ul>${renderList(aiReport.anomalies)}</ul>
                    <h2>Recommendations</h2>
                    <ul>${renderList(aiReport.recommendations)}</ul>
                    <h2>Action plan</h2>
                    <ul>${renderList(aiReport.actionPlan)}</ul>
                </body>
            </html>
        `;

        win.document.open();
        win.document.write(html);
        win.document.close();
        win.focus();
        win.print();
    };

    const exportCsv = () => {
        if (!analytics) return;

        const rows: string[] = [];
        rows.push('Metric,Value');
        rows.push(`Total Visitors,${analytics.overview.totalVisitors}`);
        rows.push(`Page Views,${analytics.overview.pageViews}`);
        rows.push(
            `Average Session Duration (sec),${analytics.overview.averageSessionDurationSeconds}`
        );
        rows.push(`Bounce Rate (%),${analytics.overview.bounceRate}`);
        rows.push('');
        rows.push('Date,Visitors,Page Views');
        analytics.trends.forEach((trend) => {
            rows.push(`${trend.date},${trend.visitors},${trend.pageViews}`);
        });
        rows.push('');
        rows.push('Traffic Source,Sessions,Conversions,Conversion Rate');
        analytics.trafficSources.forEach((source) => {
            rows.push(
                `${source.source},${source.sessions},${source.conversions},${source.conversionRate}`
            );
        });
        rows.push('');
        rows.push('UTM Source,Sessions,Conversions,Conversion Rate');
        analytics.advanced.attribution.utmSources.forEach((item) => {
            rows.push(`${item.name},${item.sessions},${item.conversions},${item.conversionRate}`);
        });
        rows.push('');
        rows.push('Landing Page,Sessions,Conversions,Conversion Rate');
        analytics.advanced.journeys.landingPages.forEach((item) => {
            rows.push(`${item.name},${item.sessions},${item.conversions},${item.conversionRate}`);
        });
        rows.push('');
        rows.push('Data Quality Field,Present,Missing,Completeness');
        analytics.dataQuality.fields.forEach((item) => {
            rows.push(`${item.field},${item.present},${item.missing},${item.completeness}`);
        });

        const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `analytics-${startDate}-${endDate}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const exportPdf = () => {
        if (!analytics) return;
        const win = window.open('', '_blank', 'noopener,noreferrer,width=1024,height=768');
        if (!win) return;

        const html = `
            <html>
                <head>
                    <title>Analytics Report</title>
                    <style>
                        body { font-family: Arial, sans-serif; padding: 24px; color: #1A2332; }
                        h1 { margin-bottom: 8px; }
                        table { border-collapse: collapse; width: 100%; margin-top: 16px; }
                        th, td { border: 1px solid #d9e2ec; padding: 8px; text-align: left; }
                        th { background: #f4f6f8; }
                    </style>
                </head>
                <body>
                    <h1>Analytics Report</h1>
                    <p>${startDate} to ${endDate}</p>
                    <table>
                        <tr><th>Metric</th><th>Value</th></tr>
                        <tr><td>Total Visitors</td><td>${analytics.overview.totalVisitors}</td></tr>
                        <tr><td>Page Views</td><td>${analytics.overview.pageViews}</td></tr>
                        <tr><td>Avg Session Duration</td><td>${formatDuration(
                            analytics.overview.averageSessionDurationSeconds
                        )}</td></tr>
                        <tr><td>Bounce Rate</td><td>${analytics.overview.bounceRate}%</td></tr>
                    </table>
                </body>
            </html>
        `;

        win.document.open();
        win.document.write(html);
        win.document.close();
        win.focus();
        win.print();
    };

    if (loading) {
        return (
            <div className="py-12 flex items-center justify-center">
                <div className="animate-spin rounded-full h-10 w-10 border-2 border-[#E2E6EA] border-t-[#1D5394]" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-[#FFF5F5] border border-[#FED7D7] rounded-xl p-4 text-[#C53030] flex items-start gap-3">
                <AlertCircle className="w-5 h-5 mt-0.5" />
                <div>
                    <p className="font-semibold">
                        {t('admin.analytics.errorTitle', {
                            defaultValue: 'Unable to load analytics',
                        })}
                    </p>
                    <p className="text-sm">{error}</p>
                    <button
                        onClick={() => void loadAnalytics()}
                        className="mt-3 px-3 py-2 text-sm rounded-lg bg-white border border-[#F3B5B5]"
                    >
                        {t('admin.analytics.retry', { defaultValue: 'Retry' })}
                    </button>
                </div>
            </div>
        );
    }

    if (!analytics) {
        return null;
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                <div>
                    <h2 className="text-2xl font-semibold text-[#1A2332] tracking-tight">
                        {t('admin.analytics.title', { defaultValue: 'Web Analytics Dashboard' })}
                    </h2>
                    <p className="text-sm text-[#8FA0B4] mt-1">
                        {analytics.dateRange.startDate} - {analytics.dateRange.endDate}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        onClick={() => onQuickRange(7)}
                        className="px-3 py-2 rounded-lg border border-[#DDE2E8] text-sm"
                    >
                        7D
                    </button>
                    <button
                        onClick={() => onQuickRange(30)}
                        className="px-3 py-2 rounded-lg border border-[#DDE2E8] text-sm"
                    >
                        30D
                    </button>
                    <button
                        onClick={() => onQuickRange(90)}
                        className="px-3 py-2 rounded-lg border border-[#DDE2E8] text-sm"
                    >
                        90D
                    </button>
                    <div className="flex items-center gap-2 px-2 py-1.5 border border-[#DDE2E8] rounded-lg bg-white">
                        <Calendar className="w-4 h-4 text-[#8FA0B4]" />
                        <input
                            type="date"
                            value={startDate}
                            onChange={(event) => setStartDate(event.target.value)}
                            className="text-sm bg-transparent outline-none"
                        />
                        <span className="text-[#8FA0B4]">-</span>
                        <input
                            type="date"
                            value={endDate}
                            onChange={(event) => setEndDate(event.target.value)}
                            className="text-sm bg-transparent outline-none"
                        />
                    </div>
                    <button
                        onClick={() => void loadAnalytics(true)}
                        disabled={refreshing}
                        className="px-3 py-2 rounded-lg border border-[#DDE2E8] bg-white text-sm inline-flex items-center gap-2 disabled:opacity-60"
                    >
                        <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                        Refresh
                    </button>
                    <button
                        onClick={() => void generateAiReport()}
                        disabled={aiLoading}
                        className="px-3 py-2 rounded-lg border border-[#DDE2E8] bg-white text-sm inline-flex items-center gap-2 disabled:opacity-60"
                    >
                        <Sparkles className={`w-4 h-4 ${aiLoading ? 'animate-pulse' : ''}`} />
                        {aiLoading ? 'Generating...' : 'AI Report'}
                    </button>
                    <button
                        onClick={exportCsv}
                        className="px-3 py-2 rounded-lg border border-[#DDE2E8] bg-white text-sm inline-flex items-center gap-2"
                    >
                        <Download className="w-4 h-4" /> CSV
                    </button>
                    <button
                        onClick={exportPdf}
                        className="px-3 py-2 rounded-lg border border-[#DDE2E8] bg-white text-sm"
                    >
                        PDF
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <OverviewCard
                    label={t('admin.analytics.totalVisitors', { defaultValue: 'Total Visitors' })}
                    value={analytics.overview.totalVisitors.toLocaleString()}
                    description="Unique visitors in selected date range."
                    icon={Users}
                />
                <OverviewCard
                    label={t('admin.analytics.pageViews', { defaultValue: 'Page Views' })}
                    value={analytics.overview.pageViews.toLocaleString()}
                    description="Total tracked page-view events across all sessions."
                    icon={Activity}
                />
                <OverviewCard
                    label={t('admin.analytics.avgSession', {
                        defaultValue: 'Avg Session Duration',
                    })}
                    value={formatDuration(analytics.overview.averageSessionDurationSeconds)}
                    description="Average session length based on first-to-last event in each session."
                    icon={Calendar}
                />
                <OverviewCard
                    label={t('admin.analytics.bounceRate', { defaultValue: 'Bounce Rate' })}
                    value={`${analytics.overview.bounceRate}%`}
                    description="Share of sessions with one or fewer tracked events."
                    icon={AlertCircle}
                />
            </div>

            {(aiReport || aiError) && (
                <div className="bg-white border border-[#E8ECF0] rounded-xl p-4">
                    <div className="flex items-center justify-between gap-3 mb-2">
                        <h3 className="text-sm font-semibold uppercase tracking-widest text-[#5A6A7E]">
                            AI Assistant Report
                        </h3>
                        <div className="flex items-center gap-2">
                            {aiReport ? (
                                <>
                                    <button
                                        onClick={() => void copyAiReport()}
                                        className="px-2.5 py-1.5 rounded-lg border border-[#DDE2E8] bg-white text-xs inline-flex items-center gap-1.5"
                                    >
                                        <Copy className="w-3.5 h-3.5" /> Copy report
                                    </button>
                                    <button
                                        onClick={exportAiReportPdf}
                                        className="px-2.5 py-1.5 rounded-lg border border-[#DDE2E8] bg-white text-xs inline-flex items-center gap-1.5"
                                    >
                                        <Download className="w-3.5 h-3.5" /> Export PDF
                                    </button>
                                </>
                            ) : null}
                            {aiGeneratedAt ? (
                                <span className="text-xs text-[#8FA0B4]">{aiGeneratedAt}</span>
                            ) : null}
                        </div>
                    </div>
                    <SectionNote text="AI-generated executive summary and action plan based on current analytics data range." />
                    {aiError ? (
                        <p className="text-sm text-red-600">{aiError}</p>
                    ) : aiReport ? (
                        <div className="space-y-3 text-sm">
                            <p className="text-[#1A2332]">{aiReport.summary}</p>
                            <div>
                                <p className="font-semibold text-[#1A2332] mb-1">Key insights</p>
                                <ul className="list-disc list-inside text-[#5A6A7E] space-y-1">
                                    {aiReport.keyInsights.map((item) => (
                                        <li key={item}>{item}</li>
                                    ))}
                                </ul>
                            </div>
                            <div>
                                <p className="font-semibold text-[#1A2332] mb-1">Anomalies</p>
                                <ul className="list-disc list-inside text-[#5A6A7E] space-y-1">
                                    {aiReport.anomalies.map((item) => (
                                        <li key={item}>{item}</li>
                                    ))}
                                </ul>
                            </div>
                            <div>
                                <p className="font-semibold text-[#1A2332] mb-1">Recommendations</p>
                                <ul className="list-disc list-inside text-[#5A6A7E] space-y-1">
                                    {aiReport.recommendations.map((item) => (
                                        <li key={item}>{item}</li>
                                    ))}
                                </ul>
                            </div>
                            <div>
                                <p className="font-semibold text-[#1A2332] mb-1">Action plan</p>
                                <ul className="list-disc list-inside text-[#5A6A7E] space-y-1">
                                    {aiReport.actionPlan.map((item) => (
                                        <li key={item}>{item}</li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    ) : null}
                </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                <div className="xl:col-span-2 bg-white border border-[#E8ECF0] rounded-xl p-4">
                    <h3 className="text-sm font-semibold uppercase tracking-widest text-[#5A6A7E] mb-3">
                        {t('admin.analytics.trends', { defaultValue: 'Trend Over Time' })}
                    </h3>
                    <SectionNote text="Tracks daily visitors and page views to monitor growth and engagement trajectory." />
                    <LineChart data={analytics.trends} />
                </div>
                <div className="bg-white border border-[#E8ECF0] rounded-xl p-4">
                    <h3 className="text-sm font-semibold uppercase tracking-widest text-[#5A6A7E] mb-3">
                        {t('admin.analytics.realtime', { defaultValue: 'Real-time Activity' })}
                    </h3>
                    <SectionNote text="Shows users active in the last 5 minutes and the pages currently being viewed." />
                    <div className="flex items-center gap-2 text-2xl font-bold text-[#1A2332] mb-4">
                        <RefreshCw
                            className={`w-5 h-5 text-[#1D5394] ${refreshing ? 'animate-spin' : ''}`}
                        />
                        {analytics.realtime.activeUsers}
                        <span className="text-sm font-medium text-[#8FA0B4]">active now</span>
                    </div>
                    <div className="space-y-2">
                        {analytics.realtime.activePages.map((page) => (
                            <div
                                key={page.path}
                                className="flex items-center justify-between text-sm p-2 bg-[#F7F9FB] rounded-lg"
                            >
                                <span className="text-[#1A2332] truncate max-w-[80%]">
                                    {page.path}
                                </span>
                                <span className="text-[#5A6A7E] font-medium">{page.users}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <div className="bg-white border border-[#E8ECF0] rounded-xl p-4">
                    <h3 className="text-sm font-semibold uppercase tracking-widest text-[#5A6A7E] mb-3">
                        {t('admin.analytics.trafficSources', {
                            defaultValue: 'Traffic Source & Conversion',
                        })}
                    </h3>
                    <SectionNote text="Breaks down sessions by acquisition channel and conversion efficiency per source." />
                    <BarChart data={analytics.trafficSources} />
                </div>
                <div className="bg-white border border-[#E8ECF0] rounded-xl p-4">
                    <h3 className="text-sm font-semibold uppercase tracking-widest text-[#5A6A7E] mb-3">
                        {t('admin.analytics.geography', { defaultValue: 'Geographic Heat Map' })}
                    </h3>
                    <SectionNote text="Maps demand by country/city using unique visitors to reveal strongest regions." />
                    <div className="grid grid-cols-2 gap-2">
                        {analytics.geography.heatMap.slice(0, 12).map((point) => (
                            <div
                                key={`${point.country}-${point.city}`}
                                className="rounded-lg p-2 border border-[#E8ECF0]"
                                style={{
                                    background: `rgba(29, 83, 148, ${Math.max(
                                        0.1,
                                        Math.min(0.85, point.intensity / 100)
                                    )})`,
                                }}
                            >
                                <p className="text-xs font-semibold text-white">{point.city}</p>
                                <p className="text-[11px] text-white/90">{point.country}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <DonutChart
                    title={t('admin.analytics.browserBreakdown', {
                        defaultValue: 'Browser Distribution',
                    })}
                    data={analytics.browserDevice.browsers.map((item) => ({
                        name: item.name,
                        percentage: item.percentage,
                    }))}
                />
                <DonutChart
                    title={t('admin.analytics.deviceBreakdown', {
                        defaultValue: 'Device Distribution',
                    })}
                    data={analytics.browserDevice.devices.map((item) => ({
                        name: item.name,
                        percentage: item.percentage,
                    }))}
                />
            </div>

            <div className="bg-white border border-[#E8ECF0] rounded-xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h3 className="text-sm font-semibold uppercase tracking-widest text-[#5A6A7E]">
                        {t('admin.analytics.retention', {
                            defaultValue: 'Retention Analysis & Churn',
                        })}
                    </h3>
                    <div className="flex items-center gap-2">
                        {(['daily', 'weekly', 'monthly'] as RetentionPeriodKey[]).map((period) => (
                            <button
                                key={period}
                                onClick={() => setRetentionPeriod(period)}
                                className={`px-3 py-1.5 rounded-lg text-sm border ${
                                    retentionPeriod === period
                                        ? 'bg-[#1D5394] text-white border-[#1D5394]'
                                        : 'bg-white border-[#DDE2E8] text-[#5A6A7E]'
                                }`}
                            >
                                {period}
                            </button>
                        ))}
                    </div>
                </div>
                <SectionNote text="Cohort retention and churn trends reveal repeat usage health over time windows." />

                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-left text-[#5A6A7E] border-b border-[#E8ECF0]">
                                <th className="py-2 pr-3">Cohort</th>
                                <th className="py-2 pr-3">Users</th>
                                <th className="py-2 pr-3">Retention</th>
                                <th className="py-2">Churn</th>
                            </tr>
                        </thead>
                        <tbody>
                            {retentionRows.map((row) => (
                                <tr key={row.cohort} className="border-b border-[#F0F3F6]">
                                    <td className="py-2 pr-3 font-medium text-[#1A2332]">
                                        {row.cohort}
                                    </td>
                                    <td className="py-2 pr-3 text-[#5A6A7E]">{row.users}</td>
                                    <td className="py-2 pr-3 text-[#5A6A7E]">
                                        {row.retention
                                            .slice(0, 4)
                                            .map((value, idx) => `P${idx}: ${value}%`)
                                            .join(' · ')}
                                    </td>
                                    <td className="py-2 text-[#1A2332] font-medium">
                                        {row.churnRate}%
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="mt-3 text-sm text-[#5A6A7E]">
                    Avg churn ({retentionPeriod}):{' '}
                    <span className="font-semibold text-[#1A2332]">
                        {analytics.retention.churn[retentionPeriod]}%
                    </span>
                </div>
            </div>

            <div className="bg-white border border-[#E8ECF0] rounded-xl p-4">
                <h3 className="text-sm font-semibold uppercase tracking-widest text-[#5A6A7E] mb-3">
                    {t('admin.analytics.platformBreakdown', {
                        defaultValue: 'Operating Systems & Screen Resolutions',
                    })}
                </h3>
                <SectionNote text="Technical audience profile used for browser/device support and responsive optimization." />
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div>
                        <h4 className="text-xs uppercase text-[#8FA0B4] mb-2">Operating Systems</h4>
                        <div className="space-y-2">
                            {analytics.browserDevice.operatingSystems.map((item) => (
                                <div
                                    key={item.name}
                                    className="flex items-center justify-between text-sm bg-[#F7F9FB] rounded-lg px-3 py-2"
                                >
                                    <span className="text-[#1A2332]">{item.name}</span>
                                    <span className="text-[#5A6A7E]">{item.visitors}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div>
                        <h4 className="text-xs uppercase text-[#8FA0B4] mb-2">
                            Screen Resolutions
                        </h4>
                        <div className="space-y-2">
                            {analytics.browserDevice.screenResolutions.map((item) => (
                                <div
                                    key={item.name}
                                    className="flex items-center justify-between text-sm bg-[#F7F9FB] rounded-lg px-3 py-2"
                                >
                                    <span className="text-[#1A2332]">{item.name}</span>
                                    <span className="text-[#5A6A7E]">{item.visitors}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                <AdvancedListCard
                    title={t('admin.analytics.utmSources', { defaultValue: 'UTM Sources' })}
                    description="Primary campaign source parameter for acquisition attribution."
                    data={analytics.advanced.attribution.utmSources}
                />
                <AdvancedListCard
                    title={t('admin.analytics.utmCampaigns', { defaultValue: 'UTM Campaigns' })}
                    description="Campaign-level attribution for performance comparison and budget decisions."
                    data={analytics.advanced.attribution.utmCampaigns}
                />
                <AdvancedListCard
                    title={t('admin.analytics.landingPages', { defaultValue: 'Landing Pages' })}
                    description="First-page entry points by session to evaluate entry funnel quality."
                    data={analytics.advanced.journeys.landingPages}
                />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                <AdvancedListCard
                    title={t('admin.analytics.referrerDomains', {
                        defaultValue: 'Referrer Domains',
                    })}
                    description="External domains driving referral traffic into the website."
                    data={analytics.advanced.attribution.referrerDomains}
                />
                <AdvancedListCard
                    title={t('admin.analytics.languages', { defaultValue: 'Languages' })}
                    description="Browser language distribution for localization and content planning."
                    data={analytics.advanced.audience.languages}
                />
                <AdvancedListCard
                    title={t('admin.analytics.timezones', { defaultValue: 'Timezones' })}
                    description="Audience timezone spread for campaign timing and support availability."
                    data={analytics.advanced.audience.timezones}
                />
            </div>

            <DataQualityCard data={analytics.dataQuality} />
        </div>
    );
}
