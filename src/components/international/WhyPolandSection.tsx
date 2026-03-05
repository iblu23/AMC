'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { CLINIC_INFO } from './internationalData';

interface WhyPolandSectionProps {
    targetCountry?: string;
    savingsRange?: string;
}

const ADVANTAGES = [
    {
        icon: '🏥',
        title: 'EU Medical Standards',
        description:
            'Full compliance with European Union healthcare directives. Board-certified surgeons, ISO-accredited operating theatres, and identical safety protocols as Western European clinics.',
    },
    {
        icon: '💎',
        title: '50–70% Cost Savings',
        description:
            'World-class results at a fraction of Western European or American prices. Transparent pricing with no hidden fees — all consultations and follow-up care included.',
    },
    {
        icon: '✈️',
        title: 'Exceptional Accessibility',
        description:
            'Szczecin is just 150 km from Berlin (1.5 hours by car). Direct seasonal flights from the UK. Convenient connections via Berlin Brandenburg Airport (BER) year-round.',
    },
    {
        icon: '🗣️',
        title: 'Multilingual Medical Team',
        description:
            'Fluent communication in Polish, German, and English. All consultations, medical records, and care instructions provided in your preferred language.',
    },
    {
        icon: '🏨',
        title: 'Premium Recovery Experience',
        description:
            'Private recovery suites with 24/7 nursing care. Partner hotel arrangements with special medical guest rates. Five-star hospitality throughout your healing journey.',
    },
    {
        icon: '🎓',
        title: 'Surgeon Excellence',
        description: `Led by ${CLINIC_INFO.founder}, a specialist with ${CLINIC_INFO.founderExperience}+ years in Plastic, Reconstructive and Aesthetic Surgery. Former Head of Plastic Surgery at the 109th Military Hospital.`,
    },
];

export default function WhyPolandSection({ targetCountry, savingsRange }: WhyPolandSectionProps) {
    return (
        <section className="relative py-20 md:py-28 overflow-hidden bg-transparent">
            {/* Section background accent */}
            <div
                className="absolute inset-0 opacity-[0.03]"
                style={{
                    background:
                        'radial-gradient(ellipse at 50% 50%, rgba(206, 162, 119, 0.5) 0%, transparent 70%)',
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
                        Why Choose Poland
                    </motion.p>
                    <motion.h2
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.1 }}
                        className="font-serif text-3xl md:text-4xl font-light mb-6"
                        style={{ color: '#2d202c' }}
                    >
                        {targetCountry
                            ? `Why ${targetCountry} Patients Choose Szczecin`
                            : 'Why International Patients Travel to Poland'}
                    </motion.h2>

                    {/* Decorative divider */}
                    <motion.div
                        initial={{ scaleX: 0 }}
                        whileInView={{ scaleX: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className="flex items-center justify-center gap-3 mb-6"
                    >
                        <div className="h-px w-12 bg-gradient-to-r from-transparent to-[#cea277]/40" />
                        <div className="w-1 h-1 rounded-full" style={{ background: '#cea277' }} />
                        <div className="h-px w-12 bg-gradient-to-l from-transparent to-[#cea277]/40" />
                    </motion.div>

                    <motion.p
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.3 }}
                        className="text-base max-w-2xl mx-auto"
                        style={{ color: 'rgba(45, 32, 44, 0.65)' }}
                    >
                        {savingsRange
                            ? `Save ${savingsRange} on premium surgical procedures while receiving EU-standard medical care in one of Europe's most accessible medical tourism destinations.`
                            : 'Combine significant savings with exceptional medical standards and premium hospitality — all within easy reach of major European cities.'}
                    </motion.p>
                </div>

                {/* Advantage cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {ADVANTAGES.map((adv, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.6, delay: i * 0.1 }}
                            className="group relative rounded-2xl p-8 transition-all duration-500"
                            style={{
                                background:
                                    'linear-gradient(135deg, rgba(255,255,255,0.7) 0%, rgba(255,255,255,0.5) 50%, rgba(250,236,216,0.3) 100%)',
                                border: '1px solid rgba(206, 162, 119, 0.15)',
                                backdropFilter: 'blur(16px)',
                            }}
                        >
                            {/* Card glow */}
                            <div
                                className="absolute -inset-px rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                                style={{
                                    background:
                                        'linear-gradient(135deg, rgba(206, 162, 119, 0.15) 0%, rgba(255,255,255,0.2) 50%, rgba(206, 162, 119, 0.1) 100%)',
                                }}
                            />

                            <div className="relative z-10">
                                <span className="text-3xl mb-4 block">{adv.icon}</span>
                                <h3
                                    className="font-serif text-lg font-medium mb-3"
                                    style={{ color: '#2d202c' }}
                                >
                                    {adv.title}
                                </h3>
                                <p
                                    className="text-sm leading-relaxed"
                                    style={{ color: 'rgba(45, 32, 44, 0.65)' }}
                                >
                                    {adv.description}
                                </p>
                            </div>
                        </motion.div>
                    ))}
                </div>

                {/* Certifications bar */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.5 }}
                    className="mt-16 flex flex-wrap items-center justify-center gap-6"
                >
                    {CLINIC_INFO.certifications.map((cert, i) => (
                        <span
                            key={i}
                            className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider"
                            style={{ color: 'rgba(45, 32, 44, 0.5)' }}
                        >
                            <span
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ background: '#cea277' }}
                            />
                            {cert}
                        </span>
                    ))}
                </motion.div>
            </div>
        </section>
    );
}
