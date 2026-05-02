'use client';

import { useEffect } from 'react';

interface PremiumBackgroundFallbackProps {
    fixed?: boolean;
    className?: string;
}

function registerHoudiniProperties() {
    if (typeof CSS === 'undefined' || typeof CSS.registerProperty !== 'function') {
        return;
    }

    const properties = [
        { name: '--pb-shift-x', syntax: '<number>', initialValue: '0' },
        { name: '--pb-shift-y', syntax: '<number>', initialValue: '0' },
        { name: '--pb-tilt', syntax: '<angle>', initialValue: '0deg' },
        { name: '--pb-hue', syntax: '<angle>', initialValue: '0deg' },
    ];

    properties.forEach((property) => {
        try {
            CSS.registerProperty({
                name: property.name,
                syntax: property.syntax,
                inherits: false,
                initialValue: property.initialValue,
            });
        } catch {
            // no-op when already registered
        }
    });
}

export function PremiumBackgroundFallback({
    fixed = true,
    className,
}: PremiumBackgroundFallbackProps) {
    useEffect(() => {
        registerHoudiniProperties();
    }, []);

    return (
        <div
            className={`${fixed ? 'fixed inset-0 z-0 w-screen pointer-events-none rounded-none lg:rounded-[2rem] premium-fallback-bg' : 'absolute inset-0'} overflow-hidden ${className ?? ''}`}
        >
            <div className="premium-fallback-root">
                <div className="premium-fallback-wave premium-fallback-wave--a" />
                <div className="premium-fallback-wave premium-fallback-wave--b" />
                <div className="premium-fallback-wave premium-fallback-wave--c" />
            </div>

            <style>{`
                /* Base gradient — desktop & unsupported-dvh fallback */
                .premium-fallback-bg {
                    background: linear-gradient(
                        135deg,
                        #ffffff 0%,
                        #f8f4f0 30%,
                        #ebe2d3 55%,
                        #f8f4f0 80%,
                        #ffffff 100%
                    );
                }

                /* Mobile override — prevents tonal cut below intro section.
                   The 135° diagonal on tall narrow viewports fades to near-white
                   at the bottom-right corner (exactly where below-intro content
                   sits). Starting at warm cashmere instead of pearl keeps the
                   full viewport premium on phones and tablets. */
                @media (max-width: 1023px) {
                    .premium-fallback-bg {
                        background: linear-gradient(
                            135deg,
                            #f2ece4 0%,
                            #ede4d5 30%,
                            #ebe2d3 55%,
                            #ede4d5 80%,
                            #f2ece4 100%
                        );
                    }

                    .premium-fallback-root {
                        background: linear-gradient(
                            135deg,
                            rgb(var(--beige-cashmere-rgb, 229, 221, 227)) 0%,
                            rgb(var(--beige-iris-rgb, 232, 226, 240)) 35%,
                            rgb(var(--beige-cashmere-rgb, 229, 221, 227)) 65%,
                            rgb(var(--beige-pearl-rgb, 251, 248, 245)) 100%
                        );
                    }
                }

                .premium-fallback-root {
                    position: absolute;
                    inset: 0;
                    border-radius: inherit;
                    background: linear-gradient(
                        135deg,
                        rgb(var(--beige-pearl-rgb, 251, 248, 245)) 0%,
                        rgb(var(--beige-cashmere-rgb, 229, 221, 227)) 46%,
                        rgb(var(--beige-iris-rgb, 232, 226, 240)) 72%,
                        rgb(var(--beige-pearl-rgb, 251, 248, 245)) 100%
                    );
                    animation: premium-fallback-phase 14s ease-in-out infinite;
                    filter: hue-rotate(var(--pb-hue));
                    transform: translate3d(0, 0, 0);
                }

                .premium-fallback-wave {
                    position: absolute;
                    inset: -12%;
                    border-radius: inherit;
                    mix-blend-mode: screen;
                    transform: translate3d(
                            calc(var(--pb-shift-x) * 1%),
                            calc(var(--pb-shift-y) * 1%),
                            0
                        )
                        rotate(var(--pb-tilt));
                }

                .premium-fallback-wave--a {
                    opacity: 0.58;
                    background:
                        radial-gradient(
                            ellipse at 28% 18%,
                            rgba(var(--beige-lightest-rgb, 245, 238, 229), 0.88) 0%,
                            transparent 52%
                        ),
                        radial-gradient(
                            ellipse at 70% 78%,
                            rgba(var(--beige-plum-rgb, 216, 175, 206), 0.34) 0%,
                            transparent 58%
                        );
                    animation: premium-fallback-wave-a 9s ease-in-out infinite;
                }

                .premium-fallback-wave--b {
                    opacity: 0.46;
                    background:
                        radial-gradient(
                            ellipse at 65% 30%,
                            rgba(var(--beige-iris-rgb, 232, 226, 240), 0.6) 0%,
                            transparent 55%
                        ),
                        radial-gradient(
                            ellipse at 22% 84%,
                            rgba(var(--beige-richest-rgb, 206, 162, 119), 0.22) 0%,
                            transparent 62%
                        );
                    animation: premium-fallback-wave-b 11s ease-in-out infinite reverse;
                }

                .premium-fallback-wave--c {
                    opacity: 0.4;
                    background: radial-gradient(
                        ellipse at 55% 50%,
                        rgba(var(--beige-light-rgb, 236, 221, 203), 0.44) 0%,
                        transparent 58%
                    );
                    animation: premium-fallback-wave-c 13s ease-in-out infinite;
                }

                @keyframes premium-fallback-phase {
                    0%,
                    100% {
                        --pb-shift-x: -2;
                        --pb-shift-y: -1;
                        --pb-tilt: -0.8deg;
                        --pb-hue: 0deg;
                    }
                    50% {
                        --pb-shift-x: 3;
                        --pb-shift-y: 2;
                        --pb-tilt: 1.4deg;
                        --pb-hue: 6deg;
                    }
                }

                @keyframes premium-fallback-wave-a {
                    0%,
                    100% {
                        transform: translate3d(-1.5%, -1%, 0) scale(1) rotate(-1deg);
                    }
                    50% {
                        transform: translate3d(2.2%, 1.6%, 0) scale(1.04) rotate(1.2deg);
                    }
                }

                @keyframes premium-fallback-wave-b {
                    0%,
                    100% {
                        transform: translate3d(1%, 1.2%, 0) scale(1.01) rotate(0.5deg);
                    }
                    50% {
                        transform: translate3d(-2.4%, -1.8%, 0) scale(1.06) rotate(-1.6deg);
                    }
                }

                @keyframes premium-fallback-wave-c {
                    0%,
                    100% {
                        transform: translate3d(-0.6%, 0.4%, 0) scale(1) rotate(0deg);
                    }
                    50% {
                        transform: translate3d(1.6%, -1.2%, 0) scale(1.03) rotate(0.9deg);
                    }
                }
            `}</style>
        </div>
    );
}
