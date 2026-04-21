'use client';

import { createContext, useContext } from 'react';
import type { RenderTier } from './adaptiveQuality';

export interface ThreeQualityContextValue {
    tier: RenderTier;
    lodDistances: [number, number, number];
    instanceCount: number;
    shouldAnimate: boolean;
    wakeRenderLoop: (durationMs?: number) => void;
}

const defaultValue: ThreeQualityContextValue = {
    tier: 'mid',
    lodDistances: [0, 5, 11],
    instanceCount: 128,
    shouldAnimate: true,
    wakeRenderLoop: () => {},
};

const ThreeQualityContext = createContext<ThreeQualityContextValue>(defaultValue);

export const ThreeQualityProvider = ThreeQualityContext.Provider;

export function useThreeQuality() {
    return useContext(ThreeQualityContext);
}
