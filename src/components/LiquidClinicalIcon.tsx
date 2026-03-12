import { useRef, useCallback, useEffect, memo } from 'react';
import Image from 'next/image';
import { useTranslation } from 'react-i18next';
import { animate, m, useAnimationControls } from 'framer-motion';
import { TransitionLink } from './TransitionLink';

interface LiquidClinicalIconProps {
    image: string;
    labelKey: string;
    index: number;
    totalCount: number;
}

const LiquidClinicalIcon = memo(({ image, labelKey, index }: LiquidClinicalIconProps) => {
    const { t, i18n } = useTranslation();
    const locale = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];
    const controls = useAnimationControls();
    const wrapperRef = useRef<HTMLDivElement>(null);
    const shellRef = useRef<HTMLDivElement>(null);
    const ghostContainerRef = useRef<HTMLDivElement>(null);
    const prefersReducedMotion = useRef(
        typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );

    useEffect(() => {
        if (prefersReducedMotion.current) {
            controls.start({
                opacity: 1,
                transition: { duration: 0.4, delay: 0.3 + index * 0.08 },
            });
            return;
        }

        controls.start({
            opacity: 1,
            scale: 1,
            y: 0,
            transition: {
                duration: 0.7,
                delay: 0.8 + index * 0.1,
                ease: [0.34, 1.56, 0.64, 1],
            },
        });
    }, [controls, index]);

    const handleClick = useCallback(() => {
        if (prefersReducedMotion.current) return;
        const container = ghostContainerRef.current;
        const shell = shellRef.current;
        if (!container || !shell) return;

        animate(shell, { scale: [1, 0.95, 1] }, { duration: 0.2, ease: 'easeInOut' });

        for (let i = 0; i < 3; i++) {
            const ghost = document.createElement('div');
            ghost.className = 'liquid-clinical-ghost';
            container.appendChild(ghost);

            animate(
                ghost,
                { scale: [0.8, 2 + i * 0.4], opacity: [0.6, 0] },
                {
                    duration: 0.6 + i * 0.1,
                    delay: i * 0.08,
                    ease: 'easeOut',
                    onComplete: () => ghost.remove(),
                }
            );
        }
    }, []);

    return (
        <m.div
            ref={wrapperRef}
            className="liquid-clinical-wrapper group"
            style={{ perspective: '600px', opacity: 0 }}
            onClick={handleClick}
            initial={
                prefersReducedMotion.current ? { opacity: 0 } : { opacity: 0, scale: 0.5, y: 50 }
            }
            animate={controls}
        >
            <TransitionLink to={`/${locale}/procedures`} className="block">
                <div
                    ref={ghostContainerRef}
                    className="absolute inset-0 pointer-events-none z-0 flex items-center justify-center"
                />

                <div className="relative">
                    <div ref={shellRef} className="liquid-clinical-shell relative">
                        <div className="liquid-clinical-frost" />

                        <div className="liquid-clinical-inner-shadow" />

                        <Image
                            src={image}
                            alt={t(labelKey)}
                            className="liquid-clinical-core"
                            draggable={false}
                            width={120}
                            height={120}
                            unoptimized
                        />

                        <div className="liquid-clinical-morph-overlay" />
                    </div>
                </div>
            </TransitionLink>
        </m.div>
    );
});

LiquidClinicalIcon.displayName = 'LiquidClinicalIcon';

export default LiquidClinicalIcon;
