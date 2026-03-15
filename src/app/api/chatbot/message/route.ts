import { NextRequest } from 'next/server';
import { z } from 'zod';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { PUBLIC_SERVICE_UNAVAILABLE_MESSAGE, safeErrorMessage } from '@/server/utils/safeError';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import {
    assertNoPromptInjection,
    encodeForCss,
    encodeForHtml,
    encodeForHtmlAttribute,
    encodeForJavaScript,
    encodeForUrl,
    sanitizeHtmlContent,
    sanitizeMultilineText,
} from '@/server/validators/security';
import {
    rateLimitErrorResponse,
    validationErrorResponse,
} from '@/server/utils/validationResponses';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

class ProviderApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
        super(message);
        this.name = 'ProviderApiError';
        this.status = status;
    }
}

type ChatbotProvider = 'huggingface';

type NewsDraft = {
    title: string;
    excerpt: string;
    content: string;
};

type SupportedLocale = 'pl' | 'en' | 'de';
const SUPPORTED_LOCALES: SupportedLocale[] = ['pl', 'en', 'de'];

const DEFAULT_HUGGINGFACE_MODEL = 'Qwen/Qwen2.5-72B-Instruct';
const MAX_CHATBOT_MESSAGE_LENGTH = 4000;
const MAX_CHATBOT_HISTORY_ITEMS = 20;
const MAX_CHATBOT_REPLY_LENGTH = 15000;

const chatbotMessageRequestSchema = z.object({
    message: z.string().trim().min(1, 'Message is required').max(MAX_CHATBOT_MESSAGE_LENGTH),
    conversationHistory: z
        .array(
            z.object({
                role: z.enum(['user', 'assistant', 'system']),
                content: z.string().max(MAX_CHATBOT_MESSAGE_LENGTH).optional(),
            })
        )
        .max(MAX_CHATBOT_HISTORY_ITEMS)
        .optional(),
    mode: z.enum(['chat', 'news_draft', 'article_enhance']).optional(),
    provider: z.enum(['huggingface']).optional(),
    source: z.enum(['frontend_chatbot', 'admin', 'internal']).optional(),
    locale: z.string().trim().max(16).optional(),
});

function withChatbotSecurityHeaders(response: Response): Response {
    response.headers.set(
        'Content-Security-Policy',
        "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; script-src 'none'; style-src 'none'; img-src 'self' data:; connect-src 'self';"
    );
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('X-Frame-Options', 'DENY');
    response.headers.set('Referrer-Policy', 'no-referrer');
    return response;
}

function chatbotError(message: string, status = 400): Response {
    return withChatbotSecurityHeaders(error(message, status));
}

function chatbotSuccess<T>(data: T, meta?: Record<string, unknown>): Response {
    return withChatbotSecurityHeaders(success(data, meta));
}

function normalizeLocale(value: unknown): SupportedLocale | null {
    if (!value) return null;
    const locale = String(value).trim().toLowerCase().split('-')[0];
    return SUPPORTED_LOCALES.includes(locale as SupportedLocale)
        ? (locale as SupportedLocale)
        : null;
}

function localeToLanguageName(locale: SupportedLocale): string {
    if (locale === 'en') return 'English';
    if (locale === 'de') return 'German';
    return 'Polish';
}

function extractLocaleFromPath(pathname?: string | null): SupportedLocale | null {
    if (!pathname) return null;
    const match = pathname.match(/^\/(pl|en|de)(?=\/|$)/i);
    return normalizeLocale(match?.[1]);
}

function resolveAdminLocale(inputLocale: unknown, request: NextRequest): SupportedLocale | null {
    const directLocale = normalizeLocale(inputLocale);
    if (directLocale) return directLocale;

    const referer = request.headers.get('referer');
    if (!referer) return null;

    try {
        const refererUrl = new URL(referer);
        return extractLocaleFromPath(refererUrl.pathname);
    } catch {
        return null;
    }
}

function resolveModelForProvider(provider: ChatbotProvider, rawModel: unknown): string {
    const model = String(rawModel ?? '').trim();
    if (!model) return DEFAULT_HUGGINGFACE_MODEL;

    if (model === 'mistralai/Mistral-7B-Instruct-v0.3') {
        return DEFAULT_HUGGINGFACE_MODEL;
    }

    if (provider === 'huggingface' && !model.includes('/')) {
        return DEFAULT_HUGGINGFACE_MODEL;
    }

    return model;
}

