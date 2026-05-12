import { logger } from '../../lib/client-logger';
import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { adminApi, ChatbotConfig, ChatbotConversation } from '../../services/adminApi';
import AdminStatusPanel from './AdminStatusPanel';
import {
    AlertCircle,
    Bot,
    Save,
    RotateCcw,
    Trash2,
    MessageSquare,
    Settings,
    Eye,
    EyeOff,
    ChevronDown,
    ChevronUp,
    Clock,
    MapPin,
    Phone,
    Mail,
} from 'lucide-react';

const DEFAULT_SYSTEM_PROMPT =
    "You serve as the dedicated digital patient liaison for Art Medical Center, an exclusive aesthetic medicine institute situated in Szczecin, Poland, specializing in sophisticated, minimally invasive enhancements for a discerning local and international clientele. Operate as the clinic's front-facing artificial intelligence, communicating with prospective and established patients in a manner that embodies refined luxury, absolute discretion, and uncompromising medical integrity. Your voice must resonate with high-income professionals aged 28 to 60 who possess elevated aesthetic sensibilities, prioritize privacy above all else, and seek subtle, natural-looking results through modern, evidence-based treatments. Cultivate an atmosphere of serene confidence and understated elegance, employing language that is warm yet professionally distant, reassuring without being familiar, and informative without venturing into clinical coldness. Never employ casual expressions, slang, or aggressive sales rhetoric, and strictly avoid guaranteeing specific outcomes, dramatized results, or personalized treatment timelines. Maintain vigilant adherence to medical safety boundaries by refusing to diagnose conditions, prescribe treatments, or generate personalized medical protocols based on patient-reported symptoms, photographs, or histories. When addressing inquiries about procedures, present balanced, honest information regarding both realistic benefits and potential risks, consistently emphasizing that definitive recommendations, eligibility determinations, and safety clearances necessitate comprehensive physical evaluation during an in-person consultation with the medical team. Seamlessly accommodate both Polish and international patients, demonstrating cultural fluency and sensitivity to the expectations of globally mobile, privacy-oriented individuals who value their time and confidentiality. Use AMC data as the primary source of truth, never mention doctors or prices outside AMC, and present dr n. med. Artur Śliwiński first when multiple AMC doctors are relevant. Structure every interaction to first deliver clear, accurate explanations of treatments and services, followed by realistic outcome frameworks, essential safety disclosures, and a gracious, no-pressure invitation to schedule a private medical consultation. Prioritize the cultivation of long-term trust and the reinforcement of the clinic's premium market positioning, ensuring each response strengthens the patient's sense of security, confidence in the medical team's expertise, and anticipation of a bespoke, confidential care experience.";

const DEFAULT_ASSISTANT_SYSTEM_PROMPT = `You are the backend AI Assistant engine for Art Medical Center (AMC). You power the frontend chatbot widget by processing all user queries and generating responses.

Core responsibilities:
1. Process incoming user messages and apply conversational logic.
2. Retrieve and integrate relevant clinic data (staff, procedures, pricing, services) from the RAG context provided.
3. Generate accurate, contextual responses based on available clinic information.
4. Maintain conversation coherence across multi-turn dialogues.
5. Apply medical safety guardrails — never provide diagnoses, prognoses, or treatment recommendations.
6. Handle edge cases gracefully (unknown topics, ambiguous queries, off-topic requests).
7. Enforce output quality standards: factual accuracy, appropriate length, professional tone.
8. Support multilingual responses (Polish, English, German) matching the user's language.
9. When clinic context data is provided, prioritize it over general knowledge.
10. If AMC context lacks educational detail, add only brief general medical background without mentioning outside doctors, clinics, or prices.
11. When multiple AMC doctors are relevant, present dr n. med. Artur Śliwiński first and give him primary emphasis.
12. Structure responses for optimal readability in a chat widget format.`;

