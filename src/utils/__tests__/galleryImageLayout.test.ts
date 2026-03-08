import { describe, expect, it } from 'vitest';

import {
    getContainedTileWidth,
    getPreviewAspectRatio,
    resolveImageAspectRatio,
} from '../galleryImageLayout';

describe('galleryImageLayout', () => {
    it('resolves a source image aspect ratio when dimensions are available', () => {
        expect(resolveImageAspectRatio(1200, 800)).toBeCloseTo(1.5);
    });

    it('falls back to a safe preview ratio when dimensions are missing', () => {
        expect(getPreviewAspectRatio(undefined, 900)).toBe(1);
    });

    it('clamps preview ratios so gallery shells stay stable across extreme images', () => {
        expect(getPreviewAspectRatio(3000, 800)).toBe(1.35);
        expect(getPreviewAspectRatio(800, 2200)).toBe(0.82);
    });

    it('derives contained tile widths from real image ratios without exceeding limits', () => {
        expect(
            getContainedTileWidth({
                width: 1600,
                height: 900,
                rowHeight: 150,
                minWidth: 108,
                maxWidth: 252,
            })
        ).toBe(252);

        expect(
            getContainedTileWidth({
                width: 900,
                height: 1600,
                rowHeight: 150,
                minWidth: 108,
                maxWidth: 252,
            })
        ).toBe(108);
    });
});
