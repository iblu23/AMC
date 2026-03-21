/**
 * Chatbot service – orchestrator.
 *
 * Thin coordination layer that delegates to sub-modules:
 *
 *  1. Config → DB lookup
 *  2. Locale resolution
 *  3. Context → intent-based DB queries
 *  4. Prompt → assembled from mode + config + context
 *  5. Provider → HuggingFace with key rotation
 *  6. Post-processing → sanitization + news-draft parsing
 *
 * The route handler is responsible only for HTTP concerns (rate limiting,
 * validation, request/response serialisation, security headers).
 */

import { db, query } from '@/db/drizzle';
import { buildCacheKey, cacheFetch, CACHE_PREFIX, CACHE_TTL } from '@/lib/cache/distributed';
import {
    encodeForCss,
    encodeForHtml,
    encodeForHtmlAttribute,
    encodeForJavaScript,
    encodeForUrl,
    sanitizeHtmlContent,
    sanitizeMultilineText,
} from '@/server/validators/security';

import {
    MAX_CHATBOT_MESSAGE_LENGTH,
    MAX_CHATBOT_REPLY_LENGTH,
    SUPPORTED_LOCALES,
    type ChatbotConfig,
    type ChatbotMessageInput,
    type ChatbotMode,
    type ChatbotProvider,
    type ChatbotResult,
    type NewsDraft,
    type SupportedLocale,
} from './types';
import { getClinicContext } from './contextProvider';
import { buildSystemPrompt } from './promptBuilder';
import {
    callProviderWithKeyRotation,
    getHuggingFaceKeys,
    resolveModelForProvider,
} from './providerClient';
import {
    createFallbackNewsDraft,
    parseNewsDraft,
    repairNewsDraftWithModel,
} from './newsDraftParser';
import { siteSettings } from '@/db/schema';
import { eq } from 'drizzle-orm';

/* ------------------------------------------------------------------ */
/*  Config loader                                                     */
/* ------------------------------------------------------------------ */

export async function getChatbotConfig(): Promise<ChatbotConfig | null> {
    const cacheKey = buildCacheKey(CACHE_PREFIX.CHATBOT, { resource: 'config' });

    return cacheFetch<ChatbotConfig | null>(
        cacheKey,
        async () => {
            try {
                const rows = await db
                    .select({ setting_value: siteSettings.value })
                    .from(siteSettings)
                    .where(eq(siteSettings.key, 'chatbot_config'))
                    .limit(1);
                if (!rows[0] || !rows[0].setting_value) return null;
                return JSON.parse(rows[0].setting_value) as ChatbotConfig;
            } catch {
                return null;
            }
        },
        { ttlSeconds: CACHE_TTL.CHATBOT_CONFIG }
    );
}

/* ------------------------------------------------------------------ */
/*  Locale helpers                                                    */
/* ------------------------------------------------------------------ */

function normalizeLocale(value: unknown): SupportedLocale | null {
    if (!value) return null;
    const locale = String(value).trim().toLowerCase().split('-')[0];
    return SUPPORTED_LOCALES.includes(locale as SupportedLocale)
        ? (locale as SupportedLocale)
        : null;
}

function extractLocaleFromPath(pathname?: string | null): SupportedLocale | null {
    if (!pathname) return null;
    const match = pathname.match(/^\/(pl|en|de)(?=\/|$)/i);
    return normalizeLocale(match?.[1]);
}

export function resolveAdminLocale(
    inputLocale: unknown,
    referer: string | null
): SupportedLocale | null {
    const directLocale = normalizeLocale(inputLocale);
    if (directLocale) return directLocale;

    if (!referer) return null;

    try {
        const refererUrl = new URL(referer);
        return extractLocaleFromPath(refererUrl.pathname);
    } catch {
        return null;
    }
}

function localeToLanguageName(locale: SupportedLocale): string {
    if (locale === 'en') return 'English';
    if (locale === 'de') return 'German';
    return 'Polish';
}

/* ------------------------------------------------------------------ */
/*  Mode / temperature / maxTokens resolution                         */
/* ------------------------------------------------------------------ */

interface ResolvedParams {
    mode: ChatbotMode;
    temperature: number;
    maxTokens: number;
    model: string;
    provider: ChatbotProvider;
    targetLanguage: string | null;
}

function resolveParams(
    body: ChatbotMessageInput,
    config: ChatbotConfig,
    referer: string | null
): ResolvedParams {
    const provider: ChatbotProvider = 'huggingface';
    const model = resolveModelForProvider(provider, config.model);

    const isAdminRequest = body.source === 'admin' || /\/admin(?:\/|$)/i.test(referer ?? '');
    const adminLocale = isAdminRequest ? resolveAdminLocale(body.locale, referer) : null;
    const targetLanguage = adminLocale ? localeToLanguageName(adminLocale) : null;

    const mode: ChatbotMode =
        body.mode === 'news_draft'
            ? 'news_draft'
            : body.mode === 'article_enhance'
              ? 'article_enhance'
              : 'chat';

    const isContentMode = mode === 'news_draft' || mode === 'article_enhance';
    const temperature = isContentMode ? 0.4 : Number(config.temperature ?? 0.7);
    const maxTokens = isContentMode
        ? Math.max(Number(config.maxTokens ?? 1024), 3072)
        : Number(config.maxTokens ?? 1024);

    return { mode, temperature, maxTokens, model, provider, targetLanguage };
}

