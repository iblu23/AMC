/**
 * SSR Adaptation — read edge-detected device/network signals in Server Components.
 *
 * Usage in a Server Component or layout:
 *
 *   import { getSSRAdaptation } from '@/lib/performance/ssrAdaptation';
 *
 *   export default async function Page() {
 *       const hints = await getSSRAdaptation();
 *       // hints.deviceTier   → 'high' | 'mid' | 'low'
 *       // hints.networkSpeed → 'fast' | 'medium' | 'slow'
 *       // hints.imageQuality → 'high' | 'medium' | 'low'
 *       // hints.enable3D     → boolean
 *       ...
 *   }
 */

import { headers } from 'next/headers';
import {
    EDGE_HEADER_DEVICE_TIER,
    EDGE_HEADER_NETWORK_SPEED,
    type DeviceTier,
    type NetworkSpeed,
} from './edgeDetection';

// ── Types ──────────────────────────────────────────────────────────────────

export type SSRImageQuality = 'high' | 'medium' | 'low';

export interface SSRRenderingHints {
    /** Device capability tier detected at the edge */
    deviceTier: DeviceTier;
    /** Network speed detected at the edge */
    networkSpeed: NetworkSpeed;

    /** Recommended image quality for this request */
    imageQuality: SSRImageQuality;
    /** Whether to SSR-render 3D canvas placeholders (vs full R3F) */
    enable3D: boolean;
    /** Whether to include glassmorphism backdrop-filter layers */
    enableGlassmorphism: boolean;
    /** Whether to include parallax/scroll animations markup */
    enableParallax: boolean;
    /** Whether to include heavy spring animations */
    enableSpringAnimations: boolean;
    /** Max concurrent animations hint (for inline data attributes) */
    maxConcurrentAnimations: number;
}

// ── Derivation ─────────────────────────────────────────────────────────────

function deriveImageQuality(tier: DeviceTier, network: NetworkSpeed): SSRImageQuality {
    if (network === 'slow') return 'low';
    if (tier === 'low' || network === 'medium') return 'medium';
    return 'high';
}

function deriveHints(tier: DeviceTier, network: NetworkSpeed): SSRRenderingHints {
    const imageQuality = deriveImageQuality(tier, network);

    const isConstrained = tier === 'low' || network === 'slow';
    const isMidConstrained = isConstrained || (tier === 'mid' && network === 'medium');

    return {
        deviceTier: tier,
        networkSpeed: network,
        imageQuality,
        enable3D: !isConstrained,
        enableGlassmorphism: !isConstrained,
        enableParallax: !isConstrained,
        enableSpringAnimations: !isMidConstrained,
        maxConcurrentAnimations: isConstrained ? 4 : isMidConstrained ? 10 : 20,
    };
}

// ── Public API ─────────────────────────────────────────────────────────────

const VALID_TIERS: ReadonlySet<string> = new Set(['high', 'mid', 'low']);
const VALID_SPEEDS: ReadonlySet<string> = new Set(['fast', 'medium', 'slow']);

/**
 * Read edge signals from request headers and return SSR rendering hints.
 *
 * Safe to call from any Server Component, layout, or `generateMetadata`.
 * Returns sensible defaults when headers are absent (e.g. direct access,
 * dev server without middleware).
 */
export async function getSSRAdaptation(): Promise<SSRRenderingHints> {
    const h = await headers();

    const rawTier = h.get(EDGE_HEADER_DEVICE_TIER) ?? '';
    const rawSpeed = h.get(EDGE_HEADER_NETWORK_SPEED) ?? '';

    const deviceTier: DeviceTier = VALID_TIERS.has(rawTier) ? (rawTier as DeviceTier) : 'mid';

    const networkSpeed: NetworkSpeed = VALID_SPEEDS.has(rawSpeed)
        ? (rawSpeed as NetworkSpeed)
        : 'fast';

    return deriveHints(deviceTier, networkSpeed);
}
