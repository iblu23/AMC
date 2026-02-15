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

const MODELS = [
    { value: 'gpt-4o-mini', label: 'GPT-4o Mini (Fast & Cost-effective)' },
    { value: 'gpt-4o', label: 'GPT-4o (Best Quality)' },
    { value: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo (Legacy)' },
];

export default function ChatbotManager() {
    const [config, setConfig] = useState<ChatbotConfig | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
        null
    );
    const [showApiKey, setShowApiKey] = useState(false);
    const [apiKeyInput, setApiKeyInput] = useState('');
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
                setModel(c.model);
                setSystemPrompt(c.systemPrompt);
                setMaxTokens(c.maxTokens);
                setTemperature(c.temperature);
                setWelcomeMessage(c.welcomeMessage);
            }
        } catch (error) {
            console.error('Failed to load chatbot config:', error);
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
                model,
                systemPrompt,
                maxTokens,
                temperature,
                welcomeMessage,
                clinicHours,
                clinicAddress,
                clinicPhone,
                clinicEmail,
            };

            // Only send API key if user entered a new one
            if (apiKeyInput.trim()) {
                updateData.openaiApiKey = apiKeyInput.trim();
            }

            const response = await adminApi.updateChatbotConfig(updateData);
            if (response.data) {
                setConfig(response.data);
                setApiKeyInput('');
                setMessage({ type: 'success', text: 'Chatbot configuration saved successfully' });
            }
        } catch (error) {
            console.error('Failed to save chatbot config:', error);
            setMessage({ type: 'error', text: 'Failed to save configuration' });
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
            console.error('Failed to load conversations:', error);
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
            console.error('Failed to clear conversations:', error);
            setMessage({ type: 'error', text: 'Failed to clear conversations' });
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600" />
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Bot className="w-8 h-8 text-purple-600" />
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">AI Chatbot</h1>
                        <p className="text-sm text-gray-500">
                            Configure the AI assistant for your clinic website
                        </p>
                    </div>
                </div>
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center gap-2 px-5 py-2.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 transition-colors"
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
            <div className="bg-white rounded-xl shadow-sm border p-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900">Chatbot Status</h2>
                        <p className="text-sm text-gray-500 mt-1">
                            {enabled
                                ? 'The chatbot is visible on your website'
                                : 'The chatbot is hidden from visitors'}
                        </p>
                    </div>
                    <button
                        onClick={() => setEnabled(!enabled)}
                        className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                            enabled ? 'bg-purple-600' : 'bg-gray-300'
                        }`}
                    >
                        <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                                enabled ? 'translate-x-6' : 'translate-x-1'
                            }`}
                        />
                    </button>
                </div>
                {!config?.hasApiKey && !apiKeyInput && (
                    <div className="mt-3 flex items-center gap-2 text-amber-600 text-sm bg-amber-50 p-3 rounded-lg">
                        <AlertCircle size={16} />
                        No API key configured. The chatbot requires an OpenAI API key to function.
                    </div>
                )}
            </div>

            {/* API Configuration */}
            <div className="bg-white rounded-xl shadow-sm border p-6 space-y-5">
                <div className="flex items-center gap-2">
                    <Settings size={20} className="text-gray-600" />
                    <h2 className="text-lg font-semibold text-gray-900">API Configuration</h2>
                </div>

                {/* API Key */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        OpenAI API Key
                    </label>
                    <div className="relative">
                        <input
                            type={showApiKey ? 'text' : 'password'}
                            value={apiKeyInput}
                            onChange={(e) => setApiKeyInput(e.target.value)}
                            placeholder={
                                config?.hasApiKey
                                    ? 'Key configured (enter new key to replace)'
                                    : 'sk-...'
                            }
                            className="w-full px-3 py-2 pr-10 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm"
                        />
                        <button
                            type="button"
                            onClick={() => setShowApiKey(!showApiKey)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                            {showApiKey ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">
                        Get your API key at{' '}
                        <a
                            href="https://platform.openai.com/api-keys"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-purple-500 hover:underline"
                        >
                            platform.openai.com
                        </a>
                        . The key is stored securely and never exposed to the frontend.
                    </p>
                </div>

                {/* Model Selection */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">AI Model</label>
                    <select
                        value={model}
                        onChange={(e) => setModel(e.target.value)}
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm"
                    >
                        {MODELS.map((m) => (
                            <option key={m.value} value={m.value}>
                                {m.label}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Temperature & Max Tokens */}
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Temperature ({temperature})
                        </label>
                        <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.1"
                            value={temperature}
                            onChange={(e) => setTemperature(parseFloat(e.target.value))}
                            className="w-full accent-purple-600"
                        />
                        <div className="flex justify-between text-xs text-gray-400">
                            <span>Precise</span>
                            <span>Creative</span>
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Max Response Tokens
                        </label>
                        <input
                            type="number"
                            min={100}
                            max={2000}
                            step={50}
                            value={maxTokens}
                            onChange={(e) => setMaxTokens(parseInt(e.target.value) || 500)}
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm"
                        />
                    </div>
                </div>
            </div>

            {/* Welcome Message */}
            <div className="bg-white rounded-xl shadow-sm border p-6 space-y-4">
                <div className="flex items-center gap-2">
                    <MessageSquare size={20} className="text-gray-600" />
                    <h2 className="text-lg font-semibold text-gray-900">Welcome Message</h2>
                </div>
                <input
                    type="text"
                    value={welcomeMessage}
                    onChange={(e) => setWelcomeMessage(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm"
                    placeholder="Enter the greeting message visitors see when opening the chat..."
                />
            </div>

            {/* Clinic Information (RAG Context) */}
            <div className="bg-white rounded-xl shadow-sm border p-6 space-y-4">
                <div>
                    <h2 className="text-lg font-semibold text-gray-900">Clinic Information</h2>
                    <p className="text-sm text-gray-500 mt-1">
                        This information is used by the AI to answer questions about your clinic.
                        Staff, procedures, and pricing are automatically pulled from the database.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-1">
                            <Clock size={14} /> Working Hours
                        </label>
                        <input
                            type="text"
                            value={clinicHours}
                            onChange={(e) => setClinicHours(e.target.value)}
                            placeholder="e.g., Mon-Fri 9:00-18:00, Sat by appointment"
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm"
                        />
                    </div>
                    <div>
                        <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-1">
                            <MapPin size={14} /> Address
                        </label>
                        <input
                            type="text"
                            value={clinicAddress}
                            onChange={(e) => setClinicAddress(e.target.value)}
                            placeholder="e.g., ul. Example 1, 70-001 Szczecin"
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm"
                        />
                    </div>
                    <div>
                        <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-1">
                            <Phone size={14} /> Phone
                        </label>
                        <input
                            type="text"
                            value={clinicPhone}
                            onChange={(e) => setClinicPhone(e.target.value)}
                            placeholder="e.g., +48 91 123 45 67"
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm"
                        />
                    </div>
                    <div>
                        <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-1">
                            <Mail size={14} /> Email
                        </label>
                        <input
                            type="text"
                            value={clinicEmail}
                            onChange={(e) => setClinicEmail(e.target.value)}
                            placeholder="e.g., kontakt@artmedicalcenter.eu"
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm"
                        />
                    </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-700">
                    <strong>Auto-indexed data:</strong> Staff profiles, procedures, services, and
                    pricing are automatically retrieved from your database when users ask relevant
                    questions (RAG architecture).
                </div>
            </div>

            {/* System Prompt */}
            <div className="bg-white rounded-xl shadow-sm border p-6 space-y-4">
                <button
                    onClick={() => setShowPrompt(!showPrompt)}
                    className="w-full flex items-center justify-between"
                >
                    <div className="flex items-center gap-2">
                        <Bot size={20} className="text-gray-600" />
                        <h2 className="text-lg font-semibold text-gray-900">System Prompt</h2>
                    </div>
                    {showPrompt ? (
                        <ChevronUp size={20} className="text-gray-400" />
                    ) : (
                        <ChevronDown size={20} className="text-gray-400" />
                    )}
                </button>

                {showPrompt && (
                    <div className="space-y-3">
                        <p className="text-sm text-gray-500">
                            This defines the AI's personality and behavior. Modify carefully.
                        </p>
                        <textarea
                            value={systemPrompt}
                            onChange={(e) => setSystemPrompt(e.target.value)}
                            rows={16}
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm font-mono"
                        />
                        <button
                            onClick={handleResetPrompt}
                            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
                        >
                            <RotateCcw size={14} />
                            Reset to default
                        </button>
                    </div>
                )}
            </div>

            {/* Conversation Logs */}
            <div className="bg-white rounded-xl shadow-sm border p-6 space-y-4">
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
                        <MessageSquare size={20} className="text-gray-600" />
                        <h2 className="text-lg font-semibold text-gray-900">Conversation Logs</h2>
                        {showConversations ? (
                            <ChevronUp size={20} className="text-gray-400" />
                        ) : (
                            <ChevronDown size={20} className="text-gray-400" />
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
                                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600" />
                            </div>
                        ) : conversations.length === 0 ? (
                            <p className="text-sm text-gray-400 text-center py-6">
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
                                            <span className="shrink-0 px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                                                User
                                            </span>
                                            <p className="text-gray-700">{conv.user_message}</p>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <span className="shrink-0 px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded text-xs font-medium">
                                                AI
                                            </span>
                                            <p className="text-gray-600">{conv.assistant_reply}</p>
                                        </div>
                                        <p className="text-xs text-gray-400">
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