/* ------------------------------------------------------------------ */
/*  Output encoding                                                   */
/* ------------------------------------------------------------------ */

function encodeReply(safeReply: string) {
    return {
        html: encodeForHtml(safeReply),
        htmlAttribute: encodeForHtmlAttribute(safeReply),
        javascript: encodeForJavaScript(safeReply),
        css: encodeForCss(safeReply),
        url: encodeForUrl(safeReply),
    };
}

/* ------------------------------------------------------------------ */
/*  Conversation persistence                                          */
/* ------------------------------------------------------------------ */

async function persistConversation(userMessage: string, reply: string): Promise<void> {
    try {
        await query(
            'INSERT INTO chatbot_conversations (user_message, assistant_reply) VALUES ($1, $2)',
            [sanitizeHtmlContent(userMessage, MAX_CHATBOT_MESSAGE_LENGTH), reply]
        );
    } catch {
        // non-critical
    }
}

/* ------------------------------------------------------------------ */
/*  News-draft post-processing                                        */
/* ------------------------------------------------------------------ */

async function processNewsDraft(
    safeReply: string,
    userMessage: string,
    provider: ChatbotProvider,
    model: string,
    config: ChatbotConfig
): Promise<NewsDraft | null> {
    let draft = parseNewsDraft(safeReply);

    if (!draft) {
        const repairedReply = await repairNewsDraftWithModel({
            provider,
            model,
            config,
            malformedReply: safeReply,
        });

        if (repairedReply) {
            const repairedSafe = sanitizeHtmlContent(repairedReply, MAX_CHATBOT_REPLY_LENGTH);
            draft = parseNewsDraft(repairedSafe);
        }
    }

    if (!draft) {
        draft = createFallbackNewsDraft(safeReply, userMessage);
    }

    if (draft) {
        draft = {
            title: sanitizeHtmlContent(draft.title, 300),
            excerpt: sanitizeHtmlContent(draft.excerpt, 1200),
            content: sanitizeHtmlContent(draft.content, MAX_CHATBOT_REPLY_LENGTH),
        };
    }

    return draft;
}

/* ------------------------------------------------------------------ */
/*  Main entry point                                                  */
/* ------------------------------------------------------------------ */

/**
 * Process a chatbot message end-to-end.
 *
 * @returns A `ChatbotResult` with the sanitised reply, model identifier,
 *          output encodings, and an optional news draft.
 */
export async function processMessage(
    body: ChatbotMessageInput,
    config: ChatbotConfig,
    referer: string | null
): Promise<ChatbotResult> {
    const userMessage = sanitizeMultilineText(body.message, MAX_CHATBOT_MESSAGE_LENGTH);
    const params = resolveParams(body, config, referer);

    /* Fetch clinic context and API keys (parallel) */
    const [clinicContext, apiKeys] = await Promise.all([
        getClinicContext(userMessage),
        Promise.resolve(getHuggingFaceKeys(config)),
    ]);

    /* Build prompt */
    const systemPrompt = buildSystemPrompt({
        mode: params.mode,
        config,
        targetLanguage: params.targetLanguage,
        clinicContext,
    });

    /* Assemble message array */
    const messages = [
        { role: 'system', content: systemPrompt },
        ...(params.mode === 'chat'
            ? (body.conversationHistory || []).map((m) => ({
                  role: m.role,
                  content: sanitizeMultilineText(m.content || '', MAX_CHATBOT_MESSAGE_LENGTH),
              }))
            : []),
        { role: 'user', content: userMessage },
    ];

    /* Call provider with key rotation */
    const rawReply = await callProviderWithKeyRotation(
        apiKeys,
        params.model,
        messages,
        params.temperature,
        params.maxTokens
    );

    /* Sanitise */
    const safeReply = sanitizeHtmlContent(rawReply, MAX_CHATBOT_REPLY_LENGTH);
    const encodedReply = encodeReply(safeReply);

    /* Persist frontend chatbot conversations */
    if (params.mode === 'chat' && body.source === 'frontend_chatbot') {
        await persistConversation(userMessage, safeReply);
    }

    /* News-draft / article-enhance post-processing */
    if (params.mode === 'news_draft' || params.mode === 'article_enhance') {
        const draft = await processNewsDraft(
            safeReply,
            userMessage,
            params.provider,
            params.model,
            config
        );
        return { reply: safeReply, model: params.model, draft, encodedReply };
    }

    return { reply: safeReply, model: params.model, encodedReply };
}
