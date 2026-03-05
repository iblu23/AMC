'use client';

import { useState, useRef, useEffect, useCallback, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    PROCEDURES,
    CLINIC_INFO,
    TRAVEL_LOGISTICS,
    PACKING_CHECKLIST,
    type ProcedureRecoveryInfo,
} from './internationalData';

interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: number;
}

const QUICK_ACTIONS = [
    { label: 'Cost Estimate', prompt: 'How much does rhinoplasty cost?' },
    { label: 'Flight Planning', prompt: 'What are the best flight options to get to Szczecin?' },
    {
        label: 'Recovery Timeline',
        prompt: 'How long should I stay in Szczecin after breast augmentation?',
    },
    { label: 'Packing List', prompt: 'What should I pack for my surgery trip?' },
    {
        label: 'Seasonal Advice',
        prompt: 'When is the best time of year to schedule my surgery trip?',
    },
    {
        label: 'Companion Info',
        prompt: 'What arrangements are available for my companion or caregiver?',
    },
];

function findProcedureMatch(input: string): ProcedureRecoveryInfo | null {
    const lower = input.toLowerCase();
    const keywords: Record<string, string[]> = {
        Rhinoplasty: ['rhinoplasty', 'nose', 'nasal', 'nase'],
        'Breast Augmentation': ['breast', 'augmentation', 'implant', 'brust'],
        Abdominoplasty: ['abdominoplasty', 'tummy', 'tuck', 'bauch'],
        Facelift: ['facelift', 'face lift', 'rhytidectomy', 'gesicht'],
        Blepharoplasty: ['blepharoplasty', 'eyelid', 'eye lid', 'lid'],
        Liposuction: ['liposuction', 'lipo', 'fat removal', 'fettabsaugung'],
    };

    for (const [name, terms] of Object.entries(keywords)) {
        if (terms.some((t) => lower.includes(t))) {
            return PROCEDURES.find((p) => p.name === name) || null;
        }
    }
    return null;
}

