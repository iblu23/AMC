import { useEffect, useMemo, useState } from 'react';
import {
    Activity,
    AlertCircle,
    Calendar,
    Clock,
    Copy,
    Download,
    Eye,
    Globe,
    LogOut,
    RefreshCw,
    Search,
    Sparkles,
    Timer,
    Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
    adminApi,
    type AnalyticsAiReport,
    type LocalSeoGenerationReport,
    type SeoQaData,
    type WebAnalyticsData,
} from '@/services/adminApi';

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
    accent = '#1D5394',
}: {
    label: string;
    value: string;
    description?: string;
    icon: typeof Users;
    accent?: string;
}) {
    return (
        <div className="relative overflow-hidden rounded-2xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white via-white to-[#FAFBFD] p-5 shadow-[0_2px_12px_rgba(45,32,44,0.06)] transition-shadow hover:shadow-[0_4px_20px_rgba(45,32,44,0.10)]">
            <div
                className="absolute left-0 top-0 h-full w-1 rounded-l-2xl"
                style={{ backgroundColor: accent }}
            />
            <div className="flex items-center justify-between">
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#5A6A7E] font-semibold">
                    {label}
                </p>
                <div
                    className="flex h-8 w-8 items-center justify-center rounded-lg"
                    style={{ backgroundColor: `${accent}10` }}
                >
                    <Icon className="w-4 h-4" style={{ color: accent }} />
                </div>
            </div>
            <p className="text-[28px] font-bold text-[#2D202C] mt-3 tracking-tight">{value}</p>
            {description ? (
                <p className="text-xs leading-relaxed text-[#8FA0B4] mt-2">{description}</p>
            ) : null}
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
                    <span className="w-3 h-[2px] rounded-full bg-[#1D5394]" /> Visitors
                </span>
                <span className="inline-flex items-center gap-2">
                    <span className="w-3 h-[2px] rounded-full bg-[#CEA277]" /> Pages viewed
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
                        <span className="text-[#2D202C] font-medium">
                            {formatSourceName(item.source)}
                        </span>
                        <span className="text-[#5A6A7E]">
                            {item.sessions} visits · {item.conversionRate}% converted
                        </span>
                    </div>
                    <div className="h-2 bg-[#F0E8EF]/60 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-gradient-to-r from-[#1D5394] to-[#CEA277] rounded-full transition-all duration-500"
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
            <div className="rounded-2xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white via-white to-[#FAFBFD] p-5 shadow-[0_2px_12px_rgba(45,32,44,0.06)]">
                <h4 className="text-sm font-semibold text-[#2D202C] mb-2">{title}</h4>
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
        <div className="rounded-2xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white via-white to-[#FAFBFD] p-5 shadow-[0_2px_12px_rgba(45,32,44,0.06)]">
            <h4 className="text-sm font-semibold text-[#2D202C] mb-3">{title}</h4>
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
                            <span className="text-[#2D202C] font-medium">{item.percentage}%</span>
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
        <div className="rounded-2xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white via-white to-[#FAFBFD] p-5 shadow-[0_2px_12px_rgba(45,32,44,0.06)]">
            <h4 className="text-sm font-semibold text-[#2D202C] mb-3">{title}</h4>
            {description ? (
                <p className="text-xs leading-relaxed text-[#8FA0B4] mb-3">{description}</p>
            ) : null}
            <div className="space-y-2">
                {data.length ? (
                    data.slice(0, 8).map((item) => (
                        <div
                            key={item.name}
                            className="flex items-center justify-between text-sm bg-[#F7F5F4] rounded-lg px-3 py-2.5 transition-colors hover:bg-[#F0E8EF]/40"
                        >
                            <span className="text-[#2D202C] truncate pr-3">{item.name}</span>
                            <span className="text-[#5A6A7E] whitespace-nowrap">
                                {item.sessions} visits · {item.conversionRate}%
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
    return <p className="text-[13px] leading-relaxed text-[#8FA0B4] mt-1 mb-4">{text}</p>;
}

function OrganicTrafficChart({
    data,
}: {
    data: Array<{ date: string; sessions: number; visitors: number; conversions: number }>;
}) {
    if (!data.length) {
        return <div className="text-sm text-[#8FA0B4]">No organic traffic data available.</div>;
    }

    const width = 760;
    const height = 220;
    const padding = 24;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;
    const maxValue = Math.max(1, ...data.map((entry) => entry.sessions));
    const totalSessions = data.reduce((acc, entry) => acc + entry.sessions, 0);
    const totalConversions = data.reduce((acc, entry) => acc + entry.conversions, 0);
    const avgCR = totalSessions > 0 ? ((totalConversions / totalSessions) * 100).toFixed(1) : '0';

    const toPath = (selector: 'sessions' | 'visitors') =>
        data
            .map((entry, index) => {
                const x = padding + (index / Math.max(1, data.length - 1)) * chartWidth;
                const y = padding + chartHeight - (entry[selector] / maxValue) * chartHeight;
                return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
            })
            .join(' ');

    const areaPath = (() => {
        const linePath = data
            .map((entry, index) => {
                const x = padding + (index / Math.max(1, data.length - 1)) * chartWidth;
                const y = padding + chartHeight - (entry.sessions / maxValue) * chartHeight;
                return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
            })
            .join(' ');
        const lastX = padding + ((data.length - 1) / Math.max(1, data.length - 1)) * chartWidth;
        return `${linePath} L ${lastX} ${padding + chartHeight} L ${padding} ${padding + chartHeight} Z`;
    })();

    return (
        <div>
            <div className="flex items-center gap-4 mb-3 text-sm text-[#5A6A7E]">
                <span>
                    Total: <span className="font-semibold text-[#2D202C]">{totalSessions}</span>{' '}
                    visits
                </span>
                <span>
                    Conversion: <span className="font-semibold text-[#2D202C]">{avgCR}%</span>
                </span>
            </div>
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-[220px]">
                <rect x="0" y="0" width={width} height={height} fill="transparent" />
                <path d={areaPath} fill="rgba(34, 139, 34, 0.08)" />
                <path d={toPath('sessions')} fill="none" stroke="#228B22" strokeWidth="2.5" />
                <path
                    d={toPath('visitors')}
                    fill="none"
                    stroke="#90EE90"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                />
            </svg>
            <div className="mt-3 flex items-center gap-4 text-xs text-[#5A6A7E]">
                <span className="inline-flex items-center gap-2">
                    <span className="w-3 h-[2px] rounded-full bg-[#228B22]" /> Search visits
                </span>
                <span className="inline-flex items-center gap-2">
                    <span className="w-3 h-[2px] rounded-full bg-[#90EE90]" /> Unique people
                </span>
            </div>
        </div>
    );
}

function BounceRateTrendChart({
    data,
}: {
    data: Array<{ date: string; bounceRate: number; totalSessions: number }>;
}) {
    if (!data.length) {
        return <div className="text-sm text-[#8FA0B4]">No bounce rate trend data available.</div>;
    }

    const width = 760;
    const height = 220;
    const padding = 24;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;
    const maxRate = 100;
    const avgBounce =
        data.length > 0
            ? (data.reduce((acc, d) => acc + d.bounceRate, 0) / data.length).toFixed(1)
            : '0';

    const toPath = data
        .map((entry, index) => {
            const x = padding + (index / Math.max(1, data.length - 1)) * chartWidth;
            const y = padding + chartHeight - (entry.bounceRate / maxRate) * chartHeight;
            return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
        })
        .join(' ');

    const targetY = padding + chartHeight - (40 / maxRate) * chartHeight;

    const getBounceColor = (rate: number) => {
        if (rate <= 40) return 'text-emerald-600';
        if (rate <= 60) return 'text-amber-600';
        return 'text-red-600';
    };

    return (
        <div>
            <div className="flex items-center gap-4 mb-3 text-sm text-[#5A6A7E]">
                <span>
                    Average:{' '}
                    <span className={`font-semibold ${getBounceColor(Number(avgBounce))}`}>
                        {avgBounce}%
                    </span>
                </span>
                <span>
                    Goal: <span className="font-semibold text-emerald-600">&lt;40%</span>
                </span>
            </div>
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-[220px]">
                <rect x="0" y="0" width={width} height={height} fill="transparent" />
                <line
                    x1={padding}
                    y1={targetY}
                    x2={width - padding}
                    y2={targetY}
                    stroke="#10B981"
                    strokeWidth="1"
                    strokeDasharray="6 4"
                    opacity="0.5"
                />
                <text x={width - padding - 30} y={targetY - 6} fontSize="10" fill="#10B981">
                    40% goal
                </text>
                <path d={toPath} fill="none" stroke="#EF4444" strokeWidth="2.5" />
            </svg>
            <div className="mt-3 flex items-center gap-4 text-xs text-[#5A6A7E]">
                <span className="inline-flex items-center gap-2">
                    <span className="w-3 h-[2px] rounded-full bg-[#EF4444]" /> Quick exit rate
                </span>
                <span className="inline-flex items-center gap-2">
                    <span
                        className="w-3 h-[2px] rounded-full bg-[#10B981] opacity-50"
                        style={{ borderTop: '1px dashed' }}
                    />{' '}
                    Goal (40%)
                </span>
            </div>
        </div>
    );
}

function SessionDurationTrendChart({
    data,
}: {
    data: Array<{ date: string; avgDurationSeconds: number; medianDurationSeconds: number }>;
}) {
    if (!data.length) {
        return <div className="text-sm text-[#8FA0B4]">No session duration data available.</div>;
    }

    const width = 760;
    const height = 220;
    const padding = 24;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;
    const maxValue = Math.max(
        1,
        ...data.flatMap((e) => [e.avgDurationSeconds, e.medianDurationSeconds])
    );
    const overallAvg =
        data.length > 0
            ? Math.round(data.reduce((acc, d) => acc + d.avgDurationSeconds, 0) / data.length)
            : 0;

    const toPath = (selector: 'avgDurationSeconds' | 'medianDurationSeconds') =>
        data
            .map((entry, index) => {
                const x = padding + (index / Math.max(1, data.length - 1)) * chartWidth;
                const y = padding + chartHeight - (entry[selector] / maxValue) * chartHeight;
                return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
            })
            .join(' ');

    return (
        <div>
            <div className="flex items-center gap-4 mb-3 text-sm text-[#5A6A7E]">
                <span>
                    Average:{' '}
                    <span className="font-semibold text-[#2D202C]">
                        {formatDuration(overallAvg)}
                    </span>
                </span>
                <span>
                    Baseline: <span className="font-semibold text-[#1D5394]">3m 9s</span>
                </span>
            </div>
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-[220px]">
                <rect x="0" y="0" width={width} height={height} fill="transparent" />
                <path
                    d={toPath('avgDurationSeconds')}
                    fill="none"
                    stroke="#1D5394"
                    strokeWidth="2.5"
                />
                <path
                    d={toPath('medianDurationSeconds')}
                    fill="none"
                    stroke="#CEA277"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                />
            </svg>
            <div className="mt-3 flex items-center gap-4 text-xs text-[#5A6A7E]">
                <span className="inline-flex items-center gap-2">
                    <span className="w-3 h-[2px] rounded-full bg-[#1D5394]" /> Average
                </span>
                <span className="inline-flex items-center gap-2">
                    <span className="w-3 h-[2px] rounded-full bg-[#CEA277]" /> Typical
                </span>
            </div>
        </div>
    );
}

function GeographicGrowthChart({
    data,
    topCountries,
}: {
    data: Array<{ date: string; countries: Array<{ country: string; visitors: number }> }>;
    topCountries: string[];
}) {
    if (!data.length) {
        return <div className="text-sm text-[#8FA0B4]">No geographic growth data available.</div>;
    }

    const colors: Record<string, string> = {
        PL: '#DC2626',
        US: '#2563EB',
        DE: '#F59E0B',
        GB: '#7C3AED',
        UA: '#0EA5E9',
    };
    const defaultColors = ['#6B7280', '#9CA3AF', '#D1D5DB'];

    const countriesToShow = topCountries.slice(0, 5);
    const width = 760;
    const height = 220;
    const padding = 24;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;

    const maxValue = Math.max(
        1,
        ...data.flatMap((d) =>
            d.countries.filter((c) => countriesToShow.includes(c.country)).map((c) => c.visitors)
        )
    );

    const getPath = (country: string) =>
        data
            .map((entry, index) => {
                const countryEntry = entry.countries.find((c) => c.country === country);
                const value = countryEntry?.visitors ?? 0;
                const x = padding + (index / Math.max(1, data.length - 1)) * chartWidth;
                const y = padding + chartHeight - (value / maxValue) * chartHeight;
                return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
            })
            .join(' ');

    const getColor = (country: string, idx: number) =>
        colors[country] ?? defaultColors[idx % defaultColors.length];

    return (
        <div>
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-[220px]">
                <rect x="0" y="0" width={width} height={height} fill="transparent" />
                {countriesToShow.map((country, idx) => (
                    <path
                        key={country}
                        d={getPath(country)}
                        fill="none"
                        stroke={getColor(country, idx)}
                        strokeWidth="2"
                    />
                ))}
            </svg>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#5A6A7E]">
                {countriesToShow.map((country, idx) => (
                    <span key={country} className="inline-flex items-center gap-2">
                        <span
                            className="w-3 h-[2px]"
                            style={{ backgroundColor: getColor(country, idx) }}
                        />
                        {country}
                    </span>
                ))}
            </div>
        </div>
    );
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
        <div className="rounded-2xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white via-white to-[#FAFBFD] p-5 shadow-[0_2px_12px_rgba(45,32,44,0.06)]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-semibold text-[#2D202C] tracking-wide">
                    Tracking Health
                </h3>
                <div className="text-sm text-[#5A6A7E]">
                    <span
                        className={`font-semibold ${getCompletenessClass(data.completenessScore)}`}
                    >
                        {data.completenessScore}%
                    </span>{' '}
                    coverage
                </div>
            </div>
            <p className="text-[13px] leading-relaxed text-[#8FA0B4] mb-4">
                Total tracked events: {data.totalEvents}
            </p>
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-left text-[#5A6A7E] border-b border-[#E8ECF0]">
                            <th className="py-2 pr-3">Data Point</th>
                            <th className="py-2 pr-3">Captured</th>
                            <th className="py-2 pr-3">Missing</th>
                            <th className="py-2">Coverage</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sortedFields.map((row) => (
                            <tr key={row.field} className="border-b border-[#F0F3F6]">
                                <td className="py-2 pr-3 font-medium text-[#2D202C]">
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
    const [seoQa, setSeoQa] = useState<SeoQaData | null>(null);
    const [seoQaLoading, setSeoQaLoading] = useState(false);
    const [seoQaRefreshing, setSeoQaRefreshing] = useState(false);
    const [seoQaError, setSeoQaError] = useState<string | null>(null);
    const [seoQaIncludeSsr, setSeoQaIncludeSsr] = useState(false);
    const [localSeoGenerating, setLocalSeoGenerating] = useState(false);
    const [localSeoGenerationReport, setLocalSeoGenerationReport] =
        useState<LocalSeoGenerationReport | null>(null);
    const [localSeoGenerationError, setLocalSeoGenerationError] = useState<string | null>(null);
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

    const loadSeoQa = async (isBackgroundRefresh = false) => {
        try {
            setSeoQaError(null);
            if (isBackgroundRefresh) {
                setSeoQaRefreshing(true);
            } else {
                setSeoQaLoading(true);
            }

            const response = await adminApi.getSeoQaDashboard({
                limit: 60,
                includeSsr: seoQaIncludeSsr,
                bypassCache: isBackgroundRefresh,
            });

            if (response.data) {
                setSeoQa(response.data);
            }
        } catch (loadError) {
            const message =
                loadError instanceof Error ? loadError.message : 'Failed to load SEO QA dashboard';
            setSeoQaError(message);
        } finally {
            setSeoQaLoading(false);
            setSeoQaRefreshing(false);
        }
    };

    const refreshSeoQa = async () => {
        try {
            setSeoQaRefreshing(true);
            setSeoQaError(null);

            const response = await adminApi.refreshSeoQaDashboard({
                limit: 60,
                includeSsr: seoQaIncludeSsr,
            });

            if (response.data) {
                setSeoQa(response.data);
            }
        } catch (refreshError) {
            const message =
                refreshError instanceof Error
                    ? refreshError.message
                    : 'Failed to refresh SEO QA dashboard';
            setSeoQaError(message);
        } finally {
            setSeoQaRefreshing(false);
        }
    };

    const generateAllLocalSeoPages = async () => {
        try {
            setLocalSeoGenerating(true);
            setLocalSeoGenerationError(null);

            const response = await adminApi.generateAllLocalSeoPages();
            if (response.data) {
                setLocalSeoGenerationReport(response.data);
                await loadSeoQa(true);
            }
        } catch (generationError) {
            const message =
                generationError instanceof Error
                    ? generationError.message
                    : 'Failed to generate local SEO pages';
            setLocalSeoGenerationError(message);
        } finally {
            setLocalSeoGenerating(false);
        }
    };

    useEffect(() => {
        void loadAnalytics();
    }, [startDate, endDate]);

    useEffect(() => {
        void loadSeoQa();
    }, [seoQaIncludeSsr]);

    useEffect(() => {
        const timer = window.setInterval(() => {
            void loadAnalytics(true);
        }, 30_000);

        return () => window.clearInterval(timer);
    }, [startDate, endDate]);

    useEffect(() => {
        const timer = window.setInterval(() => {
            void loadSeoQa(true);
        }, 45_000);

        return () => window.clearInterval(timer);
    }, [seoQaIncludeSsr]);

    const retentionRows = useMemo(() => {
        if (!analytics) return [];
        return analytics.retention[retentionPeriod].rows;
    }, [analytics, retentionPeriod]);

    const topCountries = useMemo(() => {
        if (!analytics?.geographicGrowth.length) return [];
        const countryTotals = new Map<string, number>();
        for (const day of analytics.geographicGrowth) {
            for (const c of day.countries) {
                countryTotals.set(c.country, (countryTotals.get(c.country) ?? 0) + c.visitors);
            }
        }
        return Array.from(countryTotals.entries())
            .sort((a, b) => b[1] - a[1])
            .map(([country]) => country)
            .slice(0, 5);
    }, [analytics]);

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
        rows.push('');
        rows.push('Organic Traffic Date,Sessions,Visitors,Conversions');
        analytics.organicTraffic.forEach((item) => {
            rows.push(`${item.date},${item.sessions},${item.visitors},${item.conversions}`);
        });
        rows.push('');
        rows.push('Bounce Rate Date,Bounce Rate %,Total Sessions');
        analytics.bounceRateTrend.forEach((item) => {
            rows.push(`${item.date},${item.bounceRate},${item.totalSessions}`);
        });
        rows.push('');
        rows.push('Session Duration Date,Avg Duration (s),Median Duration (s)');
        analytics.sessionDurationTrend.forEach((item) => {
            rows.push(`${item.date},${item.avgDurationSeconds},${item.medianDurationSeconds}`);
        });
        rows.push('');
        rows.push('Geographic Growth Date,Country,Visitors');
        analytics.geographicGrowth.forEach((day) => {
            day.countries.forEach((c) => {
                rows.push(`${day.date},${c.country},${c.visitors}`);
            });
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
            <div className="py-16 flex flex-col items-center justify-center gap-3">
                <div className="animate-spin rounded-full h-10 w-10 border-2 border-[#F0E8EF] border-t-[#CEA277]" />
                <p className="text-sm text-[#8FA0B4]">Loading your analytics…</p>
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
        <div className="space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-[#2D202C] tracking-tight">
                        {t('admin.analytics.title', { defaultValue: 'Website Performance' })}
                    </h2>
                    <p className="text-sm text-[#8FA0B4] mt-1">
                        {analytics.dateRange.startDate} – {analytics.dateRange.endDate}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        onClick={() => onQuickRange(7)}
                        className="px-3.5 py-2 rounded-full border border-[#E8E3E1] text-sm text-[#5A6A7E] hover:bg-[#F0E8EF]/40 hover:border-[#CEA277]/30 transition-colors"
                    >
                        7 days
                    </button>
                    <button
                        onClick={() => onQuickRange(30)}
                        className="px-3.5 py-2 rounded-full border border-[#E8E3E1] text-sm text-[#5A6A7E] hover:bg-[#F0E8EF]/40 hover:border-[#CEA277]/30 transition-colors"
                    >
                        30 days
                    </button>
                    <button
                        onClick={() => onQuickRange(90)}
                        className="px-3.5 py-2 rounded-full border border-[#E8E3E1] text-sm text-[#5A6A7E] hover:bg-[#F0E8EF]/40 hover:border-[#CEA277]/30 transition-colors"
                    >
                        90 days
                    </button>
                    <div className="flex items-center gap-2 px-3 py-2 border border-[#E8E3E1] rounded-full bg-white">
                        <Calendar className="w-4 h-4 text-[#CEA277]" />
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
                        className="px-3.5 py-2 rounded-full border border-[#E8E3E1] bg-white text-sm text-[#5A6A7E] inline-flex items-center gap-2 disabled:opacity-60 hover:bg-[#F0E8EF]/40 transition-colors"
                    >
                        <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                        Refresh
                    </button>
                    <button
                        onClick={() => void generateAiReport()}
                        disabled={aiLoading}
                        className="px-3.5 py-2 rounded-full border border-[#CEA277]/30 bg-gradient-to-r from-[#CEA277]/5 to-[#CEA277]/10 text-sm text-[#2D202C] inline-flex items-center gap-2 disabled:opacity-60 hover:from-[#CEA277]/10 hover:to-[#CEA277]/20 transition-all"
                    >
                        <Sparkles
                            className={`w-4 h-4 text-[#CEA277] ${aiLoading ? 'animate-pulse' : ''}`}
                        />
                        {aiLoading ? 'Generating…' : 'AI Insights'}
                    </button>
                    <button
                        onClick={exportCsv}
                        className="px-3.5 py-2 rounded-full border border-[#E8E3E1] bg-white text-sm text-[#5A6A7E] inline-flex items-center gap-2 hover:bg-[#F0E8EF]/40 transition-colors"
                    >
                        <Download className="w-4 h-4" /> CSV
                    </button>
                    <button
                        onClick={exportPdf}
                        className="px-3.5 py-2 rounded-full border border-[#E8E3E1] bg-white text-sm text-[#5A6A7E] hover:bg-[#F0E8EF]/40 transition-colors"
                    >
                        PDF
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                <OverviewCard
                    label={t('admin.analytics.totalVisitors', { defaultValue: 'People Reached' })}
                    value={analytics.overview.totalVisitors.toLocaleString()}
                    description="How many unique people visited your website."
                    icon={Users}
                    accent="#1D5394"
                />
                <OverviewCard
                    label={t('admin.analytics.pageViews', { defaultValue: 'Pages Explored' })}
                    value={analytics.overview.pageViews.toLocaleString()}
                    description="Total number of pages your visitors browsed."
                    icon={Eye}
                    accent="#CEA277"
                />
                <OverviewCard
                    label={t('admin.analytics.avgSession', {
                        defaultValue: 'Time Per Visit',
                    })}
                    value={formatDuration(analytics.overview.averageSessionDurationSeconds)}
                    description="How long visitors typically spend on your site."
                    icon={Timer}
                    accent="#10B981"
                />
                <OverviewCard
                    label={t('admin.analytics.bounceRate', { defaultValue: 'Quick Exits' })}
                    value={`${analytics.overview.bounceRate}%`}
                    description="Visitors who left after viewing just one page."
                    icon={LogOut}
                    accent="#EF4444"
                />
            </div>

            {(aiReport || aiError) && (
                <div className="rounded-2xl border border-[#CEA277]/20 bg-gradient-to-br from-[#CEA277]/[0.03] via-white to-white p-6 shadow-[0_2px_12px_rgba(45,32,44,0.06)]">
                    <div className="flex items-center justify-between gap-3 mb-2">
                        <h3 className="text-sm font-semibold text-[#2D202C] tracking-wide">
                            AI Insights
                        </h3>
                        <div className="flex items-center gap-2">
                            {aiReport ? (
                                <>
                                    <button
                                        onClick={() => void copyAiReport()}
                                        className="px-2.5 py-1.5 rounded-full border border-[#E8E3E1] bg-white text-xs inline-flex items-center gap-1.5 hover:bg-[#F0E8EF]/40 transition-colors"
                                    >
                                        <Copy className="w-3.5 h-3.5" /> Copy
                                    </button>
                                    <button
                                        onClick={exportAiReportPdf}
                                        className="px-2.5 py-1.5 rounded-full border border-[#E8E3E1] bg-white text-xs inline-flex items-center gap-1.5 hover:bg-[#F0E8EF]/40 transition-colors"
                                    >
                                        <Download className="w-3.5 h-3.5" /> Export
                                    </button>
                                </>
                            ) : null}
                            {aiGeneratedAt ? (
                                <span className="text-xs text-[#8FA0B4]">{aiGeneratedAt}</span>
                            ) : null}
                        </div>
                    </div>
                    <SectionNote text="An AI-powered summary of your website performance with actionable recommendations." />
                    {aiError ? (
                        <p className="text-sm text-red-600">{aiError}</p>
                    ) : aiReport ? (
                        <div className="space-y-3 text-sm">
                            <p className="text-[#2D202C]">{aiReport.summary}</p>
                            <div>
                                <p className="font-semibold text-[#2D202C] mb-1">Key insights</p>
                                <ul className="list-disc list-inside text-[#5A6A7E] space-y-1">
                                    {aiReport.keyInsights.map((item) => (
                                        <li key={item}>{item}</li>
                                    ))}
                                </ul>
                            </div>
                            <div>
                                <p className="font-semibold text-[#2D202C] mb-1">Anomalies</p>
                                <ul className="list-disc list-inside text-[#5A6A7E] space-y-1">
                                    {aiReport.anomalies.map((item) => (
                                        <li key={item}>{item}</li>
                                    ))}
                                </ul>
                            </div>
                            <div>
                                <p className="font-semibold text-[#2D202C] mb-1">Recommendations</p>
                                <ul className="list-disc list-inside text-[#5A6A7E] space-y-1">
                                    {aiReport.recommendations.map((item) => (
                                        <li key={item}>{item}</li>
                                    ))}
                                </ul>
                            </div>
                            <div>
                                <p className="font-semibold text-[#2D202C] mb-1">Next steps</p>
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

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
                <div className="xl:col-span-2 rounded-2xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white via-white to-[#FAFBFD] p-5 shadow-[0_2px_12px_rgba(45,32,44,0.06)]">
                    <h3 className="text-sm font-semibold text-[#2D202C] tracking-wide mb-1">
                        {t('admin.analytics.trends', { defaultValue: 'Growth Over Time' })}
                    </h3>
                    <SectionNote text="See how your daily visitor count and page views are trending." />
                    <LineChart data={analytics.trends} />
                </div>
                <div className="rounded-2xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white via-white to-[#FAFBFD] p-5 shadow-[0_2px_12px_rgba(45,32,44,0.06)]">
                    <h3 className="text-sm font-semibold text-[#2D202C] tracking-wide mb-1">
                        {t('admin.analytics.realtime', { defaultValue: 'Live Right Now' })}
                    </h3>
                    <SectionNote text="People browsing your site right now, updated every 30 seconds." />
                    <div className="flex items-center gap-2 text-2xl font-bold text-[#2D202C] mb-4">
                        <RefreshCw
                            className={`w-5 h-5 text-[#CEA277] ${refreshing ? 'animate-spin' : ''}`}
                        />
                        {analytics.realtime.activeUsers}
                        <span className="text-sm font-medium text-[#8FA0B4]">online now</span>
                    </div>
                    <div className="space-y-2">
                        {analytics.realtime.activePages.map((page) => (
                            <div
                                key={page.path}
                                className="flex items-center justify-between text-sm p-2.5 bg-[#F7F5F4] rounded-lg transition-colors hover:bg-[#F0E8EF]/40"
                            >
                                <span className="text-[#2D202C] truncate max-w-[80%]">
                                    {page.path}
                                </span>
                                <span className="text-[#5A6A7E] font-medium">{page.users}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                <div className="rounded-2xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white via-white to-[#FAFBFD] p-5 shadow-[0_2px_12px_rgba(45,32,44,0.06)]">
                    <div className="flex items-center gap-2 mb-1">
                        <Search className="w-4 h-4 text-[#228B22]" />
                        <h3 className="text-sm font-semibold text-[#2D202C] tracking-wide">
                            Search Discovery
                        </h3>
                    </div>
                    <SectionNote text="Visitors who found you through search engines like Google." />
                    <OrganicTrafficChart data={analytics.organicTraffic} />
                </div>
                <div className="rounded-2xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white via-white to-[#FAFBFD] p-5 shadow-[0_2px_12px_rgba(45,32,44,0.06)]">
                    <div className="flex items-center gap-2 mb-1">
                        <Activity className="w-4 h-4 text-[#EF4444]" />
                        <h3 className="text-sm font-semibold text-[#2D202C] tracking-wide">
                            Visitor Engagement
                        </h3>
                    </div>
                    <SectionNote text="How often visitors leave after viewing only one page. Lower is better." />
                    <BounceRateTrendChart data={analytics.bounceRateTrend} />
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                <div className="rounded-2xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white via-white to-[#FAFBFD] p-5 shadow-[0_2px_12px_rgba(45,32,44,0.06)]">
                    <div className="flex items-center gap-2 mb-1">
                        <Clock className="w-4 h-4 text-[#1D5394]" />
                        <h3 className="text-sm font-semibold text-[#2D202C] tracking-wide">
                            Visit Duration Trends
                        </h3>
                    </div>
                    <SectionNote text="How long visitors stay on your site over time." />
                    <SessionDurationTrendChart data={analytics.sessionDurationTrend} />
                </div>
                <div className="rounded-2xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white via-white to-[#FAFBFD] p-5 shadow-[0_2px_12px_rgba(45,32,44,0.06)]">
                    <div className="flex items-center gap-2 mb-1">
                        <Globe className="w-4 h-4 text-[#2563EB]" />
                        <h3 className="text-sm font-semibold text-[#2D202C] tracking-wide">
                            Audience by Region
                        </h3>
                    </div>
                    <SectionNote text="Where your visitors are located around the world." />
                    <GeographicGrowthChart
                        data={analytics.geographicGrowth}
                        topCountries={topCountries}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                <div className="rounded-2xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white via-white to-[#FAFBFD] p-5 shadow-[0_2px_12px_rgba(45,32,44,0.06)]">
                    <h3 className="text-sm font-semibold text-[#2D202C] tracking-wide mb-1">
                        {t('admin.analytics.trafficSources', {
                            defaultValue: 'Where Visitors Come From',
                        })}
                    </h3>
                    <SectionNote text="Which channels bring the most visitors and convert best." />
                    <BarChart data={analytics.trafficSources} />
                </div>
                <div className="rounded-2xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white via-white to-[#FAFBFD] p-5 shadow-[0_2px_12px_rgba(45,32,44,0.06)]">
                    <h3 className="text-sm font-semibold text-[#2D202C] tracking-wide mb-1">
                        {t('admin.analytics.geography', { defaultValue: 'Popular Locations' })}
                    </h3>
                    <SectionNote text="Cities and countries where your visitors come from most." />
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

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                <DonutChart
                    title={t('admin.analytics.browserBreakdown', {
                        defaultValue: 'Browsers Used',
                    })}
                    data={analytics.browserDevice.browsers.map((item) => ({
                        name: item.name,
                        percentage: item.percentage,
                    }))}
                />
                <DonutChart
                    title={t('admin.analytics.deviceBreakdown', {
                        defaultValue: 'Devices Used',
                    })}
                    data={analytics.browserDevice.devices.map((item) => ({
                        name: item.name,
                        percentage: item.percentage,
                    }))}
                />
            </div>

            <div className="rounded-2xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white via-white to-[#FAFBFD] p-5 shadow-[0_2px_12px_rgba(45,32,44,0.06)]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h3 className="text-sm font-semibold text-[#2D202C] tracking-wide">
                        {t('admin.analytics.retention', {
                            defaultValue: 'Returning Visitors',
                        })}
                    </h3>
                    <div className="flex items-center gap-2">
                        {(['daily', 'weekly', 'monthly'] as RetentionPeriodKey[]).map((period) => (
                            <button
                                key={period}
                                onClick={() => setRetentionPeriod(period)}
                                className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                                    retentionPeriod === period
                                        ? 'bg-[#2D202C] text-white border-[#2D202C]'
                                        : 'bg-white border-[#E8E3E1] text-[#5A6A7E] hover:bg-[#F0E8EF]/40'
                                }`}
                            >
                                {period}
                            </button>
                        ))}
                    </div>
                </div>
                <SectionNote text="How many visitors come back after their first visit." />

                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-left text-[#5A6A7E] border-b border-[#E8ECF0]">
                                <th className="py-2 pr-3">Group</th>
                                <th className="py-2 pr-3">Visitors</th>
                                <th className="py-2 pr-3">Came Back</th>
                                <th className="py-2">Left</th>
                            </tr>
                        </thead>
                        <tbody>
                            {retentionRows.map((row) => (
                                <tr key={row.cohort} className="border-b border-[#F0F3F6]">
                                    <td className="py-2 pr-3 font-medium text-[#2D202C]">
                                        {row.cohort}
                                    </td>
                                    <td className="py-2 pr-3 text-[#5A6A7E]">{row.users}</td>
                                    <td className="py-2 pr-3 text-[#5A6A7E]">
                                        {row.retention
                                            .slice(0, 4)
                                            .map((value, idx) => `P${idx}: ${value}%`)
                                            .join(' · ')}
                                    </td>
                                    <td className="py-2 text-[#2D202C] font-medium">
                                        {row.churnRate}%
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="mt-3 text-sm text-[#5A6A7E]">
                    Average departure rate ({retentionPeriod}):{' '}
                    <span className="font-semibold text-[#2D202C]">
                        {analytics.retention.churn[retentionPeriod]}%
                    </span>
                </div>
            </div>

            <div className="rounded-2xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white via-white to-[#FAFBFD] p-5 shadow-[0_2px_12px_rgba(45,32,44,0.06)]">
                <h3 className="text-sm font-semibold text-[#2D202C] tracking-wide mb-1">
                    {t('admin.analytics.platformBreakdown', {
                        defaultValue: 'Visitor Technology',
                    })}
                </h3>
                <SectionNote text="What devices and systems your visitors use to browse your site." />
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div>
                        <h4 className="text-xs font-medium uppercase tracking-wide text-[#8FA0B4] mb-2">
                            Operating Systems
                        </h4>
                        <div className="space-y-2">
                            {analytics.browserDevice.operatingSystems.map((item) => (
                                <div
                                    key={item.name}
                                    className="flex items-center justify-between text-sm bg-[#F7F5F4] rounded-lg px-3 py-2.5 transition-colors hover:bg-[#F0E8EF]/40"
                                >
                                    <span className="text-[#2D202C]">{item.name}</span>
                                    <span className="text-[#5A6A7E]">{item.visitors}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div>
                        <h4 className="text-xs font-medium uppercase tracking-wide text-[#8FA0B4] mb-2">
                            Screen Sizes
                        </h4>
                        <div className="space-y-2">
                            {analytics.browserDevice.screenResolutions.map((item) => (
                                <div
                                    key={item.name}
                                    className="flex items-center justify-between text-sm bg-[#F7F5F4] rounded-lg px-3 py-2.5 transition-colors hover:bg-[#F0E8EF]/40"
                                >
                                    <span className="text-[#2D202C]">{item.name}</span>
                                    <span className="text-[#5A6A7E]">{item.visitors}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
                <AdvancedListCard
                    title={t('admin.analytics.utmSources', { defaultValue: 'Campaign Sources' })}
                    description="Which marketing sources drive the most traffic."
                    data={analytics.advanced.attribution.utmSources}
                />
                <AdvancedListCard
                    title={t('admin.analytics.utmCampaigns', {
                        defaultValue: 'Marketing Campaigns',
                    })}
                    description="How individual campaigns perform and compare."
                    data={analytics.advanced.attribution.utmCampaigns}
                />
                <AdvancedListCard
                    title={t('admin.analytics.landingPages', {
                        defaultValue: 'First Pages Visited',
                    })}
                    description="The first pages visitors see when they arrive on your site."
                    data={analytics.advanced.journeys.landingPages}
                />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
                <AdvancedListCard
                    title={t('admin.analytics.referrerDomains', {
                        defaultValue: 'Referring Websites',
                    })}
                    description="Other websites that send visitors to you."
                    data={analytics.advanced.attribution.referrerDomains}
                />
                <AdvancedListCard
                    title={t('admin.analytics.languages', { defaultValue: 'Visitor Languages' })}
                    description="Languages your visitors speak, useful for content planning."
                    data={analytics.advanced.audience.languages}
                />
                <AdvancedListCard
                    title={t('admin.analytics.timezones', { defaultValue: 'Visitor Time Zones' })}
                    description="When your visitors are most likely online based on their location."
                    data={analytics.advanced.audience.timezones}
                />
            </div>

            <DataQualityCard data={analytics.dataQuality} />

            <div className="rounded-2xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white via-white to-[#FAFBFD] p-5 shadow-[0_2px_12px_rgba(45,32,44,0.06)]">
                <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                    <div>
                        <h3 className="text-sm font-semibold text-[#2D202C] tracking-wide">
                            Location-Based SEO QA Dashboard
                        </h3>
                        <SectionNote text="Enterprise-style validation for location landing pages: SSR metadata, crawl/index status, rankings, duplicate content risk, and AI traffic insights." />
                    </div>
                    <div className="flex items-center gap-2">
                        <label className="inline-flex items-center gap-2 text-xs text-[#5A6A7E] px-3 py-2 border border-[#E8E3E1] rounded-full bg-white">
                            <input
                                type="checkbox"
                                checked={seoQaIncludeSsr}
                                onChange={(event) => setSeoQaIncludeSsr(event.target.checked)}
                            />
                            SSR checks
                        </label>
                        <button
                            onClick={() => void loadSeoQa(true)}
                            disabled={seoQaLoading || seoQaRefreshing}
                            className="px-3.5 py-2 rounded-full border border-[#E8E3E1] bg-white text-sm text-[#5A6A7E] inline-flex items-center gap-2 disabled:opacity-60 hover:bg-[#F0E8EF]/40 transition-colors"
                        >
                            <RefreshCw
                                className={`w-4 h-4 ${seoQaRefreshing ? 'animate-spin' : ''}`}
                            />
                            Sync
                        </button>
                        <button
                            onClick={() => void refreshSeoQa()}
                            disabled={seoQaLoading || seoQaRefreshing}
                            className="px-3.5 py-2 rounded-full border border-[#CEA277]/30 bg-gradient-to-r from-[#CEA277]/5 to-[#CEA277]/10 text-sm text-[#2D202C] inline-flex items-center gap-2 disabled:opacity-60 hover:from-[#CEA277]/10 hover:to-[#CEA277]/20 transition-all"
                        >
                            <Sparkles className="w-4 h-4 text-[#CEA277]" />
                            Full Refresh
                        </button>
                        <button
                            onClick={() => void generateAllLocalSeoPages()}
                            disabled={seoQaLoading || seoQaRefreshing || localSeoGenerating}
                            className="px-3.5 py-2 rounded-full border border-[#1D5394]/20 bg-[#1D5394]/5 text-sm text-[#1D5394] inline-flex items-center gap-2 disabled:opacity-60 hover:bg-[#1D5394]/10 transition-colors"
                        >
                            <Globe
                                className={`w-4 h-4 ${localSeoGenerating ? 'animate-spin' : ''}`}
                            />
                            Generate all local SEO pages
                        </button>
                    </div>
                </div>

                {localSeoGenerationError ? (
                    <p className="text-sm text-red-600 mb-3">{localSeoGenerationError}</p>
                ) : null}

                {localSeoGenerationReport ? (
                    <div className="mb-4 rounded-xl border border-[#E8E3E1] bg-white/80 px-4 py-3 text-sm text-[#5A6A7E]">
                        <span className="font-medium text-[#2D202C] mr-2">Generation summary:</span>
                        {localSeoGenerationReport.totals.created} new pages,{' '}
                        {localSeoGenerationReport.totals.existing} already existed,{' '}
                        {localSeoGenerationReport.totals.skipped} skipped by gating rules across{' '}
                        {localSeoGenerationReport.targetCities.total} cities.
                    </div>
                ) : null}

                {seoQaLoading && !seoQa ? (
                    <div className="py-8 flex items-center justify-center gap-2 text-sm text-[#8FA0B4]">
                        <RefreshCw className="w-4 h-4 animate-spin" /> Loading SEO QA metrics…
                    </div>
                ) : null}

                {seoQaError ? <p className="text-sm text-red-600 mb-3">{seoQaError}</p> : null}

                {seoQa ? (
                    <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
                            <OverviewCard
                                label="Tracked location pages"
                                value={seoQa.totals.trackedPages.toLocaleString()}
                                description="Dynamic procedure-location variants monitored."
                                icon={Globe}
                                accent="#1D5394"
                            />
                            <OverviewCard
                                label="Indexed pages"
                                value={seoQa.totals.indexedPages.toLocaleString()}
                                description={`${seoQa.totals.pendingIndexation} pending or unknown indexation state.`}
                                icon={Search}
                                accent="#228B22"
                            />
                            <OverviewCard
                                label="SSR metadata pass"
                                value={`${seoQa.totals.ssrPassRate}%`}
                                description={`Schema ${seoQa.totals.schemaCoverage}% · OG ${seoQa.totals.openGraphCoverage}% · hreflang ${seoQa.totals.hreflangCoverage}%`}
                                icon={Globe}
                                accent="#CEA277"
                            />
                            <OverviewCard
                                label="Avg keyword position"
                                value={seoQa.totals.averagePosition.toFixed(2)}
                                description={`CTR ${seoQa.totals.avgCtr}% · duplicate clusters ${seoQa.totals.duplicateGroups}`}
                                icon={Activity}
                                accent="#EF4444"
                            />
                        </div>

                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mb-5">
                            <div className="rounded-xl border border-[#E8E3E1] bg-white/70 p-4">
                                <h4 className="text-sm font-semibold text-[#2D202C] mb-2">
                                    Crawl & Indexation Monitor
                                </h4>
                                <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                                    {Object.entries(seoQa.monitors.crawlStatus).map(
                                        ([status, count]) => (
                                            <div
                                                key={status}
                                                className="rounded-lg bg-[#F7F5F4] px-3 py-2 flex items-center justify-between"
                                            >
                                                <span className="text-[#5A6A7E] capitalize">
                                                    {status}
                                                </span>
                                                <span className="font-semibold text-[#2D202C]">
                                                    {count}
                                                </span>
                                            </div>
                                        )
                                    )}
                                </div>
                                <p className="text-xs text-[#8FA0B4]">
                                    Crawl errors detected: {seoQa.totals.crawlErrors}
                                </p>
                            </div>

                            <div className="rounded-xl border border-[#E8E3E1] bg-white/70 p-4">
                                <h4 className="text-sm font-semibold text-[#2D202C] mb-2">
                                    AI Traffic Analytics Insights
                                </h4>
                                <p className="text-sm text-[#5A6A7E] mb-2">
                                    {seoQa.aiInsights.summary}
                                </p>
                                <p className="text-xs text-[#8FA0B4] mb-1 uppercase tracking-wide">
                                    Risk level: {seoQa.aiInsights.riskLevel}
                                </p>
                                <ul className="list-disc list-inside text-sm text-[#5A6A7E] space-y-1">
                                    {seoQa.aiInsights.findings.slice(0, 3).map((item) => (
                                        <li key={item}>{item}</li>
                                    ))}
                                </ul>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mb-5">
                            <AdvancedListCard
                                title="Ranking Watchlist"
                                description="Keyword-position tracking for top location-procedure intents."
                                data={seoQa.monitors.rankingWatchlist.map((item) => ({
                                    name: item.keywordHint,
                                    sessions: item.impressions,
                                    conversions: item.clicks,
                                    conversionRate: item.averagePosition,
                                }))}
                            />
                            <AdvancedListCard
                                title="Top Dynamic Landing Pages (24h)"
                                description="Real-time sessions and conversions for location variants."
                                data={seoQa.monitors.topPagesByTraffic.map((item) => ({
                                    name: `${item.procedureName} · ${item.locationName}`,
                                    sessions: item.sessions24h,
                                    conversions: item.conversions24h,
                                    conversionRate:
                                        item.sessions24h > 0
                                            ? Number(
                                                  (
                                                      (item.conversions24h / item.sessions24h) *
                                                      100
                                                  ).toFixed(1)
                                              )
                                            : 0,
                                }))}
                            />
                        </div>

                        <div className="rounded-xl border border-[#E8E3E1] bg-white/70 p-4">
                            <h4 className="text-sm font-semibold text-[#2D202C] mb-2">
                                Location Variant QA Matrix
                            </h4>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="text-left text-[#5A6A7E] border-b border-[#E8ECF0]">
                                            <th className="py-2 pr-3">Variant</th>
                                            <th className="py-2 pr-3">Schema</th>
                                            <th className="py-2 pr-3">OpenGraph</th>
                                            <th className="py-2 pr-3">hreflang</th>
                                            <th className="py-2 pr-3">Indexed</th>
                                            <th className="py-2 pr-3">Pos.</th>
                                            <th className="py-2 pr-3">Sessions 24h</th>
                                            <th className="py-2">Duplicate</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {seoQa.variants.slice(0, 18).map((item) => (
                                            <tr
                                                key={`${item.entityId}-${item.locationId}`}
                                                className="border-b border-[#F0F3F6]"
                                            >
                                                <td className="py-2 pr-3 text-[#2D202C] font-medium">
                                                    {item.procedureName} · {item.locationName}
                                                </td>
                                                <td className="py-2 pr-3 text-[#5A6A7E]">
                                                    {item.metadataValidation.schemaMedicalClinic ===
                                                    null
                                                        ? 'n/a'
                                                        : item.metadataValidation
                                                                .schemaMedicalClinic
                                                          ? 'pass'
                                                          : 'fail'}
                                                </td>
                                                <td className="py-2 pr-3 text-[#5A6A7E]">
                                                    {item.metadataValidation.openGraph === null
                                                        ? 'n/a'
                                                        : item.metadataValidation.openGraph
                                                          ? 'pass'
                                                          : 'fail'}
                                                </td>
                                                <td className="py-2 pr-3 text-[#5A6A7E]">
                                                    {item.metadataValidation.hreflang === null
                                                        ? 'n/a'
                                                        : item.metadataValidation.hreflang
                                                          ? 'pass'
                                                          : 'fail'}
                                                </td>
                                                <td className="py-2 pr-3 text-[#5A6A7E]">
                                                    {item.indexation.isIndexed === 1
                                                        ? 'yes'
                                                        : item.indexation.isIndexed === 0
                                                          ? 'no'
                                                          : 'unknown'}
                                                </td>
                                                <td className="py-2 pr-3 text-[#5A6A7E]">
                                                    {item.rankings.averagePosition > 0
                                                        ? item.rankings.averagePosition.toFixed(1)
                                                        : '—'}
                                                </td>
                                                <td className="py-2 pr-3 text-[#5A6A7E]">
                                                    {item.performance.sessions24h}
                                                </td>
                                                <td className="py-2 text-[#5A6A7E]">
                                                    {item.seoQuality.duplicateRisk ? 'risk' : 'ok'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                ) : null}
            </div>
        </div>
    );
}
