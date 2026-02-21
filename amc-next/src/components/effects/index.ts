/**
 * PhotoEffects — Barrel export for code-split effect modules
 * 
 * Each effect is in its own file for optimal lazy loading.
 * Import individual effects or use the barrel export.
 */

export { MagneticTilt3D } from './MagneticTilt3D';
export { SilkReveal } from './SilkReveal';
export { OrchidBloom } from './OrchidBloom';
export { LiquidMorph } from './LiquidMorph';
export { ParallaxDepth } from './ParallaxDepth';
export { PrismHover } from './PrismHover';
export { VelvetFrame } from './VelvetFrame';
export { GlassElevation } from './GlassElevation';
export type { PhotoEffectProps } from './shared';
export { LUXE } from './shared';

export const getPhotoEffect = () => {
    // Dynamically import SilkReveal — the default gallery effect
    return import('./SilkReveal').then(m => m.SilkReveal);
};
