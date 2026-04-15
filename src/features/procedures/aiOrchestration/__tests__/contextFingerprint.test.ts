import { describe, expect, it } from 'vitest';
import {
    computeProcedureContextFingerprint,
    computeProcedureTopicFingerprint,
    hashPromptsBundle,
} from '../contextFingerprint';

describe('contextFingerprint', () => {
    it('is deterministic for identical inputs', () => {
        const input = {
            locale: 'pl' as const,
            pageTopic: 'Rhinoplasty',
            promptsFingerprint: hashPromptsBundle({ a: 'x' }),
            metadata: {
                h1: 'H1',
                slug: 'rhinoplasty',
                metaTitle: 'Title',
                metaDescription: 'Desc',
            },
            sectionShape: [
                { id: 's1', key: 'about_procedure' },
                { id: 's2', key: 'faq' },
            ],
        };
        expect(computeProcedureContextFingerprint(input)).toBe(
            computeProcedureContextFingerprint(input)
        );
    });

    it('topic fingerprint ignores case and spacing', () => {
        const a = computeProcedureTopicFingerprint({
            locale: 'pl',
            pageTopic: '  Lifting  ',
            promptsFingerprint: 'p1',
            metadata: {
                h1: 'H',
                slug: 'lifting',
                metaTitle: 'T',
                metaDescription: 'D',
            },
        });
        const b = computeProcedureTopicFingerprint({
            locale: 'pl',
            pageTopic: 'lifting',
            promptsFingerprint: 'p1',
            metadata: {
                h1: 'h',
                slug: 'lifting',
                metaTitle: 't',
                metaDescription: 'd',
            },
        });
        expect(a).toBe(b);
    });
});
