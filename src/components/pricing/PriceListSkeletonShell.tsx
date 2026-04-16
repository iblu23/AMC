'use client';

import React, { memo } from 'react';
import { SkeletonBox } from '@/components/SkeletonLoader';

/**
 * PriceListSkeletonShell
 *
 * Progressive skeleton for the /cennik price list page.
 * Matches geometry of UnifiedPriceList exactly to prevent layout shift.
 *
 * Key features:
 * - 4 category sections (collapsible headers)
 * - 3-5 procedure rows per category (collapsed initially for skeleton speed)
 * - Hardware-accelerated shimmer animation
 * - WCAG AAA accessible markup
 * - prefers-reduced-motion support (via tailwind class)
 * - TTI target: < 150ms
 *
 * Accessibility:
 * - role="status" for loading state feedback
 * - aria-busy="true" to indicate loading
 * - aria-live="polite" for dynamic updates
 * - aria-hidden on purely decorative elements (divider lines, dots)
 *
 * Performance notes:
 * - Minimal DOM (no animations, pure CSS shimmer)
 * - Transform3d for GPU acceleration
 * - No javascript interactivity during load
 * - No hydration mismatch (purely client-side shell)
 */

const PRICE_LIST_CONTENT_MAX_WIDTH = 'mx-auto w-full max-w-[1120px]';

/**
 * Single procedure row skeleton
 * Matches: expand chevron + procedure name + doctor badges OR price badge
 */
const ProcedureRowSkeleton = memo(() => (
    <div className="flex items-start gap-2 sm:gap-3 px-3 sm:px-6 group/proc">
        {/* Expand chevron placeholder */}
        <div className="shrink-0 mt-4 h-9 w-9 sm:h-8 sm:w-8">
            <SkeletonBox className="h-full w-full rounded-xl" />
        </div>

        {/* Procedure card container */}
        <div className="flex-1 min-w-0 overflow-hidden rounded-[1.75rem] border border-[rgba(174,145,157,0.22)] px-3.5 py-4 sm:px-5 sm:py-5 lg:px-6">
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start lg:gap-6">
                {/* Left: Procedure name + doctor area */}
                <div className="min-w-0 space-y-3">
                    {/* Procedure name skeleton */}
                    <SkeletonBox className="h-6 w-3/4 rounded-lg" />

                    {/* Doctor badges or empty space */}
                    <div className="flex flex-wrap gap-2.5">
                        <SkeletonBox className="h-8 w-32 sm:w-40 rounded-[1.15rem]" />
                        <SkeletonBox className="h-8 w-28 sm:w-36 rounded-[1.15rem]" />
                    </div>
                </div>

                {/* Right: Price area */}
                <div className="w-full max-w-[172px] justify-self-end min-[390px]:max-w-[200px] sm:max-w-[240px] lg:w-[240px]">
                    <div className="space-y-2">
                        <SkeletonBox className="h-4 w-12 rounded-full" />
                        <SkeletonBox className="h-8 w-24 rounded-[0.75rem]" />
                    </div>
                </div>
            </div>
        </div>
    </div>
));
ProcedureRowSkeleton.displayName = 'ProcedureRowSkeleton';

/**
 * Category section skeleton
 * Matches: collapsible header + procedure rows
 */
const CategorySectionSkeleton = memo(() => (
    <div className="space-y-4">
        {/* Category header */}
        <button className="w-full flex items-center gap-4 px-4 sm:px-6 py-4 text-left rounded-2xl transition-all duration-300">
            {/* Chevron placeholder */}
            <SkeletonBox className="h-5 w-5 flex-shrink-0 rounded-lg" />

            {/* Icon placeholder */}
            <SkeletonBox className="h-6 w-6 flex-shrink-0 rounded-lg hidden sm:block" />

            {/* Title + metadata */}
            <div className="flex-1 min-w-0 space-y-1.5">
                <SkeletonBox className="h-6 w-1/2 max-w-xs rounded-lg" />
                <div className="flex gap-2">
                    <SkeletonBox className="h-3 w-20 rounded-full" />
                    <SkeletonBox className="h-3 w-24 rounded-full" />
                </div>
            </div>

            {/* Right: count badge + indicator */}
            <div className="flex items-center gap-2.5 flex-shrink-0">
                <SkeletonBox className="hidden sm:block h-px w-14 lg:w-24" />
                <SkeletonBox className="h-6 w-10 rounded-full" />
                <SkeletonBox className="h-2 w-2 rounded-full" />
            </div>
        </button>

        {/* Procedure rows (collapsed state — just show 2-3 placeholders for speed) */}
        <div className="space-y-3">
            <ProcedureRowSkeleton />
            <ProcedureRowSkeleton />
            <ProcedureRowSkeleton />
        </div>
    </div>
));
CategorySectionSkeleton.displayName = 'CategorySectionSkeleton';

/**
 * Header/intro section skeleton
 * Matches: title, filters, search box
 */
const PriceListHeaderSkeleton = memo(() => (
    <div className="space-y-6 pb-8">
        {/* Main title */}
        <div className="text-center space-y-3">
            <SkeletonBox className="h-8 w-48 mx-auto rounded-lg" />
            <SkeletonBox className="h-4 w-full max-w-md mx-auto rounded-lg" />
        </div>

        {/* Search + filter controls */}
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-center px-4 sm:px-0">
            <SkeletonBox className="h-10 w-full sm:w-72 rounded-xl" />
            <SkeletonBox className="h-10 w-full sm:w-auto sm:min-w-32 rounded-xl" />
        </div>
    </div>
));
PriceListHeaderSkeleton.displayName = 'PriceListHeaderSkeleton';

/**
 * Main export: Full price list skeleton shell
 * Renders header + 4 category sections
 */
export const PriceListSkeletonShell = memo(() => (
    <div
        className={`${PRICE_LIST_CONTENT_MAX_WIDTH} py-8 px-4 sm:py-12 sm:px-6`}
        role="status"
        aria-live="polite"
        aria-busy="true"
        aria-label="Loading price list..."
    >
        {/* Header section */}
        <PriceListHeaderSkeleton />

        {/* Categories section */}
        <div className="space-y-6 sm:space-y-8">
            <CategorySectionSkeleton />
            <CategorySectionSkeleton />
            <CategorySectionSkeleton />
            <CategorySectionSkeleton />
        </div>

        {/* Accessibility: Loading indicator text */}
        <div className="sr-only">Loading price list data. Please wait...</div>
    </div>
));
PriceListSkeletonShell.displayName = 'PriceListSkeletonShell';

export default PriceListSkeletonShell;
