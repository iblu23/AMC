import { describe, expect, it } from 'vitest';
import {
    buildNewsTranslationStatus,
    getNewsTranslationTargetLanguages,
} from '@/components/admin/news-editor/newsTranslationPanel.utils';

describe('getNewsTranslationTargetLanguages', () => {
    it('excludes the source language and keeps the supported targets', () => {
        expect(getNewsTranslationTargetLanguages('pl').map((language) => language.code)).toEqual([
            'en',
            'de',
        ]);
        expect(getNewsTranslationTargetLanguages('en').map((language) => language.code)).toEqual([
            'pl',
            'de',
        ]);
    });
});

describe('buildNewsTranslationStatus', () => {
    it('counts only target-language fields toward completion', () => {
        const status = buildNewsTranslationStatus(
            {
                en: {
                    title: 'English title',
                    excerpt: 'English excerpt',
                    content: 'English content',
                },
                de: {
                    title: 'German title',
                },
            },
            'pl'
        );

        expect(status.en.complete).toBe(true);
        expect(status.de.complete).toBe(false);
        expect(status.totalFilled).toBe(4);
        expect(status.totalExpected).toBe(6);
        expect(status.allComplete).toBe(false);
    });

    it('marks the source language as complete with zero required fields', () => {
        const status = buildNewsTranslationStatus({}, 'en');

        expect(status.en.total).toBe(0);
        expect(status.en.complete).toBe(true);
        expect(status.pl.total).toBe(3);
        expect(status.de.total).toBe(3);
    });
});
