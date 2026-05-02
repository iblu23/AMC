import { memo } from 'react';

/**
 * Geometry-matching skeleton loaders for various page layouts.
 * Uses hardware-accelerated shimmer animation via translate3d.
 * No layout shift — dimensions match final rendered components.
 */

const shimmerClass =
    'relative overflow-hidden before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_1.5s_infinite] before:bg-gradient-to-r before:from-transparent before:via-white/40 before:to-transparent motion-reduce:before:animate-none';

const Block = ({ className = '' }: { className?: string }) => (
    <div className={`rounded-xl bg-slate-200/60 ${shimmerClass} ${className}`} />
);

/** Primitive for geometry-matched loading placeholders */
export const SkeletonBox = memo(({ className = '' }: { className?: string }) => (
    <Block className={className} />
));
SkeletonBox.displayName = 'SkeletonBox';

/** Primitive for inline text placeholders inside controls */
export const SkeletonTextLine = memo(
    ({ className = 'h-4 w-24 rounded-full' }: { className?: string }) => (
        <Block className={className} />
    )
);
SkeletonTextLine.displayName = 'SkeletonTextLine';

/** Full-page skeleton matching a typical content page */
export const PageSkeleton = memo(() => (
    <div className="min-h-screen pt-24 pb-16 px-4 sm:px-6 md:px-8 lg:px-12">
        <div className="max-w-[1600px] mx-auto space-y-8 animate-pulse">
            {/* Page title area */}
            <div className="text-center space-y-4 py-8">
                <Block className="h-5 w-24 mx-auto" />
                <Block className="h-10 w-80 mx-auto max-w-full" />
                <Block className="h-4 w-96 mx-auto max-w-full" />
            </div>

            {/* Card grid skeleton */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                    <CardSkeleton key={i} />
                ))}
            </div>
        </div>
    </div>
));
PageSkeleton.displayName = 'PageSkeleton';

/** Card skeleton matching typical data card geometry */
export const CardSkeleton = memo(() => (
    <div className="rounded-2xl bg-white/60 backdrop-blur-sm border border-white/40 shadow-lg p-6 space-y-4">
        <Block className="h-40 w-full rounded-xl" />
        <Block className="h-5 w-3/4" />
        <Block className="h-4 w-full" />
        <Block className="h-4 w-2/3" />
        <div className="flex gap-2 pt-2">
            <Block className="h-8 w-20 rounded-full" />
            <Block className="h-8 w-20 rounded-full" />
        </div>
    </div>
));
CardSkeleton.displayName = 'CardSkeleton';

/** Section skeleton for streamed/lazy page blocks. */
export const SectionSkeleton = memo(
    ({ rows = 3, className = '' }: { rows?: number; className?: string }) => (
        <section
            role="status"
            aria-live="polite"
            aria-busy="true"
            className={`rounded-2xl bg-white/60 backdrop-blur-sm border border-white/40 shadow-lg p-6 space-y-3 ${className}`}
        >
            <Block className="h-6 w-1/3" />
            {Array.from({ length: rows }).map((_, i) => (
                <Block key={i} className="h-4 w-full" />
            ))}
        </section>
    )
);
SectionSkeleton.displayName = 'SectionSkeleton';

/** Gallery page skeleton */
export const GallerySkeleton = memo(() => (
    <div className="min-h-screen pt-24 pb-16 px-4 sm:px-6 md:px-8 lg:px-12">
        <div className="max-w-[1600px] mx-auto space-y-8 animate-pulse">
            <div className="text-center space-y-4 py-8">
                <Block className="h-10 w-48 mx-auto" />
                <Block className="h-4 w-72 mx-auto max-w-full" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {Array.from({ length: 12 }).map((_, i) => (
                    <Block key={i} className="aspect-square rounded-xl" />
                ))}
            </div>
        </div>
    </div>
));
GallerySkeleton.displayName = 'GallerySkeleton';

/** Admin dashboard skeleton */
export const AdminSkeleton = memo(() => (
    <div className="min-h-screen flex">
        {/* Sidebar */}
        <div className="w-64 bg-slate-100/80 p-4 space-y-4 animate-pulse hidden lg:block">
            <Block className="h-10 w-full" />
            {Array.from({ length: 8 }).map((_, i) => (
                <Block key={i} className="h-8 w-full" />
            ))}
        </div>
        {/* Content */}
        <div className="flex-1 p-6 space-y-6 animate-pulse">
            <Block className="h-8 w-48" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {Array.from({ length: 3 }).map((_, i) => (
                    <Block key={i} className="h-28 rounded-xl" />
                ))}
            </div>
            <Block className="h-64 rounded-xl" />
        </div>
    </div>
));
AdminSkeleton.displayName = 'AdminSkeleton';