function generateResponse(input: string): string {
    const lower = input.toLowerCase();
    const proc = findProcedureMatch(input);

    // Cost / pricing queries
    if (
        lower.includes('cost') ||
        lower.includes('price') ||
        lower.includes('how much') ||
        lower.includes('kosten') ||
        lower.includes('preis')
    ) {
        if (proc) {
            return (
                `**${proc.nameEn}** at Art Medical Center:\n\n` +
                `• **EUR:** €${proc.priceRangeEUR[0].toLocaleString()}–€${proc.priceRangeEUR[1].toLocaleString()}\n` +
                `• **GBP:** £${proc.priceRangeGBP[0].toLocaleString()}–£${proc.priceRangeGBP[1].toLocaleString()}\n` +
                `• **USD:** $${proc.priceRangeUSD[0].toLocaleString()}–$${proc.priceRangeUSD[1].toLocaleString()}\n` +
                `• **PLN:** ${proc.priceRangePLN[0].toLocaleString()}–${proc.priceRangePLN[1].toLocaleString()} zł\n\n` +
                `This includes all consultations, surgery, and standard post-operative care. ` +
                `These prices represent savings of 50–70% compared to Western European or US clinics.\n\n` +
                `Would you like to know about recovery time or accommodation options?`
            );
        }
        return (
            `Here are our indicative price ranges (EUR):\n\n` +
            PROCEDURES.map(
                (p) =>
                    `• **${p.nameEn}:** €${p.priceRangeEUR[0].toLocaleString()}–€${p.priceRangeEUR[1].toLocaleString()}`
            ).join('\n') +
            `\n\nAll prices include consultations, surgery, and post-operative care. ` +
            `Which procedure would you like to know more about?`
        );
    }

    // Flight / travel queries
    if (
        lower.includes('flight') ||
        lower.includes('fly') ||
        lower.includes('travel') ||
        lower.includes('airport') ||
        lower.includes('flug')
    ) {
        return (
            `**Getting to Szczecin for Your Surgery:**\n\n` +
            `✈️ **Szczecin-Goleniów Airport (SZZ)** — just ${TRAVEL_LOGISTICS.szczecin.fromGoleniow.distance} from the clinic (${TRAVEL_LOGISTICS.szczecin.fromGoleniow.drive} drive)\n` +
            `${TRAVEL_LOGISTICS.flights.goleniow.map((f) => `  • ${f.route} — ${f.airlines.join(', ')} (${f.frequency})`).join('\n')}\n\n` +
            `✈️ **Berlin Brandenburg (BER)** — ${TRAVEL_LOGISTICS.szczecin.fromBerlin.distance} from Szczecin (${TRAVEL_LOGISTICS.szczecin.fromBerlin.drive} drive)\n` +
            `${TRAVEL_LOGISTICS.flights.berlin.map((f) => `  • ${f.route} — ${f.airlines.join(', ')} (${f.frequency})`).join('\n')}\n\n` +
            `**Travel Tips:**\n` +
            `• Book flights 4–8 weeks in advance for best prices\n` +
            `• Schedule arrival at least 1 day before surgery\n` +
            `• We arrange airport transfers for all international patients\n` +
            `• From Berlin, private car transfer takes about ${TRAVEL_LOGISTICS.szczecin.fromBerlin.drive}\n\n` +
            `Would you like help with timing your trip around a specific procedure?`
        );
    }

    // Recovery / stay duration queries
    if (
        lower.includes('recovery') ||
        lower.includes('stay') ||
        lower.includes('how long') ||
        lower.includes('healing') ||
        lower.includes('erholung')
    ) {
        if (proc) {
            return (
                `**${proc.nameEn} — Recovery & Stay Guide:**\n\n` +
                `📅 **Recommended stay in Szczecin:** ${proc.stayRecommendedDays} days\n` +
                `🔄 **Total recovery timeline:** ${proc.recoveryDays} days\n\n` +
                `**Healing Phases:**\n` +
                proc.healingPhases
                    .map((p) => `• **${p.phase}** (${p.duration}): ${p.description}`)
                    .join('\n') +
                `\n\n**Tip:** Plan your return flight for the afternoon/evening on day ${proc.stayRecommendedDays} to allow for a morning check-up before departure.\n\n` +
                `Would you like to know about accommodation options during your stay?`
            );
        }
        return (
            `Recovery varies by procedure. Here are recommended stays:\n\n` +
            PROCEDURES.map(
                (p) =>
                    `• **${p.nameEn}:** ${p.stayRecommendedDays} days (${p.recoveryDays}-day full recovery)`
            ).join('\n') +
            `\n\nWhich procedure are you considering? I can provide detailed healing milestones.`
        );
    }

    // Packing list
    if (
        lower.includes('pack') ||
        lower.includes('bring') ||
        lower.includes('checklist') ||
        lower.includes('einpacken')
    ) {
        let response = `**International Patient Packing Checklist:**\n\n`;
        response += `📋 **Essentials:**\n${PACKING_CHECKLIST.essentials.map((i) => `  • ${i}`).join('\n')}\n\n`;
        response += `🏥 **Post-Surgical Items:**\n${PACKING_CHECKLIST.postSurgical.map((i) => `  • ${i}`).join('\n')}\n\n`;
        response += `✨ **Comfort:**\n${PACKING_CHECKLIST.comfort.map((i) => `  • ${i}`).join('\n')}\n\n`;

        if (proc) {
            response += `\n**Specific for ${proc.nameEn}:**\n`;
            if (proc.name === 'Rhinoplasty')
                response += `  • Extra straw for drinking\n  • Button-front shirts only\n  • Saline nasal spray\n`;
            if (proc.name === 'Breast Augmentation')
                response += `  • Front-opening bras (at least 2)\n  • Button-front tops\n  • Small pillow for seatbelt padding\n`;
            if (proc.name === 'Abdominoplasty')
                response += `  • Very loose, high-waisted clothing\n  • Abdominal binder (if not provided)\n  • Slip-on shoes\n`;
            if (proc.name === 'Facelift')
                response += `  • Silk scarves for gentle covering\n  • Wide-brimmed hat for sun protection\n  • Button-front clothing\n`;
        }

        return response;
    }

    // Seasonal / timing
    if (
        lower.includes('season') ||
        lower.includes('time of year') ||
        lower.includes('when') ||
        lower.includes('wann') ||
        lower.includes('best time')
    ) {
        return (
            `**Best Times to Schedule Your Surgery Trip:**\n\n` +
            TRAVEL_LOGISTICS.bestSeasons
                .map((s) => `🗓️ **${s.label} (${s.months}):** ${s.reason}`)
                .join('\n\n') +
            `\n\n**Considerations:**\n` +
            `• Avoid peak summer (July–August) — higher flight costs and temperatures can affect swelling\n` +
            `• Winter months offer lowest prices but shorter daylight hours\n` +
            `• Spring and autumn offer the best balance of weather, availability, and pricing\n` +
            `• Book consultations early to secure your preferred surgery date\n\n` +
            `Which month are you considering? I can help optimize your schedule.`
        );
    }

    // Companion / caregiver
    if (
        lower.includes('companion') ||
        lower.includes('caregiver') ||
        lower.includes('partner') ||
        lower.includes('begleiter') ||
        lower.includes('family')
    ) {
        return (
            `**Companion & Caregiver Information:**\n\n` +
            `👥 **Accommodation:** Adjacent rooms available at partner hotels (€${TRAVEL_LOGISTICS.accommodation.companionAccommodation.averagePricePerNightEUR[0]}–€${TRAVEL_LOGISTICS.accommodation.companionAccommodation.averagePricePerNightEUR[1]}/night)\n\n` +
            `**What companions should know:**\n` +
            PACKING_CHECKLIST.companion.map((i) => `• ${i}`).join('\n') +
            `\n\n**Caregiver Support:**\n` +
            `• Pre-departure briefing on post-op care protocols\n` +
            `• Written instructions in Polish, German, or English\n` +
            `• Access to common areas and patient lounges\n` +
            `• Local restaurant and amenity recommendations\n` +
            `• Daytrip suggestions during extended recovery stays\n\n` +
            `Is there anything specific about traveling with a companion that concerns you?`
        );
    }

    // Visa
    if (
        lower.includes('visa') ||
        lower.includes('passport') ||
        lower.includes('entry') ||
        lower.includes('visum')
    ) {
        return (
            `**Visa & Entry Requirements for Poland:**\n\n` +
            `🇪🇺 **EU/EEA Citizens:** No visa needed — simply bring your ID card or passport\n` +
            `🇬🇧 **UK Citizens:** Visa-free for up to 90 days (Schengen)\n` +
            `🇺🇸 **US Citizens:** Visa-free for up to 90 days (Schengen)\n` +
            `🇨🇦 **Canadian Citizens:** Visa-free for up to 90 days\n\n` +
            `**Requirements:**\n` +
            `• Passport valid for at least 3 months beyond planned departure\n` +
            `• Travel insurance covering medical treatment recommended\n` +
            `• No special medical visa required for elective procedures\n\n` +
            `Need help with any other travel logistics?`
        );
    }

    // Language
    if (
        lower.includes('language') ||
        lower.includes('speak') ||
        lower.includes('english') ||
        lower.includes('german') ||
        lower.includes('deutsch') ||
        lower.includes('sprache')
    ) {
        return (
            `**Language Support at Art Medical Center:**\n\n` +
            `Our team is fluent in:\n` +
            `• 🇵🇱 **Polish** — native language\n` +
            `• 🇩🇪 **German** — full medical fluency\n` +
            `• 🇬🇧 **English** — full medical fluency\n\n` +
            `All consultations, surgical plans, consent forms, discharge instructions, and follow-up appointments are available in your preferred language.\n\n` +
            `Is there anything else I can help you with?`
        );
    }

    // Default / general
    if (proc) {
        return (
            `**${proc.nameEn} at Art Medical Center:**\n\n` +
            `💰 **Price range:** €${proc.priceRangeEUR[0].toLocaleString()}–€${proc.priceRangeEUR[1].toLocaleString()}\n` +
            `📅 **Recommended stay:** ${proc.stayRecommendedDays} days\n` +
            `🔄 **Full recovery:** ${proc.recoveryDays} days\n\n` +
            `Led by ${CLINIC_INFO.founder}, our team provides world-class surgical care with ${CLINIC_INFO.founderExperience}+ years of experience.\n\n` +
            `Would you like details about pricing, recovery timeline, travel planning, or accommodation?`
        );
    }

    return (
        `Welcome to the Art Medical Center International Patient Concierge! I can assist you with:\n\n` +
        `• **Cost estimates** for specific procedures\n` +
        `• **Flight planning** and travel logistics to Szczecin\n` +
        `• **Recovery timelines** and length-of-stay recommendations\n` +
        `• **Seasonal advice** for scheduling your trip\n` +
        `• **Accommodation options** for patients and companions\n` +
        `• **Packing checklists** tailored to your procedure\n` +
        `• **Visa information** and entry requirements\n\n` +
        `Try asking me something like "How much does rhinoplasty cost?" or "What are the flight options to Szczecin?"`
    );
}

