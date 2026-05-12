type LuxuryRouteLoadingVariant = 'location' | 'blog' | 'staff' | 'admin' | 'consultation-widget';

interface LuxuryRouteLoadingProps {
    variant: LuxuryRouteLoadingVariant;
}

function SkeletonLine({ className = '' }: { className?: string }) {
    return <div className={`luxury-loader-block ${className}`} />;
}

function LocationSkeletonLayout() {
    return (
        <div className="space-y-8">
            {Array.from({ length: 3 }).map((_, sectionIndex) => (
                <section key={`location-loader-section-${sectionIndex}`} className="space-y-4">
                    <SkeletonLine className="h-7 w-44 rounded-lg" />
                    <div className="grid gap-4 md:grid-cols-2">
                        {Array.from({ length: 2 }).map((_, cardIndex) => (
                            <div
                                key={`location-loader-card-${sectionIndex}-${cardIndex}`}
                                className="luxury-loader-card space-y-3"
                            >
                                <SkeletonLine className="h-5 w-3/4 rounded-md" />
                                <SkeletonLine className="h-4 w-full rounded-md" />
                                <SkeletonLine className="h-4 w-5/6 rounded-md" />
                            </div>
                        ))}
                    </div>
                </section>
            ))}
        </div>
    );
}

function BlogSkeletonLayout() {
    return (
        <div className="space-y-8">
            <div className="space-y-3">
                <SkeletonLine className="h-5 w-full rounded-md" />
                <SkeletonLine className="h-5 w-[94%] rounded-md" />
                <SkeletonLine className="h-5 w-[88%] rounded-md" />
                <SkeletonLine className="h-5 w-[76%] rounded-md" />
            </div>

            <div className="luxury-loader-card space-y-3">
                <SkeletonLine className="h-7 w-2/3 rounded-md" />
                <SkeletonLine className="h-4 w-full rounded-md" />
                <SkeletonLine className="h-4 w-[92%] rounded-md" />
                <SkeletonLine className="h-4 w-[84%] rounded-md" />
            </div>

            <section className="space-y-3">
                <SkeletonLine className="h-7 w-44 rounded-lg" />
                {Array.from({ length: 3 }).map((_, itemIndex) => (
                    <div
                        key={`blog-loader-faq-${itemIndex}`}
                        className="luxury-loader-card space-y-2"
                    >
                        <SkeletonLine className="h-4 w-[82%] rounded-md" />
                        <SkeletonLine className="h-4 w-[64%] rounded-md" />
                    </div>
                ))}
            </section>
        </div>
    );
}

