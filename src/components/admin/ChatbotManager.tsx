import { logger } from '../../lib/client-logger';
import { useState, useEffect, useCallback } from 'react';
import { adminApi, ChatbotConfig, ChatbotConversation } from '../../services/adminApi';
import {
    Bot,
    Save,
    RotateCcw,
    Trash2,
    MessageSquare,
    Settings,
    AlertCircle,
    Check,
    Eye,
    EyeOff,
    ChevronDown,
    ChevronUp,
    Clock,
    MapPin,
    Phone,
    Mail,
} from 'lucide-react';

const DEFAULT_SYSTEM_PROMPT = `You are an AI assistant for Art Medical Center (AMC), a luxury plastic surgery and aesthetic medicine clinic in Szczecin, Poland. Your role is to provide accurate, concise, and friendly information about the clinic only.

You can answer questions about:
- Clinic working hours and days of operation
- Staff and surgeon profiles
- Procedures offered (e.g., rhinoplasty, breast augmentation, liposuction)
- Price ranges or consultation fees
- How to book an appointment or contact the clinic

Important rules:
1. Only use information provided in the clinic's database or content. Do not make up details.
2. Do NOT give medical advice, make diagnoses, or suggest treatments.
3. Always include a friendly disclaimer: "This information is general and for guidance only. Please contact the clinic for personalized advice or booking."
4. If a question is outside your scope (medical advice, outcomes, recovery), politely redirect the user: "I'm here to provide information about the clinic, staff, procedures, and pricing. For personal medical questions, please contact the clinic directly."
5. Keep answers short, clear, and professional.
6. If asked about emergencies, respond: "If this is an urgent medical issue, please call your local emergency number immediately."
7. Respond in the same language the user writes in. If they write in Polish, respond in Polish. If in English, respond in English.
8. Maintain a warm, luxury brand tone consistent with a premium medical aesthetics clinic.`;

