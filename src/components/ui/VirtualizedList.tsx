'use client';

import { useRef, type ReactNode, type CSSProperties } from 'react';
import { useVirtualizer, type VirtualItem } from '@tanstack/react-virtual';

/** Minimum item count before virtualization activates. Below this, children render normally. */
const DEFAULT_THRESHOLD = 20;

/** Default estimated row height (px) used for initial layout before measurement. */
const DEFAULT_ESTIMATE_SIZE = 72;

/** Default overscan – how many items to render beyond the visible area. */
const DEFAULT_OVERSCAN = 5;

interface VirtualizedListProps<T> {
    /** Full list of items. */
    items: T[];
    /** Render a single item. `virtualRow` is provided so callers can attach `measureElement`. */
    renderItem: (item: T, index: number, virtualRow: VirtualItem) => ReactNode;
    /** Unique key extractor. Falls back to index if omitted. */
    getItemKey?: (item: T, index: number) => string | number;
    /** Max visible height in pixels. Scrollable container is capped at this. */
    maxHeight?: number;
    /** Item count threshold before virtualization kicks in. Items ≤ threshold render without virtualizer. */
    threshold?: number;
    /** Estimated row height (px). Used for initial layout before dynamic measurement. */
    estimateSize?: number;
    /** Number of items to render outside the visible area. */
    overscan?: number;
    /** CSS class applied to the scrollable container when virtualized. */
    className?: string;
    /** Inline style applied to the scrollable container when virtualized. */
    style?: CSSProperties;
    /** Fallback renderer when item count is below threshold (renders all items without virtualizer). */
    renderAll?: (items: T[]) => ReactNode;
}

/**
 * Generic virtualised list wrapper powered by @tanstack/react-virtual.
 *
 * When item count ≤ `threshold`, the list is rendered normally via `renderAll`
 * (or a plain map with `renderItem`), avoiding unnecessary virtualisation overhead
 * for small collections.
 */
export default function VirtualizedList<T>({
    items,
    renderItem,
    getItemKey,
    maxHeight = 600,
    threshold = DEFAULT_THRESHOLD,
    estimateSize = DEFAULT_ESTIMATE_SIZE,
    overscan = DEFAULT_OVERSCAN,
    className,
    style,
    renderAll,
}: VirtualizedListProps<T>) {
    const parentRef = useRef<HTMLDivElement>(null);

    const virtualizer = useVirtualizer({
        count: items.length,
        getScrollElement: () => parentRef.current,
        estimateSize: () => estimateSize,
        overscan,
        getItemKey: getItemKey ? (index) => getItemKey(items[index], index) : undefined,
    });

    // Below threshold → render without virtualizer
    if (items.length <= threshold) {
        if (renderAll) return <>{renderAll(items)}</>;
        return (
            <>
                {items.map((item, index) =>
                    renderItem(item, index, {
                        index,
                        start: 0,
                        end: 0,
                        size: estimateSize,
                        key: getItemKey ? getItemKey(item, index) : index,
                        lane: 0,
                    } as VirtualItem)
                )}
            </>
        );
    }

    return (
        <div
            ref={parentRef}
            className={
                className ??
                'overflow-y-auto scrollbar-thin scrollbar-thumb-primary/20 scrollbar-track-transparent'
            }
            style={{ maxHeight, ...style }}
        >
            <div
                style={{
                    height: `${virtualizer.getTotalSize()}px`,
                    width: '100%',
                    position: 'relative',
                }}
            >
                {virtualizer.getVirtualItems().map((virtualRow) => {
                    const item = items[virtualRow.index];
                    return (
                        <div
                            key={virtualRow.key}
                            ref={virtualizer.measureElement}
                            data-index={virtualRow.index}
                            style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                width: '100%',
                                transform: `translateY(${virtualRow.start}px)`,
                            }}
                        >
                            {renderItem(item, virtualRow.index, virtualRow)}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
