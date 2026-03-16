/**
 * Chatbot service – public barrel export.
 */

export { processMessage, getChatbotConfig } from './chatbotService';
export { getClinicContext } from './contextProvider';
export { buildSystemPrompt } from './promptBuilder';
export {
    callProviderWithKeyRotation,
    callHuggingFaceChat,
    getHuggingFaceKeys,
    resolveModelForProvider,
} from './providerClient';
export {
    parseNewsDraft,
    createFallbackNewsDraft,
    repairNewsDraftWithModel,
} from './newsDraftParser';
export type {
    ChatbotConfig,
    ChatbotMessageInput,
    ChatbotMode,
    ChatbotProvider,
    ChatbotResult,
    EncodedReply,
    NewsDraft,
    SupportedLocale,
} from './types';
export {
    ProviderApiError,
    MAX_CHATBOT_MESSAGE_LENGTH,
    MAX_CHATBOT_HISTORY_ITEMS,
    MAX_CHATBOT_REPLY_LENGTH,
} from './types';
