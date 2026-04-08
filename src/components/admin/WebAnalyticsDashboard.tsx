'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Sparkles } from 'lucide-react';
import { adminApi, type AnalyticsAiReport, type WebAnalyticsData } from '@/services/adminApi';
import { AnalyticsDashboardView } from './analytics/AnalyticsDashboardView';

interface AnalyticsViewState {
    data: WebAnalyticsData | null;
    loading: boolean;
    refreshing: boolean;
    error: string | null;
}

interface AiViewState {
    loading: boolean;
    error: string | null;
    report: AnalyticsAiReport | null;
    generatedAt: string | null;
}

function getDefaultStartDate(): string {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 29);
    return start.toISOString().split('T')[0];
}

function getDefaultEndDate(): string {
    return new Date().toISOString().split('T')[0];
}

function buildAiReportText(startDate: string, endDate: string, report: AnalyticsAiReport): string {
    return [
        `Analytics executive brief (${startDate} - ${endDate})`,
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
}

export default function WebAnalyticsDashboard() {
    const [analyticsState, setAnalyticsState] = useState<AnalyticsViewState>({
        data: null,
        loading: true,
        refreshing: false,
        error: null,
    });
    const [aiState, setAiState] = useState<AiViewState>({
        loading: false,
        error: null,
        report: null,
        generatedAt: null,
    });
    const [startDate, setStartDate] = useState<string>(() => getDefaultStartDate());
    const [endDate, setEndDate] = useState<string>(() => getDefaultEndDate());

    const analytics = analyticsState.data;

    const loadAnalytics = useCallback(
        async (isBackgroundRefresh = false) => {
            try {
                setAnalyticsState((prev) => ({
                    ...prev,
                    error: null,
                    loading: isBackgroundRefresh ? prev.loading : true,
                    refreshing: isBackgroundRefresh,
                }));

                const response = await adminApi.getWebAnalytics({
                    startDate,
                    endDate,
                    bypassCache: isBackgroundRefresh,
                });

                const analyticsData = response.data ?? null;
                if (analyticsData) {
                    setAnalyticsState((prev) => ({
                        ...prev,
                        data: analyticsData,
                    }));
                }
            } catch (error) {
                setAnalyticsState((prev) => ({
                    ...prev,
                    error: error instanceof Error ? error.message : 'Failed to load analytics',
                }));
            } finally {
                setAnalyticsState((prev) => ({
                    ...prev,
                    loading: false,
                    refreshing: false,
                }));
            }
        },
        [endDate, startDate]
    );

    useEffect(() => {
        void loadAnalytics();
    }, [loadAnalytics]);

    useEffect(() => {
        const timer = window.setInterval(() => {
            void loadAnalytics(true);
        }, 30_000);

        return () => window.clearInterval(timer);
    }, [loadAnalytics]);

    const onQuickRange = useCallback((days: number) => {
        const end = new Date();
        const start = new Date();
        start.setDate(end.getDate() - (days - 1));
        setStartDate(start.toISOString().split('T')[0]);
        setEndDate(end.toISOString().split('T')[0]);
    }, []);

    const onGenerateAiReport = useCallback(async () => {
        if (!analytics) return;

        try {
            setAiState((prev) => ({ ...prev, loading: true, error: null }));
            const response = await adminApi.generateAnalyticsReport({
                analytics,
                startDate,
                endDate,
                lang: 'en',
            });

            if (response.data?.report) {
                setAiState({
                    loading: false,
                    error: null,
                    report: response.data.report,
                    generatedAt: response.data.generatedAt ?? new Date().toISOString(),
                });
                return;
            }

            setAiState((prev) => ({
                ...prev,
                loading: false,
                error: 'No AI report was returned.',
            }));
        } catch (error) {
            setAiState((prev) => ({
                ...prev,
                loading: false,
                error:
                    error instanceof Error
                        ? error.message
                        : 'Failed to generate the AI analytics brief',
            }));
        }
    }, [analytics, endDate, startDate]);

    const onCopyAiReport = useCallback(async () => {
        if (!aiState.report) return;

        try {
            await navigator.clipboard.writeText(
                buildAiReportText(startDate, endDate, aiState.report)
            );
        } catch {
            setAiState((prev) => ({
                ...prev,
                error: 'Failed to copy the AI analytics brief',
            }));
        }
    }, [aiState.report, endDate, startDate]);

    const onExportAiReport = useCallback(() => {
        if (!aiState.report) return;

        const blob = new Blob([buildAiReportText(startDate, endDate, aiState.report)], {
            type: 'text/plain;charset=utf-8',
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `analytics-brief-${startDate}-${endDate}.txt`;
        link.click();
        URL.revokeObjectURL(url);
    }, [aiState.report, endDate, startDate]);

    const onExportCsv = useCallback(() => {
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
        analytics.trafficSources.forEach((item) => {
            rows.push(`${item.source},${item.sessions},${item.conversions},${item.conversionRate}`);
        });

        const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `analytics-${startDate}-${endDate}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    }, [analytics, endDate, startDate]);

    const onExportPdf = useCallback(() => {
        if (!analytics) return;

        const win = window.open('', '_blank', 'noopener,noreferrer,width=1080,height=768');
        if (!win) return;

        const html = `
            <html>
                <head>
                    <title>Analytics Summary</title>
                    <style>
                        body { font-family: system-ui, -apple-system, sans-serif; padding: 24px; color: #2E192B; }
                        h1 { margin: 0 0 12px; }
                        p { margin: 0 0 8px; }
                        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                        th, td { border: 1px solid #e7e1dd; padding: 10px; text-align: left; }
                        th { background: #faf5ee; }
                    </style>
                </head>
                <body>
                    <h1>Analytics Summary</h1>
                    <p>${startDate} to ${endDate}</p>
                    <table>
                        <tr><th>Metric</th><th>Value</th></tr>
                        <tr><td>Total Visitors</td><td>${analytics.overview.totalVisitors}</td></tr>
                        <tr><td>Page Views</td><td>${analytics.overview.pageViews}</td></tr>
                        <tr><td>Average Session Duration</td><td>${analytics.overview.averageSessionDurationSeconds}s</td></tr>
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
    }, [analytics, endDate, startDate]);

    if (analyticsState.loading) {
        return (
            <div className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] px-6 py-16 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
                <div className="flex flex-col items-center gap-4 text-center">
                    <Sparkles
                        className="h-10 w-10 animate-pulse text-[#B8845A]"
                        aria-hidden="true"
                    />
                    <div>
                        <p className="text-lg font-semibold text-[#2E192B]">
                            Preparing the premium analytics dashboard
                        </p>
                        <p className="mt-1 text-sm text-[rgba(46,25,43,0.62)]">
                            Loading data summaries, health indicators, and guided drill-downs.
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    if (analyticsState.error) {
        return (
            <div className="rounded-[2rem] border border-rose-200 bg-rose-50 px-6 py-10 text-rose-800 shadow-sm">
                <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5" aria-hidden="true" />
                    <div>
                        <p className="text-lg font-semibold">Unable to load analytics</p>
                        <p className="mt-2 text-sm">{analyticsState.error}</p>
                        <button
                            type="button"
                            onClick={() => void loadAnalytics()}
                            className="mt-4 rounded-full border border-rose-300 bg-white px-4 py-2 text-sm text-rose-800"
                        >
                            Retry
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (!analytics) {
        return null;
    }

    return (
        <AnalyticsDashboardView
            analytics={analytics}
            refreshing={analyticsState.refreshing}
            startDate={startDate}
            endDate={endDate}
            onStartDateChange={setStartDate}
            onEndDateChange={setEndDate}
            onQuickRange={onQuickRange}
            onRefresh={() => void loadAnalytics(true)}
            onGenerateAiReport={() => void onGenerateAiReport()}
            onExportCsv={onExportCsv}
            onExportPdf={onExportPdf}
            onCopyAiReport={() => void onCopyAiReport()}
            onExportAiReport={onExportAiReport}
            aiLoading={aiState.loading}
            aiError={aiState.error}
            aiReport={aiState.report}
            aiGeneratedAt={aiState.generatedAt}
        />
    );
}
