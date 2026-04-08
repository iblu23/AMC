'use client';

import { memo, useMemo } from 'react';

interface GraphPoint {
    time: number;
    fps: number;
    frameTimeMs: number;
}

function buildPath(
    points: GraphPoint[],
    valueSelector: (point: GraphPoint) => number,
    min: number,
    max: number,
    width: number,
    height: number,
    pad: number
): string {
    const chartWidth = width - pad * 2;
    const chartHeight = height - pad * 2;
    const span = Math.max(1e-9, max - min);

    return points
        .map((point, index) => {
            const x = pad + (index / Math.max(points.length - 1, 1)) * chartWidth;
            const y = pad + chartHeight - ((valueSelector(point) - min) / span) * chartHeight;
            return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
        })
        .join(' ');
}

export const GpuRealtimeGraph = memo(function GpuRealtimeGraph({
    points,
}: {
    points: GraphPoint[];
}) {
    const width = 760;
    const height = 220;
    const pad = 20;

    const domains = useMemo(() => {
        if (points.length === 0) {
            return {
                fpsMin: 0,
                fpsMax: 60,
                ftMin: 0,
                ftMax: 50,
            };
        }

        const fpsValues = points.map((point) => point.fps);
        const frameValues = points.map((point) => point.frameTimeMs);

        return {
            fpsMin: Math.min(...fpsValues, 0),
            fpsMax: Math.max(...fpsValues, 60),
            ftMin: Math.min(...frameValues, 0),
            ftMax: Math.max(...frameValues, 34),
        };
    }, [points]);

    if (points.length === 0) {
        return (
            <p className="text-sm text-[rgba(46,25,43,0.55)]">No GPU time series data available.</p>
        );
    }

    const fpsPath = buildPath(
        points,
        (point) => point.fps,
        domains.fpsMin,
        domains.fpsMax,
        width,
        height,
        pad
    );
    const framePath = buildPath(
        points,
        (point) => point.frameTimeMs,
        domains.ftMin,
        domains.ftMax,
        width,
        height,
        pad
    );

    return (
        <div>
            <svg viewBox={`0 0 ${width} ${height}`} className="h-[220px] w-full">
                <path d={fpsPath} fill="none" stroke="#1D5394" strokeWidth="2.4" />
                <path d={framePath} fill="none" stroke="#CEA277" strokeWidth="2.4" />
            </svg>
            <div className="mt-2 flex items-center gap-4 text-xs text-[rgba(46,25,43,0.72)]">
                <span className="inline-flex items-center gap-1">
                    <span className="h-[2px] w-3 rounded bg-[#1D5394]" /> FPS
                </span>
                <span className="inline-flex items-center gap-1">
                    <span className="h-[2px] w-3 rounded bg-[#CEA277]" /> Frame Time (ms)
                </span>
            </div>
        </div>
    );
});
