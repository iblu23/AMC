import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { MessageSquare, X, Send, Bot, User, Loader2, Phone, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

const DEFAULT_WELCOME = 'Witaj! 👋 Jestem asystentem Art Medical Center. Jak mogę Ci pomóc?';

interface ChatMessage {
    role: 'user' | 'assistant';
    content: string;
}

interface ChatbotStatus {
    enabled: boolean;
    provider?: 'openai' | 'gemini' | 'huggingface';
    welcomeMessage: string;
}

export default function ChatWidget() {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<ChatbotStatus | null>(null);
    const [sessionId] = useState(
        () => `session_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
    );
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const aiEnabled = status?.enabled ?? false;
    const defaultWelcome = t('chatbot.welcome', DEFAULT_WELCOME);
    const welcomeMessage = status?.welcomeMessage || defaultWelcome;

    // Check backend status (non-blocking — widget always renders)
    useEffect(() => {
        const checkStatus = async () => {
            try {
                const response = await fetch(`${API_BASE_URL}/chatbot/status`, {
                    headers: { 'X-Requested-With': 'XMLHttpRequest' },
                });
                if (response.ok) {
                    const data = await response.json();
                    if (data.success && data.data) {
                        setStatus(data.data);
                    }
                }
            } catch {
                // Backend unreachable — widget still shows with fallback mode
            }
        };
        checkStatus();
    }, []);

    // Scroll to bottom when messages change
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Focus input when chat opens
    useEffect(() => {
        if (isOpen) {
            focusTimerRef.current = setTimeout(() => inputRef.current?.focus(), 100);
        }

        return () => {
            if (focusTimerRef.current) {
                clearTimeout(focusTimerRef.current);
                focusTimerRef.current = null;
            }
        };
    }, [isOpen]);

    const renderedMessages = useMemo(
        () =>
            messages.map((msg, index) => ({
                msg,
                index,
                lines: msg.content.split('\n'),
            })),
        [messages]
    );

    // Add welcome message when first opened
    const handleOpen = useCallback(() => {
        setIsOpen(true);
        if (messages.length === 0) {
            setMessages([{ role: 'assistant', content: welcomeMessage }]);
        }
    }, [messages.length, welcomeMessage]);

    const sendMessage = async () => {
        const trimmed = input.trim();
        if (!trimmed || loading) return;

        // If AI is not enabled, show fallback after user types
        if (!aiEnabled) {
            setMessages((prev) => [
                ...prev,
                { role: 'user', content: trimmed },
                {
                    role: 'assistant',
                    content: t(
                        'chatbot.fallbackMessage',
                        'Dziękuję za wiadomość! Nasz asystent AI jest w trakcie konfiguracji. W międzyczasie prosimy o kontakt:\n\n📞 +48 797 702 401\n📧 amc@artmedicalcenter.eu\n📍 ul. Langiewicza 28/U1, Szczecin\n\nOdpowiemy najszybciej jak to możliwe!'
                    ),
                },
            ]);
            setInput('');
            return;
        }

        const userMessage: ChatMessage = { role: 'user', content: trimmed };
        const updatedMessages = [...messages, userMessage];
        setMessages(updatedMessages);
        setInput('');
        setLoading(true);

        try {
            const response = await fetch(`${API_BASE_URL}/chatbot/message`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: JSON.stringify({
                    message: trimmed,
                    sessionId,
                    conversationHistory: updatedMessages.filter(
                        (m) => m.role === 'user' || m.role === 'assistant'
                    ),
                }),
            });

            const data = await response.json();

            if (data.success && data.data?.reply) {
                setMessages((prev) => [...prev, { role: 'assistant', content: data.data.reply }]);
            } else {
                setMessages((prev) => [
                    ...prev,
                    {
                        role: 'assistant',
                        content:
                            data.error ||
                            t(
                                'chatbot.errors.sendFailed',
                                'Przepraszam, wystąpił błąd. Proszę spróbować ponownie.'
                            ),
                    },
                ]);
            }
        } catch {
            setMessages((prev) => [
                ...prev,
                {
                    role: 'assistant',
                    content: t(
                        'chatbot.errors.unavailable',
                        'Przepraszam, nie mogę teraz odpowiedzieć. Proszę spróbować później lub skontaktować się z kliniką bezpośrednio.'
                    ),
                },
            ]);
        } finally {
            setLoading(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    return (
        <>
            {/* Chat Window */}
            {isOpen && (
                <div
                    className="fixed bottom-20 right-4 sm:right-6 z-[9999] w-[calc(100vw-2rem)] sm:w-[380px] max-h-[min(600px,calc(100vh-8rem))] flex flex-col rounded-2xl shadow-2xl border border-gray-200/60 overflow-hidden"
                    style={{
                        background: 'linear-gradient(180deg, #faf9f7 0%, #ffffff 100%)',
                        backdropFilter: 'blur(20px)',
                    }}
                >
                    {/* Header */}
                    <div className="flex items-center justify-between px-4 py-3 shrink-0 bg-gradient-to-r from-purple-700 to-purple-600">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                                <Bot size={18} className="text-white" />
                            </div>
                            <div>
                                <h3 className="text-sm font-semibold text-white leading-tight">
                                    {t('chatbot.title', 'Asystent AMC')}
                                </h3>
                                <div className="flex items-center gap-1">
                                    <span
                                        className={`w-1.5 h-1.5 rounded-full ${aiEnabled ? 'bg-emerald-400' : 'bg-amber-400'}`}
                                    />
                                    <p className="text-[11px] text-white/70">
                                        {aiEnabled
                                            ? `${t('chatbot.status.online', 'Online')}${status?.provider === 'gemini' ? ' · Gemini' : status?.provider === 'huggingface' ? ' · HF' : ''}`
                                            : 'Art Medical Center'}
                                    </p>
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={() => setIsOpen(false)}
                            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                            aria-label={t('chatbot.actions.close', 'Zamknij czat')}
                        >
                            <X size={16} className="text-white" />
                        </button>
                    </div>

                    {/* Quick Contact Bar (shown when AI is not configured) */}
                    {!aiEnabled && (
                        <div className="flex items-center gap-3 px-4 py-2 bg-purple-50 border-b border-purple-100 text-xs">
                            <a
                                href="tel:+48797702401"
                                className="flex items-center gap-1 text-purple-700 hover:text-purple-900 transition-colors"
                            >
                                <Phone size={12} />
                                <span>+48 797 702 401</span>
                            </a>
                            <span className="text-purple-300">|</span>
                            <a
                                href="https://maps.app.goo.gl/V5FgDxJNRsyiVxZk8"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 text-purple-700 hover:text-purple-900 transition-colors"
                            >
                                <MapPin size={12} />
                                <span>Szczecin</span>
                            </a>
                        </div>
                    )}

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-[200px] max-h-[400px]">
                        {renderedMessages.map(({ msg, index, lines }) => (
                            <div
                                key={`${msg.role}-${index}`}
                                className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                {msg.role === 'assistant' && (
                                    <div className="w-6 h-6 rounded-full bg-purple-100 flex items-center justify-center shrink-0 mt-0.5">
                                        <Bot size={14} className="text-purple-600" />
                                    </div>
                                )}
                                <div
                                    className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                                        msg.role === 'user'
                                            ? 'bg-purple-600 text-white rounded-br-md'
                                            : 'bg-gray-100 text-gray-800 rounded-bl-md'
                                    }`}
                                >
                                    {lines.map((line, lineIndex) => (
                                        <span key={`${msg.role}-${index}-${lineIndex}`}>
                                            {line}
                                            {lineIndex < lines.length - 1 && <br />}
                                        </span>
                                    ))}
                                </div>
                                {msg.role === 'user' && (
                                    <div className="w-6 h-6 rounded-full bg-purple-600 flex items-center justify-center shrink-0 mt-0.5">
                                        <User size={14} className="text-white" />
                                    </div>
                                )}
                            </div>
                        ))}

                        {loading && (
                            <div className="flex gap-2 justify-start">
                                <div className="w-6 h-6 rounded-full bg-purple-100 flex items-center justify-center shrink-0 mt-0.5">
                                    <Bot size={14} className="text-purple-600" />
                                </div>
                                <div className="bg-gray-100 px-4 py-3 rounded-2xl rounded-bl-md">
                                    <div className="flex items-center gap-1.5">
                                        <Loader2
                                            size={14}
                                            className="text-purple-500 animate-spin"
                                        />
                                        <span className="text-xs text-gray-400">
                                            {t('chatbot.status.thinking', 'Myślę...')}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div ref={messagesEndRef} />
                    </div>

                    {/* Disclaimer */}
                    <div className="px-4 py-1.5 text-center border-t border-gray-100">
                        <p className="text-[10px] text-gray-400 leading-tight">
                            {aiEnabled
                                ? t(
                                      'chatbot.disclaimer.ai',
                                      'Asystent AI ma charakter informacyjny. W sprawie indywidualnych zaleceń skontaktuj się z kliniką.'
                                  )
                                : t(
                                      'chatbot.disclaimer.contactFallback',
                                      'Skontaktuj się z nami telefonicznie lub odwiedź klinikę.'
                                  )}
                        </p>
                    </div>

                    {/* Input */}
                    <div className="px-3 pb-3 pt-1 shrink-0">
                        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 focus-within:ring-2 focus-within:ring-purple-500/30 focus-within:border-purple-400 transition-all">
                            <input
                                ref={inputRef}
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder={t('chatbot.placeholder', 'Napisz wiadomość...')}
                                disabled={loading}
                                maxLength={2000}
                                className="flex-1 bg-transparent text-sm text-gray-800 placeholder-gray-400 outline-none py-1.5"
                            />
                            <button
                                onClick={sendMessage}
                                disabled={!input.trim() || loading}
                                className="w-8 h-8 rounded-lg bg-purple-600 hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center transition-colors shrink-0"
                                aria-label={t('chatbot.actions.send', 'Wyślij wiadomość')}
                            >
                                <Send size={14} className="text-white" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Floating Button — always visible */}
            <button
                onClick={isOpen ? () => setIsOpen(false) : handleOpen}
                className="fixed bottom-4 right-4 sm:right-6 z-[9999] w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 hover:scale-105 active:scale-95 bg-gradient-to-br from-purple-700 to-purple-600"
                aria-label={
                    isOpen
                        ? t('chatbot.actions.close', 'Zamknij czat')
                        : t('chatbot.actions.open', 'Otwórz czat')
                }
            >
                {isOpen ? (
                    <X size={24} className="text-white" />
                ) : (
                    <MessageSquare size={24} className="text-white" />
                )}
            </button>
        </>
    );
}
