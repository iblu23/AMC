'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { MessageCircle, X, Send, Shield, Bot, User, Headphones, Minimize2 } from 'lucide-react';
import { MOTION_EASING } from '@/motion/tokens';
import type { ChatMessage } from '@/domains/medical-travel/types';

const INITIAL_MESSAGES: ChatMessage[] = [
    {
        id: 'welcome',
        threadId: 'main',
        senderId: 'ai-concierge',
        senderType: 'ai',
        content:
            'Welcome to your personal medical travel concierge. I can assist with procedure inquiries, travel logistics, accommodation arrangements, and post-operative care coordination. How may I help you today?',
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
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const scrollToBottom = useCallback(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, []);

    useEffect(() => {
        if (isOpen) scrollToBottom();
    }, [messages, isOpen, scrollToBottom]);

    const sendMessage = useCallback(() => {
        if (!input.trim()) return;

        const userMessage: ChatMessage = {
            id: `user-${Date.now()}`,
            threadId: 'main',
            senderId: 'patient',
            senderType: 'patient',
            content: input.trim(),
            contentType: 'text',
            timestamp: new Date().toISOString(),
            encrypted: true,
            read: true,
        };

        setMessages((prev) => [...prev, userMessage]);
        setInput('');
        setIsTyping(true);

        // Simulated AI response
        setTimeout(
            () => {
                const aiResponse: ChatMessage = {
                    id: `ai-${Date.now()}`,
                    threadId: 'main',
                    senderId: 'ai-concierge',
                    senderType: 'ai',
                    content: getAIResponse(input.trim()),
                    contentType: 'text',
                    timestamp: new Date().toISOString(),
                    encrypted: true,
                    read: false,
                };
                setMessages((prev) => [...prev, aiResponse]);
                setIsTyping(false);
            },
            1500 + Math.random() * 1000
        );
    }, [input]);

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
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                        onClick={() => setIsOpen(true)}
                        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-[var(--beige-richest-hex,#cea277)] to-[#b8925e] text-white shadow-2xl shadow-[var(--beige-richest-hex,#cea277)]/20 flex items-center justify-center hover:scale-105 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--beige-richest-hex,#cea277)] focus-visible:ring-offset-2"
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
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={
                            isMinimized
                                ? { opacity: 1, y: 0, scale: 1, height: 60 }
                                : { opacity: 1, y: 0, scale: 1, height: 'auto' }
                        }
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        transition={{ duration: 0.3, ease: MOTION_EASING.standard }}
                        className="fixed bottom-6 right-6 z-50 w-[380px] max-w-[calc(100vw-2rem)] rounded-2xl overflow-hidden shadow-2xl border border-foreground/10"
                        style={{
                            boxShadow:
                                '0 25px 60px -12px rgba(0,0,0,0.15), 0 12px 28px -8px rgba(0,0,0,0.08)',
                        }}
                        role="dialog"
                        aria-label={t('medicalTravel.chat.title')}
                    >
                        {/* Header */}
                        <div className="bg-gradient-to-r from-[var(--beige-richest-hex,#cea277)] to-[#b8925e] px-4 py-3 flex items-center justify-between">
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
                                    className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                                    aria-label={isMinimized ? 'Expand' : 'Minimize'}
                                >
                                    <Minimize2 className="w-4 h-4 text-white" />
                                </button>
                                <button
                                    onClick={() => setIsOpen(false)}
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

// AI response simulation based on keywords
function getAIResponse(input: string): string {
    const lower = input.toLowerCase();

    if (lower.includes('rhinoplasty') || lower.includes('nose')) {
        return 'Rhinoplasty is one of our most sought-after procedures. Our board-certified surgeons specialize in both functional and aesthetic rhinoplasty. The typical stay is 7-10 days post-surgery. Would you like me to outline the complete treatment timeline?';
    }
    if (lower.includes('cost') || lower.includes('price') || lower.includes('how much')) {
        return 'Treatment costs vary based on procedure complexity and your personalized care plan. Our medical travel packages include surgical fees, accommodation, ground transport, and concierge services. I can prepare a detailed cost estimate once we complete the medical assessment phase.';
    }
    if (lower.includes('flight') || lower.includes('travel') || lower.includes('transport')) {
        return 'We coordinate premium travel arrangements including business/first-class flights, VIP ground transport, and luxury accommodation within 15 minutes of your clinic. All transfers include a dedicated driver and medical contingency buffer time.';
    }
    if (lower.includes('recovery') || lower.includes('after') || lower.includes('post')) {
        return 'Our post-operative care includes 24/7 nursing access, daily physician check-ups, and a dedicated recovery concierge. Your accommodation is equipped with hospital-grade amenities. I can share a detailed recovery timeline for your specific procedure.';
    }
    if (lower.includes('human') || lower.includes('coordinator') || lower.includes('speak')) {
        return "I'll connect you with a dedicated medical travel coordinator right away. Our team is available 24/7 across all time zones. You'll receive a direct encrypted communication line within the next 60 seconds.";
    }

    return "Thank you for your inquiry. I can assist with procedure information, travel logistics, accommodation arrangements, visa requirements, and post-operative care planning. Could you tell me more about what specific aspect of your medical travel you'd like to explore?";
}
