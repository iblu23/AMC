'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence, useDragControls, useMotionValue } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { MessageCircle, X, Send, Shield, Bot, User, Headphones, Minimize2 } from 'lucide-react';
import { MOTION_EASING } from '@/motion/tokens';
import type { ChatMessage } from '@/domains/medical-travel/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

type ChatbotStatus = {
    enabled: boolean;
    welcomeMessage: string | null;
};

const DEFAULT_WELCOME_MESSAGE =
    'Welcome to your personal medical travel concierge. I can assist with procedure inquiries, travel logistics, accommodation arrangements, and post-operative care coordination. How may I help you today?';

const INITIAL_MESSAGES: ChatMessage[] = [
    {
        id: 'welcome',
        threadId: 'main',
        senderId: 'ai-concierge',
        senderType: 'ai',
        content: DEFAULT_WELCOME_MESSAGE,
        contentType: 'text',
        timestamp: new Date().toISOString(),
        encrypted: true,
        read: true,
    },
];

export function ConciergeChat() {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [status, setStatus] = useState<ChatbotStatus | null>(null);
    const [sessionId] = useState(
        () => `medical_travel_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
    );
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const dragControls = useDragControls();
    const dragX = useMotionValue(0);
    const [dragConstraints, setDragConstraints] = useState({ left: -320, right: 0 });

    const aiEnabled = status?.enabled ?? false;

    useEffect(() => {
        const checkStatus = async () => {
            try {
                const response = await fetch(`${API_BASE_URL}/chatbot/status`, {
                    headers: { 'X-Requested-With': 'XMLHttpRequest' },
                });
                if (!response.ok) return;

                const payload = (await response.json()) as {
                    success?: boolean;
                    data?: ChatbotStatus;
                };
                if (payload.success && payload.data) {
                    setStatus(payload.data);
                }
            } catch {
                setStatus({ enabled: false, welcomeMessage: null });
            }
        };

        checkStatus();
    }, []);

    useEffect(() => {
        const welcomeMessage = status?.welcomeMessage?.trim() || DEFAULT_WELCOME_MESSAGE;
        setMessages((prev) => {
            if (prev.length === 0) {
                return [
                    {
                        id: 'welcome',
                        threadId: 'main',
                        senderId: 'ai-concierge',
                        senderType: 'ai',
                        content: welcomeMessage,
                        contentType: 'text',
                        timestamp: new Date().toISOString(),
                        encrypted: true,
                        read: true,
                    },
                ];
            }

            if (prev[0]?.id !== 'welcome') return prev;

            const first = prev[0];
            if (first.content === welcomeMessage) return prev;

            return [{ ...first, content: welcomeMessage }, ...prev.slice(1)];
        });
    }, [status?.welcomeMessage]);

    const scrollToBottom = useCallback(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, []);

    useEffect(() => {
        if (isOpen) scrollToBottom();
    }, [messages, isOpen, scrollToBottom]);

    useEffect(() => {
        let frameId: number | null = null;

        const updateDragConstraints = () => {
            if (typeof window === 'undefined') return;

            const activeWidth = isOpen
                ? (panelRef.current?.offsetWidth ?? 380)
                : (triggerRef.current?.offsetWidth ?? 56);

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

    const sendMessage = useCallback(async () => {
        if (!input.trim()) return;

        const messageText = input.trim();

        const userMessage: ChatMessage = {
            id: `user-${Date.now()}`,
            threadId: 'main',
            senderId: 'patient',
            senderType: 'patient',
            content: messageText,
            contentType: 'text',
            timestamp: new Date().toISOString(),
            encrypted: true,
            read: true,
        };

        const updatedMessages = [...messages, userMessage];
        setMessages(updatedMessages);
        setInput('');
        setIsTyping(true);

        if (!aiEnabled) {
            const fallbackMessage: ChatMessage = {
                id: `ai-${Date.now()}`,
                threadId: 'main',
                senderId: 'ai-concierge',
                senderType: 'ai',
                content:
                    'Our AI AMC Concierge is temporarily unavailable. Please continue with your medical travel form and our coordinator team will follow up with priority support.',
                contentType: 'text',
                timestamp: new Date().toISOString(),
                encrypted: true,
                read: false,
            };
            setMessages((prev) => [...prev, fallbackMessage]);
            setIsTyping(false);
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/chatbot/message`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: JSON.stringify({
                    message: messageText,
                    sessionId,
                    source: 'frontend_chatbot',
                    mode: 'chat',
                    conversationHistory: updatedMessages.map((msg) => ({
                        role: msg.senderType === 'patient' ? 'user' : 'assistant',
                        content: msg.content,
                    })),
                }),
            });

            const payload = (await response.json()) as {
                success?: boolean;
                data?: { reply?: string };
                error?: string;
            };

            const aiText =
                payload.success && payload.data?.reply
                    ? payload.data.reply
                    : payload.error ||
                      'I apologize, but I could not process that request right now. Please try again in a moment.';

            const aiResponse: ChatMessage = {
                id: `ai-${Date.now()}`,
                threadId: 'main',
                senderId: 'ai-concierge',
                senderType: 'ai',
                content: aiText,
                contentType: 'text',
                timestamp: new Date().toISOString(),
                encrypted: true,
                read: false,
            };
            setMessages((prev) => [...prev, aiResponse]);
        } catch {
            const errorResponse: ChatMessage = {
                id: `ai-${Date.now()}`,
                threadId: 'main',
                senderId: 'ai-concierge',
                senderType: 'ai',
                content:
                    'The AI AMC Concierge is currently unreachable. Please try again shortly, or continue your request and our team will assist directly.',
                contentType: 'text',
                timestamp: new Date().toISOString(),
                encrypted: true,
                read: false,
            };
            setMessages((prev) => [...prev, errorResponse]);
        } finally {
            setIsTyping(false);
        }
    }, [aiEnabled, input, messages, sessionId]);

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        },
        [sendMessage]
    );

    return (
        <>
            {/* Chat Trigger Button */}
            <AnimatePresence>
                {!isOpen && (
                    <motion.button
                        ref={triggerRef}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                        drag="x"
                        dragControls={dragControls}
                        dragListener={false}
                        dragConstraints={dragConstraints}
                        dragElastic={0}
                        dragMomentum={false}
                        onPointerDown={handleDragStart}
                        onClick={() => setIsOpen(true)}
                        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-[var(--beige-richest-hex,#cea277)] to-[#b8925e] text-white shadow-2xl shadow-[var(--beige-richest-hex,#cea277)]/20 flex cursor-grab items-center justify-center hover:scale-105 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--beige-richest-hex,#cea277)] focus-visible:ring-offset-2 active:cursor-grabbing"
                        style={{ x: dragX }}
                        aria-label={t('medicalTravel.chat.openChat')}
                    >
                        <MessageCircle className="w-6 h-6" />
                        {/* Pulse indicator */}
                        <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-green-500 border-2 border-white">
                            <span className="absolute inset-0 rounded-full bg-green-400 animate-ping opacity-75" />
                        </span>
                    </motion.button>
                )}
            </AnimatePresence>

            {/* Chat Panel */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        ref={panelRef}
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={
                            isMinimized
                                ? { opacity: 1, y: 0, scale: 1, height: 60 }
                                : { opacity: 1, y: 0, scale: 1, height: 'auto' }
                        }
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        transition={{ duration: 0.3, ease: MOTION_EASING.standard }}
                        drag="x"
                        dragControls={dragControls}
                        dragListener={false}
                        dragConstraints={dragConstraints}
                        dragElastic={0}
                        dragMomentum={false}
                        className="fixed bottom-6 right-6 z-50 w-[380px] max-w-[calc(100vw-2rem)] rounded-2xl overflow-hidden shadow-2xl border border-foreground/10"
                        style={{
                            x: dragX,
                            boxShadow:
                                '0 25px 60px -12px rgba(0,0,0,0.15), 0 12px 28px -8px rgba(0,0,0,0.08)',
                        }}
                        role="dialog"
                        aria-label={t('medicalTravel.chat.title')}
                    >
                        {/* Header */}
                        <div
                            onPointerDown={handleDragStart}
                            className="bg-gradient-to-r from-[var(--beige-richest-hex,#cea277)] to-[#b8925e] px-4 py-3 flex cursor-grab items-center justify-between active:cursor-grabbing"
                        >
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                                    <Headphones className="w-4 h-4 text-white" />
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-white">
                                        {t('medicalTravel.chat.title')}
                                    </p>
                                    <p className="text-[10px] text-white/70 flex items-center gap-1">
                                        <Shield className="w-2.5 h-2.5" />
                                        {t('medicalTravel.chat.encrypted')}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => setIsMinimized(!isMinimized)}
                                    onPointerDown={(event) => event.stopPropagation()}
                                    className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                                    aria-label={isMinimized ? 'Expand' : 'Minimize'}
                                >
                                    <Minimize2 className="w-4 h-4 text-white" />
                                </button>
                                <button
                                    onClick={() => setIsOpen(false)}
                                    onPointerDown={(event) => event.stopPropagation()}
                                    className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                                    aria-label={t('medicalTravel.chat.close')}
                                >
                                    <X className="w-4 h-4 text-white" />
                                </button>
                            </div>
                        </div>

                        {/* Messages */}
                        {!isMinimized && (
                            <>
                                <div className="h-[360px] overflow-y-auto p-4 space-y-3 bg-gradient-to-b from-white/80 via-white/70 to-white/60 dark:from-gray-900/80 dark:via-gray-900/70 dark:to-gray-900/60 backdrop-blur-xl">
                                    {messages.map((msg) => (
                                        <motion.div
                                            key={msg.id}
                                            initial={{ opacity: 0, y: 8 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ duration: 0.2 }}
                                            className={`flex gap-2 ${msg.senderType === 'patient' ? 'justify-end' : 'justify-start'}`}
                                        >
                                            {msg.senderType !== 'patient' && (
                                                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[var(--beige-richest-hex,#cea277)]/20 to-[var(--beige-cashmere-hex,#f0e8ef)]/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                                                    <Bot className="w-3.5 h-3.5 text-[var(--beige-richest-hex,#cea277)]" />
                                                </div>
                                            )}
                                            <div
                                                className={`max-w-[75%] px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed ${
                                                    msg.senderType === 'patient'
                                                        ? 'bg-gradient-to-br from-[var(--beige-richest-hex,#cea277)] to-[#b8925e] text-white rounded-br-md'
                                                        : 'bg-white/50 dark:bg-white/10 text-foreground border border-foreground/5 rounded-bl-md'
                                                }`}
                                            >
                                                {msg.content}
                                            </div>
                                            {msg.senderType === 'patient' && (
                                                <div className="w-7 h-7 rounded-full bg-foreground/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                                                    <User className="w-3.5 h-3.5 text-foreground/60" />
                                                </div>
                                            )}
                                        </motion.div>
                                    ))}

                                    {/* Typing indicator */}
                                    {isTyping && (
                                        <motion.div
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            className="flex gap-2"
                                        >
                                            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[var(--beige-richest-hex,#cea277)]/20 to-[var(--beige-cashmere-hex,#f0e8ef)]/30 flex items-center justify-center flex-shrink-0">
                                                <Bot className="w-3.5 h-3.5 text-[var(--beige-richest-hex,#cea277)]" />
                                            </div>
                                            <div className="bg-white/50 dark:bg-white/10 border border-foreground/5 rounded-2xl rounded-bl-md px-4 py-3 flex items-center gap-1">
                                                {[0, 1, 2].map((i) => (
                                                    <motion.div
                                                        key={i}
                                                        className="w-1.5 h-1.5 rounded-full bg-[var(--beige-richest-hex,#cea277)]"
                                                        animate={{ y: [0, -4, 0] }}
                                                        transition={{
                                                            duration: 0.6,
                                                            repeat: Infinity,
                                                            delay: i * 0.15,
                                                        }}
                                                    />
                                                ))}
                                            </div>
                                        </motion.div>
                                    )}

                                    <div ref={messagesEndRef} />
                                </div>

                                {/* Input */}
                                <div className="p-3 bg-white/60 dark:bg-gray-900/60 backdrop-blur-xl border-t border-foreground/5">
                                    <div className="flex items-center gap-2">
                                        <input
                                            ref={inputRef}
                                            type="text"
                                            value={input}
                                            onChange={(e) => setInput(e.target.value)}
                                            onKeyDown={handleKeyDown}
                                            placeholder={t('medicalTravel.chat.placeholder')}
                                            className="flex-1 bg-white/40 dark:bg-white/5 rounded-xl px-4 py-2.5 text-sm text-foreground placeholder:text-foreground/30 border border-foreground/8 focus:outline-none focus:ring-2 focus:ring-[var(--beige-richest-hex,#cea277)]/30 focus:border-[var(--beige-richest-hex,#cea277)]/40"
                                            aria-label={t('medicalTravel.chat.inputLabel')}
                                        />
                                        <motion.button
                                            onClick={sendMessage}
                                            disabled={!input.trim()}
                                            className={`p-2.5 rounded-xl transition-colors ${
                                                input.trim()
                                                    ? 'bg-gradient-to-br from-[var(--beige-richest-hex,#cea277)] to-[#b8925e] text-white shadow-md'
                                                    : 'bg-foreground/5 text-foreground/20'
                                            }`}
                                            whileHover={input.trim() ? { scale: 1.05 } : {}}
                                            whileTap={input.trim() ? { scale: 0.95 } : {}}
                                            aria-label={t('medicalTravel.chat.send')}
                                        >
                                            <Send className="w-4 h-4" />
                                        </motion.button>
                                    </div>
                                </div>
                            </>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
