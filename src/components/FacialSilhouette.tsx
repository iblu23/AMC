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
            <Suspense fallback={null}>
                <FacialSilhouetteSvg className="absolute w-full h-full object-cover opacity-[0.07] mix-blend-multiply dark:mix-blend-soft-light" />
            </Suspense>
        </div>
    );
});

FacialSilhouette.displayName = 'FacialSilhouette';

export default FacialSilhouette;
