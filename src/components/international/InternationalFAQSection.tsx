'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CLINIC_INFO, type FAQItem } from './internationalData';

interface InternationalFAQSectionProps {
    faqs: FAQItem[];
    title?: string;
    subtitle?: string;
}

function buildMedicalBusinessFAQSchema(faqs: FAQItem[]) {
    return {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'MedicalBusiness',
                '@id': 'https://artmedicalcenter.com/#medical-business',
                name: CLINIC_INFO.name,
                address: {
                    '@type': 'PostalAddress',
                    addressLocality: 'Szczecin',
                    addressRegion: 'West Pomeranian Voivodeship',
                    addressCountry: 'PL',
                },
                areaServed: [
                    { '@type': 'Country', name: 'Poland' },
                    { '@type': 'Country', name: 'Germany' },
                ],
                availableLanguage: [
                    { '@type': 'Language', name: 'Polish' },
                    { '@type': 'Language', name: 'German' },
                    { '@type': 'Language', name: 'English' },
                ],
                medicalSpecialty: 'PlasticSurgery',
                isAcceptingNewPatients: true,
            },
            {
                '@type': 'FAQPage',
                '@id': 'https://artmedicalcenter.com/international-plastic-surgery-poland#faq',
                mainEntity: faqs.map((faq) => ({
                    '@type': 'Question',
                    name: faq.question,
                    acceptedAnswer: {
                        '@type': 'Answer',
                        text: faq.answer,
                    },
                })),
            },
        ],
    };
}

export default function InternationalFAQSection({
    faqs,
    title = 'Frequently Asked Questions',
    subtitle = 'Expert Answers',
}: InternationalFAQSectionProps) {
    const [openIndex, setOpenIndex] = useState<number | null>(null);
    const schema = buildMedicalBusinessFAQSchema(faqs);

    return (
        <section className="relative py-20 md:py-28 overflow-hidden bg-transparent" id="faq">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify(schema)
                        .replace(/</g, '\\u003c')
                        .replace(/>/g, '\\u003e')
                        .replace(/&/g, '\\u0026'),
                }}
            />

            <div className="relative z-10 max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8">
                {/* Section header */}
                <div className="text-center mb-16">
                    <motion.p
                        initial={{ opacity: 0, y: 15 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-xs uppercase tracking-[0.25em] font-medium mb-4"
                        style={{ color: '#cea277' }}
                    >
                        {subtitle}
                    </motion.p>
                    <motion.h2
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.1 }}
                        className="font-serif text-3xl md:text-4xl font-light mb-6"
                        style={{ color: '#2d202c' }}
                    >
                        {title}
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

                {/* FAQ Accordion */}
                <div className="space-y-3">
                    {faqs.map((faq, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: i * 0.05 }}
                        >
                            <button
                                type="button"
                                onClick={() => setOpenIndex(openIndex === i ? null : i)}
                                className="w-full text-left rounded-xl p-6 transition-all duration-300"
                                style={{
                                    background:
                                        openIndex === i
                                            ? 'linear-gradient(135deg, rgba(255,255,255,0.8) 0%, rgba(250,236,216,0.4) 100%)'
                                            : 'linear-gradient(135deg, rgba(255,255,255,0.6) 0%, rgba(255,255,255,0.4) 100%)',
                                    border: `1px solid ${openIndex === i ? 'rgba(206, 162, 119, 0.3)' : 'rgba(206, 162, 119, 0.1)'}`,
                                    backdropFilter: 'blur(12px)',
                                }}
                            >
                                <div className="flex items-start justify-between gap-4">
                                    <h3
                                        className="font-medium text-sm md:text-base"
                                        style={{ color: '#2d202c' }}
                                    >
                                        {faq.question}
                                    </h3>
                                    <span
                                        className="flex-shrink-0 mt-0.5 text-lg transition-transform duration-300"
                                        style={{
                                            color: '#cea277',
                                            transform:
                                                openIndex === i ? 'rotate(45deg)' : 'rotate(0deg)',
                                        }}
                                    >
                                        +
                                    </span>
                                </div>
                                {openIndex === i && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        transition={{ duration: 0.3 }}
                                        className="mt-4 pt-4 border-t"
                                        style={{ borderColor: 'rgba(206, 162, 119, 0.15)' }}
                                    >
                                        <p
                                            className="text-sm leading-relaxed"
                                            style={{ color: 'rgba(45, 32, 44, 0.7)' }}
                                        >
                                            {faq.answer}
                                        </p>
                                    </motion.div>
                                )}
                            </button>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
