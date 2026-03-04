export type CubicBezier = [number, number, number, number];

export const MOTION_EASING = {
    entrance: [0.16, 1, 0.3, 1] as CubicBezier,
    exit: [0.7, 0, 0.84, 0] as CubicBezier,
    standard: [0.22, 1, 0.36, 1] as CubicBezier,
    shared: [0.33, 1, 0.68, 1] as CubicBezier,
    parallax: [0.2, 0.8, 0.2, 1] as CubicBezier,
};

export const MOTION_SPRINGS = {
    gentle: {
        type: 'spring' as const,
        stiffness: 130,
        damping: 22,
        mass: 0.9,
    },
    balanced: {
        type: 'spring' as const,
        stiffness: 180,
        damping: 24,
        mass: 0.85,
    },
    responsive: {
        type: 'spring' as const,
        stiffness: 240,
        damping: 28,
        mass: 0.75,
    },
};

export const MOTION_DURATION = {
    fast: 0.28,
    medium: 0.42,
    slow: 0.58,
};

export interface NavigationTiming {
    duration: number;
    easing: CubicBezier;
    direction: 'forward' | 'backward' | 'lateral';
}

const getPathDepth = (path: string) => path.split('/').filter(Boolean).length;

export const getStateAwareTiming = (fromPath: string, toPath: string): NavigationTiming => {
    const fromDepth = getPathDepth(fromPath);
    const toDepth = getPathDepth(toPath);
    const delta = toDepth - fromDepth;
    const distance = Math.max(1, Math.abs(delta));

    const direction: NavigationTiming['direction'] =
        delta > 0 ? 'forward' : delta < 0 ? 'backward' : 'lateral';

    const duration = Math.min(MOTION_DURATION.slow, MOTION_DURATION.medium + distance * 0.05);
    const easing = direction === 'forward' ? MOTION_EASING.entrance : MOTION_EASING.standard;

    return {
        duration,
        easing,
        direction,
    };
};
