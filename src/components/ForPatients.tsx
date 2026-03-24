'use client';

import { memo, useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence, LayoutGroup, type Variants } from 'framer-motion';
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
    X,
    ArrowRight,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SectionIntroBackground from './SectionIntroBackground';
import { SharedElement } from './motion/SharedElement';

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

const ICON_GRADIENT: Record<string, { from: string; to: string }> = {
    ClipboardList: { from: 'rgba(206,162,119,0.3)', to: 'rgba(206,162,119,0.06)' },
    Bed: { from: 'rgba(200,154,97,0.3)', to: 'rgba(200,154,97,0.06)' },
    Coffee: { from: 'rgba(185,132,78,0.3)', to: 'rgba(185,132,78,0.06)' },
    CreditCard: { from: 'rgba(159,115,64,0.3)', to: 'rgba(159,115,64,0.06)' },
    Heart: { from: 'rgba(214,177,134,0.3)', to: 'rgba(214,177,134,0.06)' },
    FileText: { from: 'rgba(206,162,119,0.3)', to: 'rgba(206,162,119,0.06)' },
    HelpCircle: { from: 'rgba(200,154,97,0.3)', to: 'rgba(200,154,97,0.06)' },
    BookOpen: { from: 'rgba(185,132,78,0.3)', to: 'rgba(185,132,78,0.06)' },
    Download: { from: 'rgba(159,115,64,0.3)', to: 'rgba(159,115,64,0.06)' },
};

const ICON_COLORS: Record<string, string> = {
    ClipboardList: 'text-[#6a4a30] dark:text-[#dcbe95]',
    Bed: 'text-[#6a4a30] dark:text-[#dcbe95]',
    Coffee: 'text-[#5b3e29] dark:text-[#ddb98e]',
    CreditCard: 'text-[#6a4a30] dark:text-[#dcbe95]',
    Heart: 'text-[#5b3e29] dark:text-[#ddb98e]',
    FileText: 'text-[#6a4a30] dark:text-[#dcbe95]',
    HelpCircle: 'text-[#6a4a30] dark:text-[#dcbe95]',
    BookOpen: 'text-[#5b3e29] dark:text-[#ddb98e]',
    Download: 'text-[#6a4a30] dark:text-[#dcbe95]',
};

const FALLBACK_ITEMS = [
    { icon_key: 'ClipboardList', translationKey: 'prep' },
    { icon_key: 'Bed', translationKey: 'recovery' },
    { icon_key: 'Coffee', translationKey: 'stay' },
];

interface SelectedContent {
    title: string;
    summary?: string;
    content?: string;
    icon_key: string;
    sharedLayoutKey: string;
}

const cardVariants: Variants = {
    hidden: { opacity: 0, y: 40, scale: 0.95 },
    visible: (i: number) => ({
        opacity: 1,
        y: 0,
        scale: 1,
        transition: {
            duration: 0.7,
            delay: i * 0.12,
            ease: [0.22, 1, 0.36, 1] as const,
        },
    }),
};

