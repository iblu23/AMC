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

const LiquidClinicalIcon = memo(({ image, labelKey, index, totalCount }: LiquidClinicalIconProps) => {
    const { t } = useTranslation();
    const wrapperRef = useRef<HTMLDivElement>(null);
    const shellRef = useRef<HTMLDivElement>(null);
    const auraRef = useRef<HTMLDivElement>(null);
    const glowRef = useRef<HTMLDivElement>(null);
    const tooltipRef = useRef<HTMLDivElement>(null);
    const ghostContainerRef = useRef<HTMLDivElement>(null);
    const prefersReducedMotion = useRef(
        typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );

    // Tooltip side: left half → left-aligned, right half → right-aligned
    const isLeftSide = index < Math.ceil(totalCount / 2);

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

    // Magnetic tilt on mousemove
    const handleMouseMove = useCallback((e: React.MouseEvent) => {
        if (prefersReducedMotion.current) return;
        const el = wrapperRef.current;
        const shell = shellRef.current;
        const glow = glowRef.current;
        if (!el || !shell) return;

        const { clientX, clientY } = e;
        const { left, top, width, height } = el.getBoundingClientRect();
        const cx = left + width / 2;
        const cy = top + height / 2;

        const dx = (clientX - cx) * 0.35;
        const dy = (clientY - cy) * 0.35;

        // Magnetic pull + 3D tilt
        gsap.to(shell, {
            x: dx,
            y: dy,
            rotateX: -dy / 2.5,
            rotateY: dx / 2.5,
            duration: 0.5,
            ease: 'power2.out',
        });

        // Conic gradient glow follows cursor
        if (glow) {
            const relX = ((clientX - left) / width) * 100;
            const relY = ((clientY - top) / height) * 100;
            glow.style.background = `conic-gradient(from ${Math.atan2(dy, dx) * (180 / Math.PI)}deg at ${relX}% ${relY}%, var(--glow-color-1-hex), var(--glow-color-2-hex) 50%, var(--glow-color-1-hex))`;
        }
    }, []);

    const handleMouseEnter = useCallback(() => {
        const shell = shellRef.current;
        const aura = auraRef.current;
        const tooltip = tooltipRef.current;
        if (!shell) return;

        if (prefersReducedMotion.current) {
            // Simple elegant fallback
            gsap.to(shell, { scale: 1.05, duration: 0.3, ease: 'power2.out' });
            if (tooltip) gsap.to(tooltip, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' });
            return;
        }

        // Shell pulse alive
        gsap.to(shell, {
            scale: 1.12,
            duration: 0.4,
            ease: 'back.out(2)',
        });

        // Aura mesh gradient activates
        if (aura) {
            gsap.to(aura, {
                opacity: 1,
                scale: 1.3,
                duration: 0.6,
                ease: 'power2.out',
            });
        }

        // Tooltip entrance
        if (tooltip) {
            gsap.fromTo(tooltip,
                { opacity: 0, y: 8, scale: 0.92 },
                { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: 'back.out(2.5)' }
            );
        }
    }, []);

    const handleMouseLeave = useCallback(() => {
        const shell = shellRef.current;
        const aura = auraRef.current;
        const tooltip = tooltipRef.current;
        if (!shell) return;

        // Reset magnetic tilt
        gsap.to(shell, {
            x: 0,
            y: 0,
            rotateX: 0,
            rotateY: 0,
            scale: 1,
            duration: 0.6,
            ease: 'elastic.out(1, 0.5)',
        });

        if (aura) {
            gsap.to(aura, {
                opacity: 0,
                scale: 1,
                duration: 0.4,
                ease: 'power2.inOut',
            });
        }

        if (tooltip) {
            gsap.to(tooltip, {
                opacity: 0,
                y: 8,
                scale: 0.92,
                duration: 0.25,
                ease: 'power2.in',
            });
        }
    }, []);

    // Click ripple: spawn ghost icons
    const handleClick = useCallback(() => {
        if (prefersReducedMotion.current) return;
        const container = ghostContainerRef.current;
        const shell = shellRef.current;
        if (!container || !shell) return;

        // Brief click pulse
        gsap.fromTo(shell,
            { scale: 1.12 },
            { scale: 1.05, duration: 0.15, ease: 'power2.in', yoyo: true, repeat: 1 }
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
            className="liquid-clinical-wrapper"
            style={{ perspective: '600px', opacity: 0 }}
            onMouseMove={handleMouseMove}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onClick={handleClick}
        >
            <Link to="/zabiegi" className="block relative">
                {/* Ghost ripple container */}
                <div ref={ghostContainerRef} className="absolute inset-0 pointer-events-none z-0 flex items-center justify-center" />

                {/* Layer 3: Aura — hidden mesh gradient, activates on hover */}
                <div
                    ref={auraRef}
                    className="liquid-clinical-aura"
                    style={{ opacity: 0 }}
                />

                {/* Conic gradient glow — follows cursor */}
                <div
                    ref={glowRef}
                    className="liquid-clinical-conic-glow"
                />

                {/* Shell + Core — 3D tilting container */}
                <div
                    ref={shellRef}
                    className="liquid-clinical-shell"
                    style={{ transformStyle: 'preserve-3d' }}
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

                {/* Luxury tooltip */}
                <div
                    ref={tooltipRef}
                    className={`liquid-clinical-tooltip ${isLeftSide ? 'lc-tooltip-left' : 'lc-tooltip-right'}`}
                    style={{ opacity: 0 }}
                >
                    <div className="lc-tooltip-inner">
                        {/* Glow halo */}
                        <div className="lc-tooltip-glow" />

                        {/* Arrow */}
                        <div className={`lc-tooltip-arrow ${isLeftSide ? 'lc-arrow-left' : 'lc-arrow-right'}`} />

                        {/* Body */}
                        <div className="lc-tooltip-body">
                            {/* Shimmer */}
                            <div className="lc-tooltip-shimmer" />
                            {/* Accent line */}
                            <div className="lc-tooltip-accent-line" />
                            {/* Text */}
                            <p className="lc-tooltip-text">
                                {t(labelKey)}
                            </p>
                        </div>
                    </div>
                </div>
            </Link>
        </div>
    );
});

LiquidClinicalIcon.displayName = 'LiquidClinicalIcon';

export default LiquidClinicalIcon;
