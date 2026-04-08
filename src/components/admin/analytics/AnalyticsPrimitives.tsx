import type { ReactNode } from 'react';
import { Info } from 'lucide-react';

const surfaceBase =
    'rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]';

export function Surface({ children, className = '' }: { children: ReactNode; className?: string }) {
    return <section className={`${surfaceBase} ${className}`}>{children}</section>;
}

export function SectionHeading({
    eyebrow,
    title,
    description,
    help,
    actions,
}: {
    eyebrow?: string;
    title: string;
    description?: string;
    help?: string;
    actions?: ReactNode;
}) {
    return (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1.5">
                {eyebrow ? (
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[rgba(46,25,43,0.55)]">
                        {eyebrow}
                    </p>
                ) : null}
                <div className="flex items-center gap-2">
                    <h2 className="text-xl font-semibold tracking-[-0.02em] text-[#2E192B]">
                        {title}
                    </h2>
                    {help ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[rgba(206,163,120,0.28)] bg-white/70 px-2 py-1 text-[11px] text-[rgba(46,25,43,0.72)]">
                            <Info className="h-3.5 w-3.5 text-[#B8845A]" aria-hidden="true" />
                            <span>{help}</span>
                        </span>
                    ) : null}
                </div>
                {description ? (
                    <p className="max-w-3xl text-sm leading-6 text-[rgba(46,25,43,0.72)]">
                        {description}
                    </p>
                ) : null}
            </div>
            {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
    );
}

export function FilterChip({
    active,
    children,
    onClick,
}: {
    active?: boolean;
    children: ReactNode;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={`rounded-full border px-3.5 py-2 text-sm transition-all duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8845A] focus-visible:ring-offset-2 ${
                active
                    ? 'border-[rgba(206,163,120,0.48)] bg-[rgba(206,163,120,0.12)] text-[#2E192B] shadow-sm'
                    : 'border-[rgba(206,163,120,0.22)] bg-white/75 text-[rgba(46,25,43,0.72)] hover:border-[rgba(206,163,120,0.38)] hover:bg-white'
            }`}
        >
            {children}
        </button>
    );
}

export function TinySparkline({ values, stroke }: { values: number[]; stroke: string }) {
    if (values.length < 2) {
        return <div className="h-14 rounded-2xl bg-white/60" aria-hidden="true" />;
    }

    const width = 160;
    const height = 56;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = Math.max(1, max - min);

    const path = values
        .map((value, index) => {
            const x = (index / (values.length - 1)) * width;
            const y = height - ((value - min) / range) * (height - 8) - 4;
            return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
        })
        .join(' ');

    return (
        <svg viewBox={`0 0 ${width} ${height}`} className="h-14 w-full" aria-hidden="true">
            <path d={path} fill="none" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
    );
}

export function KpiCard({
    label,
    value,
    helper,
    sparkline,
    tone,
    onClick,
}: {
    label: string;
    value: string;
    helper: string;
    sparkline: number[];
    tone: 'plum' | 'champagne' | 'emerald' | 'rose';
    onClick?: () => void;
}) {
    const toneMap = {
        plum: '#775262',
        champagne: '#CEA378',
        emerald: '#2E8B57',
        rose: '#B55D73',
    } as const;

    return (
        <button
            type="button"
            onClick={onClick}
            className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-white/85 p-5 text-left shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_10px_30px_rgba(46,25,43,0.06)] transition-all duration-200 ease-in-out hover:-translate-y-0.5 hover:shadow-[0_14px_40px_rgba(46,25,43,0.10)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8845A] focus-visible:ring-offset-2"
        >
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[rgba(46,25,43,0.55)]">
                        {label}
                    </p>
                    <p className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-[#2E192B]">
                        {value}
                    </p>
                </div>
                <span
                    className="mt-1 inline-flex h-3 w-3 rounded-full"
                    style={{ backgroundColor: toneMap[tone] }}
                    aria-hidden="true"
                />
            </div>
            <div className="mt-4">
                <TinySparkline values={sparkline} stroke={toneMap[tone]} />
            </div>
            <p className="mt-2 text-sm leading-6 text-[rgba(46,25,43,0.72)]">{helper}</p>
        </button>
    );
}

