'use client';

interface PageIntroBackgroundProps {
    className?: string;
}

const PageIntroBackground = ({ className = '' }: PageIntroBackgroundProps) => {
    return (
        <div
            className={`absolute top-0 left-0 right-0 z-0 pointer-events-none overflow-hidden ${className}`}
            style={{
                height: '70vh',
                maskImage: 'linear-gradient(to bottom, black 70%, transparent 100%)',
                WebkitMaskImage: 'linear-gradient(to bottom, black 70%, transparent 100%)',
            }}
        >
            {/* 1. Base Gradient - Soft purple and warm beige — matches Hero */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-100/40 via-transparent to-transparent dark:from-purple-900/20" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-amber-50/50 via-transparent to-transparent dark:from-amber-900/10" />

            {/* 3. Vignette & Atmosphere for depth — matches Hero */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/42 via-transparent to-white/48 dark:from-black/52 dark:to-black/56 pointer-events-none" />
        </div>
    );
};

export default PageIntroBackground;
