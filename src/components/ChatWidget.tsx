import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence, useDragControls, useMotionValue } from 'framer-motion';
import { X, Phone, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

const DEFAULT_WELCOME =
    "Welcome to the Art Medical Center International Patient Concierge! I'm here to help you plan your medical journey with confidence. How can I help you today?";

const QUICK_ACTIONS = [
    { label: 'Cost Estimate', prompt: 'How much does rhinoplasty cost at Art Medical Center?' },
    { label: 'Flight Planning', prompt: 'What are the best flight options to get to Szczecin?' },
    {
        label: 'Recovery Timeline',
        prompt: 'How long should I stay in Szczecin after breast augmentation?',
    },
    { label: 'Packing List', prompt: 'What should I pack for my surgery trip?' },
    {
        label: 'Consultation',
        prompt: 'How can I schedule a private consultation with the clinic?',
    },
    {
        label: 'Companion Info',
        prompt: 'What arrangements are available for my companion or caregiver?',
    },
];

interface ChatMessage {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: number;
}

interface ChatbotStatus {
    enabled: boolean;
    provider?: 'huggingface';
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
    const triggerRef = useRef<HTMLButtonElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const dragControls = useDragControls();
    const dragX = useMotionValue(0);
    const [dragConstraints, setDragConstraints] = useState({ left: -320, right: 0 });
    const sendMessageRef = useRef<(messageText?: string) => Promise<void>>(null!);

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

    useEffect(() => {
        let frameId: number | null = null;

        const updateDragConstraints = () => {
            if (typeof window === 'undefined') return;

            const activeWidth = isOpen
                ? (panelRef.current?.offsetWidth ?? 420)
                : (triggerRef.current?.offsetWidth ?? 220);

            const maxTravelLeft = Math.max(0, window.innerWidth - activeWidth - 48);
            const nextConstraints = { left: -maxTravelLeft, right: 0 };

            setDragConstraints((prev) =>
                prev.left === nextConstraints.left && prev.right === nextConstraints.right
                    ? prev
                    : nextConstraints
            );

            const currentX = dragX.get();
            if (currentX < nextConstraints.left) {
                dragX.set(nextConstraints.left);
            } else if (currentX > nextConstraints.right) {
                dragX.set(nextConstraints.right);
            }
        };

        const scheduleUpdate = () => {
            if (frameId !== null) return;
            frameId = window.requestAnimationFrame(() => {
                frameId = null;
                updateDragConstraints();
            });
        };

        scheduleUpdate();
        window.addEventListener('resize', scheduleUpdate, { passive: true });

        const resizeObserver =
            typeof ResizeObserver !== 'undefined'
                ? new ResizeObserver(() => {
                      scheduleUpdate();
                  })
                : null;
        if (resizeObserver) {
            if (panelRef.current) resizeObserver.observe(panelRef.current);
            if (triggerRef.current) resizeObserver.observe(triggerRef.current);
        }

        return () => {
            window.removeEventListener('resize', scheduleUpdate);
            resizeObserver?.disconnect();
            if (frameId !== null) {
                window.cancelAnimationFrame(frameId);
            }
        };
    }, [dragX, isOpen]);

    const handleDragStart = useCallback(
        (event: React.PointerEvent<HTMLElement>) => {
            dragControls.start(event);
        },
        [dragControls]
    );

    const handleQuickAction = useCallback(
        (prompt: string) => {
            if (loading) return;
            setInput(prompt);
            void sendMessageRef.current?.(prompt);
        },
        [loading]
    );

    const formatMarkdown = useCallback(
        (text: string) =>
            text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br/>'),
        []
    );

    // Add welcome message when first opened
    const handleOpen = useCallback(() => {
        setIsOpen(true);
        if (messages.length === 0) {
            setMessages([
                {
                    id: 'welcome',
                    role: 'assistant',
                    content: welcomeMessage,
                    timestamp: Date.now(),
                },
            ]);
        }
    }, [messages.length, welcomeMessage]);

    const sendMessage = async (messageText?: string) => {
        const trimmed = (messageText ?? input).trim();
        if (!trimmed || loading) return;

        // If AI is not enabled, show fallback after user types
        if (!aiEnabled) {
            setMessages((prev) => [
                ...prev,
                {
                    id: `user-${Date.now()}`,
                    role: 'user',
                    content: trimmed,
                    timestamp: Date.now(),
                },
                {
                    id: `assistant-${Date.now()}-fallback`,
                    role: 'assistant',
                    content: t(
                        'chatbot.fallbackMessage',
                        'Dziękuję za wiadomość! Nasz asystent AI jest w trakcie konfiguracji. W międzyczasie prosimy o kontakt:\n\n📞 +48 797 702 401\n📧 amc@artmedicalcenter.com\n📍 ul. Langiewicza 28/U1, Szczecin\n\nOdpowiemy najszybciej jak to możliwe!'
                    ),
                    timestamp: Date.now(),
                },
            ]);
            setInput('');
            return;
        }

        const userMessage: ChatMessage = {
            id: `user-${Date.now()}`,
            role: 'user',
            content: trimmed,
            timestamp: Date.now(),
        };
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
                    source: 'frontend_chatbot',
                    conversationHistory: updatedMessages.filter(
                        (m) => m.role === 'user' || m.role === 'assistant'
                    ),
                }),
            });

            const data = await response.json();

            if (data.success && data.data?.reply) {
                setMessages((prev) => [
                    ...prev,
                    {
                        id: `assistant-${Date.now()}`,
                        role: 'assistant',
                        content: data.data.reply,
                        timestamp: Date.now(),
                    },
                ]);
            } else {
                setMessages((prev) => [
                    ...prev,
                    {
                        id: `assistant-${Date.now()}-error`,
                        role: 'assistant',
                        content:
                            data.error ||
                            t(
                                'chatbot.errors.sendFailed',
                                'Przepraszam, wystąpił błąd. Proszę spróbować ponownie.'
                            ),
                        timestamp: Date.now(),
                    },
                ]);
            }
        } catch {
            setMessages((prev) => [
                ...prev,
                {
                    id: `assistant-${Date.now()}-unavailable`,
                    role: 'assistant',
                    content: t(
                        'chatbot.errors.unavailable',
                        'Przepraszam, nie mogę teraz odpowiedzieć. Proszę spróbować później lub skontaktować się z kliniką bezpośrednio.'
                    ),
                    timestamp: Date.now(),
                },
            ]);
        } finally {
            setLoading(false);
        }
    };

    // Keep ref in sync so handleQuickAction always calls the latest version
    sendMessageRef.current = sendMessage;

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const MessageBubble = ({ message }: { message: ChatMessage }) => (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
        >
            <div
                className={`max-w-[85%] rounded-2xl px-5 py-3 text-sm leading-relaxed ${
                    message.role === 'user' ? 'rounded-br-md' : 'rounded-bl-md'
                }`}
                style={
                    message.role === 'user'
                        ? {
                              background: 'linear-gradient(135deg, #2d202c 0%, #3d2d3c 100%)',
                              color: '#fff',
                          }
                        : {
                              background:
                                  'linear-gradient(135deg, rgba(255,255,255,0.8) 0%, rgba(250,236,216,0.4) 100%)',
                              border: '1px solid rgba(206, 162, 119, 0.15)',
                              color: '#2d202c',
                          }
                }
                dangerouslySetInnerHTML={{ __html: formatMarkdown(message.content) }}
            />
        </motion.div>
    );

    return (
        <>
            <AnimatePresence>
                {!isOpen && (
                    <motion.button
                        ref={triggerRef}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        drag="x"
                        dragControls={dragControls}
                        dragListener={false}
                        dragConstraints={dragConstraints}
                        dragElastic={0}
                        dragMomentum={false}
                        type="button"
                        onPointerDown={handleDragStart}
                        onClick={handleOpen}
                        className="fixed bottom-6 right-6 z-[9999] flex cursor-grab items-center gap-3 rounded-full px-6 py-4 shadow-2xl transition-all duration-300 hover:scale-105 active:cursor-grabbing"
                        style={{
                            x: dragX,
                            background: 'linear-gradient(135deg, #2d202c 0%, #3d2d3c 100%)',
                            color: '#fff',
                            boxShadow: '0 8px 30px rgba(45, 32, 44, 0.4)',
                        }}
                        aria-label={t('chatbot.actions.open', 'Otwórz czat')}
                    >
                        <span className="text-lg">✦</span>
                        <span className="text-sm font-medium tracking-wide">AI AMC Concierge</span>
                    </motion.button>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        ref={panelRef}
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        transition={{ duration: 0.3 }}
                        drag="x"
                        dragControls={dragControls}
                        dragListener={false}
                        dragConstraints={dragConstraints}
                        dragElastic={0}
                        dragMomentum={false}
                        className="fixed bottom-6 right-6 z-[9999] flex flex-col w-[420px] max-w-[calc(100vw-2rem)] h-[600px] max-h-[calc(100vh-4rem)] rounded-2xl shadow-2xl overflow-hidden"
                        style={{
                            x: dragX,
                            background: 'linear-gradient(180deg, #faf6f0 0%, #f5efe6 100%)',
                            border: '1px solid rgba(206, 162, 119, 0.2)',
                            boxShadow:
                                '0 20px 60px rgba(45, 32, 44, 0.2), 0 0 0 1px rgba(206, 162, 119, 0.1)',
                        }}
                    >
                        <div
                            onPointerDown={handleDragStart}
                            className="flex cursor-grab items-center justify-between px-6 py-4 flex-shrink-0 active:cursor-grabbing"
                            style={{
                                background: 'linear-gradient(135deg, #2d202c 0%, #3d2d3c 100%)',
                                borderBottom: '1px solid rgba(206, 162, 119, 0.3)',
                            }}
                        >
                            <div>
                                <h3 className="text-sm font-semibold text-white tracking-wide">
                                    ✦ AI AMC Concierge
                                </h3>
                                <p
                                    className="text-[10px] uppercase tracking-widest"
                                    style={{ color: 'rgba(206, 162, 119, 0.8)' }}
                                >
                                    Art Medical Center · Szczecin
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                onPointerDown={(event) => event.stopPropagation()}
                                className="text-white/60 hover:text-white transition-colors text-lg"
                                aria-label={t('chatbot.actions.close', 'Zamknij czat')}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {!aiEnabled && (
                            <div className="flex items-center gap-3 px-4 py-2 bg-amber-50 border-b border-transparent text-xs">
                                <a
                                    href="tel:+48797702401"
                                    className="flex items-center gap-1 text-amber-700 hover:text-amber-900 transition-colors"
                                >
                                    <Phone size={12} />
                                    <span>+48 797 702 401</span>
                                </a>
                                <span className="text-amber-300">|</span>
                                <a
                                    href="https://maps.app.goo.gl/V5FgDxJNRsyiVxZk8"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-1 text-amber-700 hover:text-amber-900 transition-colors"
                                >
                                    <MapPin size={12} />
                                    <span>Szczecin</span>
                                </a>
                            </div>
                        )}

                        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
                            {messages.map((msg) => (
                                <MessageBubble key={msg.id} message={msg} />
                            ))}

                            {loading && (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="flex justify-start"
                                >
                                    <div
                                        className="rounded-2xl rounded-bl-md px-5 py-3 text-sm"
                                        style={{
                                            background: 'rgba(255,255,255,0.6)',
                                            border: '1px solid rgba(206, 162, 119, 0.1)',
                                            color: 'rgba(45, 32, 44, 0.5)',
                                        }}
                                    >
                                        <span className="inline-flex gap-1">
                                            <span className="w-1.5 h-1.5 rounded-full bg-[#cea277] animate-pulse" />
                                            <span className="w-1.5 h-1.5 rounded-full bg-[#cea277] animate-pulse delay-100" />
                                            <span className="w-1.5 h-1.5 rounded-full bg-[#cea277] animate-pulse delay-200" />
                                        </span>
                                    </div>
                                </motion.div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {messages.length <= 2 && (
                            <div className="px-4 pb-2 flex flex-wrap gap-2">
                                {QUICK_ACTIONS.map((action) => (
                                    <button
                                        key={action.label}
                                        type="button"
                                        onClick={() => handleQuickAction(action.prompt)}
                                        className="rounded-full px-3 py-1.5 text-[11px] font-medium transition-all duration-200 hover:scale-105"
                                        style={{
                                            background: 'rgba(255,255,255,0.7)',
                                            border: '1px solid rgba(206, 162, 119, 0.2)',
                                            color: '#2d202c',
                                        }}
                                    >
                                        {action.label}
                                    </button>
                                ))}
                            </div>
                        )}

                        <div
                            className="flex items-center gap-3 px-4 py-3 flex-shrink-0"
                            style={{ borderTop: '1px solid rgba(206, 162, 119, 0.15)' }}
                        >
                            <input
                                ref={inputRef}
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder={t(
                                    'chatbot.placeholder',
                                    'Ask about costs, flights, recovery...'
                                )}
                                disabled={loading}
                                maxLength={2000}
                                className="flex-1 bg-white/60 rounded-full px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-2 focus:ring-[#cea277]/30"
                                style={{
                                    border: '1px solid rgba(206, 162, 119, 0.15)',
                                    color: '#2d202c',
                                }}
                            />
                            <button
                                type="button"
                                onClick={() => void sendMessage()}
                                disabled={!input.trim() || loading}
                                className="flex items-center justify-center w-10 h-10 rounded-full transition-all duration-200 disabled:opacity-40"
                                style={{
                                    background: 'linear-gradient(135deg, #2d202c 0%, #3d2d3c 100%)',
                                    color: '#fff',
                                }}
                                aria-label={t('chatbot.actions.send', 'Wyślij wiadomość')}
                            >
                                ↑
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