export function DualLineChart({
    data,
    firstKey,
    secondKey,
    firstLabel,
    secondLabel,
    firstColor,
    secondColor,
}: {
    data: Array<Record<string, number | string>>;
    firstKey: string;
    secondKey?: string;
    firstLabel: string;
    secondLabel?: string;
    firstColor: string;
    secondColor?: string;
}) {
    if (!data.length) {
        return <p className="text-sm text-[rgba(46,25,43,0.55)]">No chart data available.</p>;
    }

    const width = 720;
    const height = 240;
    const padding = 18;
    const numericValues = data.flatMap((row) => {
        const primary = Number(row[firstKey] ?? 0);
        const secondary = secondKey ? Number(row[secondKey] ?? 0) : 0;
        return secondKey ? [primary, secondary] : [primary];
    });
    const max = Math.max(1, ...numericValues);

    const toPath = (key: string) =>
        data
            .map((row, index) => {
                const x = padding + (index / Math.max(1, data.length - 1)) * (width - padding * 2);
                const y =
                    height - padding - (Number(row[key] ?? 0) / max) * (height - padding * 2 - 12);
                return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
            })
            .join(' ');

    return (
        <div className="space-y-3">
            <svg viewBox={`0 0 ${width} ${height}`} className="h-60 w-full" aria-hidden="true">
                <defs>
                    <linearGradient id="analytics-area-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={firstColor} stopOpacity="0.18" />
                        <stop offset="100%" stopColor={firstColor} stopOpacity="0" />
                    </linearGradient>
                </defs>
                {Array.from({ length: 4 }).map((_, index) => {
                    const y = padding + ((height - padding * 2) / 3) * index;
                    return (
                        <line
                            key={y}
                            x1={padding}
                            y1={y}
                            x2={width - padding}
                            y2={y}
                            stroke="rgba(46,25,43,0.08)"
                            strokeDasharray="4 8"
                        />
                    );
                })}
                <path
                    d={`${toPath(firstKey)} L ${width - padding} ${height - padding} L ${padding} ${height - padding} Z`}
                    fill="url(#analytics-area-fill)"
                />
                <path
                    d={toPath(firstKey)}
                    fill="none"
                    stroke={firstColor}
                    strokeWidth="3"
                    strokeLinecap="round"
                />
                {secondKey && secondColor ? (
                    <path
                        d={toPath(secondKey)}
                        fill="none"
                        stroke={secondColor}
                        strokeWidth="2.25"
                        strokeLinecap="round"
                    />
                ) : null}
            </svg>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[rgba(46,25,43,0.72)]">
                <span className="inline-flex items-center gap-2">
                    <span
                        className="h-[3px] w-4 rounded-full"
                        style={{ backgroundColor: firstColor }}
                    />
                    {firstLabel}
                </span>
                {secondKey && secondColor && secondLabel ? (
                    <span className="inline-flex items-center gap-2">
                        <span
                            className="h-[3px] w-4 rounded-full"
                            style={{ backgroundColor: secondColor }}
                        />
                        {secondLabel}
                    </span>
                ) : null}
            </div>
        </div>
    );
}

