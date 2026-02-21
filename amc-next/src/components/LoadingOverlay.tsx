import React from 'react';

type LoadingOverlayProps = {
    isVisible?: boolean;
    label?: string;
};

const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
    isVisible = true,
    label = 'Loading...',
}) => {
    if (!isVisible) return null;

    return (
        <div
            className="fixed inset-0 z-[99999] flex items-center justify-center overflow-hidden backdrop-blur-xl"
            role="status"
            aria-live="polite"
            aria-label={label}
        >
            {/* CSS-only premium gradient background (avoids loading three.js on critical path) */}
            <div
                className="absolute inset-0 z-0"
                style={{
                    background:
                        'linear-gradient(135deg, hsl(var(--background)) 0%, hsl(var(--muted)) 30%, hsl(var(--accent)) 55%, hsl(var(--muted)) 80%, hsl(var(--background)) 100%)',
                }}
            >
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(255,255,255,0.8)_0%,transparent_50%)]" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_80%,rgba(178,155,137,0.15)_0%,transparent_50%)]" />
            </div>

            {/* Semi-transparent overlay */}
            <div className="absolute inset-0 z-10 bg-white/80"></div>

            <div className="flex flex-col items-center gap-6 text-center z-20 relative">
                <div className="relative h-20 w-20">
                    <span className="absolute inset-0 rounded-full border border-primary/20"></span>
                    <span className="absolute inset-2 rounded-full border border-primary/30"></span>
                    <span className="absolute inset-4 rounded-full border border-primary/40"></span>

                    <span className="absolute inset-0 rounded-full border-2 border-primary/60 border-t-transparent animate-spin"></span>
                    <span className="absolute inset-3 rounded-full border-2 border-accent/50 border-b-transparent animate-spin [animation-duration:1.6s]"></span>

                    <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/70 shadow-[0_0_12px_rgba(110,97,133,0.6)]"></span>
                </div>

                <div className="space-y-1">
                    <p className="text-sm font-medium tracking-wide text-slate-700">
                        Preparing your experience
                    </p>
                    <p className="text-xs uppercase tracking-[0.1em] text-primary/70">
                        Art Medical Center
                    </p>
                </div>
            </div>
        </div>
    );
};

export default LoadingOverlay;
