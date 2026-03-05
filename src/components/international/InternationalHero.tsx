'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CLINIC_INFO } from './internationalData';

interface InternationalHeroProps {
    title: string;
    subtitle: string;
    description: string;
    primaryCtaLabel?: string;
    primaryCtaHref?: string;
    secondaryCtaLabel?: string;
    onSecondaryCta?: () => void;
    badges?: string[];
    countryFlag?: string;
    medicalTravelCtaLabel?: string;
}

export default function InternationalHero({
    title,
    subtitle,
    description,
    primaryCtaLabel = 'Book Online Consultation',
    primaryCtaHref = '/konsultacja',
    secondaryCtaLabel = 'Speak to AMC Assistant',
    onSecondaryCta,
    badges,
    countryFlag,
    medicalTravelCtaLabel = 'Plan Medical Travel',
}: InternationalHeroProps) {
    const pathname = usePathname();
    const locale = pathname?.split('/')[1] || 'en';
    const supportedLocales = new Set(['pl', 'en', 'de']);
    const activeLocale = supportedLocales.has(locale) ? locale : 'en';
    const medicalTravelHref = `/${activeLocale}/medical-travel`;

    const internationalSubPages = [
        { label: 'Poland', href: '/international-plastic-surgery-poland' },
        { label: 'UK', href: '/plastic-surgery-uk-patients' },
        { label: 'Germany', href: '/plastic-surgery-germany-patients' },
        { label: 'USA', href: '/plastic-surgery-usa-patients' },
        { label: 'Medical Travel', href: '/medical-travel' },
    ];

    return (
        <section className="relative min-h-[70vh] flex items-center overflow-hidden bg-transparent">
            {/* Ambient background layers */}
            <div className="absolute inset-0">
                <div
                    className="absolute inset-0"
                    style={{
                        background: `linear-gradient(160deg,
              rgba(237, 224, 245, 0.4) 0%,
              rgba(245, 232, 219, 0.5) 28%,
              rgba(250, 236, 216, 0.4) 50%,
              rgba(240, 221, 239, 0.35) 72%,
              rgba(232, 213, 242, 0.3) 100%)`,
                    }}
                />
                <div
                    className="absolute inset-0 opacity-[0.06]"
                    style={{
                        background:
                            'radial-gradient(ellipse at 30% 20%, rgba(206, 162, 119, 0.4) 0%, transparent 60%)',
                    }}
                />
                <div
                    className="absolute inset-0 opacity-[0.04]"
                    style={{
                        background:
                            'radial-gradient(ellipse at 70% 80%, rgba(139, 92, 246, 0.3) 0%, transparent 50%)',
                    }}
                />
            </div>

            <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-28">
                <div
                    className="relative max-w-4xl mx-auto rounded-[2.5rem] p-6 sm:p-8 md:p-10"
                    style={{
                        background:
                            'linear-gradient(135deg, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0.5) 50%, rgba(250,236,216,0.35) 100%)',
                        border: '1px solid rgba(206, 162, 119, 0.2)',
                        backdropFilter: 'blur(16px)',
                    }}
                >
                    <div
                        className="absolute inset-0 rounded-[2.5rem] pointer-events-none"
                        style={{
                            background:
                                'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.08) 45%, rgba(206, 162, 119, 0.08) 100%)',
                        }}
                    />

                    <div className="relative z-10 text-center max-w-3xl mx-auto">
                        {/* Trust badges */}
                        {badges && badges.length > 0 && (
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.6 }}
                                className="flex flex-wrap justify-center gap-3 mb-8"
                            >
                                {badges.map((badge, i) => (
                                    <span
                                        key={i}
                                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-medium tracking-wide uppercase border"
                                        style={{
                                            background:
                                                'linear-gradient(135deg, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.52) 100%)',
                                            borderColor: 'rgba(206, 162, 119, 0.2)',
                                            color: '#2d202c',
                                            backdropFilter: 'blur(16px)',
                                        }}
                                    >
                                        <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                                        {badge}
                                    </span>
                                ))}
                            </motion.div>
                        )}

                        {/* Country flag */}
                        {countryFlag && (
                            <motion.p
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.5 }}
                                className="text-3xl mb-4"
                            >
                                {countryFlag}
                            </motion.p>
                        )}

                        {/* Subtitle / tag */}
                        <motion.p
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, delay: 0.1 }}
                            className="text-xs uppercase tracking-[0.25em] font-medium mb-6"
                            style={{ color: 'rgba(206, 162, 119, 1)' }}
                        >
                            {subtitle}
                        </motion.p>

                        {/* Logo */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.8, delay: 0.15 }}
                            className="flex justify-center mb-6"
                        >
                            <Image
                                src="/icons/logo.png"
                                alt="Art Medical Center"
                                width={48}
                                height={48}
                                className="opacity-70"
                            />
                        </motion.div>

                        {/* Main heading */}
                        <motion.h1
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, delay: 0.2 }}
                            className="font-serif text-4xl md:text-5xl lg:text-6xl font-light leading-tight mb-6"
                            style={{ color: '#2d202c' }}
                        >
                            {title}
                        </motion.h1>

                        {/* Decorative divider */}
                        <motion.div
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{ duration: 0.8, delay: 0.4 }}
                            className="flex items-center justify-center gap-3 mb-8"
                        >
                            <div className="h-px w-16 bg-gradient-to-r from-transparent to-[#cea277]/50" />
                            <div
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ background: '#cea277' }}
                            />
                            <div className="h-px w-16 bg-gradient-to-l from-transparent to-[#cea277]/50" />
                        </motion.div>

                        {/* Description */}
                        <motion.p
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.7, delay: 0.35 }}
                            className="text-base md:text-lg leading-relaxed max-w-2xl mx-auto mb-10"
                            style={{ color: 'rgba(45, 32, 44, 0.75)' }}
                        >
                            {description}
                        </motion.p>

                        {/* CTAs */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, delay: 0.5 }}
                            className="flex flex-col sm:flex-row items-center justify-center gap-4"
                        >
                            <Link
                                href={primaryCtaHref}
                                className="group relative inline-flex items-center justify-center rounded-full px-8 py-4 text-sm font-medium tracking-widest uppercase transition-all duration-300 overflow-hidden"
                                style={{
                                    background: 'linear-gradient(135deg, #cea277 0%, #bb9067 100%)',
                                    color: '#2d202c',
                                    boxShadow: '0 8px 24px rgba(206, 162, 119, 0.24)',
                                }}
                            >
                                <span className="relative z-10">{primaryCtaLabel}</span>
                                <div
                                    className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                                    style={{
                                        background:
                                            'linear-gradient(135deg, #f0e8ef 0%, #ede8f5 100%)',
                                    }}
                                />
                            </Link>

                            {onSecondaryCta && (
                                <button
                                    onClick={onSecondaryCta}
                                    type="button"
                                    className="group inline-flex items-center justify-center rounded-full px-8 py-4 text-sm font-medium tracking-widest uppercase transition-all duration-300 border"
                                    style={{
                                        background:
                                            'linear-gradient(135deg, rgba(240,232,239,0.78) 0%, rgba(237,232,245,0.62) 100%)',
                                        borderColor: 'rgba(206, 162, 119, 0.34)',
                                        color: '#2d202c',
                                        backdropFilter: 'blur(16px)',
                                    }}
                                >
                                    <span className="mr-2">✦</span>
                                    {secondaryCtaLabel}
                                </button>
                            )}

                            <Link
                                href={medicalTravelHref}
                                className="group inline-flex items-center justify-center rounded-full px-8 py-4 text-sm font-medium tracking-widest uppercase transition-all duration-300 border"
                                style={{
                                    background:
                                        'linear-gradient(135deg, rgba(240,232,239,0.78) 0%, rgba(237,232,245,0.62) 100%)',
                                    borderColor: 'rgba(206, 162, 119, 0.34)',
                                    color: '#2d202c',
                                    backdropFilter: 'blur(16px)',
                                }}
                            >
                                <span className="mr-2">✈</span>
                                {medicalTravelCtaLabel}
                            </Link>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, delay: 0.58 }}
                            className="mt-5 flex flex-wrap items-center justify-center gap-2.5"
                        >
                            {internationalSubPages.map((subPage) => {
                                const localizedHref = `/${activeLocale}${subPage.href}`;
                                const isActive = pathname === localizedHref;

                                return (
                                    <Link
                                        key={subPage.href}
                                        href={localizedHref}
                                        aria-current={isActive ? 'page' : undefined}
                                        className="inline-flex items-center justify-center rounded-full px-5 py-2 text-[0.65rem] font-medium tracking-[0.2em] uppercase transition-all duration-300 border"
                                        style={{
                                            background: isActive
                                                ? 'linear-gradient(135deg, rgba(206,162,119,0.26) 0%, rgba(240,232,239,0.7) 100%)'
                                                : 'linear-gradient(135deg, rgba(250,245,240,0.9) 0%, rgba(240,232,239,0.72) 100%)',
                                            borderColor: isActive
                                                ? 'rgba(206, 162, 119, 0.55)'
                                                : 'rgba(206, 162, 119, 0.28)',
                                            color: '#2d202c',
                                        }}
                                    >
                                        {subPage.label}
                                    </Link>
                                );
                            })}
                        </motion.div>

                        {/* Surgeon credential bar */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.6, delay: 0.7 }}
                            className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-4 text-xs"
                            style={{ color: 'rgba(45, 32, 44, 0.6)' }}
                        >
                            <span className="flex items-center gap-2">
                                <span className="font-medium">{CLINIC_INFO.founder}</span>
                                <span>·</span>
                                <span>{CLINIC_INFO.founderTitle}</span>
                            </span>
                            <span className="hidden sm:inline">·</span>
                            <span>
                                {CLINIC_INFO.founderExperience}+ years of surgical excellence
                            </span>
                        </motion.div>
                    </div>
                </div>
            </div>
        </section>
    );
}