/** Home page hero skeleton */
export const HomeSkeleton = memo(() => (
    <div className="min-h-screen animate-pulse">
        {/* Hero */}
        <div className="h-[80vh] flex items-center justify-center px-8">
            <div className="text-center space-y-6 max-w-2xl w-full">
                <Block className="h-12 w-3/4 mx-auto" />
                <Block className="h-6 w-full mx-auto" />
                <Block className="h-6 w-2/3 mx-auto" />
                <div className="flex justify-center gap-4 pt-4">
                    <Block className="h-12 w-40 rounded-full" />
                    <Block className="h-12 w-40 rounded-full" />
                </div>
            </div>
        </div>
        {/* Cards */}
        <div className="max-w-[1600px] mx-auto px-4 grid grid-cols-1 lg:grid-cols-2 gap-6 pb-8">
            <Block className="h-64 rounded-2xl" />
            <Block className="h-64 rounded-2xl" />
        </div>
    </div>
));
HomeSkeleton.displayName = 'HomeSkeleton';

/** Table row skeleton — matches admin list tables */
export const TableSkeleton = memo(({ rows = 8 }: { rows?: number }) => (
    <div className="rounded-xl overflow-hidden border border-white/20 animate-pulse">
        {/* Header row */}
        <div className="bg-slate-100/80 px-4 py-3 flex gap-4">
            <Block className="h-4 w-24 rounded" />
            <Block className="h-4 w-32 rounded" />
            <Block className="h-4 w-20 rounded" />
            <Block className="h-4 w-28 rounded ml-auto" />
        </div>
        {/* Data rows */}
        {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="px-4 py-3 flex gap-4 items-center border-t border-transparent">
                <Block className="h-8 w-8 rounded-full shrink-0" />
                <Block className="h-4 flex-1 max-w-[160px] rounded" />
                <Block className="h-4 flex-1 max-w-[200px] rounded" />
                <Block className="h-4 w-20 rounded ml-auto" />
            </div>
        ))}
    </div>
));
TableSkeleton.displayName = 'TableSkeleton';

/** Patient notes panel skeleton — matches 3-column layout */
export const PatientNotesSkeleton = memo(() => (
    <div className="space-y-3 animate-pulse px-1">
        {Array.from({ length: 4 }).map((_, i) => (
            <div
                key={i}
                className="rounded-xl bg-white/60 border border-white/30 shadow-sm p-4 space-y-2"
            >
                {/* Meta row: icon + label + date */}
                <div className="flex items-center gap-2">
                    <Block className="h-5 w-5 rounded-full shrink-0" />
                    <Block className="h-4 w-24 rounded" />
                    <Block className="h-3 w-20 rounded ml-auto" />
                </div>
                {/* Note body lines */}
                <Block className="h-3 w-full rounded" />
                <Block className="h-3 w-4/5 rounded" />
            </div>
        ))}
    </div>
));
PatientNotesSkeleton.displayName = 'PatientNotesSkeleton';

/** Patient detail panel skeleton — 2-column sidebar + main */
export const PatientDetailSkeleton = memo(() => (
    <div className="flex gap-6 animate-pulse min-h-[500px]">
        {/* Left info panel */}
        <div className="w-72 shrink-0 space-y-4">
            <div className="rounded-2xl bg-white/60 border border-white/30 p-5 space-y-3">
                <Block className="h-16 w-16 rounded-full mx-auto" />
                <Block className="h-5 w-36 mx-auto rounded" />
                <Block className="h-4 w-28 mx-auto rounded" />
            </div>
            <div className="rounded-2xl bg-white/60 border border-white/30 p-4 space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex gap-3 items-center">
                        <Block className="h-4 w-4 rounded shrink-0" />
                        <Block className="h-3 flex-1 rounded" />
                    </div>
                ))}
            </div>
        </div>
        {/* Right content */}
        <div className="flex-1 space-y-4">
            {/* Tabs */}
            <div className="flex gap-2">
                {Array.from({ length: 3 }).map((_, i) => (
                    <Block key={i} className="h-9 w-28 rounded-full" />
                ))}
            </div>
            <PatientNotesSkeleton />
        </div>
    </div>
));
PatientDetailSkeleton.displayName = 'PatientDetailSkeleton';

/** Inline save indicator — replaces spinners during optimistic saves */
export const SaveIndicatorSkeleton = memo(() => (
    <div className="flex items-center gap-2 text-sm text-slate-400 animate-pulse">
        <Block className="h-3 w-3 rounded-full" />
        <Block className="h-3 w-20 rounded" />
    </div>
));
SaveIndicatorSkeleton.displayName = 'SaveIndicatorSkeleton';

export default PageSkeleton;