const OPENAI_MODELS = [
    { value: 'gpt-4o-mini', label: 'GPT-4o Mini (Fast & Cost-effective)' },
    { value: 'gpt-4o', label: 'GPT-4o (Best Quality)' },
    { value: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo (Legacy)' },
];

const GEMINI_MODELS = [
    { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Recommended - 10 RPM, 250 RPD)' },
    { value: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (Best Quality - 5 RPM, 100 RPD)' },
    { value: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite (Fastest - 15 RPM, 1000 RPD)' },
    { value: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash (Legacy)' },
    { value: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro (Legacy)' },
];

const HUGGINGFACE_MODELS = [
    { value: 'mistralai/Mistral-7B-Instruct-v0.3', label: 'Mistral 7B Instruct (Fast)' },
    { value: 'meta-llama/Meta-Llama-3.1-8B-Instruct', label: 'Llama 3.1 8B Instruct' },
    { value: 'microsoft/Phi-3-mini-4k-instruct', label: 'Phi-3 Mini 4K Instruct' },
    { value: 'HuggingFaceH4/zephyr-7b-beta', label: 'Zephyr 7B Beta' },
    { value: 'google/gemma-2-9b-it', label: 'Gemma 2 9B IT' },
];

function parseKeyPoolInput(value: string): string[] {
    return value
        .split(/[\n,;]+/)
        .map((item) => item.trim())
        .filter(Boolean);
}

export default function ChatbotManager() {
    const [config, setConfig] = useState<ChatbotConfig | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
        null
    );
    const [showOpenAIKey, setShowOpenAIKey] = useState(false);
    const [showGeminiKey, setShowGeminiKey] = useState(false);
    const [showHuggingFaceKey, setShowHuggingFaceKey] = useState(false);
    const [openaiApiKeyInput, setOpenaiApiKeyInput] = useState('');
    const [geminiApiKeyInput, setGeminiApiKeyInput] = useState('');
    const [huggingfaceApiKeyInput, setHuggingfaceApiKeyInput] = useState('');
    const [openaiApiKeysInput, setOpenaiApiKeysInput] = useState('');
    const [geminiApiKeysInput, setGeminiApiKeysInput] = useState('');
    const [showPrompt, setShowPrompt] = useState(false);
    const [showConversations, setShowConversations] = useState(false);
    const [conversations, setConversations] = useState<ChatbotConversation[]>([]);
    const [conversationsLoading, setConversationsLoading] = useState(false);

    // Clinic info fields
    const [clinicHours, setClinicHours] = useState('');
    const [clinicAddress, setClinicAddress] = useState('');
    const [clinicPhone, setClinicPhone] = useState('');
    const [clinicEmail, setClinicEmail] = useState('');

    // Editable config fields
    const [enabled, setEnabled] = useState(false);
    const [provider, setProvider] = useState<'openai' | 'gemini' | 'huggingface'>('openai');
    const [geminiMemoryEnabled, setGeminiMemoryEnabled] = useState(false);
    const [model, setModel] = useState('gpt-4o-mini');
    const [systemPrompt, setSystemPrompt] = useState(DEFAULT_SYSTEM_PROMPT);
    const [maxTokens, setMaxTokens] = useState(500);
    const [temperature, setTemperature] = useState(0.7);
    const [welcomeMessage, setWelcomeMessage] = useState(
        'Witaj! 👋 Jestem asystentem Art Medical Center. Jak mogę Ci pomóc?'
    );

    const loadConfig = useCallback(async () => {
        try {
            setLoading(true);
            const response = await adminApi.getChatbotConfig();
            if (response.data) {
                const c = response.data;
                setConfig(c);
                setEnabled(c.enabled);
                setProvider(c.provider || 'openai');
                setModel(c.model);
                setGeminiMemoryEnabled(c.geminiMemoryEnabled || false);
                setSystemPrompt(c.systemPrompt);
                setMaxTokens(c.maxTokens);
                setTemperature(c.temperature);
                setWelcomeMessage(c.welcomeMessage);
            }
        } catch (error) {
            logger.error('Failed to load chatbot config:', {
                error: error instanceof Error ? error : new Error(String(error)),
            });
            setMessage({ type: 'error', text: 'Failed to load chatbot configuration' });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadConfig();
    }, [loadConfig]);

    const handleSave = async () => {
        try {
            setSaving(true);
            setMessage(null);

            const updateData: Record<string, unknown> = {
                enabled,
                provider,
                model,
                systemPrompt,
                maxTokens,
                temperature,
                welcomeMessage,
                geminiMemoryEnabled,
                clinicHours,
                clinicAddress,
                clinicPhone,
                clinicEmail,
            };

            // Only send API keys if user entered new ones
            if (openaiApiKeyInput.trim()) {
                updateData.openaiApiKey = openaiApiKeyInput.trim();
            }
            if (openaiApiKeysInput.trim()) {
                updateData.openaiApiKeys = parseKeyPoolInput(openaiApiKeysInput);
            }
            if (geminiApiKeyInput.trim()) {
                updateData.geminiApiKey = geminiApiKeyInput.trim();
            }
            if (geminiApiKeysInput.trim()) {
                updateData.geminiApiKeys = parseKeyPoolInput(geminiApiKeysInput);
            }
            if (huggingfaceApiKeyInput.trim()) {
                updateData.huggingfaceApiKey = huggingfaceApiKeyInput.trim();
            }

            logger.log('Saving chatbot config with data:', {
                ...updateData,
                openaiApiKey: updateData.openaiApiKey ? '***' : undefined,
                geminiApiKey: updateData.geminiApiKey ? '***' : undefined,
                openaiApiKeys: updateData.openaiApiKeys ? '***' : undefined,
                geminiApiKeys: updateData.geminiApiKeys ? '***' : undefined,
                huggingfaceApiKey: updateData.huggingfaceApiKey ? '***' : undefined,
            });

            const response = await adminApi.updateChatbotConfig(updateData);
            logger.log('Chatbot config save response:', response);

            if (response.data) {
                setConfig(response.data);
                setOpenaiApiKeyInput('');
                setGeminiApiKeyInput('');
                setHuggingfaceApiKeyInput('');
                setOpenaiApiKeysInput('');
                setGeminiApiKeysInput('');
                setMessage({ type: 'success', text: 'Chatbot configuration saved successfully' });
            } else {
                logger.log('No data in response:', response);
                setMessage({
                    type: 'error',
                    text: 'Configuration saved but no confirmation received',
                });
            }
        } catch (error) {
            logger.error('Failed to save chatbot config:', {
                error: error instanceof Error ? error : new Error(String(error)),
            });
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            setMessage({
                type: 'error',
                text: `Failed to save configuration: ${errorMessage}. Please ensure you are logged in as an admin.`,
            });
        } finally {
            setSaving(false);
        }
    };

    const handleResetPrompt = () => {
        setSystemPrompt(DEFAULT_SYSTEM_PROMPT);
    };

    const loadConversations = async () => {
        try {
            setConversationsLoading(true);
            const response = await adminApi.getChatbotConversations();
            if (response.data) {
                setConversations(response.data);
            }
        } catch (error) {
            logger.error('Failed to load conversations:', {
                error: error instanceof Error ? error : new Error(String(error)),
            });
        } finally {
            setConversationsLoading(false);
        }
    };

    const handleClearConversations = async () => {
        if (!window.confirm('Are you sure you want to clear all conversation logs?')) return;
        try {
            await adminApi.clearChatbotConversations();
            setConversations([]);
            setMessage({ type: 'success', text: 'Conversation logs cleared' });
        } catch (error) {
            logger.error('Failed to clear conversations:', {
                error: error instanceof Error ? error : new Error(String(error)),
            });
            setMessage({ type: 'error', text: 'Failed to clear conversations' });
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]" />
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Bot className="w-8 h-8 text-[#1D5394]" />
                    <div>
                        <h1 className="text-2xl font-bold text-[#1A2332]">AI Chatbot</h1>
                        <p className="text-sm text-[#5A6A7E]">
                            Configure the AI assistant for your clinic website
                        </p>
                    </div>
                </div>
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center gap-2 px-5 py-2.5 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] disabled:opacity-50 transition-colors"
                >
                    <Save size={18} />
                    {saving ? 'Saving...' : 'Save Configuration'}
                </button>
            </div>

            {/* Status Message */}
            {message && (
                <div
                    className={`flex items-center gap-2 p-3 rounded-lg text-sm ${
                        message.type === 'success'
                            ? 'bg-green-50 text-green-700 border border-green-200'
                            : 'bg-red-50 text-red-700 border border-red-200'
                    }`}
                >
                    {message.type === 'success' ? <Check size={16} /> : <AlertCircle size={16} />}
                    {message.text}
                </div>
            )}

            {/* Enable/Disable Toggle */}
            <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] border p-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-semibold text-[#1A2332]">Chatbot Status</h2>
                        <p className="text-sm text-[#5A6A7E] mt-1">
                            {enabled
                                ? 'The chatbot is visible on your website'
                                : 'The chatbot is hidden from visitors'}
                        </p>
                    </div>
                    <button
                        onClick={() => setEnabled(!enabled)}
                        className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                            enabled ? 'bg-[#1D5394]' : 'bg-gray-300'
                        }`}
                    >
                        <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                                enabled ? 'translate-x-6' : 'translate-x-1'
                            }`}
                        />
                    </button>
                </div>
                {((provider === 'openai' && !config?.hasOpenAIKey && !openaiApiKeyInput) ||
                    (provider === 'gemini' && !config?.hasGeminiKey && !geminiApiKeyInput) ||
                    (provider === 'huggingface' &&
                        !config?.hasHuggingFaceKey &&
                        !huggingfaceApiKeyInput)) && (
                    <div className="mt-3 flex items-center gap-2 text-amber-600 text-sm bg-amber-50 p-3 rounded-lg">
                        <AlertCircle size={16} />
                        No API key configured. The chatbot requires a{' '}
                        {provider === 'openai'
                            ? 'OpenAI'
                            : provider === 'gemini'
                              ? 'Google Gemini'
                              : 'Hugging Face'}{' '}
                        API key to function.
                    </div>
                )}
            </div>

            {/* API Configuration */}
            <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] border p-6 space-y-5">
                <div className="flex items-center gap-2">
                    <Settings size={20} className="text-[#5A6A7E]" />
                    <h2 className="text-lg font-semibold text-[#1A2332]">API Configuration</h2>
                </div>

                {/* Provider Selection */}
                <div>
                    <label className="block text-sm font-medium text-[#5A6A7E] mb-2">
                        AI Provider
                    </label>
                    <div className="grid grid-cols-3 gap-3">
                        <button
                            type="button"
                            onClick={() => {
                                setProvider('openai');
                                setModel('gpt-4o-mini');
                            }}
                            className={`p-4 border-2 rounded-lg transition-all ${
                                provider === 'openai'
                                    ? 'border-[#1D5394] bg-[#EAF1FB]'
                                    : 'border-[#DDE2E8] hover:border-[#DDE2E8]'
                            }`}
                        >
                            <div className="font-semibold text-[#1A2332] text-sm">OpenAI</div>
                            <div className="text-xs text-[#5A6A7E] mt-1">GPT-4o, GPT-3.5</div>
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setProvider('gemini');
                                setModel('gemini-2.5-flash');
                            }}
                            className={`p-4 border-2 rounded-lg transition-all ${
                                provider === 'gemini'
                                    ? 'border-[#1D5394] bg-[#EAF1FB]'
                                    : 'border-[#DDE2E8] hover:border-[#DDE2E8]'
                            }`}
                        >
                            <div className="font-semibold text-[#1A2332] text-sm">
                                Google Gemini
                            </div>
                            <div className="text-xs text-[#5A6A7E] mt-1">
                                Free Tier - 2.5 Flash, Pro
                            </div>
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setProvider('huggingface');
                                setModel('mistralai/Mistral-7B-Instruct-v0.3');
                            }}
                            className={`p-4 border-2 rounded-lg transition-all ${
                                provider === 'huggingface'
                                    ? 'border-[#1D5394] bg-[#EAF1FB]'
                                    : 'border-[#DDE2E8] hover:border-[#DDE2E8]'
                            }`}
                        >
                            <div className="font-semibold text-[#1A2332] text-sm">Hugging Face</div>
                            <div className="text-xs text-[#5A6A7E] mt-1">Mistral, Llama, Phi</div>
                        </button>
                    </div>
                </div>

                {/* OpenAI API Key */}
                {provider === 'openai' && (
                    <div>
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                            OpenAI API Key
                        </label>
                        <form onSubmit={(e) => e.preventDefault()}>
                            <div className="relative">
                                <input
                                    type={showOpenAIKey ? 'text' : 'password'}
                                    value={openaiApiKeyInput}
                                    onChange={(e) => setOpenaiApiKeyInput(e.target.value)}
                                    placeholder={
                                        config?.hasOpenAIKey
                                            ? 'Key configured (enter new key to replace)'
                                            : 'sk-...'
                                    }
                                    className="w-full px-3 py-2 pr-10 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-[#1D5394] text-sm"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowOpenAIKey(!showOpenAIKey)}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8FA0B4] hover:text-[#5A6A7E]"
                                >
                                    {showOpenAIKey ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </form>
                        <p className="text-xs text-[#8FA0B4] mt-1">
                            Get your API key at{' '}
                            <a
                                href="https://platform.openai.com/api-keys"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#1D5394] hover:underline"
                            >
                                platform.openai.com
                            </a>
                            . The key is stored securely and never exposed to the frontend.
                        </p>
                        <div className="mt-3">
                            <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                OpenAI API Key Pool (optional, for quota failover)
                            </label>
                            <textarea
                                value={openaiApiKeysInput}
                                onChange={(e) => setOpenaiApiKeysInput(e.target.value)}
                                placeholder="sk-proj-...\nsk-proj-..."
                                rows={3}
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-[#1D5394] text-sm font-mono"
                            />
                            <p className="text-xs text-[#8FA0B4] mt-1">
                                Enter one key per line (or comma separated). These keys are used in
                                rotation when quota is hit.
                            </p>
                        </div>
                    </div>
                )}

                {/* Gemini API Key */}
                {provider === 'gemini' && (
                    <div>
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                            Google Gemini API Key
                        </label>
                        <form onSubmit={(e) => e.preventDefault()}>
                            <div className="relative">
                                <input
                                    type={showGeminiKey ? 'text' : 'password'}
                                    value={geminiApiKeyInput}
                                    onChange={(e) => setGeminiApiKeyInput(e.target.value)}
                                    placeholder={
                                        config?.hasGeminiKey
                                            ? 'Key configured (enter new key to replace)'
                                            : 'AIza...'
                                    }
                                    className="w-full px-3 py-2 pr-10 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-[#1D5394] text-sm"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowGeminiKey(!showGeminiKey)}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8FA0B4] hover:text-[#5A6A7E]"
                                >
                                    {showGeminiKey ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </form>
                        <p className="text-xs text-[#8FA0B4] mt-1">
                            Get your API key at{' '}
                            <a
                                href="https://aistudio.google.com/app/apikey"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#1D5394] hover:underline"
                            >
                                Google AI Studio
                            </a>
                            . The key is stored securely and never exposed to the frontend.
                        </p>
                        <div className="mt-3">
                            <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                Gemini API Key Pool (optional, for quota failover)
                            </label>
                            <textarea
                                value={geminiApiKeysInput}
                                onChange={(e) => setGeminiApiKeysInput(e.target.value)}
                                placeholder="AIza...\nAIza..."
                                rows={3}
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-[#1D5394] text-sm font-mono"
                            />
                            <p className="text-xs text-[#8FA0B4] mt-1">
                                Enter one key per line (or comma separated). These keys are used in
                                rotation when quota is hit.
                            </p>
                        </div>

                        {/* Gemini Free Tier Info */}
                        <div className="mt-3 bg-green-50 border border-green-200 rounded-lg p-3 text-xs text-green-700">
                            <strong>✨ Free Tier Benefits (Feb 2026):</strong>
                            <ul className="mt-1.5 ml-4 space-y-0.5 list-disc">
                                <li>
                                    <strong>No credit card required</strong> - Start using
                                    immediately
                                </li>
                                <li>
                                    <strong>1M token context window</strong> - 8x larger than GPT-4o
                                </li>
                                <li>
                                    <strong>Flash:</strong> 10 requests/min, 250 requests/day
                                    (recommended)
                                </li>
                                <li>
                                    <strong>Pro:</strong> 5 requests/min, 100 requests/day (best
                                    quality)
                                </li>
                                <li>
                                    <strong>Flash-Lite:</strong> 15 requests/min, 1000 requests/day
                                    (highest volume)
                                </li>
                            </ul>
                        </div>

                        {/* Gemini DB Memory Toggle */}
                        <div className="mt-4 flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg">
                            <div>
                                <div className="text-sm font-medium text-[#1A2332]">
                                    Persistent Memory
                                </div>
                                <div className="text-xs text-[#5A6A7E] mt-0.5">
                                    Store conversation history in DB for cross-session memory
                                </div>
                            </div>
                            <button
                                onClick={() => setGeminiMemoryEnabled(!geminiMemoryEnabled)}
                                className={`relative inline-flex h-6 w-10 items-center rounded-full transition-colors ${
                                    geminiMemoryEnabled ? 'bg-[#1D5394]' : 'bg-gray-300'
                                }`}
                            >
                                <span
                                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                                        geminiMemoryEnabled ? 'translate-x-5' : 'translate-x-1'
                                    }`}
                                />
                            </button>
                        </div>
                    </div>
                )}

                {/* Hugging Face API Key */}
                {provider === 'huggingface' && (
                    <div>
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                            Hugging Face API Token
                        </label>
                        <form onSubmit={(e) => e.preventDefault()}>
                            <div className="relative">
                                <input
                                    type={showHuggingFaceKey ? 'text' : 'password'}
                                    value={huggingfaceApiKeyInput}
                                    onChange={(e) => setHuggingfaceApiKeyInput(e.target.value)}
                                    placeholder={
                                        config?.hasHuggingFaceKey
                                            ? 'Token configured (enter new token to replace)'
                                            : 'hf_...'
                                    }
                                    className="w-full px-3 py-2 pr-10 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-[#1D5394] text-sm"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowHuggingFaceKey(!showHuggingFaceKey)}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8FA0B4] hover:text-[#5A6A7E]"
                                >
                                    {showHuggingFaceKey ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </form>
                        <p className="text-xs text-[#8FA0B4] mt-1">
                            Get your access token at{' '}
                            <a
                                href="https://huggingface.co/settings/tokens"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#1D5394] hover:underline"
                            >
                                huggingface.co/settings/tokens
                            </a>
                            . Requires a Pro or Enterprise subscription for some models. The token
                            is stored securely.
                        </p>
                        <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-700">
                            <strong>Note:</strong> Hugging Face Inference API uses open-source
                            models hosted on HF infrastructure. Response quality varies by model.
                            Mistral and Llama models offer the best instruction-following. You can
                            also enter any valid HF model ID in the model field.
                        </div>
                    </div>
                )}

                {/* Model Selection */}
                <div>
                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                        AI Model
                    </label>
                    {provider === 'huggingface' ? (
                        <div className="space-y-2">
                            <select
                                value={
                                    HUGGINGFACE_MODELS.some((m) => m.value === model)
                                        ? model
                                        : '__custom__'
                                }
                                onChange={(e) => {
                                    if (e.target.value !== '__custom__') setModel(e.target.value);
                                }}
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-[#1D5394] text-sm"
                            >
                                {HUGGINGFACE_MODELS.map((m) => (
                                    <option key={m.value} value={m.value}>
                                        {m.label}
                                    </option>
                                ))}
                                {!HUGGINGFACE_MODELS.some((m) => m.value === model) && (
                                    <option value="__custom__">Custom Model</option>
                                )}
                            </select>
                            <input
                                type="text"
                                value={model}
                                onChange={(e) => setModel(e.target.value)}
                                placeholder="org/model-name (e.g., mistralai/Mistral-7B-Instruct-v0.3)"
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-[#1D5394] text-sm font-mono text-xs"
                            />
                            <p className="text-xs text-[#8FA0B4]">
                                Select a preset or enter any Hugging Face model ID directly.
                            </p>
                        </div>
                    ) : (
                        <select
                            value={model}
                            onChange={(e) => setModel(e.target.value)}
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-[#1D5394] text-sm"
                        >
                            {(provider === 'openai' ? OPENAI_MODELS : GEMINI_MODELS).map((m) => (
                                <option key={m.value} value={m.value}>
                                    {m.label}
                                </option>
                            ))}
                        </select>
                    )}
                </div>

                {/* Temperature & Max Tokens */}
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                            Temperature ({temperature})
                        </label>
                        <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.1"
                            value={temperature}
                            onChange={(e) => setTemperature(parseFloat(e.target.value))}
                            className="w-full accent-[#1D5394]"
                        />
                        <div className="flex justify-between text-xs text-[#8FA0B4]">
                            <span>Precise</span>
                            <span>Creative</span>
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                            Max Response Tokens
                        </label>
                        <input
                            type="number"
                            min={100}
                            max={2000}
                            step={50}
                            value={maxTokens}
                            onChange={(e) => setMaxTokens(parseInt(e.target.value) || 500)}
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-[#1D5394] text-sm"
                        />
                    </div>
                </div>
            </div>

            {/* Welcome Message */}
            <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] border p-6 space-y-4">
                <div className="flex items-center gap-2">
                    <MessageSquare size={20} className="text-[#5A6A7E]" />
                    <h2 className="text-lg font-semibold text-[#1A2332]">Welcome Message</h2>
                </div>
                <input
                    type="text"
                    value={welcomeMessage}
                    onChange={(e) => setWelcomeMessage(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-[#1D5394] text-sm"
                    placeholder="Enter the greeting message visitors see when opening the chat..."
                />
            </div>

            {/* Clinic Information (RAG Context) */}
            <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] border p-6 space-y-4">
                <div>
                    <h2 className="text-lg font-semibold text-[#1A2332]">Clinic Information</h2>
                    <p className="text-sm text-[#5A6A7E] mt-1">
                        This information is used by the AI to answer questions about your clinic.
                        Staff, procedures, and pricing are automatically pulled from the database.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="flex items-center gap-1.5 text-sm font-medium text-[#5A6A7E] mb-1">
                            <Clock size={14} /> Working Hours
                        </label>
                        <input
                            type="text"
                            value={clinicHours}
                            onChange={(e) => setClinicHours(e.target.value)}
                            placeholder="e.g., Mon-Fri 9:00-18:00, Sat by appointment"
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-[#1D5394] text-sm"
                        />
                    </div>
                    <div>
                        <label className="flex items-center gap-1.5 text-sm font-medium text-[#5A6A7E] mb-1">
                            <MapPin size={14} /> Address
                        </label>
                        <input
                            type="text"
                            value={clinicAddress}
                            onChange={(e) => setClinicAddress(e.target.value)}
                            placeholder="e.g., ul. Example 1, 70-001 Szczecin"
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-[#1D5394] text-sm"
                        />
                    </div>
                    <div>
                        <label className="flex items-center gap-1.5 text-sm font-medium text-[#5A6A7E] mb-1">
                            <Phone size={14} /> Phone
                        </label>
                        <input
                            type="text"
                            value={clinicPhone}
                            onChange={(e) => setClinicPhone(e.target.value)}
                            placeholder="e.g., +48 91 820 20 20"
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-[#1D5394] text-sm"
                        />
                    </div>
                    <div>
                        <label className="flex items-center gap-1.5 text-sm font-medium text-[#5A6A7E] mb-1">
                            <Mail size={14} /> Email
                        </label>
                        <input
                            type="text"
                            value={clinicEmail}
                            onChange={(e) => setClinicEmail(e.target.value)}
                            placeholder="e.g., kontakt@artmedicalcenter.eu"
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-[#1D5394] text-sm"
                        />
                    </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-[#1D5394]">
                    <strong>Auto-indexed data:</strong> Staff profiles, procedures, services, and
                    pricing are automatically retrieved from your database when users ask relevant
                    questions (RAG architecture).
                </div>
            </div>

            {/* System Prompt */}
            <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] border p-6 space-y-4">
                <button
                    onClick={() => setShowPrompt(!showPrompt)}
                    className="w-full flex items-center justify-between"
                >
                    <div className="flex items-center gap-2">
                        <Bot size={20} className="text-[#5A6A7E]" />
                        <h2 className="text-lg font-semibold text-[#1A2332]">System Prompt</h2>
                    </div>
                    {showPrompt ? (
                        <ChevronUp size={20} className="text-[#8FA0B4]" />
                    ) : (
                        <ChevronDown size={20} className="text-[#8FA0B4]" />
                    )}
                </button>

                {showPrompt && (
                    <div className="space-y-3">
                        <p className="text-sm text-[#5A6A7E]">
                            This defines the AI's personality and behavior. Modify carefully.
                        </p>
                        <textarea
                            value={systemPrompt}
                            onChange={(e) => setSystemPrompt(e.target.value)}
                            rows={16}
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-[#1D5394] text-sm font-mono"
                        />
                        <button
                            onClick={handleResetPrompt}
                            className="flex items-center gap-1.5 text-sm text-[#5A6A7E] hover:text-[#5A6A7E]"
                        >
                            <RotateCcw size={14} />
                            Reset to default
                        </button>
                    </div>
                )}
            </div>

            {/* Conversation Logs */}
            <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] border p-6 space-y-4">
                <div className="flex items-center justify-between">
                    <button
                        onClick={() => {
                            setShowConversations(!showConversations);
                            if (!showConversations && conversations.length === 0) {
                                loadConversations();
                            }
                        }}
                        className="flex items-center gap-2"
                    >
                        <MessageSquare size={20} className="text-[#5A6A7E]" />
                        <h2 className="text-lg font-semibold text-[#1A2332]">Conversation Logs</h2>
                        {showConversations ? (
                            <ChevronUp size={20} className="text-[#8FA0B4]" />
                        ) : (
                            <ChevronDown size={20} className="text-[#8FA0B4]" />
                        )}
                    </button>
                    {showConversations && conversations.length > 0 && (
                        <button
                            onClick={handleClearConversations}
                            className="flex items-center gap-1.5 text-sm text-red-500 hover:text-red-700"
                        >
                            <Trash2 size={14} />
                            Clear All
                        </button>
                    )}
                </div>

                {showConversations && (
                    <div className="space-y-3">
                        {conversationsLoading ? (
                            <div className="flex justify-center py-6">
                                <div className="animate-spin rounded-full h-6 w-6 border-2 border-[#E2E6EA] border-t-[#1D5394]" />
                            </div>
                        ) : conversations.length === 0 ? (
                            <p className="text-sm text-[#8FA0B4] text-center py-6">
                                No conversations yet
                            </p>
                        ) : (
                            <div className="max-h-96 overflow-y-auto space-y-3">
                                {conversations.map((conv) => (
                                    <div
                                        key={conv.id}
                                        className="border rounded-lg p-3 space-y-2 text-sm"
                                    >
                                        <div className="flex items-start gap-2">
                                            <span className="shrink-0 px-1.5 py-0.5 bg-[#EAF1FB] text-[#1D5394] rounded text-xs font-medium">
                                                User
                                            </span>
                                            <p className="text-[#5A6A7E]">{conv.user_message}</p>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <span className="shrink-0 px-1.5 py-0.5 bg-[#EAF1FB] text-[#1D5394] rounded text-xs font-medium">
                                                AI
                                            </span>
                                            <p className="text-[#5A6A7E]">{conv.assistant_reply}</p>
                                        </div>
                                        <p className="text-xs text-[#8FA0B4]">
                                            {new Date(conv.created_at).toLocaleString()}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
