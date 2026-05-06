import { NextRequest } from 'next/server';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { PUBLIC_SERVICE_UNAVAILABLE_MESSAGE, safeErrorMessage } from '@/server/utils/safeError';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import { assertNoPromptInjection, sanitizeMultilineText } from '@/server/validators/security';
import {
    rateLimitErrorResponse,
    validationErrorResponse,
} from '@/server/utils/validationResponses';
import {
    getChatbotConfig,
    getHuggingFaceKeys,
    processMessage,
    ProviderApiError,
    MAX_CHATBOT_MESSAGE_LENGTH,
    MAX_CHATBOT_HISTORY_ITEMS,
} from '@/server/services/chatbot';
import { getJwtSecret } from '@/server/security/jwtSecret';
import { withErrorHandling } from '@/lib/withErrorHandling';

function isAdminRequest(authHeader: string | null): boolean {
    if (!authHeader?.startsWith('Bearer ')) return false;
    const jwtSecret = getJwtSecret({
        context: 'api-chatbot-message-admin-bypass',
        allowDevelopmentFallback: true,
        throwOnMissingInProduction: false,
    });
    if (!jwtSecret) return false;
    try {
        const payload = jwt.verify(authHeader.split(' ')[1], jwtSecret) as {
            role?: string;
        };
        return payload.role === 'superadmin' || payload.role === 'admin';
    } catch {
        return false;
    }
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/* ------------------------------------------------------------------ */
/*  Constants                                                         */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/*  Request validation schema                                         */
/* ------------------------------------------------------------------ */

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

/* ------------------------------------------------------------------ */
/*  Security headers                                                  */
/* ------------------------------------------------------------------ */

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

/* ------------------------------------------------------------------ */
/*  POST handler                                                      */
/* ------------------------------------------------------------------ */

async function POSTHandler(request: NextRequest) {
    try {
        /* Rate limiting */
        const clientIp = getClientIp(request);
        const rateLimit = checkRateLimit({
            key: `chatbot:message:${clientIp}`,
            limit: 45,
            windowMs: 60_000,
        });

        if (!rateLimit.allowed) {
            return withChatbotSecurityHeaders(
                rateLimitErrorResponse({
                    route: '/api/chatbot/message',
                    retryAfterSeconds: rateLimit.retryAfterSeconds,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                })
            );
        }

        /* Validate payload */
        const parsedBody = chatbotMessageRequestSchema.safeParse(await request.json());
        if (!parsedBody.success) {
            return withChatbotSecurityHeaders(
                validationErrorResponse({
                    route: '/api/chatbot/message',
                    message: 'Invalid chatbot request payload',
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                    issues: parsedBody.error.issues.map((issue) => ({
                        field: issue.path.join('.') || 'payload',
                        message: issue.message,
                    })),
                })
            );
        }

        const body = parsedBody.data;

        /* Prompt-injection guard */
        assertNoPromptInjection({
            message: sanitizeMultilineText(body.message, MAX_CHATBOT_MESSAGE_LENGTH),
            conversationHistory: body.conversationHistory,
        });

        /* Load config */
        const config = await getChatbotConfig();
        const adminBypass =
            body.source === 'admin' && isAdminRequest(request.headers.get('authorization'));
        if (!config || (!config.enabled && !adminBypass)) {
            return chatbotError('Chatbot is not enabled', 503);
        }

        /* Verify at least one API key is available */
        if (getHuggingFaceKeys(config).length === 0) {
            return chatbotError(PUBLIC_SERVICE_UNAVAILABLE_MESSAGE, 503);
        }

        /* Delegate to service */
        const result = await processMessage(body, config, request.headers.get('referer'));

        return chatbotSuccess(result);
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

export const POST = withErrorHandling(POSTHandler, { route: '/api/chatbot/message' });

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