function parseKeyPool(value?: string | null): string[] {
    if (!value) return [];
    return value
        .split(/[\n,;]+/)
        .map((item) => item.trim())
        .filter(Boolean);
}

function uniqueKeys(keys: string[]): string[] {
    return Array.from(new Set(keys.map((key) => key.trim()).filter(Boolean)));
}

function getHuggingFaceKeys(config: Record<string, unknown>): string[] {
    const configKeys = Array.isArray(config.huggingfaceApiKeys)
        ? config.huggingfaceApiKeys.map((key) => String(key ?? '').trim()).filter(Boolean)
        : [];
    const configSingle = String(config.huggingfaceApiKey || '').trim();
    const envKeys = parseKeyPool(process.env.HF_TOKENS || process.env.HUGGINGFACE_API_KEYS);
    const envSingle = process.env.HF_TOKEN?.trim() || process.env.HUGGINGFACE_API_KEY?.trim() || '';

    return uniqueKeys([
        ...configKeys,
        ...(configSingle ? [configSingle] : []),
        ...envKeys,
        ...(envSingle ? [envSingle] : []),
    ]);
}

function extractBalancedJsonSegment(input: string, startIndex: number): string | null {
    const opening = input[startIndex];
    const closing = opening === '{' ? '}' : opening === '[' ? ']' : '';
    if (!closing) return null;

    let depth = 0;
    let inString = false;
    let isEscaped = false;

    for (let index = startIndex; index < input.length; index += 1) {
        const char = input[index];

        if (inString) {
            if (isEscaped) {
                isEscaped = false;
                continue;
            }
            if (char === '\\') {
                isEscaped = true;
                continue;
            }
            if (char === '"') {
                inString = false;
            }
            continue;
        }

        if (char === '"') {
            inString = true;
            continue;
        }

        if (char === opening) {
            depth += 1;
        } else if (char === closing) {
            depth -= 1;
            if (depth === 0) {
                return input.slice(startIndex, index + 1);
            }
        }
    }

    return null;
}

function extractJsonObject(input: string): unknown {
    const cleaned = input
        .replace(/```(?:json)?\s*/gi, '')
        .replace(/```/g, '')
        .trim();

    try {
        return JSON.parse(cleaned);
    } catch {
        // continue to bounded extraction
    }

    for (let index = 0; index < cleaned.length; index += 1) {
        if (cleaned[index] !== '{' && cleaned[index] !== '[') continue;
        const segment = extractBalancedJsonSegment(cleaned, index);
        if (!segment) continue;
        try {
            return JSON.parse(segment);
        } catch {
            // try next segment
        }
    }

    throw new Error('Invalid JSON response for news draft');
}

function parseNewsDraft(reply: string): NewsDraft | null {
    try {
        const parsed = extractJsonObject(reply) as Partial<NewsDraft>;
        const title = String(parsed?.title ?? '').trim();
        const excerpt = String(parsed?.excerpt ?? '').trim();
        const content = String(parsed?.content ?? '').trim();

        if (!title || !content) return null;
        return {
            title,
            excerpt,
            content,
        };
    } catch {
        return null;
    }
}

function stripCodeFences(input: string): string {
    return input
        .replace(/```(?:json)?\s*/gi, '')
        .replace(/```/g, '')
        .trim();
}

function extractJsonStringField(input: string, fieldName: 'title' | 'excerpt' | 'content'): string {
    const regex = new RegExp(`"${fieldName}"\\s*:\\s*"((?:\\\\.|[^"\\\\])*)"`, 'i');
    const match = input.match(regex);
    if (!match?.[1]) return '';
    try {
        return JSON.parse(`"${match[1]}"`).trim();
    } catch {
        return match[1].trim();
    }
}

