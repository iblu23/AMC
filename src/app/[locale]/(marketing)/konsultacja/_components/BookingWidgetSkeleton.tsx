/**
 * BookingWidgetSkeleton
 *
 * AMC 21-System Mesh:
 * - System 10 (Performance): GPU-composited shimmer, no layout shift, contain:paint
 * - System 11 (UX Polish):   Pixel-faithful mirror of ConsultationShell layout
 * - System 16 (Brand):       Glassmorphism tokens from glassmorphism-optimized.ts
 * - System 17 (A11y):        role=status, aria-busy, reduced-motion parity via CSS
 *
 * Mirrors the exact DOM structure of:
 *   ConsultationShell (outer glass container + top-bar accent)
 *   └── Header panel  (glassPrimary — eyebrow + title + subtitle)
 *   └── DoctorSelector rows (3 skeleton cards — avatar + name + specialty)
 *   └── Bottom grid   (BookingCTA left | SelectedDoctorPanel right)
 *
 * Uses the existing luxury-loader-* CSS system (components.deferred.css).
 * No new CSS introduced — all shimmer, pulse and entrance-animation is
 * already handled by those classes.
 */

function Sk({ className = '' }: { className?: string }) {
    return <div className={`luxury-loader-block ${className}`} />;
}

function DoctorCardSkeleton({ delay }: { delay: string }) {
    return (
        <li
            aria-hidden="true"
            className="
                relative overflow-hidden rounded-[2rem]
                border border-[rgba(206,163,120,0.13)]
                bg-[linear-gradient(160deg,rgba(255,253,250,0.88)_0%,rgba(252,248,242,0.82)_100%)]
                contain: paint
            "
            style={{ animationDelay: delay }}
        >
            <div
                className="absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl bg-[rgba(174,145,157,0.22)]"
                aria-hidden="true"
            />
            <div className="flex items-center gap-4 px-6 py-5 pl-7">
                <Sk className="h-12 w-12 flex-shrink-0 rounded-full" />
                <div className="flex-1 min-w-0 space-y-2">
                    <Sk className="h-4 w-[58%] rounded-md" />
                    <Sk className="h-3 w-[38%] rounded-md" />
                </div>
            </div>
        </li>
    );
}

function HeaderPanelSkeleton() {
    return (
        <div
            aria-hidden="true"
            className="
                relative max-w-2xl overflow-hidden rounded-[2rem]
                border border-[rgba(206,163,120,0.15)]
                bg-[linear-gradient(160deg,rgba(255,253,250,0.9)_0%,rgba(252,248,242,0.84)_100%)]
                px-5 py-5 sm:px-6 sm:py-6
                backdrop-blur-xl saturate-[1.2]
                shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_12px_32px_-12px_rgba(45,32,44,0.18)]
                contain: paint
            "
        >
            <div
                className="absolute inset-x-0 top-0 h-px"
                style={{
                    background:
                        'linear-gradient(90deg,transparent 0%,hsl(var(--warm)/0.55) 30%,hsl(var(--warm)/0.9) 50%,hsl(var(--warm)/0.55) 70%,transparent 100%)',
                }}
                aria-hidden="true"
            />
            <div className="flex items-start justify-between gap-3">
                <div className="space-y-2">
                    <Sk className="h-2.5 w-16 rounded-full" />
                    <Sk className="h-px w-12 rounded-full" />
                </div>
                <Sk className="h-5 w-12 rounded-full" />
            </div>
            <div className="mt-4 space-y-2">
                <Sk className="h-5 w-[68%] rounded-md" />
                <Sk className="h-4 w-full rounded-md" />
                <Sk className="h-4 w-[82%] rounded-md" />
            </div>
        </div>
    );
}

function SelectedDoctorPanelSkeleton() {
    return (
        <div
            aria-hidden="true"
            className="
                relative min-w-0 overflow-hidden rounded-[2rem]
                border border-[rgba(206,163,120,0.15)]
                bg-[linear-gradient(160deg,rgba(255,253,250,0.9)_0%,rgba(252,248,242,0.84)_100%)]
                px-5 py-4 lg:px-6 lg:py-5
                backdrop-blur-xl saturate-[1.2]
                shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_16px_40px_-16px_rgba(45,32,44,0.2)]
                contain: paint
            "
        >
            <div
                className="absolute inset-x-0 top-0 h-px"
                style={{
                    background:
                        'linear-gradient(90deg,transparent 0%,hsl(var(--warm)/0.45) 30%,hsl(var(--warm)/0.75) 50%,hsl(var(--warm)/0.45) 70%,transparent 100%)',
                }}
                aria-hidden="true"
            />
            <div className="relative z-10">
                <div className="flex items-start justify-between gap-3">
                    <div className="space-y-2">
                        <Sk className="h-2.5 w-28 rounded-full" />
                        <Sk className="h-px w-12 rounded-full" />
                    </div>
                    <Sk className="h-5 w-14 rounded-full" />
                </div>
                <div className="mt-4 space-y-2">
                    <Sk className="h-5 w-[52%] rounded-md" />
                    <Sk className="h-3 w-[34%] rounded-md" />
                    <Sk className="h-4 w-full rounded-md mt-3" />
                    <Sk className="h-4 w-[78%] rounded-md" />
                </div>
            </div>
        </div>
    );
}

