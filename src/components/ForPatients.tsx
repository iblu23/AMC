'use client';

import { memo, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import {
    ClipboardList,
    Bed,
    Coffee,
    CreditCard,
    Heart,
    FileText,
    HelpCircle,
    BookOpen,
    Download,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SectionIntroBackground from './SectionIntroBackground';

interface PatientContentItem {
    id: number;
    content_type: string;
    title: string;
    slug: string;
    summary?: string;
    content?: string;
    icon_key?: string;
    category?: string;
    order_index: number;
}

const ICON_MAP: Record<string, typeof ClipboardList> = {
    ClipboardList,
    Bed,
    Coffee,
    CreditCard,
    Heart,
    FileText,
    HelpCircle,
    BookOpen,
    Download,
};

const ICON_COLORS: Record<string, string> = {
    ClipboardList: 'text-blue-500',
    Bed: 'text-emerald-500',
    Coffee: 'text-amber-500',
    CreditCard: 'text-violet-500',
    Heart: 'text-rose-500',
    FileText: 'text-slate-500',
    HelpCircle: 'text-cyan-500',
    BookOpen: 'text-indigo-500',
    Download: 'text-teal-500',
};

const FALLBACK_ITEMS = [
    { icon_key: 'ClipboardList', translationKey: 'prep' },
    { icon_key: 'Bed', translationKey: 'recovery' },
    { icon_key: 'Coffee', translationKey: 'stay' },
];

const ForPatients = memo(() => {
    const { t, i18n } = useTranslation();
    const [dynamicItems, setDynamicItems] = useState<PatientContentItem[] | null>(null);

    useEffect(() => {
        const lang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];
        const params = new URLSearchParams({ published: 'true', limit: '50' });
        if (lang !== 'pl') params.set('lang', lang);

        fetch(`/api/patient-content?${params}`)
            .then((res) => res.json())
            .then((json) => {
                if (json.success && Array.isArray(json.data) && json.data.length > 0) {
                    setDynamicItems(json.data);
                }
            })
            .catch(() => {
                // Fallback to i18n translations
            });
    }, [i18n.resolvedLanguage, i18n.language]);

    // Split title segments like in OurCenterContent
    const introTitleSegments = `${t('patients.title')} ${t('patients.titleHighlight')}`
        .split(' ')
        .map((segment) => segment.trim())
        .filter(Boolean);

    const renderCards = () => {
        if (dynamicItems) {
            return dynamicItems.map((item, index) => {
                const iconKey = item.icon_key || 'FileText';
                const IconComp = ICON_MAP[iconKey] || FileText;
                const colorClass = ICON_COLORS[iconKey] || 'text-slate-500';

                return (
                    <motion.div
                        key={item.id}
                        whileHover={{ scale: 1.05, zIndex: 10 }}
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.5, delay: index * 0.1 }}
                        className="group relative bg-white dark:bg-[#201526] p-8 rounded-3xl text-center cursor-pointer border border-primary/10 ring-2 ring-primary/5 group-hover:ring-primary/30 transition-all duration-300"
                    >
                        <div className="w-16 h-16 bg-slate-100 dark:bg-white/5 text-primary rounded-2xl flex items-center justify-center mx-auto mb-6 ring-1 ring-primary/10 group-hover:ring-primary/40 transition-all duration-300">
                            <IconComp className={colorClass} size={32} />
                        </div>
                        <h3 className="font-script text-xl font-medium text-primary mb-4 uppercase tracking-wide">
                            {item.title}
                        </h3>
                        <p className="text-slate-700 dark:text-slate-300 text-sm leading-relaxed">
                            {item.summary}
                        </p>
                        <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/5 via-transparent to-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                    </motion.div>
                );
            });
        }

        return FALLBACK_ITEMS.map((item, index) => {
            const IconComp = ICON_MAP[item.icon_key] || FileText;
            const colorClass = ICON_COLORS[item.icon_key] || 'text-slate-500';

            return (
                <motion.div
                    key={item.translationKey}
                    whileHover={{ scale: 1.05, zIndex: 10 }}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                    className="group relative bg-white dark:bg-[#201526] p-8 rounded-3xl text-center cursor-pointer border border-primary/10 ring-2 ring-primary/5 group-hover:ring-primary/30 transition-all duration-300"
                >
                    <div className="w-16 h-16 bg-slate-100 dark:bg-white/5 text-primary rounded-2xl flex items-center justify-center mx-auto mb-6 ring-1 ring-primary/10 group-hover:ring-primary/40 transition-all duration-300">
                        <IconComp className={colorClass} size={32} />
                    </div>
                    <h3 className="font-script text-xl font-medium text-primary mb-4 uppercase tracking-wide">
                        {t(`patients.items.${item.translationKey}.title`)}
                    </h3>
                    <p className="text-slate-700 dark:text-slate-300 text-sm leading-relaxed">
                        {t(`patients.items.${item.translationKey}.desc`)}
                    </p>
                    <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/5 via-transparent to-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                </motion.div>
            );
        });
    };

    return (
        <section id="dla-pacjentow" className="py-6 bg-transparent relative">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                {/* Intro & Mission Section */}
                <section className="relative pt-12 pb-16 overflow-visible bg-transparent">
                    <SectionIntroBackground pageKey="for-patients" />
                    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
                        {/* Outer ambient glow */}
                        <div className="relative max-w-4xl mx-auto">
                            {/* Layer 0: Deep ambient glow */}
                            <div
                                className="absolute -inset-8 rounded-[3rem] blur-3xl"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at center, rgba(139, 92, 246, 0.15) 0%, rgba(139, 92, 246, 0.05) 40%, transparent 70%)',
                                }}
                            />

                            {/* Layer 1: Secondary warmth glow */}
                            <div
                                className="absolute -inset-4 rounded-[2.5rem] blur-2xl"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at 30% 20%, rgba(206, 162, 119, 0.12) 0%, transparent 50%)',
                                }}
                            />

                            {/* Main Glass Panel Container */}
                            <motion.div
                                className="relative group"
                                initial={{ opacity: 0, y: 40 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                            >
                                {/* Glass panel frame with gradient border */}
                                <div className="relative rounded-[2rem] overflow-hidden">
                                    {/* Gradient border effect */}
                                    <div className="absolute inset-0 rounded-[2rem] p-px">
                                        <div
                                            className="w-full h-full rounded-[2rem]"
                                            style={{
                                                background:
                                                    'linear-gradient(135deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.1) 50%, rgba(206, 162, 119, 0.3) 100%)',
                                            }}
                                        />
                                    </div>

                                    {/* Glass background layers */}
                                    <div
                                        className="relative rounded-[2rem] bg-gradient-to-br from-white/40 via-white/25 to-white/35 dark:from-white/10 dark:via-white/5 dark:to-white/15 backdrop-blur-xl"
                                        style={{
                                            boxShadow:
                                                '0 8px 32px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.3)',
                                        }}
                                    >
                                        {/* Subtle inner glow */}
                                        <div
                                            className="absolute inset-0 rounded-[2rem] pointer-events-none"
                                            style={{
                                                background:
                                                    'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.2) 0%, transparent 60%)',
                                            }}
                                        />

                                        {/* Content */}
                                        <div className="relative z-10 px-6 py-10 md:px-12 md:py-14">
                                            {/* Top decorative element - logo */}
                                            <motion.div
                                                className="flex justify-center mb-8"
                                                initial={{ opacity: 0, scale: 0.8 }}
                                                whileInView={{ opacity: 1, scale: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.6, delay: 0.2 }}
                                            >
                                                <div className="relative w-12 h-12 md:w-14 md:h-14">
                                                    <Image
                                                        src="/listlogo.png"
                                                        alt="Art Medical Center"
                                                        fill
                                                        className="object-contain p-1"
                                                        sizes="(max-width: 768px) 48px, 56px"
                                                    />
                                                    {/* Subtle glow behind logo */}
                                                    <div
                                                        className="absolute inset-0 -z-10 w-full h-full rounded-full blur-2xl"
                                                        style={{
                                                            background:
                                                                'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 70%)',
                                                        }}
                                                    />
                                                </div>
                                            </motion.div>

                                            {/* Main title - elegant typography */}
                                            <motion.h1
                                                className="font-script text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight leading-[1.25] text-center mb-8"
                                                initial={{ opacity: 0, y: 25 }}
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.7, delay: 0.4 }}
                                            >
                                                <span className="text-foreground">
                                                    {introTitleSegments.map((segment, index) => (
                                                        <span key={segment + index}>
                                                            <span>{segment}</span>
                                                            {index <
                                                                introTitleSegments.length - 1 && (
                                                                <span> </span>
                                                            )}
                                                        </span>
                                                    ))}
                                                </span>
                                            </motion.h1>

                                            {/* Decorative line with gradient */}
                                            <motion.div
                                                className="flex justify-center mb-8"
                                                initial={{ opacity: 0, scaleX: 0 }}
                                                whileInView={{ opacity: 1, scaleX: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.8, delay: 0.5 }}
                                            >
                                                <div className="h-px w-24 relative overflow-hidden">
                                                    <div
                                                        className="absolute inset-0"
                                                        style={{
                                                            background:
                                                                'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.5) 30%, rgba(206, 162, 119, 0.5) 70%, transparent 100%)',
                                                        }}
                                                    />
                                                </div>
                                            </motion.div>

                                            {/* Subtitle - elegant typography */}
                                            <motion.p
                                                className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed text-center"
                                                initial={{ opacity: 0, y: 20 }}
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.7, delay: 0.6 }}
                                            >
                                                <span className="text-foreground/85">
                                                    {t('patients.subtitle')}
                                                </span>
                                            </motion.p>

                                            {/* Bottom decorative element */}
                                            <motion.div
                                                className="flex justify-center mt-10"
                                                initial={{ opacity: 0 }}
                                                whileInView={{ opacity: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.6, delay: 0.7 }}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="h-px w-8 bg-gradient-to-r from-transparent to-primary/30" />
                                                    <div className="w-1.5 h-1.5 rounded-full bg-primary/40" />
                                                    <div className="h-px w-8 bg-gradient-to-l from-transparent to-primary/30" />
                                                </div>
                                            </motion.div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </section>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {renderCards()}
                </div>
            </div>
        </section>
    );
});

ForPatients.displayName = 'ForPatients';
export default ForPatients;