function formatMarkdown(text: string): string {
    return text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br/>');
}

const MessageBubble = memo(({ message }: { message: Message }) => (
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
));
MessageBubble.displayName = 'MessageBubble';

export default function AIConcierge() {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([
        {
            id: 'welcome',
            role: 'assistant',
            content: `Welcome to the **Art Medical Center International Patient Concierge**! I'm here to help you plan your medical tourism journey to Szczecin, Poland.\n\nI can assist with cost estimates, travel planning, recovery timelines, and more. How can I help you today?`,
            timestamp: Date.now(),
        },
    ]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const scrollToBottom = useCallback(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, []);

    useEffect(() => {
        scrollToBottom();
    }, [messages, scrollToBottom]);

    const handleSend = useCallback(
        (text?: string) => {
            const msgText = (text || input).trim();
            if (!msgText) return;

            const userMsg: Message = {
                id: `user-${Date.now()}`,
                role: 'user',
                content: msgText,
                timestamp: Date.now(),
            };

            setMessages((prev) => [...prev, userMsg]);
            setInput('');
            setIsTyping(true);

            setTimeout(
                () => {
                    const response = generateResponse(msgText);
                    const assistantMsg: Message = {
                        id: `assistant-${Date.now()}`,
                        role: 'assistant',
                        content: response,
                        timestamp: Date.now(),
                    };
                    setMessages((prev) => [...prev, assistantMsg]);
                    setIsTyping(false);
                },
                600 + Math.random() * 400
            );
        },
        [input]
    );

    const handleQuickAction = useCallback(
        (prompt: string) => {
            handleSend(prompt);
        },
        [handleSend]
    );

    return (
        <>
            {/* Floating trigger button */}
            <AnimatePresence>
                {!isOpen && (
                    <motion.button
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        type="button"
                        onClick={() => setIsOpen(true)}
                        className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-full px-6 py-4 shadow-2xl transition-all duration-300 hover:scale-105"
                        style={{
                            background: 'linear-gradient(135deg, #2d202c 0%, #3d2d3c 100%)',
                            color: '#fff',
                            boxShadow: '0 8px 30px rgba(45, 32, 44, 0.4)',
                        }}
                        aria-label="Open International Patient AI Concierge"
                    >
                        <span className="text-lg">✦</span>
                        <span className="text-sm font-medium tracking-wide">
                            AI Travel Assistant
                        </span>
                    </motion.button>
                )}
            </AnimatePresence>

            {/* Chat panel */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        transition={{ duration: 0.3 }}
                        className="fixed bottom-6 right-6 z-50 flex flex-col w-[420px] max-w-[calc(100vw-2rem)] h-[600px] max-h-[calc(100vh-4rem)] rounded-2xl shadow-2xl overflow-hidden"
                        style={{
                            background: 'linear-gradient(180deg, #faf6f0 0%, #f5efe6 100%)',
                            border: '1px solid rgba(206, 162, 119, 0.2)',
                            boxShadow:
                                '0 20px 60px rgba(45, 32, 44, 0.2), 0 0 0 1px rgba(206, 162, 119, 0.1)',
                        }}
                    >
                        {/* Header */}
                        <div
                            className="flex items-center justify-between px-6 py-4 flex-shrink-0"
                            style={{
                                background: 'linear-gradient(135deg, #2d202c 0%, #3d2d3c 100%)',
                                borderBottom: '1px solid rgba(206, 162, 119, 0.3)',
                            }}
                        >
                            <div>
                                <h3 className="text-sm font-semibold text-white tracking-wide">
                                    ✦ AI Travel Concierge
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
                                className="text-white/60 hover:text-white transition-colors text-lg"
                                aria-label="Close AI Concierge"
                            >
                                ×
                            </button>
                        </div>

                        {/* Messages */}
                        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
                            {messages.map((msg) => (
                                <MessageBubble key={msg.id} message={msg} />
                            ))}

                            {isTyping && (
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

                        {/* Quick actions */}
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

                        {/* Input */}
                        <div
                            className="flex items-center gap-3 px-4 py-3 flex-shrink-0"
                            style={{ borderTop: '1px solid rgba(206, 162, 119, 0.15)' }}
                        >
                            <input
                                ref={inputRef}
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        handleSend();
                                    }
                                }}
                                placeholder="Ask about costs, flights, recovery..."
                                className="flex-1 bg-white/60 rounded-full px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-2 focus:ring-[#cea277]/30"
                                style={{
                                    border: '1px solid rgba(206, 162, 119, 0.15)',
                                    color: '#2d202c',
                                }}
                            />
                            <button
                                type="button"
                                onClick={() => handleSend()}
                                disabled={!input.trim() || isTyping}
                                className="flex items-center justify-center w-10 h-10 rounded-full transition-all duration-200 disabled:opacity-40"
                                style={{
                                    background: 'linear-gradient(135deg, #2d202c 0%, #3d2d3c 100%)',
                                    color: '#fff',
                                }}
                                aria-label="Send message"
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