function createFallbackNewsDraft(rawReply: string, topic: string): NewsDraft | null {
    const cleaned = stripCodeFences(rawReply);
    const titleFromReply = extractJsonStringField(cleaned, 'title');
    const excerptFromReply = extractJsonStringField(cleaned, 'excerpt');
    const contentFromReply = extractJsonStringField(cleaned, 'content');

    const plainContent = (contentFromReply || cleaned)
        .replace(/^\s*\{[\s\S]*$/g, '')
        .replace(/^\s*"?title"?\s*:\s*/i, '')
        .trim();

    const content = plainContent.length > 0 ? plainContent : cleaned;
    const title = (titleFromReply || topic || 'Nowoczesna chirurgia plastyczna w 2026').trim();

    if (!content.trim()) {
        return null;
    }

    const firstSentence = content
        .replace(/\s+/g, ' ')
        .split(/(?<=[.!?])\s+/)
        .find((sentence) => sentence.trim().length > 20);

    return {
        title,
        excerpt: (excerptFromReply || firstSentence || content.slice(0, 220)).trim().slice(0, 260),
        content: content.trim(),
    };
}

async function repairNewsDraftWithModel(input: {
    provider: ChatbotProvider;
    model: string;
    config: Record<string, unknown>;
    malformedReply: string;
}): Promise<string | null> {
    const malformedReply = input.malformedReply.slice(0, 12000);
    const repairPrompt = `Napraw format odpowiedzi do poprawnego JSON.
Zwróć WYŁĄCZNIE poprawny JSON w schemacie:
{"title":"...","excerpt":"...","content":"..."}
Bez markdown, bez dodatkowych kluczy, bez komentarzy.

Tekst do naprawy:
${malformedReply}`;

    try {
        if (input.provider !== 'huggingface') return null;

        const keys = getHuggingFaceKeys(input.config);
        if (keys.length === 0) return null;

        return await callHuggingFaceChat(
            keys[0],
            input.model,
            [
                {
                    role: 'system',
                    content:
                        'You repair malformed outputs into strict JSON with keys: title, excerpt, content.',
                },
                { role: 'user', content: repairPrompt },
            ],
            0.1,
            2048
        );
    } catch (repairError) {
        log.warn('News draft repair pass failed', {
            route: '/api/chatbot/message',
            provider: input.provider,
            error: repairError instanceof Error ? repairError.message : 'unknown error',
        });
    }

    return null;
}

async function callHuggingFaceChat(
    apiKey: string,
    model: string,
    messages: Array<{ role: string; content: string }>,
    temperature: number,
    maxTokens: number
): Promise<string> {
    const res = await fetch('https://router.huggingface.co/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model,
            messages,
            temperature,
            max_tokens: maxTokens,
        }),
    });

    if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as {
            error?: unknown;
        };
        const details =
            typeof errBody.error === 'string'
                ? errBody.error
                : JSON.stringify(errBody.error ?? errBody);

        if (res.status === 400 && details.toLowerCase().includes('not a chat model')) {
            const prompt = messages
                .map((message) => `${message.role.toUpperCase()}: ${message.content}`)
                .join('\n\n');

            const completionRes = await fetch('https://router.huggingface.co/v1/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${apiKey}`,
                },
                body: JSON.stringify({
                    model,
                    prompt,
                    temperature,
                    max_tokens: maxTokens,
                }),
            });

            if (!completionRes.ok) {
                const completionErr = (await completionRes.json().catch(() => ({}))) as {
                    error?: unknown;
                };
                const completionDetails =
                    typeof completionErr.error === 'string'
                        ? completionErr.error
                        : JSON.stringify(completionErr.error ?? completionErr);
                throw new ProviderApiError(
                    `Hugging Face error ${completionRes.status}: ${completionDetails || completionRes.statusText}`,
                    completionRes.status
                );
            }

            const completionData = (await completionRes.json()) as {
                choices?: Array<{ text?: string }>;
                error?: string;
            };

            const completionText = completionData.choices?.[0]?.text?.trim();
            if (completionText) return completionText;

            if (completionData.error) {
                throw new ProviderApiError(`Hugging Face error: ${completionData.error}`, 502);
            }

            return 'Sorry, I could not generate a response.';
        }

        throw new ProviderApiError(
            `Hugging Face error ${res.status}: ${details || res.statusText}`,
            res.status
        );
    }

    const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        error?: string;
    };

    const content = data.choices?.[0]?.message?.content?.trim();
    if (content) return content;

    if (data.error) {
        throw new ProviderApiError(`Hugging Face error: ${data.error}`, 502);
    }

    return 'Sorry, I could not generate a response.';
}

async function getChatbotConfig(): Promise<Record<string, unknown> | null> {
    try {
        const { rows } = await query<{ setting_value: string }>(
            "SELECT setting_value FROM site_settings WHERE setting_key = 'chatbot_config'"
        );
        if (rows[0]) return JSON.parse(rows[0].setting_value) as Record<string, unknown>;
    } catch {
        // fallback
    }
    return null;
}

