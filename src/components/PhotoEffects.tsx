// ═══════════════════════════════════════════════════════════════
// LUXURY FEMININE & MEDICAL EXCLUSIVITY — Photo Effects Library
// Re-exports from code-split effect modules for backward compatibility
// ═══════════════════════════════════════════════════════════════

export { MagneticTilt3D } from './effects/MagneticTilt3D';
export { SilkReveal } from './effects/SilkReveal';
export { OrchidBloom } from './effects/OrchidBloom';
export { LiquidMorph } from './effects/LiquidMorph';
export { ParallaxDepth } from './effects/ParallaxDepth';
export { PrismHover } from './effects/PrismHover';
export { VelvetFrame } from './effects/VelvetFrame';
export { GlassElevation } from './effects/GlassElevation';
export type { PhotoEffectProps } from './effects/shared';

import { MagneticTilt3D } from './effects/MagneticTilt3D';
import { SilkReveal } from './effects/SilkReveal';
import { OrchidBloom } from './effects/OrchidBloom';
import { LiquidMorph } from './effects/LiquidMorph';
import { ParallaxDepth } from './effects/ParallaxDepth';
import { PrismHover } from './effects/PrismHover';
import { VelvetFrame } from './effects/VelvetFrame';
import { GlassElevation } from './effects/GlassElevation';

export const getPhotoEffect = () => {
    return MagneticTilt3D;
};

export default {
    MagneticTilt3D,
    SilkReveal,
    OrchidBloom,
    LiquidMorph,
    ParallaxDepth,
    PrismHover,
    VelvetFrame,
    GlassElevation,
    getPhotoEffect,
};
