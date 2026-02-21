/**
 * Content skeleton loaders for various page sections
 * Provides visual feedback during content loading
 */

export function TextSkeleton({
    lines = 3,
    className = '',
}: {
    lines?: number;
    className?: string;
}) {
    return (
        <div className={`space-y-3 ${className}`}>
            {Array.from({ length: lines }).map((_, i) => (
                <div
                    key={i}
                    className="h-4 bg-gradient-to-r from-slate-200 via-slate-300 to-slate-200 dark:from-slate-700 dark:via-slate-600 dark:to-slate-700 rounded animate-pulse"
                    style={{
                        width: i === lines - 1 ? '80%' : '100%',
                    }}
                />
            ))}
        </div>
    );
}

export function CardSkeleton({ className = '' }: { className?: string }) {
    return (
        <div className={`rounded-lg overflow-hidden ${className}`}>
            {/* Image skeleton */}
            <div className="aspect-video bg-gradient-to-r from-slate-200 via-slate-300 to-slate-200 dark:from-slate-700 dark:via-slate-600 dark:to-slate-700 relative overflow-hidden">
                <div
                    className="absolute inset-0 animate-shimmer"
                    style={{
                        background:
                            'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.4) 50%, transparent 100%)',
                    }}
                />
            </div>

            {/* Content skeleton */}
            <div className="p-4 space-y-3">
                <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded w-3/4 animate-pulse" />
                <div className="space-y-2">
                    <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
                    <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-5/6 animate-pulse" />
                </div>
            </div>
        </div>
    );
}

export function GallerySkeleton({
    count = 6,
    className = '',
}: {
    count?: number;
    className?: string;
}) {
    return (
        <div className={`grid grid-cols-2 md:grid-cols-3 gap-4 ${className}`}>
            {Array.from({ length: count }).map((_, i) => (
                <div
                    key={i}
                    className="aspect-square bg-gradient-to-r from-slate-200 via-slate-300 to-slate-200 dark:from-slate-700 dark:via-slate-600 dark:to-slate-700 rounded-lg relative overflow-hidden"
                >
                    <div
                        className="absolute inset-0 animate-shimmer"
                        style={{
                            background:
                                'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.4) 50%, transparent 100%)',
                            animationDelay: `${i * 0.1}s`,
                        }}
                    />
                </div>
            ))}
        </div>
    );
}

export function ListSkeleton({
    items = 5,
    className = '',
}: {
    items?: number;
    className?: string;
}) {
    return (
        <div className={`space-y-4 ${className}`}>
            {Array.from({ length: items }).map((_, i) => (
                <div key={i} className="flex items-center space-x-4">
                    {/* Avatar */}
                    <div className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-700 animate-pulse" />

                    {/* Content */}
                    <div className="flex-1 space-y-2">
                        <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-1/4 animate-pulse" />
                        <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-1/2 animate-pulse" />
                    </div>
                </div>
            ))}
        </div>
    );
}

export function HeroSkeleton({ className = '' }: { className?: string }) {
    return (
        <div className={`relative ${className}`}>
            {/* Hero image skeleton */}
            <div className="aspect-[21/9] bg-gradient-to-r from-slate-200 via-slate-300 to-slate-200 dark:from-slate-700 dark:via-slate-600 dark:to-slate-700 relative overflow-hidden">
                <div
                    className="absolute inset-0 animate-shimmer"
                    style={{
                        background:
                            'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.4) 50%, transparent 100%)',
                    }}
                />
            </div>

            {/* Hero content skeleton */}
            <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center space-y-4 max-w-2xl px-4">
                    <div className="h-12 bg-white/20 dark:bg-black/20 rounded w-3/4 mx-auto animate-pulse" />
                    <div className="h-6 bg-white/20 dark:bg-black/20 rounded w-1/2 mx-auto animate-pulse" />
                    <div className="h-12 bg-white/30 dark:bg-black/30 rounded-full w-40 mx-auto animate-pulse" />
                </div>
            </div>
        </div>
    );
}

export default {
    TextSkeleton,
    CardSkeleton,
    GallerySkeleton,
    ListSkeleton,
    HeroSkeleton,
};
