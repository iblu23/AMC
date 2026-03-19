/**
 * React hook for the INP Interaction Monitor.
 *
 * Starts monitoring on mount, applies CSS degradation classes to the
 * document root, and returns the current INP snapshot for component use.
 *
 * @example
 * ```tsx
 * const { inpMs, rating, degradations } = useInteractionMonitor();
 * // Components adapt based on degradations.removeParallax, etc.
 * ```
 */

'use client';

import { useEffect, useRef, useState } from 'react';
import {
    InteractionMonitor,
    applyDegradationClasses,
    type INPSnapshot,
    type InteractionMonitorOptions,
} from './interactionMonitor';

const DEFAULT_SNAPSHOT: INPSnapshot = {
    inpMs: 0,
    rating: 'good',
    interactionCount: 0,
    degradations: {
        disableHoverEffects: false,
        removeParallax: false,
        reduceShadows: false,
    },
};

export function useInteractionMonitor(
    options?: Pick<InteractionMonitorOptions, 'thresholdNeedsImprovementMs' | 'thresholdPoorMs'>
): INPSnapshot {
    const [snapshot, setSnapshot] = useState<INPSnapshot>(DEFAULT_SNAPSHOT);
    const monitorRef = useRef<InteractionMonitor | null>(null);

    useEffect(() => {
        const monitor = new InteractionMonitor({
            ...options,
            onDegradationChange: (snap) => {
                applyDegradationClasses(snap.degradations);
            },
        });
        monitorRef.current = monitor;

        const unsubscribe = monitor.subscribe(setSnapshot);
        monitor.start();

        return () => {
            // Clean up degradation classes
            applyDegradationClasses({
                disableHoverEffects: false,
                removeParallax: false,
                reduceShadows: false,
            });
            unsubscribe();
            monitor.dispose();
            monitorRef.current = null;
        };
        // Options are initial config — don't re-create on every render
    }, []);

    return snapshot;
}
