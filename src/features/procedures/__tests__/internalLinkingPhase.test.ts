import { describe, expect, it } from 'vitest';
import { normalizeProcedureInternalLinkingPlan } from '@/features/procedures/internalLinkingPhase';

describe('normalizeProcedureInternalLinkingPlan', () => {
    it('returns the required top-level structure with fallback content', () => {
        const plan = normalizeProcedureInternalLinkingPlan(
            {},
            {
                coreTopic: 'breast augmentation',
                primaryHubPageUrl: '/procedures/breast-augmentation',
                brandTerms: ['Art Medical Center'],
            }
        );

        expect(plan.Phase).toBe('PHASE 7 — INTERNAL LINKING SYSTEM');
        expect(plan.CoreTopic).toBe('breast augmentation');
        expect(plan.HubPages.length).toBeGreaterThanOrEqual(1);
        expect(plan.RelatedProcedures.length).toBeGreaterThanOrEqual(2);
        expect(plan.RelatedProcedures.length).toBeLessThanOrEqual(4);
        expect(plan.ClusterArticles.length).toBeGreaterThanOrEqual(6);
        expect(plan.LinkingSchema.hubPageUrls).toContain('/procedures/breast-augmentation');
        expect(plan.ValidationRules.noOrphanPages.minimumInboundLinks).toBe(2);
    });

    it('normalizes sparse AI output into importable cluster data', () => {
        const plan = normalizeProcedureInternalLinkingPlan(
            {
                CoreTopic: 'facelift',
                HubPages: [{ title: 'Facelift hub', url: 'procedures/facelift' }],
                RelatedProcedures: [
                    {
                        title: 'Facelift preparation workflow',
                        purpose: 'Preparation summary.',
                        outline: ['Planning'],
                        hubPageUrl: 'procedures/facelift',
                        recommendedAnchorTexts: ['facelift guide'],
                    },
                ],
                ClusterArticles: [
                    {
                        workingTitle: 'Facelift timing guide',
                        outline: ['Timing'],
                        primaryKeyword: 'facelift timing',
                        estimatedWordCount: 900,
                        metaDescription: 'Timing guide.',
                    },
                ],
            },
            {
                coreTopic: 'facelift',
                primaryHubPageUrl: '/procedures/facelift',
            }
        );

        expect(plan.HubPages[0]?.url).toBe('/procedures/facelift');
        expect(plan.RelatedProcedures.length).toBeGreaterThanOrEqual(2);
        expect(plan.ClusterArticles.length).toBeGreaterThanOrEqual(6);
        expect(plan.ClusterArticles[0]?.inboundInternalLinks.length).toBeGreaterThan(0);
        expect(plan.ClusterArticles[0]?.outboundInternalLinks.length).toBeGreaterThan(0);
        expect(plan.LinkingSchema.anchorTextTaxonomy.exactMatch).toContain('facelift');
    });
});
