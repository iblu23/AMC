import { describe, expect, it } from 'vitest';
import {
    detectAutoTranslatedContent,
    generateLocalizedSlug,
    normalizeLocaleMetadata,
    validateTranslationQuality,
} from '../translationIntegrityService';

describe('translationIntegrityService', () => {
    it('normalizes locale metadata and detects rtl', () => {
        const english = normalizeLocaleMetadata('en_US', 'en');
        const arabic = normalizeLocaleMetadata('ar-SA', 'ar');

        expect(english.lang).toBe('en');
        expect(english.locale).toBe('en-US');
        expect(english.isRtl).toBe(false);

        expect(arabic.lang).toBe('ar');
        expect(arabic.locale).toBe('ar-SA');
        expect(arabic.isRtl).toBe(true);
    });

    it('detects auto translated content from explicit flag and provider', () => {
        const detection = detectAutoTranslatedContent({
            value: 'Translated by machine for preview.',
            explicitAutoTranslated: true,
            provider: 'huggingface',
        });

        expect(detection.autoTranslated).toBe(true);
        expect(detection.confidence).toBeGreaterThanOrEqual(80);
        expect(detection.reasons.length).toBeGreaterThan(0);
    });

    it('flags invalid translation quality for encoding and placeholders', () => {
        const result = validateTranslationQuality({
            sourceValue: 'Hello {name}, your code is %s',
            translatedValue: '�',
            sourceLang: 'en',
            targetLang: 'de',
            targetLocale: 'de-DE',
        });

        expect(result.isValid).toBe(false);
        expect(result.issues).toContain('encoding_replacement_character_detected');
    });

    it('accepts a translation that equals the source text (content already in target language)', () => {
        // Regression test for the procedure-editor auto-translate bug:
        // English procedure names ("Rhinoplasty") and default section titles
        // ("About Procedure") are stored with sourceLang='pl' but are already
        // in English.  HuggingFace correctly returns them unchanged.  The old
        // code pushed 'translation_equals_source_text' to issues, making
        // isValid:false and causing the entire core/sections stage to fail.
        const result = validateTranslationQuality({
            sourceValue: 'Rhinoplasty',
            translatedValue: 'Rhinoplasty',
            sourceLang: 'pl',
            targetLang: 'en',
            targetLocale: 'en-GB',
        });

        expect(result.isValid).toBe(true);
        expect(result.issues).not.toContain('translation_equals_source_text');
        // Cultural score is still penalised so the signal is preserved.
        expect(result.culturalScore).toBeLessThan(100);
    });

    it('builds SEO slug with locale-aware normalization and length guard', () => {
        const slug = generateLocalizedSlug('Ästhetische Chirurgie – Premium Ergebnis!', 'de-DE');

        expect(slug.slug.length).toBeLessThanOrEqual(75);
        expect(slug.slug).toContain('asthetische');
        expect(slug.encodedSlug.length).toBeGreaterThan(0);
    });
});