function StaffSkeletonLayout() {
    return (
        <div className="space-y-8">
            <div className="space-y-3">
                <SkeletonLine className="h-5 w-full rounded-md" />
                <SkeletonLine className="h-5 w-[92%] rounded-md" />
                <SkeletonLine className="h-5 w-[80%] rounded-md" />
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                <div className="luxury-loader-card space-y-3">
                    <SkeletonLine className="h-7 w-1/2 rounded-md" />
                    <SkeletonLine className="h-4 w-[72%] rounded-md" />
                    <SkeletonLine className="h-4 w-full rounded-md" />
                    <SkeletonLine className="h-4 w-[88%] rounded-md" />
                </div>

                <div className="luxury-loader-card space-y-3">
                    <SkeletonLine className="h-7 w-1/2 rounded-md" />
                    {Array.from({ length: 4 }).map((_, slotIndex) => (
                        <SkeletonLine
                            key={`staff-loader-slot-${slotIndex}`}
                            className="h-4 w-full rounded-md"
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}

function AdminSkeletonLayout() {
    return (
        <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
            <aside className="luxury-loader-card space-y-3">
                <SkeletonLine className="h-9 w-full rounded-lg" />
                {Array.from({ length: 8 }).map((_, itemIndex) => (
                    <SkeletonLine
                        key={`admin-loader-sidebar-${itemIndex}`}
                        className="h-7 w-full rounded-md"
                    />
                ))}
            </aside>

            <div className="space-y-6">
                <section className="grid gap-4 md:grid-cols-3">
                    {Array.from({ length: 3 }).map((_, cardIndex) => (
                        <div
                            key={`admin-loader-stat-${cardIndex}`}
                            className="luxury-loader-card space-y-2"
                        >
                            <SkeletonLine className="h-4 w-1/2 rounded-md" />
                            <SkeletonLine className="h-8 w-2/3 rounded-md" />
                        </div>
                    ))}
                </section>

                <section className="luxury-loader-card space-y-4">
                    <SkeletonLine className="h-7 w-48 rounded-lg" />
                    {Array.from({ length: 7 }).map((_, rowIndex) => (
                        <div
                            key={`admin-loader-row-${rowIndex}`}
                            className="flex items-center gap-3"
                        >
                            <SkeletonLine className="h-8 w-8 rounded-full" />
                            <SkeletonLine className="h-4 w-1/3 rounded-md" />
                            <SkeletonLine className="h-4 w-1/4 rounded-md" />
                            <SkeletonLine className="ml-auto h-4 w-24 rounded-md" />
                        </div>
                    ))}
                </section>
            </div>
        </div>
    );
}

function ConsultationWidgetSkeletonLayout() {
    return (
        <div className="space-y-6">
            <div className="luxury-loader-card space-y-3">
                <SkeletonLine className="h-2.5 w-16 rounded-full" />
                <SkeletonLine className="h-5 w-[60%] rounded-md" />
                <SkeletonLine className="h-4 w-full rounded-md" />
                <SkeletonLine className="h-4 w-[82%] rounded-md" />
            </div>

            <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                    <div
                        key={`consult-sk-doctor-${i}`}
                        className="luxury-loader-card flex items-center gap-4"
                    >
                        <SkeletonLine className="h-12 w-12 flex-shrink-0 rounded-full" />
                        <div className="flex-1 space-y-2">
                            <SkeletonLine className="h-4 w-[55%] rounded-md" />
                            <SkeletonLine className="h-3 w-[35%] rounded-md" />
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_minmax(200px,260px)]">
                <div className="luxury-loader-card space-y-3">
                    <SkeletonLine className="h-4 w-[55%] rounded-md" />
                    <SkeletonLine className="h-3 w-[30%] rounded-md" />
                    <SkeletonLine className="h-3 w-3 rounded-full" />
                </div>
                <div className="luxury-loader-card space-y-3">
                    <SkeletonLine className="h-2.5 w-24 rounded-full" />
                    <SkeletonLine className="h-5 w-[55%] rounded-md" />
                    <SkeletonLine className="h-3 w-[40%] rounded-md" />
                    <SkeletonLine className="h-4 w-full rounded-md" />
                    <SkeletonLine className="h-4 w-[78%] rounded-md" />
                </div>
            </div>
        </div>
    );
}

function VariantLayout({ variant }: { variant: LuxuryRouteLoadingVariant }) {
    if (variant === 'location') return <LocationSkeletonLayout />;
    if (variant === 'blog') return <BlogSkeletonLayout />;
    if (variant === 'staff') return <StaffSkeletonLayout />;
    if (variant === 'consultation-widget') return <ConsultationWidgetSkeletonLayout />;
    return <AdminSkeletonLayout />;
}

export function LuxuryRouteLoading({ variant }: LuxuryRouteLoadingProps) {
    const isAdmin = variant === 'admin';

    return (
        <div
            className={`luxury-loader-shell min-h-screen ${isAdmin ? 'py-8' : 'pt-28 pb-20'}`}
            aria-busy="true"
            role="status"
        >
            <div className="luxury-loader-ambient" aria-hidden="true" />

            <div
                className={`relative z-10 mx-auto w-full px-4 sm:px-6 lg:px-8 ${isAdmin ? 'max-w-[1600px]' : 'max-w-6xl'}`}
            >
                <div className="luxury-loader-panel p-6 sm:p-8 lg:p-10">
                    <header className="space-y-4 pb-8">
                        <SkeletonLine
                            className={`h-11 rounded-xl ${isAdmin ? 'w-72 md:w-80' : 'w-4/5 md:w-2/3'}`}
                        />
                        <SkeletonLine className="h-5 w-full rounded-md" />
                        <SkeletonLine
                            className={`h-5 rounded-md ${isAdmin ? 'w-3/4' : 'w-[88%]'}`}
                        />

                        <div className="luxury-loader-progress" aria-hidden="true">
                            <span className="luxury-loader-progress-dot" />
                            <span className="luxury-loader-progress-track" />
                        </div>
                    </header>

                    <VariantLayout variant={variant} />
                </div>
            </div>
        </div>
    );
}
