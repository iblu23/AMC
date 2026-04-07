/**
 * @file src/features/_TEMPLATE/hooks/use_TEMPLATE.ts
 * @description Data-fetching hook for the feature's primary entity list.
 *
 * Pattern: TanStack Query wrapping a fetch to the feature's API route.
 * Keep hooks thin — business logic belongs in the server service.
 */

'use client';

import { useQuery } from '@tanstack/react-query';
import type { _TEMPLATEApiResponse } from '../types';

// ─── Query keys ───────────────────────────────────────────────────────────────

export const _TEMPLATEKeys = {
    all: () => ['_TEMPLATE'] as const,
    list: (page: number) => [..._TEMPLATEKeys.all(), 'list', page] as const,
} as const;

// ─── Hook ─────────────────────────────────────────────────────────────────────

interface Use_TEMPLATEListOptions {
    page?: number;
    pageSize?: number;
    enabled?: boolean;
}

export function use_TEMPLATEList({
    page = 1,
    pageSize = 20,
    enabled = true,
}: Use_TEMPLATEListOptions = {}) {
    return useQuery<_TEMPLATEApiResponse>({
        queryKey: _TEMPLATEKeys.list(page),
        queryFn: async () => {
            const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
            const res = await fetch(`/api/_template?${params.toString()}`);
            if (!res.ok) throw new Error('Failed to fetch _TEMPLATE list');
            return res.json() as Promise<_TEMPLATEApiResponse>;
        },
        enabled,
        staleTime: 60_000,
    });
}