function BookingCTASkeleton() {
    return (
        <div aria-hidden="true" className="flex flex-col gap-2 min-w-0">
            <div
                className="
                    relative overflow-hidden w-full rounded-[2rem]
                    border border-[rgba(206,163,120,0.15)]
                    bg-[linear-gradient(160deg,rgba(255,253,250,0.9)_0%,rgba(252,248,242,0.84)_100%)]
                    px-6 py-4
                    backdrop-blur-xl saturate-[1.2]
                    shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_16px_40px_-16px_rgba(45,32,44,0.2)]
                    contain: paint
                "
            >
                <div
                    className="absolute inset-x-0 top-0 h-px"
                    style={{
                        background:
                            'linear-gradient(90deg,transparent 0%,hsl(var(--warm)/0.45) 30%,hsl(var(--warm)/0.75) 50%,hsl(var(--warm)/0.45) 70%,transparent 100%)',
                    }}
                    aria-hidden="true"
                />
                <div className="flex items-center justify-center gap-2">
                    <Sk className="h-4 w-[55%] rounded-md" />
                </div>
            </div>

            <div
                className="
                    flex items-center gap-2 px-4 py-2.5 rounded-2xl
                    border border-[rgba(206,163,120,0.12)]
                    bg-[rgba(255,253,250,0.65)]
                    contain: paint
                "
            >
                <Sk className="h-3 w-3 flex-shrink-0 rounded-full" />
                <Sk className="h-3 w-[72%] rounded-md" />
            </div>
        </div>
    );
}

export function BookingWidgetSkeleton() {
    return (
        <div
            className="w-full max-w-[1120px] lg:min-w-[900px] mx-auto relative"
            role="status"
            aria-busy="true"
            aria-label="Ładowanie formularza konsultacji"
        >
            <div className="luxury-loader-ambient" aria-hidden="true" />

            <div
                className="
                    surface-glass rounded-3xl overflow-hidden
                    border border-beige-richest/35
                    shadow-[0_10px_36px_-8px_rgba(45,32,44,0.12)]
                    backdrop-blur-xl relative z-10
                    bg-[hsl(var(--beige-lightest)/0.78)]
                    contain: layout paint
                "
                style={{
                    opacity: 0,
                    transform: 'translate3d(0, 14px, 0) scale(0.992)',
                    animation: 'luxury-loader-panel-in 520ms var(--motion-ease-standard, cubic-bezier(0.4,0,0.2,1)) forwards',
                    willChange: 'transform, opacity',
                }}
            >
                <div
                    aria-hidden="true"
                    className="h-[2px] w-full"
                    style={{
                        background:
                            'linear-gradient(90deg,transparent 0%,hsl(var(--warm)/0.6) 30%,hsl(var(--warm)/0.9) 50%,hsl(var(--warm)/0.6) 70%,transparent 100%)',
                        boxShadow: '0 1px 10px 0 hsl(var(--warm)/0.35)',
                    }}
                />

                {/* Header area */}
                <div className="px-6 sm:px-10 pt-8 pb-6 bg-gradient-to-b from-[hsl(var(--beige-cashmere)/0.35)] via-beige-lightest/20 to-transparent">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <HeaderPanelSkeleton />
                    </div>
                </div>

                <div className="h-px bg-beige-medium/55 mx-6 sm:mx-10" aria-hidden="true" />

                {/* Body: doctor list + bottom grid */}
                <div className="p-6 sm:px-10 sm:py-8 bg-gradient-to-b from-[hsl(var(--beige-lightest)/0.45)] to-[hsl(var(--beige-pearl)/0.28)]">
                    {/* Doctor rows */}
                    <ul
                        aria-hidden="true"
                        className="space-y-3 list-none p-0 m-0"
                    >
                        {(['0ms', '60ms', '120ms'] as const).map((delay, i) => (
                            <DoctorCardSkeleton key={`doctor-sk-${i}`} delay={delay} />
                        ))}
                    </ul>

                    {/* Bottom grid: CTA (left) | SelectedDoctor (right) */}
                    <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_minmax(260px,320px)] md:items-start">
                        <SelectedDoctorPanelSkeleton />
                        <div className="min-w-0 md:col-start-1 md:row-start-1">
                            <BookingCTASkeleton />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