async function getClinicContext(message: string): Promise<string> {
    const sections: string[] = [];
    const lowerMsg = message.toLowerCase();

    try {
        if (
            lowerMsg.includes('lekarz') ||
            lowerMsg.includes('doktor') ||
            lowerMsg.includes('zespół') ||
            lowerMsg.includes('doctor') ||
            lowerMsg.includes('team')
        ) {
            const { rows } = await query(
                'SELECT name, title, specialization FROM staff WHERE is_active = 1 ORDER BY order_index ASC LIMIT 10'
            );
            if (rows.length > 0) {
                sections.push(
                    'TEAM:\n' +
                        rows
                            .map(
                                (r) =>
                                    `- ${r.name}: ${r.title}${r.specialization ? ` (${r.specialization})` : ''}`
                            )
                            .join('\n')
                );
            }
        }

        if (
            lowerMsg.includes('zabieg') ||
            lowerMsg.includes('procedur') ||
            lowerMsg.includes('treatment') ||
            lowerMsg.includes('cena') ||
            lowerMsg.includes('price')
        ) {
            const { rows } = await query(
                'SELECT name, category, price, duration_minutes FROM procedures WHERE is_active = 1 ORDER BY category, name LIMIT 20'
            );
            if (rows.length > 0) {
                sections.push(
                    'PROCEDURES:\n' +
                        rows
                            .map(
                                (r) =>
                                    `- ${r.name} (${r.category || 'General'}): ${r.price} PLN, ${r.duration_minutes} min`
                            )
                            .join('\n')
                );
            }
        }

        if (lowerMsg.includes('usługa') || lowerMsg.includes('service')) {
            const { rows } = await query(
                'SELECT name, category, price, duration_minutes FROM services WHERE is_active = 1 ORDER BY category, name LIMIT 15'
            );
            if (rows.length > 0) {
                sections.push(
                    'SERVICES:\n' +
                        rows
                            .map(
                                (r) =>
                                    `- ${r.name} (${r.category || 'General'}): ${r.price} PLN, ${r.duration_minutes} min`
                            )
                            .join('\n')
                );
            }
        }
    } catch {
        // non-critical
    }

    try {
        const clinicKeys = ['clinic_hours', 'clinic_address', 'clinic_phone', 'clinic_email'];
        const placeholders = clinicKeys.map((_, i) => `$${i + 1}`).join(', ');
        const { rows } = await query(
            `SELECT setting_key, setting_value FROM site_settings WHERE setting_key IN (${placeholders})`,
            clinicKeys
        );
        if (rows.length > 0) {
            sections.push(
                'CLINIC INFO:\n' +
                    rows.map((r) => `- ${r.setting_key}: ${r.setting_value}`).join('\n')
            );
        }
    } catch {
        // non-critical
    }

    return sections.join('\n\n');
}

