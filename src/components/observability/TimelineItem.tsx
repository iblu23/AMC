'use client';

import { memo } from 'react';
import type { Event } from '@/lib/observability/correlation';

const COLOR_MAP: Record<Event['type'], string> = {
    vitals: 'bg-rose-500',
    react: 'bg-indigo-500',
    span: 'bg-cyan-600',
    gpu: 'bg-amber-500',
    asset: 'bg-violet-500',
};

export const TimelineItem = memo(function TimelineItem({
    event,
    left,
    width,
    top,
    highlighted,
    selected,
    onClick,
    onHover,
}: {
    event: Event;
    left: number;
    width: number;
    top: number;
    highlighted: boolean;
    selected: boolean;
    onClick: () => void;
    onHover: (event: Event | null, x: number, y: number) => void;
}) {
    const base = COLOR_MAP[event.type];
    const ring = selected ? 'ring-2 ring-[#1D5394]' : highlighted ? 'ring-2 ring-[#CEA277]' : '';

    return (
        <button
            type="button"
            aria-label={`${event.type}:${event.name}`}
            className={`absolute rounded ${base} ${ring} transition-all duration-150 ease-in-out`}
            style={{ left: `${left}%`, width: `${Math.max(0.8, width)}%`, top, height: 14 }}
            onClick={onClick}
            onMouseEnter={(mouseEvent) => onHover(event, mouseEvent.clientX, mouseEvent.clientY)}
            onMouseLeave={(mouseEvent) => onHover(null, mouseEvent.clientX, mouseEvent.clientY)}
        />
    );
});
