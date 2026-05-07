import { describe, expect, it } from 'vitest';
import {
    evaluateVirtualLocalSeoIndexability,
    type VirtualLocalSeoContentOverrideRow,
    type VirtualLocalSeoLocationRow,
    type VirtualLocalSeoProcedureRow,
} from '@/server/services/localSeoVirtualCatalog';

const longProcedureText = new Array(90).fill('bezpieczna').join(' ');

function baseInput() {
    return {
        procedure: {
            description: longProcedureText,
            detailed_description: null,
            seo_title: 'Konsultacja chirurgiczna',
            seo_description: 'Opis medyczny konsultacji i przygotowania.',
        } satisfies Pick<
            VirtualLocalSeoProcedureRow,
            'description' | 'detailed_description' | 'seo_title' | 'seo_description'
        >,
        location: {
            name: 'Berlin',
            country: 'Germany',
        } satisfies Pick<VirtualLocalSeoLocationRow, 'name' | 'country'>,
        contentLocation: null as Pick<
            VirtualLocalSeoContentOverrideRow,
            'content_variant' | 'ai_generated_content' | 'robots_directives' | 'canonical_url'
        > | null,
        canonicalPath: '/zabiegi/lifting-twarzy/berlin',
    };
}

describe('evaluateVirtualLocalSeoIndexability', () => {
    it('allows virtual pages when the base procedure content is strong enough', () => {
        const result = evaluateVirtualLocalSeoIndexability(baseInput());

        expect(result.indexability).toBe('index');
        expect(result.reasons).toEqual([]);
    });

    it('noindexes thin procedure pages', () => {
        const input = baseInput();
        input.procedure.description = 'krótki opis';

        const result = evaluateVirtualLocalSeoIndexability(input);

        expect(result.indexability).toBe('noindex');
        expect(result.reasons).toContain('procedure_content_below_threshold');
    });

    it('noindexes pages with explicit robots noindex override', () => {
        const input = baseInput();
        input.contentLocation = {
            content_variant: null,
            ai_generated_content: null,
            robots_directives: 'noindex, follow',
            canonical_url: null,
        };

        const result = evaluateVirtualLocalSeoIndexability(input);

        expect(result.indexability).toBe('noindex');
        expect(result.reasons).toContain('robots_noindex');
    });

    it('noindexes pages whose override canonical points elsewhere', () => {
        const input = baseInput();
        input.contentLocation = {
            content_variant: null,
            ai_generated_content: null,
            robots_directives: null,
            canonical_url: '/zabiegi/lifting-twarzy',
        };

        const result = evaluateVirtualLocalSeoIndexability(input);

        expect(result.indexability).toBe('noindex');
        expect(result.reasons).toContain('canonical_points_elsewhere');
    });
});
