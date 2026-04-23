import { memo, Suspense, lazy } from 'react';

// Lazy load the heavy SVG content to reduce initial bundle size
const FacialSilhouetteSvg = lazy(() => import('./FacialSilhouetteSvg').then(m => ({ default: m.FacialSilhouetteSvg })));

const FacialSilhouette = memo(({ className = '', style = {} }: { className?: string; style?: React.CSSProperties }) => {
    return (
        <div
            className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
            style={{
                ...style,
                animation: 'facialSilhouetteFadeIn 2s ease-out both',
            }}
        >
            <style>{`
                @keyframes facialSilhouetteFadeIn {
                    from { opacity: 0; }
                    to   { opacity: 1; }
                }
                @keyframes facialPathDraw {
                    from { stroke-dashoffset: 1500; opacity: 0; }
                    to   { stroke-dashoffset: 0; opacity: 1; }
                }
                @keyframes facialFillReveal {
                    from { opacity: 0; }
                    to   { opacity: 0.5; }
                }
                @media (prefers-reduced-motion: reduce) {
                    .facial-silhouette-path { animation: none !important; stroke-dashoffset: 0; opacity: 1; }
                    .facial-silhouette-fill { animation: none !important; opacity: 0.5; }
                }
            `}</style>
            <Suspense fallback={null}>
                <FacialSilhouetteSvg className="absolute w-full h-full object-cover opacity-[0.07] mix-blend-multiply dark:mix-blend-soft-light" />
            </Suspense>
        </div>
    );
});

FacialSilhouette.displayName = 'FacialSilhouette';

export default FacialSilhouette;
