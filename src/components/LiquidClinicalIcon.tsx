import { useRef, useCallback, useEffect, memo } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';

interface LiquidClinicalIconProps {
    image: string;
    labelKey: string;
    index: number;
    totalCount: number;
}

const LiquidClinicalIcon = memo(({ image, labelKey, index }: LiquidClinicalIconProps) => {
    const { t } = useTranslation();
    const wrapperRef = useRef<HTMLDivElement>(null);
    const shellRef = useRef<HTMLDivElement>(null);
    const ghostContainerRef = useRef<HTMLDivElement>(null);
    const prefersReducedMotion = useRef(
        typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );

    // Staggered GSAP entry
    useEffect(() => {
        const el = wrapperRef.current;
        if (!el) return;

        if (prefersReducedMotion.current) {
            gsap.fromTo(el,
                { opacity: 0 },
                { opacity: 1, duration: 0.4, delay: 0.3 + index * 0.08 }
            );
            return;
        }

        gsap.fromTo(el,
            { opacity: 0, scale: 0.5, y: 50 },
            {
                opacity: 1,
                scale: 1,
                y: 0,
                duration: 0.7,
                delay: 0.8 + index * 0.1,
                ease: 'back.out(1.7)',
            }
        );
    }, [index]);

    // Click ripple: spawn ghost icons
    const handleClick = useCallback(() => {
        if (prefersReducedMotion.current) return;
        const container = ghostContainerRef.current;
        const shell = shellRef.current;
        if (!container || !shell) return;

        // Brief click pulse
        gsap.fromTo(shell,
            { scale: 1 },
            { scale: 0.95, duration: 0.1, ease: 'power2.in', yoyo: true, repeat: 1 }
        );

        // Spawn 3 ghost ripple rings
        for (let i = 0; i < 3; i++) {
            const ghost = document.createElement('div');
            ghost.className = 'liquid-clinical-ghost';
            container.appendChild(ghost);

            gsap.fromTo(ghost,
                { scale: 0.8, opacity: 0.6 },
                {
                    scale: 2 + i * 0.4,
                    opacity: 0,
                    duration: 0.6 + i * 0.1,
                    delay: i * 0.08,
                    ease: 'power2.out',
                    onComplete: () => ghost.remove(),
                }
            );
        }
    }, []);

    return (
        <div
            ref={wrapperRef}
            className="liquid-clinical-wrapper group beveled-icon-wrapper"
            style={{ perspective: '600px', opacity: 0 }}
            onClick={handleClick}
        >
            <Link to="/zabiegi" className="block">
                {/* Ghost ripple container */}
                <div ref={ghostContainerRef} className="absolute inset-0 pointer-events-none z-0 flex items-center justify-center" />

                {/* Shell wrapper — relative container for border overlay */}
                <div className="relative">
                    {/* Beveled Border Barrier Effect — outside shell to avoid overflow:hidden clipping */}
                    <div className="beveled-icon-border" />

                    {/* Shell + Core */}
                    <div
                        ref={shellRef}
                        className="liquid-clinical-shell relative"
                    >
                        {/* Layer 2: Frosted glass shell */}
                        <div className="liquid-clinical-frost" />

                        {/* Inner soft shadow */}
                        <div className="liquid-clinical-inner-shadow" />

                        {/* Layer 1: Core — the icon image */}
                        <img
                            src={image}
                            alt={t(labelKey)}
                            className="liquid-clinical-core"
                            draggable={false}
                        />

                        {/* Liquid morph SVG filter overlay — mercury edges */}
                        <div className="liquid-clinical-morph-overlay" />
                    </div>
                </div>

            </Link>
        </div>
    );
});

LiquidClinicalIcon.displayName = 'LiquidClinicalIcon';

export default LiquidClinicalIcon;
