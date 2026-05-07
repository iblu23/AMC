export interface NewsTranslationLanguage {
    code: 'pl' | 'en' | 'de';
    name: string;
    flag: string;
}

export interface NewsTranslationProgress {
    total: number;
    filled: number;
    complete: boolean;
}

export interface NewsTranslationStatus {
    pl: NewsTranslationProgress;
    en: NewsTranslationProgress;
    de: NewsTranslationProgress;
    byLanguage: Record<string, NewsTranslationProgress>;
    allComplete: boolean;
    totalFilled: number;
    totalExpected: number;
}

export const NEWS_TRANSLATION_LANGUAGES: NewsTranslationLanguage[] = [
    { code: 'pl', name: 'Polski', flag: '🇵🇱' },
    { code: 'en', name: 'English', flag: '🇬🇧' },
    { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
];

const TRANSLATABLE_NEWS_FIELDS = ['title', 'excerpt', 'content'] as const;

function emptyProgress(required: boolean): NewsTranslationProgress {
    return {
        total: required ? TRANSLATABLE_NEWS_FIELDS.length : 0,
        filled: 0,
        complete: !required,
    };
}

export function getNewsTranslationTargetLanguages(sourceLang: string): NewsTranslationLanguage[] {
    return NEWS_TRANSLATION_LANGUAGES.filter((language) => language.code !== sourceLang);
}

export function buildNewsTranslationStatus(
    translations: Record<string, Record<string, string>>,
    sourceLang: string
): NewsTranslationStatus {
    const byLanguage: Record<string, NewsTranslationProgress> = {};
    const targetLanguages = getNewsTranslationTargetLanguages(sourceLang);

    for (const language of NEWS_TRANSLATION_LANGUAGES) {
        const required = language.code !== sourceLang;
        const fields = translations[language.code] || {};
        const filled = required
            ? TRANSLATABLE_NEWS_FIELDS.filter((field) => fields[field]?.trim()).length
            : 0;

        byLanguage[language.code] = {
            total: required ? TRANSLATABLE_NEWS_FIELDS.length : 0,
            filled,
            complete: required ? filled === TRANSLATABLE_NEWS_FIELDS.length : true,
        };
    }

    const totalFilled = targetLanguages.reduce(
        (sum, language) => sum + (byLanguage[language.code]?.filled || 0),
        0
    );
    const totalExpected = targetLanguages.reduce(
        (sum, language) => sum + (byLanguage[language.code]?.total || 0),
        0
    );

    return {
        pl: byLanguage.pl ?? emptyProgress(sourceLang !== 'pl'),
        en: byLanguage.en ?? emptyProgress(sourceLang !== 'en'),
        de: byLanguage.de ?? emptyProgress(sourceLang !== 'de'),
        byLanguage,
        allComplete: targetLanguages.every((language) => byLanguage[language.code]?.complete),
        totalFilled,
        totalExpected,
    };
}
