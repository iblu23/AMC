'use client';

import { memo, useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import {
    motion,
    AnimatePresence,
    LayoutGroup,
    useReducedMotion,
    type Variants,
} from 'framer-motion';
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
import { useFocusTrap } from '../hooks/useFocusTrap';
import SectionIntroPanel from './SectionIntroPanel';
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

const forPatientsDescriptionFontFamily =
    "var(--font-josefin-sans), 'Josefin Sans', 'Proxima Nova', var(--font-body), sans-serif";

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

const DEFAULT_VIEWPORT_SIZE = {
    width: 1280,
    height: 720,
};

interface SelectedContent {
    title: string;
    summary?: string;
    content?: string;
    icon_key: string;
    sharedLayoutKey: string;
}

const ForPatients = memo(() => {
    const { t, i18n } = useTranslation();
    const prefersReducedMotion = useReducedMotion();
    const [isMounted, setIsMounted] = useState(false);
    const [viewportSize, setViewportSize] = useState(DEFAULT_VIEWPORT_SIZE);
    const [dynamicItems, setDynamicItems] = useState<PatientContentItem[] | null>(null);
    const [selectedContent, setSelectedContent] = useState<SelectedContent | null>(null);
    const modalRef = useRef<HTMLDivElement>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const triggerButtonRef = useRef<HTMLButtonElement | null>(null);

    useFocusTrap(modalRef, !!selectedContent);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    useEffect(() => {
        const updateViewportSize = () => {
            setViewportSize({
                width: window.innerWidth,
                height: Math.round(window.visualViewport?.height ?? window.innerHeight),
            });
        };

        const visualViewport = window.visualViewport;

        updateViewportSize();
        window.addEventListener('resize', updateViewportSize, { passive: true });
        window.addEventListener('orientationchange', updateViewportSize, { passive: true });
        visualViewport?.addEventListener('resize', updateViewportSize, { passive: true });
        visualViewport?.addEventListener('scroll', updateViewportSize, { passive: true });

        return () => {
            window.removeEventListener('resize', updateViewportSize);
            window.removeEventListener('orientationchange', updateViewportSize);
            visualViewport?.removeEventListener('resize', updateViewportSize);
            visualViewport?.removeEventListener('scroll', updateViewportSize);
        };
    }, []);

    const modalHorizontalPadding =
        viewportSize.width >= 1024 ? 32 : viewportSize.width >= 640 ? 24 : 16;
    const modalVerticalPadding =
        viewportSize.width >= 1024 ? 64 : viewportSize.width >= 640 ? 48 : 32;
    const modalTopAligned = viewportSize.width < 640 || viewportSize.height < 720;
    const modalSafeAreaMaxHeight = `calc(${viewportSize.height}px - ${modalVerticalPadding}px - var(--safe-top, env(safe-area-inset-top, 0px)) - var(--safe-bottom, env(safe-area-inset-bottom, 0px)))`;
    const modalOverlayStyle: CSSProperties = {
        alignItems: modalTopAligned ? 'flex-start' : 'center',
        paddingTop: `calc(${modalVerticalPadding / 2}px + var(--safe-top, env(safe-area-inset-top, 0px)))`,
        paddingRight: `calc(${modalHorizontalPadding}px + var(--safe-right, env(safe-area-inset-right, 0px)))`,
        paddingBottom: `calc(${modalVerticalPadding / 2}px + var(--safe-bottom, env(safe-area-inset-bottom, 0px)))`,
        paddingLeft: `calc(${modalHorizontalPadding}px + var(--safe-left, env(safe-area-inset-left, 0px)))`,
    };
    const modalShellStyle: CSSProperties = {
        height: modalSafeAreaMaxHeight,
        marginTop: 0,
        marginBottom: 0,
        maxHeight: modalSafeAreaMaxHeight,
    };
    const modalContentStyle: CSSProperties = {
        height: '100%',
        maxHeight: modalSafeAreaMaxHeight,
    };

    const cardVariants: Variants = prefersReducedMotion
        ? {
              hidden: { opacity: 1, y: 0, scale: 1 },
              visible: () => ({
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: { duration: 0.01 },
              }),
          }
        : {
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
        const documentElement = document.documentElement;
        const originalBodyOverflow = document.body.style.overflow;
        const originalHtmlOverflow = documentElement.style.overflow;
        const originalBodyPaddingRight = document.body.style.paddingRight;
        const scrollbarCompensation = Math.max(window.innerWidth - documentElement.clientWidth, 0);

        document.body.style.overflow = 'hidden';
        documentElement.style.overflow = 'hidden';
        if (scrollbarCompensation > 0) {
            document.body.style.paddingRight = `${scrollbarCompensation}px`;
        }

        const focusTimer = window.setTimeout(() => closeButtonRef.current?.focus(), 80);
        document.addEventListener('keydown', onKey);
        return () => {
            window.clearTimeout(focusTimer);
            document.body.style.overflow = originalBodyOverflow;
            document.body.style.paddingRight = originalBodyPaddingRight;
            documentElement.style.overflow = originalHtmlOverflow;
            document.removeEventListener('keydown', onKey);
            triggerButtonRef.current?.focus();
        };
    }, [selectedContent, handleCloseModal]);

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
            <motion.button
                key={key}
                type="button"
                custom={index}
                variants={cardVariants}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: '-40px' }}
                whileHover={
                    prefersReducedMotion
                        ? undefined
                        : {
                              y: -8,
                              transition: { duration: 0.35, ease: 'easeOut' },
                          }
                }
                whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
                onClick={(event) => {
                    triggerButtonRef.current = event.currentTarget;
                    setSelectedContent({
                        title,
                        summary,
                        content,
                        icon_key: iconKey,
                        sharedLayoutKey: `for-patients-${String(key)}`,
                    });
                }}
                aria-haspopup="dialog"
                className="group relative block w-full touch-manipulation rounded-[1.75rem] text-left transition-transform duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/30 focus-visible:ring-offset-4 focus-visible:ring-offset-[rgba(255,253,250,0.95)] active:scale-[0.99]"
            >
                {/* Layer 0: Ambient glow behind card */}
                <div
                    className="absolute -inset-3 hidden rounded-[2rem] blur-2xl opacity-0 transition-opacity duration-700 sm:block group-hover:opacity-100"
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
                    className="relative overflow-hidden rounded-[1.75rem] bg-[rgba(255,253,250,0.92)] shadow-[0_8px_32px_-8px_rgba(0,0,0,0.08)] transition-shadow duration-500 supports-[backdrop-filter:blur(0px)]:bg-gradient-to-br supports-[backdrop-filter:blur(0px)]:from-white/50 supports-[backdrop-filter:blur(0px)]:via-white/35 supports-[backdrop-filter:blur(0px)]:to-white/45 supports-[backdrop-filter:blur(0px)]:backdrop-blur-2xl dark:bg-[rgba(37,27,25,0.9)] dark:supports-[backdrop-filter:blur(0px)]:from-white/10 dark:supports-[backdrop-filter:blur(0px)]:via-white/5 dark:supports-[backdrop-filter:blur(0px)]:to-white/12 group-hover:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.15)]"
                    style={{
                        boxShadow:
                            '0 8px 32px -8px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.4), inset 0 -1px 0 rgba(255,255,255,0.1)',
                        WebkitBackdropFilter: 'blur(24px)',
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
                        className="pointer-events-none absolute inset-0 hidden rounded-[1.75rem] sm:block"
                        style={{
                            backgroundImage:
                                "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
                            opacity: 0.03,
                        }}
                    />

                    {/* Top accent line */}
                    <div
                        className="absolute inset-x-0 top-0 h-px opacity-0 transition-opacity duration-700 group-hover:opacity-100"
                        style={{
                            background:
                                'linear-gradient(90deg, transparent 0%, rgba(139,92,246,0.4) 20%, rgba(206,162,119,0.4) 80%, transparent 100%)',
                        }}
                    />

                    {/* Card content */}
                    <div className="relative z-10 flex min-h-[280px] flex-col items-center p-6 text-center sm:min-h-[300px] sm:p-8 lg:min-h-[320px] lg:p-10">
                        {/* Icon container with glow */}
                        <div className="relative mb-6 sm:mb-8">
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
                            <h3
                                className="mb-4 font-script text-base font-semibold uppercase leading-tight tracking-[0.22em] text-foreground transition-colors duration-300 group-hover:text-primary sm:text-lg lg:text-xl"
                                style={{ fontFamily: forPatientsDescriptionFontFamily }}
                            >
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
                        <p
                            className="flex-1 text-sm leading-relaxed text-foreground/70 sm:text-[0.95rem] line-clamp-4 text-justify"
                            style={{ fontFamily: forPatientsDescriptionFontFamily }}
                        >
                            {summary}
                        </p>

                        {/* CTA hint */}
                        <div className="mt-6 flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-primary/60 opacity-100 transition-all duration-200 ease-in-out lg:translate-y-2 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100 lg:group-focus-within:translate-y-0 lg:group-focus-within:opacity-100 motion-reduce:transition-none">
                            <span>{t('buttons.learnMore', 'Learn More')}</span>
                            <ArrowRight
                                size={12}
                                className="group-hover:translate-x-0.5 transition-transform duration-300"
                            />
                        </div>
                    </div>

                    {/* Hover shimmer */}
                    {!prefersReducedMotion ? (
                        <div
                            className="pointer-events-none absolute inset-0 hidden rounded-[1.75rem] opacity-0 transition-opacity duration-700 sm:block group-hover:opacity-100"
                            style={{
                                background:
                                    'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.08) 50%, transparent 60%)',
                            }}
                        />
                    ) : null}
                </div>
            </motion.button>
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
                    data-testid="for-patients-modal-overlay"
                    className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-6 lg:p-8"
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: prefersReducedMotion ? 0.01 : 0.4, ease: 'easeOut' }}
                    style={modalOverlayStyle}
                >
                    {/* Layered luxury backdrop */}
                    <motion.div
                        className="fixed inset-0"
                        onClick={handleCloseModal}
                        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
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

                    <motion.div
                        data-testid="for-patients-modal-shell"
                        className="relative w-full max-h-full overflow-hidden sm:max-w-2xl"
                        initial={
                            prefersReducedMotion
                                ? { opacity: 1, y: 0, scale: 1 }
                                : { scale: 0.96, opacity: 0, y: 32 }
                        }
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={
                            prefersReducedMotion
                                ? { opacity: 0, y: 0, scale: 1 }
                                : { scale: 0.98, opacity: 0, y: 24 }
                        }
                        transition={
                            prefersReducedMotion
                                ? { duration: 0.01 }
                                : { type: 'spring', damping: 30, stiffness: 280 }
                        }
                        onClick={(event) => event.stopPropagation()}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="patient-modal-title"
                        style={modalShellStyle}
                    >
                        <div className="relative group">
                            {/* Layer 0: Deep ambient glow */}
                            <div
                                className="absolute -inset-8 hidden rounded-[3rem] blur-3xl sm:block"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at center, rgba(139,92,246,0.15) 0%, rgba(139,92,246,0.05) 40%, transparent 70%)',
                                }}
                            />

                            {/* Layer 1: Warm accent glow */}
                            <div
                                className="absolute -inset-4 hidden rounded-[2.5rem] blur-2xl sm:block"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at 30% 20%, rgba(206,162,119,0.18) 0%, transparent 55%)',
                                }}
                            />

                            {/* Layer 2: Purple-gold glow ring */}
                            <div
                                className="absolute -inset-1 hidden rounded-[2.25rem] blur-lg sm:block"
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
                            <div
                                ref={modalRef}
                                className="relative flex min-h-0 max-h-full flex-col overflow-hidden rounded-[1.75rem] border border-primary/10 bg-gradient-medical shadow-2xl sm:rounded-[2rem]"
                                style={modalContentStyle}
                            >
                                <div className="relative z-10 flex min-h-0 flex-1 flex-col">
                                    <div
                                        className="flex min-h-0 flex-1 flex-col rounded-[1.75rem] bg-[rgba(255,253,250,0.95)] supports-[backdrop-filter:blur(0px)]:bg-gradient-to-br supports-[backdrop-filter:blur(0px)]:from-white/50 supports-[backdrop-filter:blur(0px)]:via-white/35 supports-[backdrop-filter:blur(0px)]:to-white/45 supports-[backdrop-filter:blur(0px)]:backdrop-blur-2xl dark:bg-[rgba(37,27,25,0.92)] dark:supports-[backdrop-filter:blur(0px)]:from-white/12 dark:supports-[backdrop-filter:blur(0px)]:via-white/6 dark:supports-[backdrop-filter:blur(0px)]:to-white/18 sm:rounded-[2rem]"
                                        style={{
                                            boxShadow:
                                                '0 25px 60px -12px rgba(0,0,0,0.15), 0 12px 24px -8px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(255,255,255,0.1)',
                                            WebkitBackdropFilter: 'blur(24px)',
                                        }}
                                    >
                                        {/* Inner radial highlights */}
                                        <div
                                            className="pointer-events-none absolute inset-0 rounded-[1.75rem] sm:rounded-[2rem]"
                                            style={{
                                                background:
                                                    'radial-gradient(ellipse at 30% 0%, rgba(255,255,255,0.3) 0%, transparent 50%), radial-gradient(ellipse at 70% 100%, rgba(206,162,119,0.06) 0%, transparent 40%)',
                                            }}
                                        />

                                        {/* Noise texture overlay */}
                                        <div
                                            className="pointer-events-none absolute inset-0 hidden rounded-[1.75rem] sm:block sm:rounded-[2rem]"
                                            style={{
                                                backgroundImage:
                                                    "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
                                                opacity: 0.03,
                                            }}
                                        />

                                        {/* Top accent line */}
                                        <motion.div
                                            className="absolute top-0 inset-x-0 h-px"
                                            initial={prefersReducedMotion ? false : { scaleX: 0 }}
                                            animate={{ scaleX: 1 }}
                                            transition={{
                                                duration: prefersReducedMotion ? 0.01 : 1.2,
                                                delay: 0.3,
                                                ease: 'easeOut',
                                            }}
                                            style={{
                                                background:
                                                    'linear-gradient(90deg, transparent 0%, rgba(139,92,246,0.35) 20%, rgba(206,162,119,0.4) 80%, transparent 100%)',
                                            }}
                                        />

                                        {/* Header */}
                                        <div className="flex items-start justify-between gap-4 p-5 pb-0 sm:p-7 sm:pb-0 lg:p-9 lg:pb-0">
                                            <div className="flex min-w-0 items-start gap-4 pr-3 sm:gap-5 sm:pr-10">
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
                                                            className="font-script text-lg font-semibold uppercase leading-tight tracking-[0.18em] text-foreground sm:text-xl lg:text-2xl"
                                                            style={{
                                                                fontFamily:
                                                                    forPatientsDescriptionFontFamily,
                                                            }}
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
                                                ref={closeButtonRef}
                                                onClick={handleCloseModal}
                                                className="mt-0.5 flex shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/20 shadow-sm transition-colors duration-300 hover:bg-white/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 dark:bg-white/5 dark:hover:bg-white/10"
                                                whileHover={
                                                    prefersReducedMotion
                                                        ? undefined
                                                        : { scale: 1.05, rotate: 90 }
                                                }
                                                whileTap={
                                                    prefersReducedMotion
                                                        ? undefined
                                                        : { scale: 0.94 }
                                                }
                                                aria-label={t('buttons.close')}
                                                style={{
                                                    width: '48px',
                                                    minWidth: '48px',
                                                    height: '48px',
                                                    minHeight: '48px',
                                                }}
                                            >
                                                <X className="w-4.5 h-4.5 text-foreground/50" />
                                            </motion.button>
                                        </div>

                                        {/* Separator */}
                                        <div className="mx-5 mt-4 sm:mx-7 sm:mt-5 lg:mx-9">
                                            <div
                                                className="h-px"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent 0%, rgba(206,162,119,0.2) 20%, rgba(255,255,255,0.15) 50%, rgba(206,162,119,0.2) 80%, transparent 100%)',
                                                }}
                                            />
                                        </div>

                                        {/* Content area */}
                                        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 pt-4 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-[#cea277]/20 [-webkit-overflow-scrolling:touch] sm:p-7 sm:pt-5 lg:p-9 lg:pt-6">
                                            {selectedContent.summary && (
                                                <motion.p
                                                    className="text-foreground/80 text-base sm:text-lg leading-relaxed mb-7 font-medium tracking-wide text-justify"
                                                    style={{
                                                        textShadow: '0 1px 2px rgba(0,0,0,0.04)',
                                                        fontFamily:
                                                            forPatientsDescriptionFontFamily,
                                                    }}
                                                    initial={
                                                        prefersReducedMotion
                                                            ? false
                                                            : { opacity: 0, y: 12 }
                                                    }
                                                    animate={{ opacity: 1, y: 0 }}
                                                    transition={{
                                                        duration: prefersReducedMotion ? 0.01 : 0.5,
                                                        delay: 0.2,
                                                    }}
                                                >
                                                    {selectedContent.summary}
                                                </motion.p>
                                            )}
                                            {selectedContent.content && (
                                                <motion.div
                                                    className="prose prose-slate dark:prose-invert max-w-none text-sm sm:text-[0.9375rem] leading-[1.8] text-justify [&_p]:mb-5 [&_ul]:mb-5 [&_ol]:mb-5 [&_li]:mb-1.5 [&_h2]:font-script [&_h2]:tracking-wider [&_h2]:text-foreground/90 [&_h3]:font-script [&_h3]:tracking-wider [&_h3]:text-foreground/85 [&_strong]:text-foreground/90 [&_a]:text-[#cea277] [&_a]:underline-offset-2 [&_a]:decoration-[#cea277]/30 [&_a:hover]:decoration-[#cea277]/60 [&_blockquote]:border-l-[#cea277]/30 [&_blockquote]:bg-[#cea277]/[0.04] [&_blockquote]:rounded-r-xl [&_blockquote]:py-3 [&_blockquote]:px-5"
                                                    style={{
                                                        whiteSpace: 'pre-wrap',
                                                        fontFamily:
                                                            forPatientsDescriptionFontFamily,
                                                    }}
                                                    dangerouslySetInnerHTML={{
                                                        __html: selectedContent.content.replace(
                                                            /\n/g,
                                                            '<br/>'
                                                        ),
                                                    }}
                                                    initial={
                                                        prefersReducedMotion
                                                            ? false
                                                            : { opacity: 0, y: 16 }
                                                    }
                                                    animate={{ opacity: 1, y: 0 }}
                                                    transition={{
                                                        duration: prefersReducedMotion ? 0.01 : 0.6,
                                                        delay: 0.3,
                                                    }}
                                                />
                                            )}
                                            {!selectedContent.content &&
                                                !selectedContent.summary && (
                                                    <motion.div
                                                        className="text-center py-12"
                                                        initial={
                                                            prefersReducedMotion
                                                                ? false
                                                                : { opacity: 0 }
                                                        }
                                                        animate={{ opacity: 1 }}
                                                        transition={{
                                                            duration: prefersReducedMotion
                                                                ? 0.01
                                                                : 0.5,
                                                            delay: 0.3,
                                                        }}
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
                                        <div className="px-5 pb-5 sm:px-7 sm:pb-7 lg:px-9 lg:pb-9">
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
                                        {!prefersReducedMotion ? (
                                            <motion.div
                                                className="pointer-events-none absolute inset-0 hidden rounded-[1.75rem] sm:block sm:rounded-[2rem]"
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
                                        ) : null}

                                        {/* Bottom accent line */}
                                        <motion.div
                                            className="absolute bottom-0 inset-x-0 h-px"
                                            initial={prefersReducedMotion ? false : { scaleX: 0 }}
                                            animate={{ scaleX: 1 }}
                                            transition={{
                                                duration: prefersReducedMotion ? 0.01 : 1.2,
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
            <div className="mx-auto max-w-[1600px] px-4 sm:px-6 md:px-10 lg:px-16 xl:px-24">
                {/* Intro & Mission Section */}
                <section className="relative pt-12 pb-16 overflow-visible bg-transparent">
                    <SectionIntroPanel
                        title={
                            <span
                                style={{
                                    color: 'rgb(119, 82, 98)',
                                }}
                            >
                                <span className="block">{t('patients.title')}</span>
                                <span className="block">{t('patients.titleHighlight')}</span>
                            </span>
                        }
                    />
                </section>

                <LayoutGroup id="for-patients-shared-elements">
                    {/* Patient Information Grid */}
                    <div className="grid auto-rows-fr grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3 lg:gap-8 xl:gap-10 md:grid-cols-2">
                        {renderCards()}
                    </div>

                    {/* Detail Modal */}
                    {isMounted && selectedContent
                        ? createPortal(renderDetailModal(), document.body)
                        : null}
                </LayoutGroup>
            </div>
        </section>
    );
});

ForPatients.displayName = 'ForPatients';
export default ForPatients;
