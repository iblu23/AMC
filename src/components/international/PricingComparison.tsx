'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { PROCEDURES, COUNTRY_CONFIG, type CountryCode } from './internationalData';

interface PricingComparisonProps {
    country: CountryCode;
}

export default function PricingComparison({ country }: PricingComparisonProps) {
    const config = COUNTRY_CONFIG[country];
    const priceKey = config.priceKey;

    return (
        <section className="relative py-20 md:py-28 overflow-hidden bg-transparent">
            <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-16">
                    <motion.p
                        initial={{ opacity: 0, y: 15 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-xs uppercase tracking-[0.25em] font-medium mb-4"
                        style={{ color: '#cea277' }}
                    >
                        Transparent Pricing
                    </motion.p>
                    <motion.h2
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.1 }}
                        className="font-serif text-3xl md:text-4xl font-light mb-6"
                        style={{ color: '#2d202c' }}
                    >
                        Save {config.savingsRange} vs. {config.name} Prices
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

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {PROCEDURES.map((proc, i) => {
                        const range = proc[priceKey] as [number, number];
                        return (
                            <motion.div
                                key={proc.name}
                                initial={{ opacity: 0, y: 30 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.6, delay: i * 0.08 }}
                                className="relative group rounded-2xl p-6 transition-all duration-300"
                                style={{
                                    background:
                                        'linear-gradient(135deg, rgba(255,255,255,0.7) 0%, rgba(255,255,255,0.5) 100%)',
                                    border: '1px solid rgba(206, 162, 119, 0.12)',
                                    backdropFilter: 'blur(12px)',
                                }}
                            >
                                <h3
                                    className="font-serif text-lg font-medium mb-2"
                                    style={{ color: '#2d202c' }}
                                >
                                    {proc.nameEn}
                                </h3>
                                <p
                                    className="text-2xl font-light mb-3"
                                    style={{ color: '#2d202c' }}
                                >
                                    {config.currencySymbol}
                                    {range[0].toLocaleString()}–{config.currencySymbol}
                                    {range[1].toLocaleString()}
                                </p>
                                <div
                                    className="flex items-center gap-4 text-xs"
                                    style={{ color: 'rgba(45, 32, 44, 0.5)' }}
                                >
                                    <span>🕐 {proc.stayRecommendedDays} day stay</span>
                                    <span>🔄 {proc.recoveryDays} day recovery</span>
                                </div>
                            </motion.div>
                        );
                    })}
                </div>

                <motion.p
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.5 }}
                    className="text-center text-xs mt-8"
                    style={{ color: 'rgba(45, 32, 44, 0.45)' }}
                >
                    Prices are indicative ranges in {config.currency}. Final pricing confirmed
                    during consultation. All prices include consultations, surgery, and standard
                    post-operative care.
                </motion.p>
            </div>
        </section>
    );
}
