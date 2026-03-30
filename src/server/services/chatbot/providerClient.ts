/**
 * Chatbot service – HuggingFace provider client.
 *
 * Encapsulates all external API communication with HuggingFace,
 * including key-pool rotation and chat/completion fallback.
 */

import { log } from '@/lib/logger';
import {
    callHuggingFaceChat as callSharedHuggingFaceChat,
    callProviderWithKeyRotation as callSharedProviderWithKeyRotation,
    collectHuggingFaceApiKeys,
    resolveHuggingFaceModel,
} from '@/ai/huggingface';
import {
    type ChatbotConfig,
    type ChatbotProvider,
    DEFAULT_HUGGINGFACE_MODEL,
    ProviderApiError,
} from './types';

export function getHuggingFaceKeys(config: ChatbotConfig): string[] {
    return collectHuggingFaceApiKeys(config);
}

/* ------------------------------------------------------------------ */
/*  Model resolution                                                  */
/* ------------------------------------------------------------------ */

export function resolveModelForProvider(provider: ChatbotProvider, rawModel: unknown): string {
    if (provider !== 'huggingface') {
        return DEFAULT_HUGGINGFACE_MODEL;
    }

    return resolveHuggingFaceModel(rawModel, DEFAULT_HUGGINGFACE_MODEL);
}

/* ------------------------------------------------------------------ */
/*  HuggingFace chat API                                              */
/* ------------------------------------------------------------------ */

export async function callHuggingFaceChat(
    apiKey: string,
    model: string,
    messages: Array<{ role: string; content: string }>,
    temperature: number,
    maxTokens: number
): Promise<string> {
    return callSharedHuggingFaceChat(apiKey, model, messages, temperature, maxTokens);
}

/* ------------------------------------------------------------------ */
/*  Key-pool rotation                                                 */
/* ------------------------------------------------------------------ */

export async function callProviderWithKeyRotation(
    apiKeys: string[],
    model: string,
    messages: Array<{ role: string; content: string }>,
    temperature: number,
    maxTokens: number
): Promise<string> {
    return callSharedProviderWithKeyRotation({
        apiKeys,
        model,
        messages,
        temperature,
        maxTokens,
        route: '/api/chatbot/message',
    });
}
