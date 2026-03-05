'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { TRAVEL_LOGISTICS } from './internationalData';

export default function AccommodationRecoverySection() {
    return (
        <section className="relative py-20 md:py-28 overflow-hidden bg-transparent">
            <div
                className="absolute inset-0 opacity-[0.025]"
                style={{
                    background:
                        'radial-gradient(ellipse at 40% 60%, rgba(206, 162, 119, 0.4) 0%, transparent 60%)',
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
                        Recovery & Comfort
                    </motion.p>
                    <motion.h2
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.1 }}
                        className="font-serif text-3xl md:text-4xl font-light mb-6"
                        style={{ color: '#2d202c' }}
                    >
                        Accommodation & Recovery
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

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Premium Recovery Suites */}
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6 }}
                        className="relative group rounded-2xl overflow-hidden"
                        style={{
                            background:
                                'linear-gradient(135deg, rgba(255,255,255,0.75) 0%, rgba(250,236,216,0.4) 100%)',
                            border: '1px solid rgba(206, 162, 119, 0.2)',
                            backdropFilter: 'blur(16px)',
                        }}
                    >
                        <div className="p-8">
                            <div className="flex items-center gap-3 mb-6">
                                <span className="text-2xl">🏥</span>
                                <span
                                    className="px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider"
                                    style={{
                                        background: 'rgba(206, 162, 119, 0.15)',
                                        color: '#b88a5e',
                                    }}
                                >
                                    Premium
                                </span>
                            </div>
                            <h3
                                className="font-serif text-xl font-medium mb-3"
                                style={{ color: '#2d202c' }}
                            >
                                Private Recovery Suites
                            </h3>
                            <p
                                className="text-sm leading-relaxed mb-6"
                                style={{ color: 'rgba(45, 32, 44, 0.65)' }}
                            >
                                {TRAVEL_LOGISTICS.accommodation.premiumRecoverySuites.description}
                            </p>
                            <ul className="space-y-3 mb-6">
                                {[
                                    '24/7 professional nursing supervision',
                                    'Vitals monitoring and pain management',
                                    'Premium bedding and in-room dining',
                                    'Private bathroom and entertainment',
                                    'Direct surgeon access for any concerns',
                                ].map((item, i) => (
                                    <li
                                        key={i}
                                        className="flex items-start gap-2 text-sm"
                                        style={{ color: 'rgba(45, 32, 44, 0.6)' }}
                                    >
                                        <span
                                            className="mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0"
                                            style={{ background: '#cea277' }}
                                        />
                                        {item}
                                    </li>
                                ))}
                            </ul>
                            <div
                                className="pt-4 border-t"
                                style={{ borderColor: 'rgba(206, 162, 119, 0.15)' }}
                            >
                                <p className="text-sm font-medium" style={{ color: '#2d202c' }}>
                                    €
                                    {
                                        TRAVEL_LOGISTICS.accommodation.premiumRecoverySuites
                                            .pricePerNightEUR[0]
                                    }
                                    –€
                                    {
                                        TRAVEL_LOGISTICS.accommodation.premiumRecoverySuites
                                            .pricePerNightEUR[1]
                                    }
                                    <span
                                        className="text-xs font-normal ml-1"
                                        style={{ color: 'rgba(45, 32, 44, 0.5)' }}
                                    >
                                        per night
                                    </span>
                                </p>
                            </div>
                        </div>
                    </motion.div>

                    {/* Partner Hotels */}
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6, delay: 0.15 }}
                        className="relative group rounded-2xl overflow-hidden"
                        style={{
                            background:
                                'linear-gradient(135deg, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0.45) 100%)',
                            border: '1px solid rgba(206, 162, 119, 0.12)',
                            backdropFilter: 'blur(16px)',
                        }}
                    >
                        <div className="p-8">
                            <div className="flex items-center gap-3 mb-6">
                                <span className="text-2xl">🏨</span>
                            </div>
                            <h3
                                className="font-serif text-xl font-medium mb-3"
                                style={{ color: '#2d202c' }}
                            >
                                Partner Hotels
                            </h3>
                            <p
                                className="text-sm leading-relaxed mb-6"
                                style={{ color: 'rgba(45, 32, 44, 0.65)' }}
                            >
                                Carefully selected partner hotels near the clinic, offering special
                                rates for our surgical patients with comfort-focused amenities.
                            </p>
                            {TRAVEL_LOGISTICS.accommodation.partnerHotels.map((hotel, i) => (
                                <div
                                    key={i}
                                    className="flex items-center justify-between py-3 border-b last:border-b-0"
                                    style={{ borderColor: 'rgba(206, 162, 119, 0.1)' }}
                                >
                                    <div>
                                        <p
                                            className="text-sm font-medium"
                                            style={{ color: '#2d202c' }}
                                        >
                                            {hotel.name}
                                        </p>
                                        <p
                                            className="text-xs"
                                            style={{ color: 'rgba(45, 32, 44, 0.5)' }}
                                        >
                                            {'★'.repeat(hotel.stars)} · {hotel.distanceKm} km from
                                            clinic
                                        </p>
                                    </div>
                                </div>
                            ))}
                            <div className="mt-6">
                                <ul className="space-y-2">
                                    {[
                                        'Medical guest rate available',
                                        'Daily clinic transfer included',
                                        'Flexible cancellation policies',
                                    ].map((item, i) => (
                                        <li
                                            key={i}
                                            className="flex items-start gap-2 text-sm"
                                            style={{ color: 'rgba(45, 32, 44, 0.55)' }}
                                        >
                                            <span
                                                className="mt-1.5 w-1 h-1 rounded-full flex-shrink-0"
                                                style={{ background: '#cea277' }}
                                            />
                                            {item}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </motion.div>

                    {/* Companion & Caregiver */}
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6, delay: 0.3 }}
                        className="relative group rounded-2xl overflow-hidden"
                        style={{
                            background:
                                'linear-gradient(135deg, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0.45) 100%)',
                            border: '1px solid rgba(206, 162, 119, 0.12)',
                            backdropFilter: 'blur(16px)',
                        }}
                    >
                        <div className="p-8">
                            <div className="flex items-center gap-3 mb-6">
                                <span className="text-2xl">👥</span>
                            </div>
                            <h3
                                className="font-serif text-xl font-medium mb-3"
                                style={{ color: '#2d202c' }}
                            >
                                Companion & Caregiver Support
                            </h3>
                            <p
                                className="text-sm leading-relaxed mb-6"
                                style={{ color: 'rgba(45, 32, 44, 0.65)' }}
                            >
                                {TRAVEL_LOGISTICS.accommodation.companionAccommodation.description}
                            </p>
                            <ul className="space-y-3 mb-6">
                                {[
                                    'Adjacent rooms to patient suites available',
                                    'Caregiver briefing on post-op care protocols',
                                    'Access to patient common areas',
                                    'Local restaurant and amenity recommendations',
                                    'Daytrip suggestions during extended stays',
                                ].map((item, i) => (
                                    <li
                                        key={i}
                                        className="flex items-start gap-2 text-sm"
                                        style={{ color: 'rgba(45, 32, 44, 0.55)' }}
                                    >
                                        <span
                                            className="mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0"
                                            style={{ background: '#cea277' }}
                                        />
                                        {item}
                                    </li>
                                ))}
                            </ul>
                            <div
                                className="pt-4 border-t"
                                style={{ borderColor: 'rgba(206, 162, 119, 0.15)' }}
                            >
                                <p className="text-sm font-medium" style={{ color: '#2d202c' }}>
                                    €
                                    {
                                        TRAVEL_LOGISTICS.accommodation.companionAccommodation
                                            .averagePricePerNightEUR[0]
                                    }
                                    –€
                                    {
                                        TRAVEL_LOGISTICS.accommodation.companionAccommodation
                                            .averagePricePerNightEUR[1]
                                    }
                                    <span
                                        className="text-xs font-normal ml-1"
                                        style={{ color: 'rgba(45, 32, 44, 0.5)' }}
                                    >
                                        per night
                                    </span>
                                </p>
                            </div>
                        </div>
                    </motion.div>
                </div>

                {/* Post-Operative Protocols */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.4 }}
                    className="mt-16 rounded-2xl p-8 md:p-12"
                    style={{
                        background:
                            'linear-gradient(135deg, rgba(255,255,255,0.7) 0%, rgba(250,236,216,0.35) 100%)',
                        border: '1px solid rgba(206, 162, 119, 0.15)',
                        backdropFilter: 'blur(16px)',
                    }}
                >
                    <h3
                        className="font-serif text-2xl font-light text-center mb-8"
                        style={{ color: '#2d202c' }}
                    >
                        Post-Operative Comfort Protocols
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                        {[
                            {
                                icon: '💊',
                                title: 'Pain Management',
                                desc: 'Individualized pain control plan with scheduled medications and on-demand support',
                            },
                            {
                                icon: '🍽️',
                                title: 'Nutrition',
                                desc: 'Post-surgical meal plans designed to optimize healing and recovery speed',
                            },
                            {
                                icon: '🩺',
                                title: 'Daily Check-Ups',
                                desc: 'Your surgeon monitors progress daily, adjusting care as your healing progresses',
                            },
                            {
                                icon: '📱',
                                title: '24/7 Support Line',
                                desc: 'Direct communication line with our medical team for any concerns, day or night',
                            },
                        ].map((protocol, i) => (
                            <div key={i} className="text-center">
                                <span className="text-2xl block mb-3">{protocol.icon}</span>
                                <h4
                                    className="text-sm font-semibold mb-2"
                                    style={{ color: '#2d202c' }}
                                >
                                    {protocol.title}
                                </h4>
                                <p
                                    className="text-xs leading-relaxed"
                                    style={{ color: 'rgba(45, 32, 44, 0.6)' }}
                                >
                                    {protocol.desc}
                                </p>
                            </div>
                        ))}
                    </div>
                </motion.div>
            </div>
        </section>
    );
}