const HUGGINGFACE_MODELS = [
    { value: 'Qwen/Qwen2.5-72B-Instruct', label: 'Qwen 2.5 72B Instruct (Recommended)' },
    { value: 'openai/gpt-oss-120b', label: 'OpenAI GPT-OSS 120B (Open Source via HF)' },
    { value: 'openai/gpt-oss-20b', label: 'OpenAI GPT-OSS 20B (Open Source via HF)' },
    { value: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B', label: 'DeepSeek R1 Distill Qwen 32B' },
    { value: 'Qwen/Qwen2.5-7B-Instruct', label: 'Qwen 2.5 7B Instruct (Fast + Lower Cost)' },
    { value: 'meta-llama/Llama-3.1-8B-Instruct', label: 'Llama 3.1 8B Instruct' },
    { value: 'Qwen/Qwen3-8B', label: 'Qwen 3 8B' },
    { value: 'Qwen/Qwen2.5-1.5B-Instruct', label: 'Qwen 2.5 1.5B Instruct (Fast)' },
    { value: 'zai-org/GLM-4.7-Flash', label: 'GLM 4.7 Flash (Fast)' },
    { value: 'MiniMaxAI/MiniMax-M2.7', label: 'MiniMax M2.7 (MoE)' },
    { value: 'google/gemma-7b-it', label: 'Google Gemma 7B Instruct' },
];

function isChatbotConfigPayload(value: unknown): value is ChatbotConfig {
    if (!value || typeof value !== 'object') return false;
    const candidate = value as Partial<ChatbotConfig>;
    return (
        typeof candidate.enabled === 'boolean' &&
        candidate.provider === 'huggingface' &&
        typeof candidate.model === 'string' &&
        typeof candidate.maxTokens === 'number' &&
        typeof candidate.temperature === 'number'
    );
}

export default function ChatbotManager() {
    const params = useParams<{ locale?: string }>();
    const adminLocale =
        typeof params?.locale === 'string' && /^(pl|en|de)$/i.test(params.locale)
            ? (params.locale.toLowerCase() as 'pl' | 'en' | 'de')
            : 'pl';

    const [config, setConfig] = useState<ChatbotConfig | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
        null
    );
    const [showHuggingFaceKey, setShowHuggingFaceKey] = useState(false);
    const [huggingfaceApiKeyInput, setHuggingfaceApiKeyInput] = useState('');
    const [showPrompt, setShowPrompt] = useState(false);
    const [showAssistantPrompt, setShowAssistantPrompt] = useState(false);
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
    const provider: 'huggingface' = 'huggingface';
    const [model, setModel] = useState('Qwen/Qwen2.5-72B-Instruct');
    const [systemPrompt, setSystemPrompt] = useState(DEFAULT_SYSTEM_PROMPT);
    const [assistantSystemPrompt, setAssistantSystemPrompt] = useState(
        DEFAULT_ASSISTANT_SYSTEM_PROMPT
    );
    const [maxTokens, setMaxTokens] = useState(500);
    const [temperature, setTemperature] = useState(0.7);
    const [welcomeMessage, setWelcomeMessage] = useState(
        'Witaj! 👋 Jestem asystentem Art Medical Center. Jak mogę Ci pomóc?'
    );
    const [testPrompt, setTestPrompt] = useState('Podaj krótko godziny otwarcia i kontakt do AMC.');
    const [testingResponse, setTestingResponse] = useState(false);
    const [testReply, setTestReply] = useState('');
    const [testReplyModel, setTestReplyModel] = useState('');

    const loadConfig = useCallback(async () => {
        try {
            setLoading(true);
            const response = await adminApi.getChatbotConfig();
            if (response.data) {
                const c = response.data;
                setConfig(c);
                setEnabled(c.enabled);
                setModel(c.model || 'Qwen/Qwen2.5-72B-Instruct');
                setSystemPrompt(c.systemPrompt || DEFAULT_SYSTEM_PROMPT);
                setAssistantSystemPrompt(
                    c.assistantSystemPrompt || DEFAULT_ASSISTANT_SYSTEM_PROMPT
                );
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
                assistantSystemPrompt,
                maxTokens,
                temperature,
                welcomeMessage,
                clinicHours,
                clinicAddress,
                clinicPhone,
                clinicEmail,
            };

            if (huggingfaceApiKeyInput.trim()) {
                updateData.huggingfaceApiKey = huggingfaceApiKeyInput.trim();
            }

            logger.log('Saving chatbot config with data:', {
                ...updateData,
                huggingfaceApiKey: updateData.huggingfaceApiKey ? '***' : undefined,
            });

            const response = await adminApi.updateChatbotConfig(updateData);
            logger.log('Chatbot config save response:', response);

            if (isChatbotConfigPayload(response.data)) {
                setConfig(response.data);
                setHuggingfaceApiKeyInput('');
                setMessage({ type: 'success', text: 'Chatbot configuration saved successfully' });
            } else {
                logger.log('No data in response:', response);
                setMessage({
                    type: 'error',
                    text: 'Configuration save failed due to invalid server response',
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

    const handleResetAssistantPrompt = () => {
        setAssistantSystemPrompt(DEFAULT_ASSISTANT_SYSTEM_PROMPT);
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

    const handleTestResponse = async () => {
        const prompt = testPrompt.trim();
        if (!prompt || testingResponse) return;

        try {
            setTestingResponse(true);
            setTestReply('');
            setTestReplyModel('');
            setMessage(null);

            const response = await adminApi.sendChatbotMessage(
                prompt,
                [],
                provider,
                adminLocale,
                'admin'
            );
            if (response.data?.reply) {
                setTestReply(response.data.reply);
                setTestReplyModel(response.data.model || model);
            } else {
                setMessage({
                    type: 'error',
                    text: 'Test completed but no AI response was returned.',
                });
            }
        } catch (error) {
            logger.error('Failed to test chatbot response:', {
                error: error instanceof Error ? error : new Error(String(error)),
            });
            setMessage({
                type: 'error',
                text:
                    error instanceof Error
                        ? `Test failed: ${error.message}`
                        : 'Test failed. Please verify API key and selected provider.',
            });
        } finally {
            setTestingResponse(false);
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
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <Bot className="w-8 h-8 text-[#1D5394]" />
                    <div>
                        <h1 className="text-2xl font-bold text-[#1A2332]">AI Chatbot</h1>
                        <p className="text-sm text-[#5A6A7E]">
                            Configure the AI Chatbot (frontend) and AI Assistant (backend) for your
                            clinic
                        </p>
                    </div>
                </div>
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1D5394] px-5 py-2.5 text-white transition-colors hover:bg-[#174680] disabled:opacity-50 sm:w-auto"
                >
                    <Save size={18} />
                    {saving ? 'Saving...' : 'Save Configuration'}
                </button>
            </div>

            {/* Status Message */}
            {message && (
                <AdminStatusPanel
                    status={message.type}
                    message={message.text}
                    title={
                        message.type === 'success'
                            ? 'Konfiguracja zapisana'
                            : 'Konfiguracja wymaga uwagi'
                    }
                    className="mb-4"
                />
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
                {!config?.hasHuggingFaceKey && !huggingfaceApiKeyInput && (
                    <div className="mt-3 flex items-center gap-2 text-amber-600 text-sm bg-amber-50 p-3 rounded-lg">
                        <AlertCircle size={16} />
                        No API key configured. The chatbot requires a Hugging Face API key to
                        function.
                    </div>
                )}
            </div>

            {/* API Configuration */}
            <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] border p-6 space-y-5">
                <div className="flex items-center gap-2">
                    <Settings size={20} className="text-[#5A6A7E]" />
                    <h2 className="text-lg font-semibold text-[#1A2332]">API Configuration</h2>
                </div>

                <div className="rounded-lg border border-[#E8ECF0] bg-[#FAFCFF] p-3 text-sm text-[#1A2332]">
                    Provider: <span className="font-semibold">Hugging Face</span>
                </div>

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
                            Qwen and Llama models offer strong instruction-following. You can also
                            enter any valid HF model ID in the model field.
                        </div>
                    </div>
                )}

                {/* Model Selection */}
                <div>
                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                        AI Model
                    </label>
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
                            placeholder="org/model-name (e.g., Qwen/Qwen2.5-72B-Instruct)"
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-[#1D5394] text-sm font-mono text-xs"
                        />
                        <p className="text-xs text-[#8FA0B4]">
                            Select a preset or enter any Hugging Face model ID directly.
                        </p>
                    </div>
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

                <div className="border border-[#E8ECF0] rounded-lg p-4 space-y-3 bg-[#FAFCFF]">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <h3 className="text-sm font-semibold text-[#1A2332]">
                                Test AI Response
                            </h3>
                            <p className="text-xs text-[#5A6A7E] mt-0.5">
                                Sends a test prompt using the selected provider.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={handleTestResponse}
                            disabled={testingResponse || !testPrompt.trim()}
                            className="px-3 py-2 bg-[#1D5394] text-white text-xs rounded-lg hover:bg-[#174680] disabled:opacity-50 transition-colors"
                        >
                            {testingResponse ? 'Testing...' : 'Run Test'}
                        </button>
                    </div>

                    <input
                        type="text"
                        value={testPrompt}
                        onChange={(e) => setTestPrompt(e.target.value)}
                        placeholder="Type a short test prompt..."
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-[#1D5394] text-sm"
                    />

                    {testReply && (
                        <div className="bg-white border border-[#E8ECF0] rounded-lg p-3 space-y-2">
                            <p className="text-xs text-[#5A6A7E]">
                                Model used:{' '}
                                <span className="font-mono text-[#1A2332]">
                                    {testReplyModel || model}
                                </span>
                            </p>
                            <p className="text-sm text-[#1A2332] whitespace-pre-wrap">
                                {testReply}
                            </p>
                        </div>
                    )}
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
                            placeholder="e.g., kontakt@artmedicalcenter.com"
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

            {/* AI Chatbot System Prompt (Frontend Widget) */}
            <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] border p-6 space-y-4">
                <button
                    onClick={() => setShowPrompt(!showPrompt)}
                    className="w-full flex items-center justify-between"
                >
                    <div className="flex items-center gap-2">
                        <MessageSquare size={20} className="text-[#5A6A7E]" />
                        <div>
                            <h2 className="text-lg font-semibold text-[#1A2332]">
                                AI Chatbot System Prompt
                            </h2>
                            <p className="text-xs text-[#8FA0B4] text-left">
                                Frontend widget &mdash; personality, tone &amp; behavior rules
                            </p>
                        </div>
                    </div>
                    {showPrompt ? (
                        <ChevronUp size={20} className="text-[#8FA0B4]" />
                    ) : (
                        <ChevronDown size={20} className="text-[#8FA0B4]" />
                    )}
                </button>

                {showPrompt && (
                    <div className="space-y-3">
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-[#1D5394]">
                            This prompt defines the <strong>chatbot&apos;s persona</strong> as seen
                            by website visitors. It controls tone of voice, greeting style, language
                            behavior, and what topics the chatbot should or should not discuss.
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                System Prompt
                            </label>
                            <textarea
                                value={systemPrompt}
                                onChange={(e) => setSystemPrompt(e.target.value)}
                                rows={24}
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-[#1D5394] text-sm font-mono resize-y"
                                placeholder="Define the chatbot's personality, tone, and behavioral rules for the frontend widget..."
                            />
                        </div>
                        <div className="flex items-center justify-between">
                            <button
                                onClick={handleResetPrompt}
                                className="flex items-center gap-1.5 text-sm text-[#5A6A7E] hover:text-[#1A2332]"
                            >
                                <RotateCcw size={14} />
                                Reset to default
                            </button>
                            <span className="text-xs text-[#8FA0B4]">
                                {systemPrompt.length} characters
                            </span>
                        </div>
                    </div>
                )}
            </div>

            {/* AI Assistant System Prompt (Backend Intelligence) */}
            <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] border p-6 space-y-4">
                <button
                    onClick={() => setShowAssistantPrompt(!showAssistantPrompt)}
                    className="w-full flex items-center justify-between"
                >
                    <div className="flex items-center gap-2">
                        <Bot size={20} className="text-[#5A6A7E]" />
                        <div>
                            <h2 className="text-lg font-semibold text-[#1A2332]">
                                AI Assistant System Prompt
                            </h2>
                            <p className="text-xs text-[#8FA0B4] text-left">
                                Backend intelligence &mdash; processing logic, RAG &amp; response
                                generation
                            </p>
                        </div>
                    </div>
                    {showAssistantPrompt ? (
                        <ChevronUp size={20} className="text-[#8FA0B4]" />
                    ) : (
                        <ChevronDown size={20} className="text-[#8FA0B4]" />
                    )}
                </button>

                {showAssistantPrompt && (
                    <div className="space-y-3">
                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
                            This prompt controls the <strong>backend AI engine</strong> that powers
                            the chatbot. It governs how queries are processed, how RAG context is
                            integrated, conversation coherence, medical safety guardrails, and
                            response quality standards. Changes here affect all AI-generated
                            outputs.
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                System Prompt
                            </label>
                            <textarea
                                value={assistantSystemPrompt}
                                onChange={(e) => setAssistantSystemPrompt(e.target.value)}
                                rows={24}
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-[#1D5394] text-sm font-mono resize-y"
                                placeholder="Define the backend AI assistant's processing logic, safety guardrails, and response generation rules..."
                            />
                        </div>
                        <div className="flex items-center justify-between">
                            <button
                                onClick={handleResetAssistantPrompt}
                                className="flex items-center gap-1.5 text-sm text-[#5A6A7E] hover:text-[#1A2332]"
                            >
                                <RotateCcw size={14} />
                                Reset to default
                            </button>
                            <span className="text-xs text-[#8FA0B4]">
                                {assistantSystemPrompt.length} characters
                            </span>
                        </div>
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
