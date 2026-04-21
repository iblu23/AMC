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
                icon_url: '/icons/plastic.svg',
                background_image_url: '/images/plastic.jpg',
                order_index: 1,
                is_active: true,
                created_at: '2026-03-21T00:00:00.000Z',
                updated_at: '2026-03-21T00:00:00.000Z',
            },
        ];

        expect(findProcedureCategoryVisual('  chirurgia   plastyczna ', categories)?.iconUrl).toBe(
            '/icons/plastic.svg'
        );
    });

    it('preserves icon and background URLs in the visual map', () => {
        const visuals = buildProcedureCategoryVisualMap([
            {
                id: 2,
                name: 'Medycyna estetyczna',
                slug: 'medycyna-estetyczna',
                icon_url: '/icons/aesthetic.svg',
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
            iconUrl: '/icons/aesthetic.svg',
            backgroundImageUrl: '/images/aesthetic.jpg',
        });
    });

    it('uses fallback logo for Konsultacje when icon is missing', () => {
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

        expect(findProcedureCategoryVisual('Konsultacje', categories)?.iconUrl).toBe(
            '/images/logos/client_1848755.png'
        );
    });

    it('uses fallback icon for Inne when icon is missing', () => {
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

        expect(findProcedureCategoryVisual('Inne', categories)?.iconUrl).toBe('/inne-icon.png');
    });

    it('keeps configured icon for Konsultacje when one exists', () => {
        const categories = [
            {
                id: 4,
                name: 'Konsultacje',
                slug: 'konsultacje',
                icon_url: '/icons/consultations.svg',
                order_index: 4,
                is_active: true,
                created_at: '2026-03-21T00:00:00.000Z',
                updated_at: '2026-03-21T00:00:00.000Z',
            },
        ];

        expect(findProcedureCategoryVisual('Konsultacje', categories)?.iconUrl).toBe(
            '/icons/consultations.svg'
        );
    });
});