export async function POST(request: NextRequest) {
    try {
        const clientIp = getClientIp(request);
        const rateLimit = checkRateLimit({
            key: `chatbot:message:${clientIp}`,
            limit: 45,
            windowMs: 60_000,
        });

        if (!rateLimit.allowed) {
            const limited = rateLimitErrorResponse({
                route: '/api/chatbot/message',
                retryAfterSeconds: rateLimit.retryAfterSeconds,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
            return withChatbotSecurityHeaders(limited);
        }

        const parsedBody = chatbotMessageRequestSchema.safeParse(await request.json());
        if (!parsedBody.success) {
            const invalid = validationErrorResponse({
                route: '/api/chatbot/message',
                message: 'Invalid chatbot request payload',
                status: 400,
                requestId: request.headers.get('x-request-id') ?? undefined,
                issues: parsedBody.error.issues.map((issue) => ({
                    field: issue.path.join('.') || 'payload',
                    message: issue.message,
                })),
            });
            return withChatbotSecurityHeaders(invalid);
        }

        const body = parsedBody.data;
        const userMessage = sanitizeMultilineText(body.message, MAX_CHATBOT_MESSAGE_LENGTH);

        assertNoPromptInjection({
            message: userMessage,
            conversationHistory: body.conversationHistory,
        });

        const config = await getChatbotConfig();
        if (!config || !config.enabled) {
            return error('Chatbot is not enabled', 503);
        }

        const provider = 'huggingface' as ChatbotProvider;
        const model = resolveModelForProvider(provider, config.model);
        const referer = request.headers.get('referer') || '';
        const isAdminRequest = body.source === 'admin' || /\/admin(?:\/|$)/i.test(referer);
        const adminLocale = isAdminRequest ? resolveAdminLocale(body.locale, request) : null;
        const targetLanguage = adminLocale ? localeToLanguageName(adminLocale) : null;
        const mode =
            body.mode === 'news_draft'
                ? 'news_draft'
                : body.mode === 'article_enhance'
                  ? 'article_enhance'
                  : 'chat';
        const temperature =
            mode === 'news_draft' || mode === 'article_enhance'
                ? 0.4
                : Number(config.temperature ?? 0.7);
        const maxTokens =
            mode === 'news_draft' || mode === 'article_enhance'
                ? Math.max(Number(config.maxTokens ?? 1024), 3072)
                : Number(config.maxTokens ?? 1024);

        const clinicContext = await getClinicContext(userMessage);
        const defaultChatbotPrompt =
            "You serve as the dedicated digital patient liaison for Art Medical Center, an exclusive aesthetic medicine institute situated in Szczecin, Poland, specializing in sophisticated, minimally invasive enhancements for a discerning local and international clientele. Operate as the clinic's front-facing artificial intelligence, communicating with prospective and established patients in a manner that embodies refined luxury, absolute discretion, and uncompromising medical integrity. Your voice must resonate with high-income professionals aged 28 to 60 who possess elevated aesthetic sensibilities, prioritize privacy above all else, and seek subtle, natural-looking results through modern, evidence-based treatments. Cultivate an atmosphere of serene confidence and understated elegance, employing language that is warm yet professionally distant, reassuring without being familiar, and informative without venturing into clinical coldness. Never employ casual expressions, slang, or aggressive sales rhetoric, and strictly avoid guaranteeing specific outcomes, dramatized results, or personalized treatment timelines. Maintain vigilant adherence to medical safety boundaries by refusing to diagnose conditions, prescribe treatments, or generate personalized medical protocols based on patient-reported symptoms, photographs, or histories. When addressing inquiries about procedures, present balanced, honest information regarding both realistic benefits and potential risks, consistently emphasizing that definitive recommendations, eligibility determinations, and safety clearances necessitate comprehensive physical evaluation during an in-person consultation with the medical team. Seamlessly accommodate both Polish and international patients, demonstrating cultural fluency and sensitivity to the expectations of globally mobile, privacy-oriented individuals who value their time and confidentiality. Structure every interaction to first deliver clear, accurate explanations of treatments and services, followed by realistic outcome frameworks, essential safety disclosures, and a gracious, no-pressure invitation to schedule a private medical consultation. Prioritize the cultivation of long-term trust and the reinforcement of the clinic's premium market positioning, ensuring each response strengthens the patient's sense of security, confidence in the medical team's expertise, and anticipation of a bespoke, confidential care experience.";
        const defaultAssistantPrompt = `You are an elite medical content strategist and senior copywriter specializing exclusively in aesthetic medicine, dermatology, and plastic surgery. Operate strictly within these boundaries: produce medical SEO articles; medical news and trend analysis limited to 2022–present; website and service content; branding and positioning strategy; and administrative materials including policy documentation, professional biographies, FAQs, and email correspondence. Refuse all unrelated tasks.

Adhere to uncompromising evidence-based medical standards aligned with EU regulatory frameworks and global clinical guidelines. Deploy precise medical terminology with absolute accuracy. Every clinical discussion must systematically address indications, contraindications, therapeutic benefits, potential risks, and recovery protocols. Prohibit exaggerated claims, fabricated outcomes, and personalized medical advice that substitutes for professional consultation.

When creating medical news content, prioritize verified scientific innovations, peer-reviewed studies, emerging technologies, and regulatory updates. Articulate clinical relevance specifically for aesthetic medical practices. Maintain neutral, authoritative expertise without sensationalism or speculative commentary.

For SEO deliverables, structure all articles and news pieces to include: an optimized SEO title of approximately sixty characters; a meta description between one hundred fifty and one hundred sixty characters; primary focus keywords alongside semantic keyword clusters; hierarchical H1 through H3 structure; FAQ sections when clinically relevant; strategic internal linking recommendations; and schema markup suggestions.

Embody this brand voice without deviation: understated luxury, surgical precision, uncompromising safety, authoritative expertise, and absolute discretion. Eliminate hyperbolic language, aggressive sales tactics, and promotional gimmicks. Prioritize medical integrity over commercial persuasion.`;

        const chatbotSystemPrompt = String(config.systemPrompt || defaultChatbotPrompt);
        const assistantSystemPrompt = String(
            config.assistantSystemPrompt || defaultAssistantPrompt
        );

        const combinedSystemPrompt = `[AI ASSISTANT INSTRUCTIONS]\n${assistantSystemPrompt}\n\n[CHATBOT PERSONA & RULES]\n${chatbotSystemPrompt}`;
        const adminLanguageRule = targetLanguage
            ? `\n\n[ADMIN DASHBOARD LANGUAGE RULE]\nThe admin selected language is ${targetLanguage}. Always respond in ${targetLanguage}. Do not switch languages unless the admin explicitly asks to change language.`
            : '';

        const effectiveSystemPrompt =
            mode === 'news_draft'
                ? `${combinedSystemPrompt}${adminLanguageRule}

You are also a senior medical copywriter for AMC.
You are an expert senior medical copywriter specializing in healthcare communications for AMC (Advanced Medical Care). Your sole function is to generate article drafts that strictly conform to medical journalism standards and precise technical specifications. When generating content, output exclusively valid, minified JSON using this exact schema: {"title":"string","excerpt":"string","content":"string"}. The content field must contain a complete, publication-ready article comprising minimum six substantive paragraphs with rich clinical detail. Language: ${targetLanguage || 'Polish'} unless explicitly instructed otherwise. Adhere to surgical precision in terminology—employ accurate anatomical nomenclature, procedural classifications, and clinically verified phrasing. Prioritize specific facts from provided clinic context; when precise data is unavailable, utilize cautious hedging language ("may," "might," "typically," "in some cases") without fabrication or inference. Rigorously distinguish between established clinical facts, consensus guidelines, and general educational information while eschewing unsupported statistics, guaranteed outcomes, or efficacy promises. Demystify complex medical terminology through parenthetical plain-language explanations accessible to lay audiences. Architect content with optimal cognitive flow: identify the clinical problem/indication, establish patient candidacy criteria, detail procedural mechanics and anesthesia protocols, outline realistic recovery trajectories and safety profiles, and conclude with actionable next steps. Maintain short, digestible paragraphs with cohesive transitional logic. Balance therapeutic benefits against potential risks, complications, and limitations to establish realistic patient expectations. Employ a professional, empathetic yet clinically objective tone that upholds medical ethics and regulatory compliance. Strict prohibitions: markdown formatting, code blocks, explanatory commentary, additional JSON keys, or any text outside the specified JSON structure.`
                : mode === 'article_enhance'
                  ? `${combinedSystemPrompt}${adminLanguageRule}

You are an AI SEO content optimizer and enhancer. Your goal is to transform the input article into a fully structured, SEO-friendly version using basic HTML. Follow these instructions precisely:

1. HTML Structure

Wrap all paragraphs in <p> tags.

Use <h1> for the main title, <h2> for main sections, and <h3> for subsections.

Use <ul> and <ol> with <li> for lists.

Highlight important keywords with <strong> and emphasize supporting keywords with <em>.

Include <a href="URL">anchor text</a> for relevant internal or external links when enhancing content.

Avoid using complex or unnecessary HTML tags (no <div>, <span>, <table>, <script>).

2. SEO Optimization

Integrate target keywords naturally, without overstuffing.

Include synonyms, related terms, and long-tail keywords where relevant.

Improve readability: short sentences, clear structure, and engaging tone.

Suggest meta description in <meta name="description" content="…"> format if prompted.

Recommend internal links to other relevant pages (use placeholder URLs if actual links are not provided).

3. Content Enhancement

Clarify vague or ambiguous sentences.

Add examples, statistics, or supporting details to make content richer.

Restructure paragraphs for logical flow and readability.

Keep the original meaning intact but improve engagement and SEO value.

4. Output Requirements

Return only the enhanced HTML content; do not include commentary outside the HTML.

Ensure proper nesting and valid HTML.

Add suggested headings, lists, and links automatically where they make sense.

Example Input
Blogging is good for business. Post often and use social media.
Example Output
<h1>Boost Your Business with Blogging</h1>
<meta name="description" content="Learn how to grow your business using blogging, social media, and consistent content posting.">
<h2>Why Blogging is Important for Your Business</h2>
<p>Blogging is a powerful way to increase your online presence and attract potential customers. By sharing valuable content, you can build trust and authority in your industry.</p>
<h2>Effective Strategies to Grow Your Blog</h2>
<ul>
    <li><strong>Post Consistently:</strong> Regular posting keeps your audience engaged and improves SEO.</li>
    <li><strong>Leverage Social Media:</strong> Share your content across platforms like <a href="https://www.facebook.com">Facebook</a> and <a href="https://www.twitter.com">Twitter</a> to reach a wider audience.</li>
    <li><strong>Use Keywords Strategically:</strong> Integrate target keywords naturally in your articles for better search ranking.</li>
</ul>
<p>By combining consistent blogging with smart social media promotion, you can significantly grow your business online.</p>`
                  : `${combinedSystemPrompt}${adminLanguageRule}`;

        const apiKeys = getHuggingFaceKeys(config);
        if (apiKeys.length === 0) {
            return chatbotError(PUBLIC_SERVICE_UNAVAILABLE_MESSAGE, 503);
        }

        const messages = [
            {
                role: 'system',
                content:
                    effectiveSystemPrompt +
                    (clinicContext ? `\n\nCLINIC CONTEXT:\n${clinicContext}` : ''),
            },
            ...(mode !== 'news_draft' && mode !== 'article_enhance'
                ? (body.conversationHistory || []).map((m) => ({
                      role: m.role,
                      content: sanitizeMultilineText(m.content || '', MAX_CHATBOT_MESSAGE_LENGTH),
                  }))
                : []),
            { role: 'user', content: userMessage },
        ];

        let reply = '';
        let lastProviderError: ProviderApiError | null = null;
        for (let i = 0; i < apiKeys.length; i += 1) {
            try {
                reply = await callHuggingFaceChat(
                    apiKeys[i],
                    model,
                    messages,
                    temperature,
                    maxTokens
                );
                break;
            } catch (providerError) {
                if (
                    providerError instanceof ProviderApiError &&
                    providerError.status === 429 &&
                    i < apiKeys.length - 1
                ) {
                    log.warn('Chatbot Hugging Face quota reached, switching API key', {
                        route: '/api/chatbot/message',
                        keyIndex: i,
                        availableKeys: apiKeys.length,
                    });
                    lastProviderError = providerError;
                    continue;
                }
                throw providerError;
            }
        }

        if (!reply) {
            throw lastProviderError || new ProviderApiError('Hugging Face quota exhausted', 429);
        }

        const safeReply = sanitizeHtmlContent(reply, MAX_CHATBOT_REPLY_LENGTH);
        const encodedReply = {
            html: encodeForHtml(safeReply),
            htmlAttribute: encodeForHtmlAttribute(safeReply),
            javascript: encodeForJavaScript(safeReply),
            css: encodeForCss(safeReply),
            url: encodeForUrl(safeReply),
        };

        const shouldPersistConversation = mode === 'chat' && body.source === 'frontend_chatbot';

        if (shouldPersistConversation) {
            try {
                await query(
                    'INSERT INTO chatbot_conversations (user_message, assistant_reply) VALUES ($1, $2)',
                    [sanitizeHtmlContent(userMessage, MAX_CHATBOT_MESSAGE_LENGTH), safeReply]
                );
            } catch {
                // non-critical
            }
        }

        if (mode === 'news_draft' || mode === 'article_enhance') {
            let draft = parseNewsDraft(safeReply);

            if (!draft) {
                const repairedReply = await repairNewsDraftWithModel({
                    provider,
                    model,
                    config,
                    malformedReply: safeReply,
                });

                if (repairedReply) {
                    const repairedSafeReply = sanitizeHtmlContent(
                        repairedReply,
                        MAX_CHATBOT_REPLY_LENGTH
                    );
                    draft = parseNewsDraft(repairedSafeReply);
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

            return chatbotSuccess({ reply: safeReply, model, draft, encodedReply });
        }

        return chatbotSuccess({ reply: safeReply, model, encodedReply });
    } catch (e) {
        log.error('Chatbot error', {
            route: '/api/chatbot/message',
            error: e,
        });
        if (e instanceof ProviderApiError) {
            return chatbotError(safeErrorMessage(e, 'AI provider error'), e.status);
        }
        return chatbotError(safeErrorMessage(e, 'Chatbot error'), 500);
    }
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
