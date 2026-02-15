import { useState, useEffect, useRef, useCallback } from 'react';
import { MessageSquare, X, Send, Bot, User, Loader2 } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

interface ChatMessage {
    role: 'user' | 'assistant';
    content: string;
}

interface ChatbotStatus {
    enabled: boolean;
    welcomeMessage: string;
}

export default function ChatWidget() {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<ChatbotStatus | null>(null);
    const [statusChecked, setStatusChecked] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Check if chatbot is enabled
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
                // Silently fail — chatbot just won't appear
            } finally {
                setStatusChecked(true);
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
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [isOpen]);

    // Add welcome message when first opened
    const handleOpen = useCallback(() => {
        setIsOpen(true);
        if (messages.length === 0 && status?.welcomeMessage) {
            setMessages([{ role: 'assistant', content: status.welcomeMessage }]);
        }
    }, [messages.length, status?.welcomeMessage]);

    const sendMessage = async () => {
        const trimmed = input.trim();
        if (!trimmed || loading) return;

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
                            data.error || 'Przepraszam, wystąpił błąd. Proszę spróbować ponownie.',
                    },
                ]);
            }
        } catch {
            setMessages((prev) => [
                ...prev,
                {
                    role: 'assistant',
                    content:
                        'Przepraszam, nie mogę teraz odpowiedzieć. Proszę spróbować później lub skontaktować się z kliniką bezpośrednio.',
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

    // Don't render if chatbot is not enabled or status hasn't been checked
    if (!statusChecked || !status?.enabled) {
        return null;
    }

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
                    <div
                        className="flex items-center justify-between px-4 py-3 shrink-0"
                        style={{
                            background:
                                'linear-gradient(135deg, rgba(var(--primary-rgb, 88, 28, 135), 0.95), rgba(var(--primary-rgb, 88, 28, 135), 0.8))',
                        }}
                    >
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                                <Bot size={18} className="text-white" />
                            </div>
                            <div>
                                <h3 className="text-sm font-semibold text-white leading-tight">
                                    AMC Assistant
                                </h3>
                                <p className="text-[11px] text-white/70">Art Medical Center</p>
                            </div>
                        </div>
                        <button
                            onClick={() => setIsOpen(false)}
                            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                            aria-label="Close chat"
                        >
                            <X size={16} className="text-white" />
                        </button>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-[200px] max-h-[400px]">
                        {messages.map((msg, i) => (
                            <div
                                key={i}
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
                                    {msg.content.split('\n').map((line, j) => (
                                        <span key={j}>
                                            {line}
                                            {j < msg.content.split('\n').length - 1 && <br />}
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
                                        <span className="text-xs text-gray-400">Thinking...</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div ref={messagesEndRef} />
                    </div>

                    {/* Disclaimer */}
                    <div className="px-4 py-1.5 text-center border-t border-gray-100">
                        <p className="text-[10px] text-gray-400 leading-tight">
                            AI assistant — for guidance only. Contact the clinic for personalized
                            advice.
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
                                placeholder="Napisz wiadomość..."
                                disabled={loading}
                                maxLength={2000}
                                className="flex-1 bg-transparent text-sm text-gray-800 placeholder-gray-400 outline-none py-1.5"
                            />
                            <button
                                onClick={sendMessage}
                                disabled={!input.trim() || loading}
                                className="w-8 h-8 rounded-lg bg-purple-600 hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center transition-colors shrink-0"
                                aria-label="Send message"
                            >
                                <Send size={14} className="text-white" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Floating Button */}
            <button
                onClick={isOpen ? () => setIsOpen(false) : handleOpen}
                className="fixed bottom-4 right-4 sm:right-6 z-[9999] w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 hover:scale-105 active:scale-95"
                style={{
                    background:
                        'linear-gradient(135deg, rgba(var(--primary-rgb, 88, 28, 135), 1), rgba(var(--primary-rgb, 88, 28, 135), 0.85))',
                }}
                aria-label={isOpen ? 'Close chat' : 'Open chat'}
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
