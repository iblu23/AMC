import { describe, expect, it } from 'vitest';
import type { Staff } from '@/services/adminApi';
import { buildStaffUpdateFormData, renumberStaffOrder } from '../staffFormData';

describe('buildStaffUpdateFormData', () => {
    it('serializes nullable and object fields safely for staff updates', () => {
        const formData = buildStaffUpdateFormData({
            id: 13,
            name: 'Dr Anna Kowalska',
            title: 'Chirurg',
            specialization: undefined,
            specialties: undefined,
            top_skills: undefined,
            achievements: undefined,
            patient_style: undefined,
            groups_clubs: undefined,
            best_procedures: undefined,
            total_surgeries: undefined,
            happy_patients_percent: undefined,
            bio: undefined,
            image_url: undefined,
            email: undefined,
            phone: undefined,
            order_index: 2,
            is_active: false,
            is_doctor: true,
            consultation_status: 'available',
            consultation_duration_minutes: undefined,
            slug: 'dr-anna-kowalska',
            seo_title: undefined,
            seo_description: undefined,
            seo_keywords: undefined,
            canonical_url: undefined,
            og_title: undefined,
            og_description: undefined,
            og_image_url: undefined,
            og_image_alt: undefined,
            image_alt: undefined,
            seo_score: undefined,
            seo_data: {
                schemaMarkup: {
                    '@context': 'https://schema.org',
                    '@type': 'Physician',
                },
            },
            created_at: '2026-03-08T00:00:00.000Z',
            updated_at: '2026-03-08T00:00:00.000Z',
        } satisfies Staff);

        expect(formData.get('id')).toBeNull();
        expect(formData.get('created_at')).toBeNull();
        expect(formData.get('updated_at')).toBeNull();
        expect(formData.get('is_active')).toBe('false');
        expect(formData.get('order_index')).toBe('2');
        expect(formData.get('seo_data')).toBe(
            JSON.stringify({
                schemaMarkup: {
                    '@context': 'https://schema.org',
                    '@type': 'Physician',
                },
            })
        );
    });

    it('preserves empty nullable values as blanks instead of the string null', () => {
        const formData = buildStaffUpdateFormData({
            id: 13,
            name: 'Dr Anna Kowalska',
            title: 'Chirurg',
            specialization: null as unknown as string,
            specialties: undefined,
            top_skills: undefined,
            achievements: undefined,
            patient_style: undefined,
            groups_clubs: undefined,
            best_procedures: undefined,
            total_surgeries: null as unknown as number,
            happy_patients_percent: null as unknown as number,
            bio: undefined,
            image_url: undefined,
            email: undefined,
            phone: undefined,
            order_index: 0,
            is_active: true,
            is_doctor: false,
            consultation_status: 'unavailable',
            consultation_duration_minutes: undefined,
            slug: undefined,
            seo_title: undefined,
            seo_description: undefined,
            seo_keywords: undefined,
            canonical_url: undefined,
            og_title: undefined,
            og_description: undefined,
            og_image_url: undefined,
            og_image_alt: undefined,
            image_alt: undefined,
            seo_score: undefined,
            seo_data: null as unknown as Staff['seo_data'],
            created_at: '2026-03-08T00:00:00.000Z',
            updated_at: '2026-03-08T00:00:00.000Z',
        } satisfies Staff);

        expect(formData.get('specialization')).toBe('');
        expect(formData.get('total_surgeries')).toBe('');
        expect(formData.get('happy_patients_percent')).toBe('');
        expect(formData.get('seo_data')).toBe('');
    });

    it('renumbers staff order to match the rendered array order', () => {
        const reordered = renumberStaffOrder([
            {
                id: 1,
                name: 'One',
                title: 'Dr',
                order_index: 7,
                is_active: true,
                is_doctor: true,
                consultation_status: 'available',
                created_at: '2026-03-08T00:00:00.000Z',
                updated_at: '2026-03-08T00:00:00.000Z',
            } satisfies Staff,
            {
                id: 2,
                name: 'Two',
                title: 'Dr',
                order_index: 3,
                is_active: true,
                is_doctor: true,
                consultation_status: 'available',
                created_at: '2026-03-08T00:00:00.000Z',
                updated_at: '2026-03-08T00:00:00.000Z',
            } satisfies Staff,
        ]);

        expect(reordered).toHaveLength(2);
        expect(reordered[0]?.order_index).toBe(0);
        expect(reordered[1]?.order_index).toBe(1);
    });
});