const ForPatients = memo(() => {
    const { t, i18n } = useTranslation();
    const [dynamicItems, setDynamicItems] = useState<PatientContentItem[] | null>(null);
    const [selectedContent, setSelectedContent] = useState<SelectedContent | null>(null);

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
            .catch(() => {});
    }, [i18n.resolvedLanguage, i18n.language]);

    const handleCloseModal = useCallback(() => setSelectedContent(null), []);

    useEffect(() => {
        if (!selectedContent) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') handleCloseModal();
        };
        const orig = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = orig;
            document.removeEventListener('keydown', onKey);
        };
    }, [selectedContent, handleCloseModal]);

    const introTitleSegments = `${t('patients.title')} ${t('patients.titleHighlight')}`
        .split(' ')
        .map((segment) => segment.trim())
        .filter(Boolean);

    const renderGlassCard = (
        key: string | number,
        index: number,
        iconKey: string,
        title: string,
        summary: string | undefined,
        content: string | undefined
    ) => {
        const IconComp = ICON_MAP[iconKey] || FileText;
        const colorClass = ICON_COLORS[iconKey] || 'text-slate-500';
        const gradient = ICON_GRADIENT[iconKey] || ICON_GRADIENT.FileText;

        return (
            <motion.div
                key={key}
                custom={index}
                variants={cardVariants}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: '-40px' }}
                whileHover={{
                    y: -8,
                    transition: { duration: 0.35, ease: 'easeOut' },
                }}
                onClick={() =>
                    setSelectedContent({
                        title,
                        summary,
                        content,
                        icon_key: iconKey,
                        sharedLayoutKey: `for-patients-${String(key)}`,
                    })
                }
                className="group relative cursor-pointer"
                style={{ willChange: 'transform' }}
            >
                {/* Layer 0: Ambient glow behind card */}
                <div
                    className="absolute -inset-3 rounded-[2rem] blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-700"
                    style={{
                        background: `radial-gradient(ellipse at center, ${gradient.from} 0%, transparent 70%)`,
                    }}
                />

                {/* Layer 1: Gradient border frame */}
                <div className="absolute inset-0 rounded-[1.75rem] p-px overflow-hidden">
                    <div
                        className="w-full h-full rounded-[1.75rem] opacity-60 group-hover:opacity-100 transition-opacity duration-500"
                        style={{
                            background:
                                'linear-gradient(135deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.12) 50%, rgba(206,162,119,0.3) 100%)',
                        }}
                    />
                </div>

                {/* Layer 2: Main glass panel */}
                <div
                    className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-white/50 via-white/35 to-white/45 dark:from-white/10 dark:via-white/5 dark:to-white/12 backdrop-blur-2xl group-hover:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.15)] shadow-[0_8px_32px_-8px_rgba(0,0,0,0.08)] transition-shadow duration-500"
                    style={{
                        boxShadow:
                            '0 8px 32px -8px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.4), inset 0 -1px 0 rgba(255,255,255,0.1)',
                    }}
                >
                    {/* Inner radial highlights */}
                    <div
                        className="absolute inset-0 rounded-[1.75rem] pointer-events-none"
                        style={{
                            background:
                                'radial-gradient(ellipse at 30% 0%, rgba(255,255,255,0.25) 0%, transparent 50%), radial-gradient(ellipse at 70% 100%, rgba(206,162,119,0.06) 0%, transparent 40%)',
                        }}
                    />

                    {/* Noise texture */}
                    <div
                        className="absolute inset-0 rounded-[1.75rem] pointer-events-none"
                        style={{
                            backgroundImage:
                                "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
                            opacity: 0.03,
                        }}
                    />

                    {/* Top accent line */}
                    <div
                        className="absolute top-0 inset-x-0 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-700"
                        style={{
                            background:
                                'linear-gradient(90deg, transparent 0%, rgba(139,92,246,0.4) 20%, rgba(206,162,119,0.4) 80%, transparent 100%)',
                        }}
                    />

                    {/* Card content */}
                    <div className="relative z-10 p-8 sm:p-10 flex flex-col items-center text-center min-h-[320px]">
                        {/* Icon container with glow */}
                        <div className="relative mb-8">
                            <div
                                className="absolute -inset-4 rounded-full blur-xl opacity-30 group-hover:opacity-50 transition-opacity duration-500"
                                style={{
                                    background: `radial-gradient(circle, ${gradient.from} 0%, transparent 70%)`,
                                }}
                            />
                            <SharedElement layoutId={`for-patients-icon-${String(key)}`}>
                                <div
                                    className="relative rounded-2xl bg-gradient-to-br from-[#fff7ea]/80 to-[#f9ebd7]/80 dark:from-[#2a1f1d]/80 dark:to-[#251b19]/80 backdrop-blur-sm flex items-center justify-center ring-1 ring-[#d6c0a0]/40 dark:ring-[#b59468]/30 group-hover:ring-[#ccb08a]/65 transition-all duration-500"
                                    style={{ width: '4.5rem', height: '4.5rem' }}
                                >
                                    <IconComp
                                        className={`${colorClass} transition-transform duration-500 group-hover:scale-105`}
                                        size={34}
                                    />
                                </div>
                            </SharedElement>
                        </div>

                        {/* Title */}
                        <SharedElement layoutId={`for-patients-title-${String(key)}`}>
                            <h3 className="font-script text-lg sm:text-xl font-semibold text-foreground mb-4 uppercase tracking-widest leading-tight group-hover:text-primary transition-colors duration-300">
                                {title}
                            </h3>
                        </SharedElement>

                        {/* Decorative divider */}
                        <div className="flex items-center gap-2 mb-5">
                            <div className="h-px w-6 bg-gradient-to-r from-transparent to-primary/25" />
                            <div className="w-1 h-1 rounded-full bg-primary/30" />
                            <div className="h-px w-6 bg-gradient-to-l from-transparent to-primary/25" />
                        </div>

                        {/* Summary text */}
                        <p className="text-foreground/70 text-sm leading-relaxed flex-1 line-clamp-4">
                            {summary}
                        </p>

                        {/* CTA hint */}
                        <div className="mt-6 flex items-center gap-1.5 text-xs font-medium text-primary/60 uppercase tracking-wider opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-400">
                            <span>{t('buttons.learnMore', 'Learn More')}</span>
                            <ArrowRight
                                size={12}
                                className="group-hover:translate-x-0.5 transition-transform duration-300"
                            />
                        </div>
                    </div>

                    {/* Hover shimmer */}
                    <div
                        className="absolute inset-0 pointer-events-none rounded-[1.75rem] opacity-0 group-hover:opacity-100 transition-opacity duration-700"
                        style={{
                            background:
                                'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.08) 50%, transparent 60%)',
                        }}
                    />
                </div>
            </motion.div>
        );
    };

    const renderCards = () => {
        if (dynamicItems) {
            return dynamicItems.map((item, index) =>
                renderGlassCard(
                    item.id,
                    index,
                    item.icon_key || 'FileText',
                    item.title,
                    item.summary,
                    item.content
                )
            );
        }

        return FALLBACK_ITEMS.map((item, index) =>
            renderGlassCard(
                item.translationKey,
                index,
                item.icon_key,
                t(`patients.items.${item.translationKey}.title`),
                t(`patients.items.${item.translationKey}.desc`),
                undefined
            )
        );
    };

    const renderDetailModal = () => {
        if (!selectedContent) return null;
        const iconKey = selectedContent.icon_key || 'FileText';
        const IconComp = ICON_MAP[iconKey] || FileText;
        const colorClass = ICON_COLORS[iconKey] || 'text-slate-500';
        const gradient = ICON_GRADIENT[iconKey] || ICON_GRADIENT.FileText;

        return (
            <AnimatePresence>
                <motion.div
                    className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 lg:p-8"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.4, ease: 'easeOut' }}
                >
                    {/* Layered luxury backdrop */}
                    <motion.div
                        className="absolute inset-0"
                        onClick={handleCloseModal}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        aria-hidden="true"
                    >
                        <div className="absolute inset-0 bg-[#2d202c]/60 backdrop-blur-xl" />
                        <div
                            className="absolute inset-0"
                            style={{
                                background:
                                    'radial-gradient(ellipse at 50% 30%, rgba(206,162,119,0.08) 0%, transparent 60%)',
                            }}
                        />
                    </motion.div>

                    {/* Modal container */}
                    <motion.div
                        className="relative w-full max-w-2xl"
                        initial={{ scale: 0.9, opacity: 0, y: 32 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: 32 }}
                        transition={{ type: 'spring', damping: 30, stiffness: 280 }}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="patient-modal-title"
                    >
                        <div className="relative group">
                            {/* Layer 0: Deep ambient glow */}
                            <div
                                className="absolute -inset-8 rounded-[3rem] blur-3xl"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at center, rgba(139,92,246,0.15) 0%, rgba(139,92,246,0.05) 40%, transparent 70%)',
                                }}
                            />

                            {/* Layer 1: Warm accent glow */}
                            <div
                                className="absolute -inset-4 rounded-[2.5rem] blur-2xl"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at 30% 20%, rgba(206,162,119,0.18) 0%, transparent 55%)',
                                }}
                            />

                            {/* Layer 2: Purple-gold glow ring */}
                            <div
                                className="absolute -inset-1 rounded-[2.25rem] blur-lg"
                                style={{
                                    background:
                                        'linear-gradient(135deg, var(--glow-color-1-hex, rgba(139,92,246,0.3)) 0%, var(--glow-color-2-hex, rgba(206,162,119,0.3)) 100%)',
                                    opacity: 0.4,
                                }}
                            />

                            {/* Layer 3: Gradient border frame */}
                            <div className="absolute inset-0 rounded-[2rem] p-px overflow-hidden">
                                <div
                                    className="w-full h-full rounded-[2rem]"
                                    style={{
                                        background:
                                            'linear-gradient(135deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.15) 50%, rgba(206,162,119,0.35) 100%)',
                                    }}
                                />
                            </div>

                            {/* Layer 4: Main glass panel */}
                            <div className="relative overflow-hidden rounded-[2rem] bg-gradient-medical shadow-2xl border border-primary/10">
                                <div className="relative z-10">
                                    <div
                                        className="rounded-[2rem] bg-gradient-to-br from-white/50 via-white/35 to-white/45 dark:from-white/12 dark:via-white/6 dark:to-white/18 backdrop-blur-2xl"
                                        style={{
                                            boxShadow:
                                                '0 25px 60px -12px rgba(0,0,0,0.15), 0 12px 24px -8px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(255,255,255,0.1)',
                                        }}
                                    >
                                        {/* Inner radial highlights */}
                                        <div
                                            className="absolute inset-0 rounded-[2rem] pointer-events-none"
                                            style={{
                                                background:
                                                    'radial-gradient(ellipse at 30% 0%, rgba(255,255,255,0.3) 0%, transparent 50%), radial-gradient(ellipse at 70% 100%, rgba(206,162,119,0.06) 0%, transparent 40%)',
                                            }}
                                        />

                                        {/* Noise texture overlay */}
                                        <div
                                            className="absolute inset-0 rounded-[2rem] pointer-events-none"
                                            style={{
                                                backgroundImage:
                                                    "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
                                                opacity: 0.03,
                                            }}
                                        />

                                        {/* Top accent line */}
                                        <motion.div
                                            className="absolute top-0 inset-x-0 h-px"
                                            initial={{ scaleX: 0 }}
                                            animate={{ scaleX: 1 }}
                                            transition={{
                                                duration: 1.2,
                                                delay: 0.3,
                                                ease: 'easeOut',
                                            }}
                                            style={{
                                                background:
                                                    'linear-gradient(90deg, transparent 0%, rgba(139,92,246,0.35) 20%, rgba(206,162,119,0.4) 80%, transparent 100%)',
                                            }}
                                        />

                                        {/* Header */}
                                        <div className="flex items-start justify-between p-7 sm:p-9 pb-0">
                                            <div className="flex items-center gap-5">
                                                <div className="relative flex-shrink-0">
                                                    {/* Icon ambient glow */}
                                                    <div
                                                        className="absolute -inset-4 rounded-full blur-xl"
                                                        style={{
                                                            background: `radial-gradient(circle, ${gradient.from} 0%, transparent 70%)`,
                                                            opacity: 0.65,
                                                        }}
                                                    />
                                                    <SharedElement
                                                        layoutId={`for-patients-icon-${selectedContent.sharedLayoutKey}`}
                                                    >
                                                        <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-[#fff7ea]/80 to-[#f9ebd7]/80 dark:from-[#2a1f1d]/80 dark:to-[#251b19]/80 backdrop-blur-sm flex items-center justify-center ring-1 ring-[#d6c0a0]/50 dark:ring-[#b59468]/30 shadow-lg shadow-[#cea277]/10">
                                                            <IconComp
                                                                className={colorClass}
                                                                size={30}
                                                            />
                                                        </div>
                                                    </SharedElement>
                                                </div>
                                                <div>
                                                    <SharedElement
                                                        layoutId={`for-patients-title-${selectedContent.sharedLayoutKey}`}
                                                    >
                                                        <h2
                                                            id="patient-modal-title"
                                                            className="font-script text-xl sm:text-2xl font-semibold text-foreground uppercase tracking-widest leading-tight"
                                                        >
                                                            {selectedContent.title}
                                                        </h2>
                                                    </SharedElement>
                                                    {/* Decorative gold accent line */}
                                                    <motion.div
                                                        className="mt-3 h-px w-20 relative overflow-hidden"
                                                        initial={{ scaleX: 0, originX: 0 }}
                                                        animate={{ scaleX: 1 }}
                                                        transition={{
                                                            duration: 0.8,
                                                            delay: 0.4,
                                                            ease: 'easeOut',
                                                        }}
                                                    >
                                                        <div
                                                            className="absolute inset-0"
                                                            style={{
                                                                background:
                                                                    'linear-gradient(90deg, rgba(206,162,119,0.6) 0%, rgba(139,92,246,0.3) 60%, transparent 100%)',
                                                            }}
                                                        />
                                                    </motion.div>
                                                </div>
                                            </div>
                                            <motion.button
                                                onClick={handleCloseModal}
                                                className="p-2.5 rounded-full bg-white/20 dark:bg-white/5 hover:bg-white/40 dark:hover:bg-white/10 backdrop-blur-sm border border-white/20 transition-colors duration-300 mt-1 shadow-sm"
                                                whileHover={{ scale: 1.1, rotate: 90 }}
                                                whileTap={{ scale: 0.9 }}
                                                aria-label={t('buttons.close')}
                                            >
                                                <X className="w-4.5 h-4.5 text-foreground/50" />
                                            </motion.button>
                                        </div>

                                        {/* Separator */}
                                        <div className="mx-7 sm:mx-9 mt-5">
                                            <div
                                                className="h-px"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent 0%, rgba(206,162,119,0.2) 20%, rgba(255,255,255,0.15) 50%, rgba(206,162,119,0.2) 80%, transparent 100%)',
                                                }}
                                            />
                                        </div>

                                        {/* Content area */}
                                        <div className="p-7 sm:p-9 pt-5 sm:pt-6 max-h-[60vh] overflow-y-auto scrollbar-thin scrollbar-thumb-[#cea277]/20 scrollbar-track-transparent">
                                            {selectedContent.summary && (
                                                <motion.p
                                                    className="text-foreground/80 text-base sm:text-lg leading-relaxed mb-7 font-medium tracking-wide"
                                                    style={{
                                                        textShadow: '0 1px 2px rgba(0,0,0,0.04)',
                                                    }}
                                                    initial={{ opacity: 0, y: 12 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    transition={{ duration: 0.5, delay: 0.2 }}
                                                >
                                                    {selectedContent.summary}
                                                </motion.p>
                                            )}
                                            {selectedContent.content && (
                                                <motion.div
                                                    className="prose prose-slate dark:prose-invert max-w-none text-sm sm:text-[0.9375rem] leading-[1.8] [&_p]:mb-5 [&_ul]:mb-5 [&_ol]:mb-5 [&_li]:mb-1.5 [&_h2]:font-script [&_h2]:tracking-wider [&_h2]:text-foreground/90 [&_h3]:font-script [&_h3]:tracking-wider [&_h3]:text-foreground/85 [&_strong]:text-foreground/90 [&_a]:text-[#cea277] [&_a]:underline-offset-2 [&_a]:decoration-[#cea277]/30 [&_a:hover]:decoration-[#cea277]/60 [&_blockquote]:border-l-[#cea277]/30 [&_blockquote]:bg-[#cea277]/[0.04] [&_blockquote]:rounded-r-xl [&_blockquote]:py-3 [&_blockquote]:px-5"
                                                    dangerouslySetInnerHTML={{
                                                        __html: selectedContent.content,
                                                    }}
                                                    initial={{ opacity: 0, y: 16 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    transition={{ duration: 0.6, delay: 0.3 }}
                                                />
                                            )}
                                            {!selectedContent.content &&
                                                !selectedContent.summary && (
                                                    <motion.div
                                                        className="text-center py-12"
                                                        initial={{ opacity: 0 }}
                                                        animate={{ opacity: 1 }}
                                                        transition={{ duration: 0.5, delay: 0.3 }}
                                                    >
                                                        <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-gradient-to-br from-[#fff7ea]/60 to-[#f9ebd7]/60 flex items-center justify-center ring-1 ring-[#d6c0a0]/20">
                                                            <FileText className="w-5 h-5 text-[#cea277]/60" />
                                                        </div>
                                                        <p className="text-foreground/45 text-sm italic tracking-wide">
                                                            {t(
                                                                'patients.noContentYet',
                                                                'Detailed information coming soon.'
                                                            )}
                                                        </p>
                                                    </motion.div>
                                                )}
                                        </div>

                                        {/* Footer */}
                                        <div className="px-7 sm:px-9 pb-7 sm:pb-9">
                                            {/* Top border with gradient */}
                                            <div
                                                className="h-px mb-5"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent 0%, rgba(206,162,119,0.2) 20%, rgba(255,255,255,0.15) 50%, rgba(206,162,119,0.2) 80%, transparent 100%)',
                                                }}
                                            />
                                            <div className="flex items-center justify-center gap-4">
                                                <div className="h-px w-10 bg-gradient-to-r from-transparent to-[#cea277]/25" />
                                                <div className="flex items-center gap-1.5">
                                                    <div className="w-1 h-1 rounded-full bg-[#cea277]/30" />
                                                    <div className="w-1.5 h-1.5 rounded-full bg-[#cea277]/45" />
                                                    <div className="w-1 h-1 rounded-full bg-[#cea277]/30" />
                                                </div>
                                                <div className="h-px w-10 bg-gradient-to-l from-transparent to-[#cea277]/25" />
                                            </div>
                                        </div>

                                        {/* Entrance shimmer */}
                                        <motion.div
                                            className="absolute inset-0 pointer-events-none rounded-[2rem]"
                                            style={{
                                                background:
                                                    'linear-gradient(105deg, transparent 35%, rgba(255,255,255,0.1) 45%, rgba(206,162,119,0.04) 50%, rgba(255,255,255,0.1) 55%, transparent 65%)',
                                            }}
                                            initial={{ x: '-100%' }}
                                            animate={{ x: '200%' }}
                                            transition={{
                                                duration: 2.5,
                                                delay: 0.6,
                                                ease: 'easeInOut',
                                            }}
                                        />

                                        {/* Bottom accent line */}
                                        <motion.div
                                            className="absolute bottom-0 inset-x-0 h-px"
                                            initial={{ scaleX: 0 }}
                                            animate={{ scaleX: 1 }}
                                            transition={{
                                                duration: 1.2,
                                                delay: 0.5,
                                                ease: 'easeOut',
                                            }}
                                            style={{
                                                background:
                                                    'linear-gradient(90deg, transparent 0%, rgba(206,162,119,0.25) 30%, rgba(139,92,246,0.2) 70%, transparent 100%)',
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </motion.div>
            </AnimatePresence>
        );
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
                                {/* Layer 2: Purple glass border frame */}
                                <div className="absolute -inset-[20px] rounded-[2rem] bg-gradient-to-r from-primary/70 via-primary/50 to-primary/70 opacity-[0.35] group-hover:opacity-[0.45] transition-opacity duration-300 pointer-events-none" />

                                {/* Inner glow border */}
                                <div className="absolute -inset-[16px] rounded-[1.75rem] border border-primary/20 pointer-events-none" />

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
                                        className="relative rounded-[2rem] bg-white dark:bg-gray-900 backdrop-blur-xl"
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
                                                        src="/Kwiatek.png"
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

                <LayoutGroup id="for-patients-shared-elements">
                    {/* Patient Information Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 lg:gap-10">
                        {renderCards()}
                    </div>

                    {/* Detail Modal */}
                    {selectedContent && renderDetailModal()}
                </LayoutGroup>
            </div>
        </section>
    );
});

ForPatients.displayName = 'ForPatients';
export default ForPatients;
