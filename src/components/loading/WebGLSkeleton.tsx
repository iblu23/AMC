/**
 * Skeleton loaders for WebGL/3D components and heavy admin panels.
 * Matches the existing design system: purple-to-beige gradients, animate-pulse.
 */

export function WebGL3DSkeleton({ className = '' }: { className?: string }) {
    return (
        <div
            className={`fixed inset-0 -z-10 overflow-hidden ${className}`}
            role="status"
            aria-label="Loading 3D background"
        >
            <div
                className="absolute inset-0 animate-pulse"
                style={{
                    background:
                        'linear-gradient(135deg, #ffffff 0%, #e0d5cc 40%, #d5c8bc 70%, #e0d5cc 85%, #ffffff 100%)',
                }}
            />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(255,255,255,0.8)_0%,transparent_50%)]" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_80%,rgba(232,223,240,0.6)_0%,transparent_50%)]" />
        </div>
    );
}

export function PrismBackgroundSkeleton({ className = '' }: { className?: string }) {
    return (
        <div
            className={`absolute inset-0 ${className}`}
            role="status"
            aria-label="Loading background"
        >
            <div
                className="w-full h-full animate-pulse"
                style={{
                    background:
                        'linear-gradient(135deg, #f8f6f4 0%, #e8dfd8 30%, #d5c8bc 60%, #e8dfd8 80%, #f8f6f4 100%)',
                }}
            />
        </div>
    );
}

export function GalleryPageSkeleton({ className = '' }: { className?: string }) {
    return (
        <div className={`space-y-8 py-8 ${className}`} role="status" aria-label="Loading gallery">
            {/* Section header skeleton */}
            <div className="text-center space-y-3">
                <div className="h-[2px] w-16 mx-auto bg-gradient-to-r from-transparent via-slate-300 to-transparent animate-pulse" />
                <div className="h-8 w-48 mx-auto bg-slate-200 rounded animate-pulse" />
                <div className="h-4 w-64 mx-auto bg-slate-200/70 rounded animate-pulse" />
            </div>

            {/* Photo grid skeleton */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="aspect-[4/3] rounded-3xl overflow-hidden relative">
                        <div
                            className="absolute inset-0 animate-pulse"
                            style={{
                                background:
                                    'linear-gradient(135deg, #f0ebe6 0%, #e0d5cc 50%, #f0ebe6 100%)',
                                animationDelay: `${i * 0.1}s`,
                            }}
                        />
                    </div>
                ))}
            </div>
        </div>
    );
}

export function AdminPanelSkeleton({ className = '' }: { className?: string }) {
    return (
        <div
            className={`p-6 space-y-6 ${className}`}
            role="status"
            aria-label="Loading admin panel"
        >
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="h-8 w-48 bg-slate-200 rounded animate-pulse" />
                <div className="h-10 w-32 bg-slate-200 rounded-lg animate-pulse" />
            </div>

            {/* Search bar */}
            <div className="h-10 w-full max-w-md bg-slate-200 rounded-lg animate-pulse" />

            {/* Table rows */}
            <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                    <div
                        key={i}
                        className="flex items-center gap-4 p-4 bg-slate-100 rounded-lg animate-pulse"
                        style={{ animationDelay: `${i * 0.08}s` }}
                    >
                        <div className="w-10 h-10 rounded-full bg-slate-200" />
                        <div className="flex-1 space-y-2">
                            <div className="h-4 bg-slate-200 rounded w-1/3" />
                            <div className="h-3 bg-slate-200/70 rounded w-1/2" />
                        </div>
                        <div className="h-8 w-20 bg-slate-200 rounded" />
                    </div>
                ))}
            </div>
        </div>
    );
}
