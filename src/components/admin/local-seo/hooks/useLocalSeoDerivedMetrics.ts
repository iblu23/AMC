import { useMemo } from 'react';
import type { ContentLocationItem } from '@/services/adminApi';
import { ITEMS_PER_PAGE } from '../types';

export function useLocalSeoDerivedMetrics(
    items: ContentLocationItem[],
    total: number,
    selectedIds: Set<number>
) {
    const allSelected = useMemo(
        () => items.length > 0 && items.every((item) => selectedIds.has(item.id)),
        [items, selectedIds]
    );

    const totalPages = useMemo(() => Math.ceil(total / ITEMS_PER_PAGE), [total]);

    const publishedCount = useMemo(() => items.filter((item) => item.isPublished).length, [items]);

    const pendingReviewCount = useMemo(
        () => items.filter((item) => item.aiContentStatus === 'review_required').length,
        [items]
    );

    const totalPageViews = useMemo(
        () => items.reduce((sum, item) => sum + (item.pageViews ?? 0), 0),
        [items]
    );

    return {
        allSelected,
        totalPages,
        publishedCount,
        pendingReviewCount,
        totalPageViews,
    };
}
