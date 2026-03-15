/**
 * Chatbot service – shared types and constants.
 *
 * All chatbot-domain types live here so that every sub-module can import them
 * without circular dependencies.
 */

/* ------------------------------------------------------------------ */
/*  Provider                                                          */
/* ------------------------------------------------------------------ */

export type ChatbotProvider = 'huggingface';

/* ------------------------------------------------------------------ */
/*  Locale                                                            */
/* ------------------------------------------------------------------ */

export type SupportedLocale = 'pl' | 'en' | 'de';
export const SUPPORTED_LOCALES: readonly SupportedLocale[] = ['pl', 'en', 'de'] as const;

/* ------------------------------------------------------------------ */
/*  Mode                                                              */
/* ------------------------------------------------------------------ */

export type ChatbotMode = 'chat' | 'news_draft' | 'article_enhance';

/* ------------------------------------------------------------------ */
/*  Request / Response                                                */
/* ------------------------------------------------------------------ */

export interface ChatbotMessageInput {
    message: string;
    conversationHistory?: Array<{
        role: 'user' | 'assistant' | 'system';
        content?: string;
    }>;
    mode?: ChatbotMode;
    provider?: ChatbotProvider;
    source?: 'frontend_chatbot' | 'admin' | 'internal';
    locale?: string;
}

export interface NewsDraft {
    title: string;
    excerpt: string;
    content: string;
}

export interface ChatbotResult {
    reply: string;
    model: string;
    draft?: NewsDraft | null;
    encodedReply: EncodedReply;
}

export interface EncodedReply {
    html: string;
    htmlAttribute: string;
    javascript: string;
    css: string;
    url: string;
}

/* ------------------------------------------------------------------ */
/*  Config                                                            */
/* ------------------------------------------------------------------ */

export interface ChatbotConfig {
    enabled?: boolean;
    model?: string;
    temperature?: number;
    maxTokens?: number;
    systemPrompt?: string;
    assistantSystemPrompt?: string;
    huggingfaceApiKeys?: string[];
    huggingfaceApiKey?: string;
    [key: string]: unknown;
}

/* ------------------------------------------------------------------ */
/*  Constants                                                         */
/* ------------------------------------------------------------------ */

export const DEFAULT_HUGGINGFACE_MODEL = 'Qwen/Qwen2.5-72B-Instruct';
export const MAX_CHATBOT_MESSAGE_LENGTH = 4000;
export const MAX_CHATBOT_HISTORY_ITEMS = 20;
export const MAX_CHATBOT_REPLY_LENGTH = 15000;

/* ------------------------------------------------------------------ */
/*  Errors                                                            */
/* ------------------------------------------------------------------ */

export class ProviderApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
        super(message);
        this.name = 'ProviderApiError';
        this.status = status;
    }
}
