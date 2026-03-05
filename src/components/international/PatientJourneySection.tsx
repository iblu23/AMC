'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { TRAVEL_LOGISTICS, CLINIC_INFO } from './internationalData';

const JOURNEY_STEPS = [
    {
        number: '01',
        title: 'Online Consultation',
        description:
            'Begin with a comprehensive video consultation with your surgeon. Discuss your goals, receive a detailed evaluation, and get a transparent cost estimate — all from the comfort of your home.',
        details: [
            'Video consultation in Polish, German, or English',
            'Detailed surgical plan and timeline',
            'Transparent pricing with no hidden fees',
            'Medical history review and pre-operative guidance',
        ],
        icon: '💻',
    },
    {
        number: '02',
        title: 'Pre-Operative Planning',
        description:
            'Once you confirm your procedure, our international patient coordinator will help you prepare. We guide you through medical requirements, pre-operative instructions, and documentation.',
        details: [
            'Pre-operative health screening checklist',
            'Medication adjustment guidance',
            'Surgical consent and documentation in your language',
            'Dedicated international patient coordinator assigned',
        ],
        icon: '📋',
    },
    {
        number: '03',
        title: 'Travel Planning',
        description:
            'We assist with every aspect of your journey to Szczecin, ensuring a seamless and stress-free arrival.',
        details: [
            `Airport transfers from ${CLINIC_INFO.airport} (${TRAVEL_LOGISTICS.szczecin.fromGoleniow.distance}, ${TRAVEL_LOGISTICS.szczecin.fromGoleniow.drive})`,
            `Alternative: Berlin BER Airport + ${TRAVEL_LOGISTICS.szczecin.fromBerlin.drive} comfortable transfer`,
            'Visa-free entry for EU, UK, US, and many other citizens (90 days Schengen)',
            'Recommended booking: 4–8 weeks in advance for best flight prices',
            'Best seasons: Spring (March–May) and Autumn (September–November)',
            'We help optimize your flight schedule around your surgery date',
        ],
        icon: '✈️',
        highlight: true,
    },
    {
        number: '04',
        title: 'Surgery & Clinical Care',
        description:
            'Experience world-class surgical care in our state-of-the-art facility. Your safety and comfort are our absolute priority throughout the procedure.',
        details: [
            'ISO-certified operating theatres',
            'Board-certified anesthesiologist supervision',
            'Continuous vital monitoring during and after surgery',
            'Same-day post-operative check by your surgeon',
        ],
        icon: '🏥',
    },
    {
        number: '05',
        title: 'Recovery & Accommodation',
        description:
            'Recover in comfort with premium accommodation options and attentive nursing care. We have designed every detail for your optimal healing.',
        details: [
            'Private recovery suites with 24/7 nursing care available',
            'Partner hotel arrangements at special medical guest rates',
            'Companion accommodation options for caregivers',
            'Daily post-operative check-ups with your surgeon',
            'Nutritional guidance and pain management protocols',
        ],
        icon: '🏨',
    },
    {
        number: '06',
        title: 'Follow-Up & Aftercare',
        description:
            'Your care continues long after you return home. We maintain your surgical follow-up through secure video consultations and coordinate with your local physician.',
        details: [
            'In-person check-ups before departure',
            'Secure video follow-up consultations',
            'Coordination with your local physician',
            'Detailed aftercare instructions in your language',
            '24/7 emergency contact line for international patients',
        ],
        icon: '🔄',
    },
];

