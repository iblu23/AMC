import { describe, expect, it } from 'vitest';

import {
    buildProcedureCategoryVisualMap,
    findProcedureCategoryVisual,
    normalizeProcedureCategoryName,
} from '../procedureCategoryVisuals';

describe('procedureCategoryVisuals', () => {
    it('normalizes empty category names to the shared fallback', () => {
        expect(normalizeProcedureCategoryName(undefined)).toBe('Inne');
        expect(normalizeProcedureCategoryName('   ')).toBe('Inne');
    });

    it('matches categories by normalized display name', () => {
        const categories = [
            {
                id: 1,
                name: 'Chirurgia plastyczna',
                slug: 'chirurgia-plastyczna',
                icon_url: '/uploads/category-icons/plastic.webp',
                background_image_url: '/images/plastic.jpg',
                order_index: 1,
                is_active: true,
                created_at: '2026-03-21T00:00:00.000Z',
                updated_at: '2026-03-21T00:00:00.000Z',
            },
        ];

        expect(findProcedureCategoryVisual('  chirurgia   plastyczna ', categories)?.iconUrl).toBe(
            '/uploads/category-icons/plastic.webp'
        );
    });

    it('preserves icon and background URLs in the visual map', () => {
        const visuals = buildProcedureCategoryVisualMap([
            {
                id: 2,
                name: 'Medycyna estetyczna',
                slug: 'medycyna-estetyczna',
                icon_url: '/uploads/category-icons/aesthetic.webp',
                background_image_url: '/images/aesthetic.jpg',
                order_index: 2,
                is_active: true,
                created_at: '2026-03-21T00:00:00.000Z',
                updated_at: '2026-03-21T00:00:00.000Z',
            },
        ]);

        const visual = visuals.get('medycyna estetyczna');

        expect(visual).toEqual({
            key: 'medycyna-estetyczna',
            name: 'Medycyna estetyczna',
            iconUrl: '/uploads/category-icons/aesthetic.webp',
            backgroundImageUrl: '/images/aesthetic.jpg',
        });
    });

    it('leaves category icon unset when no icon is configured', () => {
        const categories = [
            {
                id: 3,
                name: 'Konsultacje',
                slug: 'konsultacje',
                order_index: 3,
                is_active: true,
                created_at: '2026-03-21T00:00:00.000Z',
                updated_at: '2026-03-21T00:00:00.000Z',
            },
        ];

        expect(findProcedureCategoryVisual('Konsultacje', categories)?.iconUrl).toBeUndefined();
    });

    it('does not synthesize visual records for missing fallback categories', () => {
        const categories = [
            {
                id: 31,
                name: 'Inne',
                slug: 'inne',
                order_index: 31,
                is_active: true,
                created_at: '2026-03-21T00:00:00.000Z',
                updated_at: '2026-03-21T00:00:00.000Z',
            },
        ];

        expect(findProcedureCategoryVisual('Inne', categories)?.iconUrl).toBeUndefined();
        expect(findProcedureCategoryVisual('Konsultacje', categories)).toBeNull();
    });

    it('keeps configured icon for Konsultacje when one exists', () => {
        const categories = [
            {
                id: 4,
                name: 'Konsultacje',
                slug: 'konsultacje',
                icon_url: '/uploads/category-icons/consultations.webp',
                order_index: 4,
                is_active: true,
                created_at: '2026-03-21T00:00:00.000Z',
                updated_at: '2026-03-21T00:00:00.000Z',
            },
        ];

        expect(findProcedureCategoryVisual('Konsultacje', categories)?.iconUrl).toBe(
            '/uploads/category-icons/consultations.webp'
        );
    });
});
