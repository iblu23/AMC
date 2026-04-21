'use client';

import { useState } from 'react';
import type { PricingDoctor } from '@/services/api';

/**
 * Optimized pricing doctors hook that eliminates TanStack Query overhead.
 *
 * **Usage**:
 * ```tsx
 * const { doctors, isFetching } = usePricingDoctorsServerData(initialDoctors);
 * ```
 *
 * **Advantages**:
 * - No TanStack Query (removes extra bundle weight)
 * - Works with server-rendered data
 * - Suitable for static/low-volatility data
 *
 * **When to use**:
 * - You have initial server-rendered doctor data
 * - Doctor list rarely changes during a session
 * - No need for complex query caching
 */
export function usePricingDoctorsServerData(initialDoctors: PricingDoctor[] = []): {
    doctors: PricingDoctor[];
    isFetching: boolean;
} {
    const [doctors] = useState<PricingDoctor[]>(initialDoctors);
    const [isFetching] = useState(false);

    return {
        doctors,
        isFetching,
    };
}
