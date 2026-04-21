import { describe, expect, it } from 'vitest';

import { shouldPreferFlatHierarchy } from '../categoryMetadata';

describe('shouldPreferFlatHierarchy', () => {
    it('keeps INNE nested when multiple subcategories exist', () => {
        expect(shouldPreferFlatHierarchy('INNE', 2)).toBe(false);
    });

    it('still flattens categories with a single subcategory bucket', () => {
        expect(shouldPreferFlatHierarchy('INNE', 1)).toBe(true);
    });
});