export default function PatientJourneySection() {
    return (
        <section className="relative py-20 md:py-28 overflow-hidden">
            {/* Light background wash */}
            <div
                className="absolute inset-0"
                style={{
                    background:
                        'linear-gradient(180deg, rgba(250,246,240,0.4) 0%, rgba(255,255,255,0.1) 50%, rgba(250,246,240,0.3) 100%)',
                }}
            />

            <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
                {/* Section header */}
                <div className="text-center mb-16">
                    <motion.p
                        initial={{ opacity: 0, y: 15 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-xs uppercase tracking-[0.25em] font-medium mb-4"
                        style={{ color: '#cea277' }}
                    >
                        Your Journey
                    </motion.p>
                    <motion.h2
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.1 }}
                        className="font-serif text-3xl md:text-4xl font-light mb-6"
                        style={{ color: '#2d202c' }}
                    >
                        Step-by-Step International Patient Journey
                    </motion.h2>
                    <motion.div
                        initial={{ scaleX: 0 }}
                        whileInView={{ scaleX: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className="flex items-center justify-center gap-3"
                    >
                        <div className="h-px w-12 bg-gradient-to-r from-transparent to-[#cea277]/40" />
                        <div className="w-1 h-1 rounded-full" style={{ background: '#cea277' }} />
                        <div className="h-px w-12 bg-gradient-to-l from-transparent to-[#cea277]/40" />
                    </motion.div>
                </div>

                {/* Journey timeline */}
                <div className="relative">
                    {/* Connective line */}
                    <div
                        className="absolute left-8 md:left-1/2 top-0 bottom-0 w-px hidden md:block"
                        style={{
                            background:
                                'linear-gradient(180deg, transparent 0%, rgba(206,162,119,0.3) 10%, rgba(206,162,119,0.3) 90%, transparent 100%)',
                        }}
                    />

                    {JOURNEY_STEPS.map((step, i) => {
                        const isLeft = i % 2 === 0;
                        return (
                            <motion.div
                                key={step.number}
                                initial={{ opacity: 0, x: isLeft ? -30 : 30 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.7, delay: i * 0.1 }}
                                className={`relative flex flex-col md:flex-row items-start md:items-center gap-6 mb-12 last:mb-0 ${
                                    isLeft ? 'md:flex-row' : 'md:flex-row-reverse'
                                }`}
                            >
                                {/* Content card */}
                                <div
                                    className={`flex-1 ${isLeft ? 'md:text-right md:pr-12' : 'md:text-left md:pl-12'}`}
                                >
                                    <div
                                        className={`relative rounded-2xl p-8 transition-all duration-500 ${
                                            step.highlight ? 'ring-2' : ''
                                        }`}
                                        style={{
                                            background: step.highlight
                                                ? 'linear-gradient(135deg, rgba(255,255,255,0.8) 0%, rgba(250,236,216,0.5) 100%)'
                                                : 'linear-gradient(135deg, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0.45) 100%)',
                                            border: step.highlight
                                                ? '2px solid rgba(206, 162, 119, 0.3)'
                                                : '1px solid rgba(206, 162, 119, 0.12)',
                                            backdropFilter: 'blur(12px)',
                                        }}
                                    >
                                        {step.highlight && (
                                            <span
                                                className="inline-block px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider mb-4"
                                                style={{
                                                    background: 'rgba(206, 162, 119, 0.15)',
                                                    color: '#b88a5e',
                                                }}
                                            >
                                                Key Step — Detailed Below
                                            </span>
                                        )}
                                        <div className="flex items-center gap-3 mb-3">
                                            <span className="text-xl">{step.icon}</span>
                                            <span
                                                className="text-xs font-semibold uppercase tracking-wider"
                                                style={{ color: '#cea277' }}
                                            >
                                                Step {step.number}
                                            </span>
                                        </div>
                                        <h3
                                            className="font-serif text-xl font-medium mb-3"
                                            style={{ color: '#2d202c' }}
                                        >
                                            {step.title}
                                        </h3>
                                        <p
                                            className="text-sm leading-relaxed mb-4"
                                            style={{ color: 'rgba(45, 32, 44, 0.65)' }}
                                        >
                                            {step.description}
                                        </p>
                                        <ul
                                            className={`space-y-2 ${isLeft ? 'md:text-right' : 'md:text-left'}`}
                                        >
                                            {step.details.map((detail, j) => (
                                                <li
                                                    key={j}
                                                    className={`flex items-start gap-2 text-sm ${
                                                        isLeft
                                                            ? 'md:flex-row-reverse md:text-right'
                                                            : ''
                                                    }`}
                                                    style={{ color: 'rgba(45, 32, 44, 0.55)' }}
                                                >
                                                    <span
                                                        className="mt-1.5 w-1 h-1 rounded-full flex-shrink-0"
                                                        style={{ background: '#cea277' }}
                                                    />
                                                    <span>{detail}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>

                                {/* Center node */}
                                <div
                                    className="hidden md:flex items-center justify-center w-12 h-12 rounded-full flex-shrink-0 z-10 font-serif text-sm font-semibold"
                                    style={{
                                        background: step.highlight
                                            ? 'linear-gradient(135deg, #cea277, #b88a5e)'
                                            : 'linear-gradient(135deg, rgba(255,255,255,0.9), rgba(250,236,216,0.8))',
                                        color: step.highlight ? '#fff' : '#2d202c',
                                        border: step.highlight
                                            ? 'none'
                                            : '1px solid rgba(206, 162, 119, 0.3)',
                                        boxShadow: step.highlight
                                            ? '0 4px 20px rgba(206, 162, 119, 0.3)'
                                            : '0 2px 10px rgba(0,0,0,0.05)',
                                    }}
                                >
                                    {step.number}
                                </div>

                                {/* Spacer for opposite side */}
                                <div className="hidden md:block flex-1" />
                            </motion.div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
