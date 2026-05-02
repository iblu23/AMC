const MACHINE_TRANSLATION_MARKERS = [
    /machine\s*translated/i,
    /auto\s*-?translated/i,
    /translated\s+by\s+/i,
    /google\s+translate/i,
    /deepl/i,
    /microsoft\s+translator/i,
];

const RTL_LANGS = new Set(['ar', 'fa', 'he', 'ur', 'yi']);

const PLACEHOLDER_REGEX = /\{[^}]+\}|%[sdifo]|\$\{[^}]+\}/g;

export interface LocaleMetadata {
    lang: string;
    locale: string;
    region: string | null;
    isRtl: boolean;
    valid: boolean;
}

export interface AutoTranslationDetectionResult {
    autoTranslated: boolean;
    confidence: number;
    reasons: string[];
}

export interface TranslationQualityResult {
    isValid: boolean;
    linguisticScore: number;
    culturalScore: number;
    issues: string[];
}

export interface LocalizedSlugResult {
    slug: string;
    encodedSlug: string;
}

export function normalizeLocaleMetadata(localeOrLang: string, fallbackLang = 'en'): LocaleMetadata {
    const normalizedInput = String(localeOrLang || '')
        .trim()
        .replace(/_/g, '-');
    const localeCandidate = normalizedInput || fallbackLang;

    try {
        const intlLocale = new Intl.Locale(localeCandidate);
        const lang = (intlLocale.language || fallbackLang).toLowerCase();
        const region = intlLocale.region ? intlLocale.region.toUpperCase() : null;
        const locale = region ? `${lang}-${region}` : lang;

        return {
            lang,
            locale,
            region,
            isRtl: RTL_LANGS.has(lang),
            valid: true,
        };
    } catch {
        const fallback = String(fallbackLang || 'en').toLowerCase();
        const langMatch = localeCandidate.match(/^([a-zA-Z]{2,3})(?:-([a-zA-Z]{2}))?$/);
        const lang = (langMatch?.[1] || fallback).toLowerCase();
        const region = langMatch?.[2] ? langMatch[2].toUpperCase() : null;
        const locale = region ? `${lang}-${region}` : lang;

        return {
            lang,
            locale,
            region,
            isRtl: RTL_LANGS.has(lang),
            valid: Boolean(langMatch),
        };
    }
}

export function detectAutoTranslatedContent(input: {
    value: string;
    explicitAutoTranslated?: boolean;
    provider?: string | null;
}): AutoTranslationDetectionResult {
    const value = String(input.value || '');
    const reasons: string[] = [];
    let confidence = 0;

    if (input.explicitAutoTranslated === true) {
        reasons.push('explicit_auto_translated_flag');
        confidence += 80;
    }

    if (input.provider && input.provider.trim()) {
        reasons.push('translation_provider_present');
        confidence += 25;
    }

    if (MACHINE_TRANSLATION_MARKERS.some((pattern) => pattern.test(value))) {
        reasons.push('machine_translation_marker_detected');
        confidence += 50;
    }

    const punctuationDensity =
        value.length > 0 ? (value.match(/[!?.,;:]/g)?.length || 0) / value.length : 0;
    if (value.length > 50 && punctuationDensity < 0.005) {
        reasons.push('suspicious_punctuation_density');
        confidence += 10;
    }

    const finalConfidence = Math.min(confidence, 100);
    const autoTranslated = input.explicitAutoTranslated === true || finalConfidence >= 50;

    return {
        autoTranslated,
        confidence: finalConfidence,
        reasons,
    };
}

export function validateTranslationQuality(input: {
    sourceValue?: string | null;
    translatedValue: string;
    sourceLang?: string | null;
    targetLang: string;
    targetLocale: string;
}): TranslationQualityResult {
    const sourceValue = String(input.sourceValue || '');
    const translatedValue = String(input.translatedValue || '');
    const issues: string[] = [];
    let linguisticScore = 100;
    let culturalScore = 100;

    if (!translatedValue.trim()) {
        issues.push('empty_translation');
        linguisticScore -= 80;
    }

    if (translatedValue.includes('�')) {
        issues.push('encoding_replacement_character_detected');
        linguisticScore -= 35;
    }

    if (/\p{Cc}/u.test(translatedValue.replace(/\n|\t|\r/g, ''))) {
        issues.push('control_characters_detected');
        linguisticScore -= 25;
    }

    if (sourceValue.trim()) {
        const srcLength = sourceValue.trim().length;
        const tgtLength = translatedValue.trim().length;
        if (srcLength > 20) {
            const ratio = tgtLength / srcLength;
            if (ratio < 0.35 || ratio > 3.2) {
                issues.push('abnormal_length_ratio');
                linguisticScore -= 20;
            }
        }

        const sourcePlaceholders = sourceValue.match(PLACEHOLDER_REGEX) || [];
        const targetPlaceholders = translatedValue.match(PLACEHOLDER_REGEX) || [];
        if (sourcePlaceholders.join('|') !== targetPlaceholders.join('|')) {
            issues.push('placeholder_mismatch');
            linguisticScore -= 15;
        }
    }

    const normalizedSourceLang = String(input.sourceLang || '').toLowerCase();
    const normalizedTargetLang = String(input.targetLang || '').toLowerCase();
    if (
        sourceValue.trim() &&
        normalizedSourceLang &&
        normalizedSourceLang !== normalizedTargetLang &&
        sourceValue.trim().toLowerCase() === translatedValue.trim().toLowerCase()
    ) {
        // Intentionally NOT pushed to `issues` so `isValid` stays true.
        //
        // Rationale: content already in the target language (e.g. an English
        // procedure name being "translated" from pl → en, or default English
        // section titles like "About Procedure") is correctly returned unchanged
        // by the HF model.  Treating equality as a hard rejection caused the
        // core and sections translation stages to fail in their entirety
        // whenever any field was already in English — while FAQ stages (authored
        // in Polish) continued to succeed.  Score-only demotion preserves the
        // quality signal without blocking a valid no-op translation.
        culturalScore -= 30;
    }

    if (/\b(?:cheap|miracle|guaranteed|100% safe)\b/i.test(translatedValue)) {
        issues.push('cultural_tone_risk_markers');
        culturalScore -= 15;
    }

    linguisticScore = Math.max(0, linguisticScore);
    culturalScore = Math.max(0, culturalScore);

    return {
        isValid: issues.length === 0,
        linguisticScore,
        culturalScore,
        issues,
    };
}

export function generateLocalizedSlug(
    value: string,
    locale: string,
    maxLength = 75
): LocalizedSlugResult {
    const normalized = String(value || '')
        .trim()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '');
    const unicodeSlug = normalized
        .toLocaleLowerCase(locale)
        .replace(/['’`]/g, '')
        .replace(/[^\p{Letter}\p{Number}]+/gu, '-')
        .replace(/^-+|-+$/g, '')
        .replace(/-{2,}/g, '-');

    const asciiSlug = unicodeSlug.replace(/[^a-z0-9-]/g, '');
    let candidate = asciiSlug.length >= 3 ? asciiSlug : unicodeSlug;
    if (!candidate) {
        candidate = 'translation';
    }

    if (candidate.length > maxLength) {
        candidate = candidate.slice(0, maxLength).replace(/-+$/g, '');
    }

    return {
        slug: candidate,
        encodedSlug: encodeURIComponent(candidate),
    };
}
