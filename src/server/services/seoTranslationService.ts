import {
    callProviderWithKeyRotation,
    collectHuggingFaceApiKeys,
    extractJsonPayload,
    resolveHuggingFaceModel,
    type HuggingFaceKeyConfig,
} from '@/ai/huggingface';
import { log } from '@/lib/logger';

export type SupportedLang = 'pl' | 'en' | 'de';

export const SUPPORTED_LANGS: SupportedLang[] = ['pl', 'en', 'de'];

const LANG_NAMES: Record<SupportedLang, string> = {
    pl: 'Polish',
    en: 'English',
    de: 'German',
};

export interface SeoFieldBundle {
    title: string;
    description: string;
    content: string;
}

export interface SeoTranslationResult {
    sourceLang: SupportedLang;
    translations: Record<SupportedLang, SeoFieldBundle>;
}

interface DetectedLangPayload {
    lang: string;
}

interface TranslatedFieldsPayload {
    title: string;
    description: string;
    content: string;
}

function coerceLang(raw: unknown): SupportedLang {
    const value = String(raw ?? '').toLowerCase().trim().slice(0, 2);
    if (value === 'pl' || value === 'en' || value === 'de') return value;
    return 'pl';
}

function buildApiKeys(config?: HuggingFaceKeyConfig | null): string[] {
    const keys = collectHuggingFaceApiKeys(config ?? undefined);
    if (keys.length === 0) {
        const env =
            process.env.HF_TOKEN?.trim() ||
            process.env.HUGGINGFACE_API_KEY?.trim() ||
            '';
        if (env) return [env];
    }
    return keys;
}

export async function detectSourceLanguage(
    sampleText: string,
    config?: HuggingFaceKeyConfig | null,
    signal?: AbortSignal
): Promise<SupportedLang> {
    const apiKeys = buildApiKeys(config);
    if (apiKeys.length === 0) {
        log.warn('seoTranslationService: no HF API keys configured, defaulting to pl', {
            route: 'seoTranslationService.detectSourceLanguage',
        });
        return 'pl';
    }

    const sample = sampleText.slice(0, 300);
    const model = resolveHuggingFaceModel(process.env.HF_SEO_MODEL);

    try {
        const raw = await callProviderWithKeyRotation({
            apiKeys,
            model,
            messages: [
                {
                    role: 'system',
                    content:
                        'You are a language detection assistant. Respond ONLY with a JSON object: {"lang": "<ISO 639-1 code>"}. Supported codes: pl, en, de. Default to pl if uncertain.',
                },
                {
                    role: 'user',
                    content: `Detect the language of this text:\n\n${sample}`,
                },
            ],
            temperature: 0.0,
            maxTokens: 32,
            route: 'seoTranslationService.detectSourceLanguage',
            signal,
        });

        const payload = extractJsonPayload(raw) as DetectedLangPayload;
        return coerceLang(payload?.lang);
    } catch (err) {
        log.warn('seoTranslationService: language detection failed, defaulting to pl', {
            route: 'seoTranslationService.detectSourceLanguage',
            error: err instanceof Error ? err.message : String(err),
        });
        return 'pl';
    }
}

export async function translateSeoBundle(
    source: SeoFieldBundle,
    sourceLang: SupportedLang,
    targetLang: SupportedLang,
    entityContext: string,
    config?: HuggingFaceKeyConfig | null,
    signal?: AbortSignal
): Promise<SeoFieldBundle> {
    if (sourceLang === targetLang) return source;

    const apiKeys = buildApiKeys(config);
    if (apiKeys.length === 0) {
        log.warn('seoTranslationService: no HF API keys, returning source bundle unchanged', {
            route: 'seoTranslationService.translateSeoBundle',
            targetLang,
        });
        return source;
    }

    const sourceLabel = LANG_NAMES[sourceLang];
    const targetLabel = LANG_NAMES[targetLang];
    const model = resolveHuggingFaceModel(process.env.HF_SEO_MODEL);

    const systemPrompt = [
        'You are a professional medical-content SEO translator specializing in aesthetic medicine.',
        `Translate the following JSON SEO content from ${sourceLabel} to ${targetLabel}.`,
        'Rules:',
        '- Preserve medical accuracy and YMYL safety tone.',
        '- Keep SEO optimization: maintain keyword intent, not literal word-for-word.',
        '- For German: use formal "Sie" register. For Polish: use nominative forms.',
        '- Do NOT translate proper nouns (clinic name "Art Medical Center", city names, doctor names).',
        '- Return ONLY valid JSON: {"title":"...","description":"...","content":"..."}',
    ].join('\n');

    const userContent = [
        `Context: ${entityContext}`,
        '',
        `Source (${sourceLabel}):`,
        JSON.stringify({
            title: source.title,
            description: source.description,
            content: source.content,
        }),
    ].join('\n');

    try {
        const raw = await callProviderWithKeyRotation({
            apiKeys,
            model,
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userContent },
            ],
            temperature: 0.2,
            maxTokens: 768,
            route: 'seoTranslationService.translateSeoBundle',
            signal,
        });

        const payload = extractJsonPayload(raw) as TranslatedFieldsPayload;

        const title = typeof payload?.title === 'string' && payload.title.trim()
            ? payload.title.trim()
            : source.title;

        const description = typeof payload?.description === 'string' && payload.description.trim()
            ? payload.description.trim()
            : source.description;

        const content = typeof payload?.content === 'string' && payload.content.trim()
            ? payload.content.trim()
            : source.content;

        return { title, description, content };
    } catch (err) {
        log.warn('seoTranslationService: translation failed, returning source bundle', {
            route: 'seoTranslationService.translateSeoBundle',
            sourceLang,
            targetLang,
            error: err instanceof Error ? err.message : String(err),
        });
        return source;
    }
}

export async function buildSeoTranslationResult(
    source: SeoFieldBundle,
    entityContext: string,
    config?: HuggingFaceKeyConfig | null,
    signal?: AbortSignal
): Promise<SeoTranslationResult> {
    const sourceLang = await detectSourceLanguage(source.title, config, signal);

    const targetLangs = SUPPORTED_LANGS.filter((l) => l !== sourceLang);

    const translationPairs = await Promise.all(
        targetLangs.map((lang) =>
            translateSeoBundle(source, sourceLang, lang, entityContext, config, signal).then(
                (result) => [lang, result] as [SupportedLang, SeoFieldBundle]
            )
        )
    );

    const translations = {
        [sourceLang]: source,
        ...Object.fromEntries(translationPairs),
    } as Record<SupportedLang, SeoFieldBundle>;

    return { sourceLang, translations };
}
