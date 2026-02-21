import { memo } from 'react';

/**
 * Geometry-matching skeleton loaders for various page layouts.
 * Uses hardware-accelerated shimmer animation via translate3d.
 * No layout shift — dimensions match final rendered components.
 */

const shimmerClass =
    'relative overflow-hidden before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_1.5s_infinite] before:bg-gradient-to-r before:from-transparent before:via-white/40 before:to-transparent';

const Block = ({ className = '' }: { className?: string }) => (
    <div className={`rounded-xl bg-slate-200/60 ${shimmerClass} ${className}`} />
);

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

export default PageSkeleton;