export function HorizontalBarList({
    rows,
    valueKey,
    valueSuffix = '',
}: {
    rows: Array<Record<string, string | number>>;
    valueKey: string;
    valueSuffix?: string;
}) {
    if (!rows.length) {
        return <p className="text-sm text-[rgba(46,25,43,0.55)]">No comparison data available.</p>;
    }

    const max = Math.max(1, ...rows.map((row) => Number(row[valueKey] ?? 0)));

    return (
        <div className="space-y-3">
            {rows.map((row) => {
                const label = String(row.label ?? row.name ?? row.source ?? 'Item');
                const value = Number(row[valueKey] ?? 0);
                return (
                    <div key={label} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-3 text-sm">
                            <span className="truncate text-[#2E192B]">{label}</span>
                            <span className="text-[rgba(46,25,43,0.62)]">
                                {value.toLocaleString()}
                                {valueSuffix}
                            </span>
                        </div>
                        <div className="h-2 rounded-full bg-[rgba(46,25,43,0.07)]">
                            <div
                                className="h-2 rounded-full bg-[linear-gradient(90deg,rgba(119,82,98,0.92)_0%,rgba(206,163,120,0.92)_100%)]"
                                style={{ width: `${Math.max(8, (value / max) * 100)}%` }}
                            />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

export function DonutChart({
    title,
    data,
}: {
    title: string;
    data: Array<{ name: string; percentage: number }>;
}) {
    if (!data.length) {
        return (
            <div className="space-y-2">
                <p className="text-sm font-medium text-[#2E192B]">{title}</p>
                <p className="text-sm text-[rgba(46,25,43,0.55)]">
                    No distribution data available.
                </p>
            </div>
        );
    }

    const colors = ['#775262', '#CEA378', '#5B3B4A', '#AE919D', '#C9935A', '#866877'];
    let angle = -90;
    const slices = data.slice(0, 5).map((item, index) => {
        const sweep = (item.percentage / 100) * 360;
        const start = angle;
        angle += sweep;
        const end = angle;

        const radius = 52;
        const cx = 64;
        const cy = 64;
        const toPoint = (degrees: number) => {
            const radians = (degrees * Math.PI) / 180;
            return { x: cx + radius * Math.cos(radians), y: cy + radius * Math.sin(radians) };
        };
        const startPoint = toPoint(start);
        const endPoint = toPoint(end);
        const largeArc = sweep > 180 ? 1 : 0;
        const path = `M ${startPoint.x} ${startPoint.y} A ${radius} ${radius} 0 ${largeArc} 1 ${endPoint.x} ${endPoint.y}`;

        return (
            <path
                key={item.name}
                d={path}
                fill="none"
                stroke={colors[index % colors.length]}
                strokeWidth="20"
                strokeLinecap="round"
            />
        );
    });

    return (
        <div className="grid gap-4 sm:grid-cols-[140px_minmax(0,1fr)] sm:items-center">
            <div>
                <p className="mb-3 text-sm font-medium text-[#2E192B]">{title}</p>
                <svg viewBox="0 0 128 128" className="h-32 w-32" aria-hidden="true">
                    <circle
                        cx="64"
                        cy="64"
                        r="52"
                        fill="none"
                        stroke="rgba(46,25,43,0.06)"
                        strokeWidth="20"
                    />
                    {slices}
                </svg>
            </div>
            <div className="space-y-2 text-sm">
                {data.slice(0, 5).map((item, index) => (
                    <div key={item.name} className="flex items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-2 text-[rgba(46,25,43,0.72)]">
                            <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{
                                    backgroundColor: [
                                        '#775262',
                                        '#CEA378',
                                        '#5B3B4A',
                                        '#AE919D',
                                        '#C9935A',
                                    ][index % 5],
                                }}
                            />
                            {item.name}
                        </span>
                        <span className="font-medium text-[#2E192B]">
                            {item.percentage.toFixed(1)}%
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}

export function HeatGrid({
    rows,
    label,
}: {
    rows: Array<{ name: string; intensity: number; sublabel?: string }>;
    label: string;
}) {
    if (!rows.length) {
        return <p className="text-sm text-[rgba(46,25,43,0.55)]">No heatmap data available.</p>;
    }

    const max = Math.max(1, ...rows.map((row) => row.intensity));

    return (
        <div className="space-y-3">
            <p className="text-sm font-medium text-[#2E192B]">{label}</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {rows.map((row) => {
                    const opacity = 0.14 + (row.intensity / max) * 0.68;
                    return (
                        <div
                            key={`${row.name}-${row.sublabel ?? ''}`}
                            className="rounded-2xl border border-white/70 p-3"
                            style={{ backgroundColor: `rgba(119, 82, 98, ${opacity.toFixed(2)})` }}
                        >
                            <p className="text-sm font-medium text-white">{row.name}</p>
                            {row.sublabel ? (
                                <p className="text-xs text-white/80">{row.sublabel}</p>
                            ) : null}
                            <p className="mt-3 text-xs uppercase tracking-[0.16em] text-white/90">
                                {row.intensity}
                            </p>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export function DetailTable({
    caption,
    columns,
    rows,
}: {
    caption: string;
    columns: string[];
    rows: string[][];
}) {
    return (
        <div className="overflow-hidden rounded-[1.5rem] border border-[rgba(206,163,120,0.18)] bg-white/80">
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[rgba(46,25,43,0.08)] text-left text-sm">
                    <caption className="sr-only">{caption}</caption>
                    <thead className="bg-[rgba(46,25,43,0.03)] text-[rgba(46,25,43,0.72)]">
                        <tr>
                            {columns.map((column) => (
                                <th key={column} scope="col" className="px-4 py-3 font-medium">
                                    {column}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[rgba(46,25,43,0.06)] text-[#2E192B]">
                        {rows.map((row, rowIndex) => (
                            <tr key={`${caption}-${rowIndex}`}>
                                {row.map((cell, cellIndex) => (
                                    <td
                                        key={`${caption}-${rowIndex}-${cellIndex}`}
                                        className="px-4 py-3 align-top"
                                    >
                                        {cell}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
