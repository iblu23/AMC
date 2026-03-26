import type { ReactNode } from 'react';

/**
 * Lightweight server-rendered section wrapper that uses CSS animations
 * instead of framer-motion for above-the-fold content.
 *
 * This avoids loading the framer-motion bundle in the critical render path.
 * The CSS animation provides a subtle fade-in on first paint.
 */
export function CriticalSection({
    children,
    className = '',
    id,
}: {
    children: ReactNode;
    className?: string;
    id?: string;
}) {
    return (
        <section
            id={id}
            className={`critical-section-reveal ${className}`}
            style={{
                animation: 'criticalReveal 0.6s ease-out both',
            }}
        >
            {children}
        </section>
    );
}

/**
 * CSS keyframes injected once for the critical reveal animation.
 * This replaces framer-motion's `ScrollNarrativeSection` for above-fold content
 * to eliminate the ~100KB framer-motion bundle from the critical path.
 */
export function CriticalSectionStyles({ nonce }: { nonce?: string }) {
    return (
        <style
            nonce={nonce}
            suppressHydrationWarning
            dangerouslySetInnerHTML={{
                __html: `
@keyframes criticalReveal {
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: translateY(0); }
}
@media (prefers-reduced-motion: reduce) {
  .critical-section-reveal { animation: none !important; }
}
`,
            }}
        />
    );
}
