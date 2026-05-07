'use client';

import {
    type CSSProperties,
    type KeyboardEvent,
    useCallback,
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
} from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ArrowUpRight, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import SmartImage from '@/components/images/SmartImage';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import { MOTION_EASING } from '@/motion/tokens';

/**
 * Public-facing shape of a procedure as returned by `/api/procedures/featured`.
 * Mirrors the columns selected in
 * `src/server/repositories/procedures.repository.ts#listFeaturedProcedures`,
 * trimmed to the safe, non-PII subset the carousel actually needs. Optional
 * because legacy schema fallback may return NULL for some columns.
 */
export interface FeaturedProcedurePublic {
    id: number;
    slug: string;
    name: string;
    description?: string | null;
    detailed_description?: string | null;
    category?: string | null;
    subcategory?: string | null;
    duration_minutes?: number | null;
    image_url?: string | null;
    image_alt?: string | null;
    is_featured?: number | boolean | null;
    order_index?: number | null;
}

export interface FeaturedProceduresCarouselProps {
    procedures: FeaturedProcedurePublic[];
    /** Locale-aware base path for procedure detail pages, e.g. `/pl/zabiegi`. */
    localizedBasePath: string;
}

const SUPPORTED_LOCALES = ['pl', 'en', 'de'] as const;
type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];
const PROCEDURES_ROUTE_SEGMENT: Record<SupportedLocale, 'zabiegi' | 'procedures'> = {
    pl: 'zabiegi',
    en: 'procedures',
    de: 'procedures',
};

/* Glass tokens — aligned with HomeRecommendedIntro and FuturisticHeroPanel. */
const PLUM_BORDER_GRADIENT =
    'linear-gradient(148deg, rgba(91, 59, 74, 0.75) 0%, rgba(119, 82, 98, 0.75) 18%, rgba(151, 124, 137, 0.75) 38%, rgba(174, 145, 157, 0.75) 50%, rgba(151, 124, 137, 0.75) 62%, rgba(134, 104, 119, 0.75) 82%, rgba(63, 33, 46, 0.75) 100%)';
const WARM_GLASS_BG =
    'linear-gradient(160deg, rgba(255, 253, 250, 0.78) 0%, rgba(252, 248, 242, 0.74) 45%, rgba(250, 245, 238, 0.70) 100%)';
const CARD_GLASS_BG =
    'linear-gradient(165deg, rgba(255, 253, 250, 0.92) 0%, rgba(252, 247, 240, 0.84) 55%, rgba(248, 242, 234, 0.78) 100%)';
const INNER_GLOW =
    '0 1px 0 rgba(255, 255, 255, 0.92) inset, 0 0 0 1px rgba(255, 255, 255, 0.45) inset, 0 18px 48px -22px rgba(63, 33, 46, 0.35), 0 6px 18px -8px rgba(91, 59, 74, 0.18)';
const NAV_BUTTON_GLASS =
    'linear-gradient(160deg, rgba(255, 253, 250, 0.92) 0%, rgba(252, 247, 240, 0.85) 100%)';
const PLUM_TEXT = 'rgb(119, 82, 98)';
const PLUM_DEEP = 'rgb(91, 59, 74)';
const PLUM_INK = 'rgba(46, 25, 43, 0.78)';

function buildLocalizedHref(basePath: string, slug: string): string {
    const trimmed = basePath.replace(/\/+$/, '');
    return `${trimmed}/${slug}`;
}

function clampDescription(value: string | null | undefined, fallback: string): string {
    const text = (value ?? '').trim();
    if (!text) return fallback;
    if (text.length <= 180) return text;
    return `${text.slice(0, 178).trimEnd()}…`;
}

function ProcedureCard({
    procedure,
    href,
    fallbackDescription,
    minutesLabelTemplate,
    learnMoreLabel,
}: {
    procedure: FeaturedProcedurePublic;
    href: string;
    fallbackDescription: string;
    minutesLabelTemplate: (minutes: number) => string;
    learnMoreLabel: string;
}) {
    const description = clampDescription(
        procedure.description ?? procedure.detailed_description,
        fallbackDescription
    );
    const resolvedImage = resolveMediaUrl(procedure.image_url ?? '');
    const imageSrc = resolvedImage || '/images/procedures/general.png';
    const imageAlt = procedure.image_alt?.trim() || procedure.name;
    const category = (procedure.subcategory ?? procedure.category ?? '').trim();
    const duration =
        typeof procedure.duration_minutes === 'number' && procedure.duration_minutes > 0
            ? procedure.duration_minutes
            : null;

    return (
        <Link
            href={href}
            prefetch={false}
            className="group relative block h-full rounded-[1.75rem] outline-none focus-visible:ring-2 focus-visible:ring-[rgba(91,59,74,0.55)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent transition-transform duration-300 ease-out hover:-translate-y-1"
            aria-label={`${procedure.name} — ${learnMoreLabel}`}
        >
            <span
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-[1.75rem]"
                style={{
                    padding: '1.5px',
                    background: PLUM_BORDER_GRADIENT,
                    WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                    WebkitMaskComposite: 'xor',
                    maskComposite: 'exclude',
                    opacity: 0.55,
                    zIndex: 2,
                    transition: 'opacity 220ms ease-in-out',
                }}
            />
            <span
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-[1.75rem] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-300 ease-in-out"
                style={{
                    padding: '1.5px',
                    background: PLUM_BORDER_GRADIENT,
                    WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                    WebkitMaskComposite: 'xor',
                    maskComposite: 'exclude',
                    zIndex: 3,
                }}
            />
            <article
                className="relative z-[1] flex h-full flex-col overflow-hidden rounded-[1.75rem]"
                style={{
                    background: CARD_GLASS_BG,
                    backdropFilter: 'blur(28px) saturate(1.55) brightness(1.02)',
                    WebkitBackdropFilter: 'blur(28px) saturate(1.55) brightness(1.02)',
                    border: '1px solid rgba(206, 163, 120, 0.20)',
                    boxShadow: INNER_GLOW,
                }}
            >
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-t-[1.75rem]">
                    <SmartImage
                        src={imageSrc}
                        alt={imageAlt}
                        fill
                        sizes="(min-width: 1280px) 24rem, (min-width: 1024px) 30vw, (min-width: 640px) 45vw, 88vw"
                        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                        fallbackSrc="/images/procedures/general.png"
                    />
                    <span
                        aria-hidden
                        className="pointer-events-none absolute inset-0"
                        style={{
                            background:
                                'linear-gradient(180deg, rgba(63, 33, 46, 0.0) 38%, rgba(63, 33, 46, 0.45) 100%)',
                        }}
                    />
                    {category ? (
                        <span
                            className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.68rem] font-medium uppercase tracking-[0.18em]"
                            style={{
                                background: 'rgba(255, 253, 250, 0.82)',
                                backdropFilter: 'blur(14px) saturate(1.4)',
                                WebkitBackdropFilter: 'blur(14px) saturate(1.4)',
                                color: PLUM_DEEP,
                                border: '1px solid rgba(91, 59, 74, 0.18)',
                                boxShadow: '0 1px 0 rgba(255,255,255,0.6) inset',
                            }}
                        >
                            {category}
                        </span>
                    ) : null}
                </div>

                <div className="relative flex flex-1 flex-col gap-4 p-6 sm:p-7">
                    <h3
                        className="font-script text-2xl sm:text-[1.65rem] font-semibold leading-tight tracking-tight"
                        style={{ color: PLUM_TEXT }}
                    >
                        {procedure.name}
                    </h3>

                    <p
                        className="text-sm sm:text-[0.95rem] leading-relaxed font-light"
                        style={{ color: PLUM_INK }}
                    >
                        {description}
                    </p>

                    <div className="mt-auto flex items-center justify-between gap-3 pt-2">
                        <div className="flex items-center gap-2">
                            {duration ? (
                                <span
                                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium"
                                    style={{
                                        background: 'rgba(174, 145, 157, 0.14)',
                                        color: PLUM_DEEP,
                                        border: '1px solid rgba(174, 145, 157, 0.22)',
                                    }}
                                >
                                    <Clock className="h-3.5 w-3.5" aria-hidden />
                                    {minutesLabelTemplate(duration)}
                                </span>
                            ) : null}
                        </div>

                        <span
                            className="inline-flex items-center gap-1.5 text-sm font-medium transition-all duration-200 ease-in-out group-hover:gap-2"
                            style={{ color: PLUM_DEEP }}
                        >
                            {learnMoreLabel}
                            <ArrowUpRight className="h-4 w-4" aria-hidden />
                        </span>
                    </div>
                </div>
            </article>
        </Link>
    );
}

export function FeaturedProceduresCarousel({
    procedures,
    localizedBasePath,
}: FeaturedProceduresCarouselProps) {
    const t = useTranslations('home.recommended');
    const trackRef = useRef<HTMLDivElement>(null);
    const [activeIndex, setActiveIndex] = useState(0);
    const [canScrollPrev, setCanScrollPrev] = useState(false);
    const [canScrollNext, setCanScrollNext] = useState(false);
    const reducedMotion = useReducedMotion();
    const headingId = useId();
    const liveRegionId = useId();

    const items = useMemo(
        () =>
            (procedures ?? []).filter(
                (item): item is FeaturedProcedurePublic =>
                    Boolean(item) && typeof item.id === 'number' && Boolean(item.slug)
            ),
        [procedures]
    );

    const fallbackDescription = t('defaultDescription');
    const learnMoreLabel = t('carousel.learnMore');
    const previousLabel = t('carousel.previous');
    const nextLabel = t('carousel.next');
    const carouselLabel = t('carousel.label');

    const minutesLabelTemplate = useCallback(
        (minutes: number) => t('carousel.durationMinutes', { minutes }),
        [t]
    );

    const updateScrollState = useCallback(() => {
        const node = trackRef.current;
        if (!node) return;
        const { scrollLeft, scrollWidth, clientWidth } = node;
        const max = scrollWidth - clientWidth;
        setCanScrollPrev(scrollLeft > 8);
        setCanScrollNext(scrollLeft < max - 8);

        const cards = node.querySelectorAll<HTMLElement>('[data-carousel-card]');
        if (cards.length === 0) return;
        const center = scrollLeft + clientWidth / 2;
        let bestIndex = 0;
        let bestDistance = Number.POSITIVE_INFINITY;
        cards.forEach((card, index) => {
            const cardCenter = card.offsetLeft + card.offsetWidth / 2;
            const distance = Math.abs(cardCenter - center);
            if (distance < bestDistance) {
                bestDistance = distance;
                bestIndex = index;
            }
        });
        setActiveIndex(bestIndex);
    }, []);

    useEffect(() => {
        const node = trackRef.current;
        if (!node) return;
        updateScrollState();

        let frame = 0;
        const onScroll = () => {
            if (frame) return;
            frame = window.requestAnimationFrame(() => {
                frame = 0;
                updateScrollState();
            });
        };
        node.addEventListener('scroll', onScroll, { passive: true });
        const resizeObserver =
            typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onScroll) : null;
        resizeObserver?.observe(node);

        return () => {
            node.removeEventListener('scroll', onScroll);
            if (frame) window.cancelAnimationFrame(frame);
            resizeObserver?.disconnect();
        };
    }, [items.length, updateScrollState]);

    const scrollToIndex = useCallback(
        (index: number) => {
            const node = trackRef.current;
            if (!node) return;
            const cards = node.querySelectorAll<HTMLElement>('[data-carousel-card]');
            const safeIndex = Math.max(0, Math.min(cards.length - 1, index));
            const target = cards[safeIndex];
            if (!target) return;
            const left = target.offsetLeft - (node.clientWidth - target.offsetWidth) / 2;
            node.scrollTo({
                left: Math.max(0, left),
                behavior: reducedMotion ? 'auto' : 'smooth',
            });
        },
        [reducedMotion]
    );

    const scrollByDirection = useCallback(
        (direction: 1 | -1) => {
            const node = trackRef.current;
            if (!node) return;
            const cards = node.querySelectorAll<HTMLElement>('[data-carousel-card]');
            if (cards.length === 0) return;
            const center = node.scrollLeft + node.clientWidth / 2;
            let currentIndex = 0;
            let bestDistance = Number.POSITIVE_INFINITY;
            cards.forEach((card, index) => {
                const cardCenter = card.offsetLeft + card.offsetWidth / 2;
                const distance = Math.abs(cardCenter - center);
                if (distance < bestDistance) {
                    bestDistance = distance;
                    currentIndex = index;
                }
            });
            scrollToIndex(currentIndex + direction);
        },
        [scrollToIndex]
    );

    const handleKeyDown = useCallback(
        (event: KeyboardEvent<HTMLDivElement>) => {
            switch (event.key) {
                case 'ArrowRight':
                    event.preventDefault();
                    scrollByDirection(1);
                    break;
                case 'ArrowLeft':
                    event.preventDefault();
                    scrollByDirection(-1);
                    break;
                case 'Home':
                    event.preventDefault();
                    scrollToIndex(0);
                    break;
                case 'End':
                    event.preventDefault();
                    scrollToIndex(items.length - 1);
                    break;
                default:
                    break;
            }
        },
        [items.length, scrollByDirection, scrollToIndex]
    );

    if (items.length === 0) {
        return (
            <div
                role="status"
                aria-live="polite"
                className="mx-auto mt-2 mb-12 max-w-xl rounded-[1.5rem] px-6 py-8 text-center"
                style={{
                    background: WARM_GLASS_BG,
                    backdropFilter: 'blur(20px) saturate(1.4)',
                    WebkitBackdropFilter: 'blur(20px) saturate(1.4)',
                    border: '1px solid rgba(206, 163, 120, 0.18)',
                    color: PLUM_INK,
                    boxShadow: '0 1px 0 rgba(255,255,255,0.85) inset',
                }}
            >
                {t('carousel.empty')}
            </div>
        );
    }

    const trackStyle: CSSProperties = {
        scrollSnapType: 'x mandatory',
        scrollPaddingInline: '1.5rem',
    };

    return (
        <section
            aria-labelledby={headingId}
            aria-roledescription="carousel"
            aria-label={carouselLabel}
            className="relative mt-2 mb-14 sm:mb-16"
        >
            <h3 id={headingId} className="sr-only">
                {carouselLabel}
            </h3>

            <div
                ref={trackRef}
                role="group"
                tabIndex={0}
                onKeyDown={handleKeyDown}
                className="featured-procedures-track relative flex gap-5 sm:gap-6 lg:gap-7 overflow-x-auto scroll-smooth pb-6 px-1 sm:px-2 outline-none focus-visible:[box-shadow:0_0_0_2px_rgba(91,59,74,0.45)] rounded-[1.75rem] [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                style={trackStyle}
                aria-live="off"
            >
                {items.map((procedure, index) => {
                    const href = buildLocalizedHref(localizedBasePath, procedure.slug);
                    const initial = reducedMotion ? false : { opacity: 0, y: 18 };
                    const animate = reducedMotion
                        ? { opacity: 1, y: 0 }
                        : { opacity: 1, y: 0 };
                    return (
                        <motion.div
                            key={procedure.id}
                            data-carousel-card
                            role="group"
                            aria-roledescription="slide"
                            aria-label={`${index + 1} / ${items.length}: ${procedure.name}`}
                            initial={initial}
                            whileInView={animate}
                            viewport={{ once: true, amount: 0.25 }}
                            transition={{
                                duration: 0.55,
                                delay: Math.min(index * 0.06, 0.3),
                                ease: MOTION_EASING.entrance,
                            }}
                            className="snap-center shrink-0 first:pl-2 last:pr-2 w-[88%] xs:w-[80%] sm:w-[58%] md:w-[44%] lg:w-[32%] xl:w-[24%]"
                        >
                            <ProcedureCard
                                procedure={procedure}
                                href={href}
                                fallbackDescription={fallbackDescription}
                                minutesLabelTemplate={minutesLabelTemplate}
                                learnMoreLabel={learnMoreLabel}
                            />
                        </motion.div>
                    );
                })}
            </div>

            {/* Navigation controls (visible from sm upward; mobile uses native scroll-snap) */}
            <div className="pointer-events-none hidden sm:flex absolute inset-y-0 -inset-x-1 items-center justify-between">
                <button
                    type="button"
                    aria-label={previousLabel}
                    aria-controls={liveRegionId}
                    onClick={() => scrollByDirection(-1)}
                    disabled={!canScrollPrev}
                    className="pointer-events-auto group/btn relative flex h-12 w-12 items-center justify-center rounded-full transition-all duration-200 ease-in-out disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(91,59,74,0.55)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                    style={{
                        background: NAV_BUTTON_GLASS,
                        backdropFilter: 'blur(20px) saturate(1.5)',
                        WebkitBackdropFilter: 'blur(20px) saturate(1.5)',
                        border: '1px solid rgba(91, 59, 74, 0.22)',
                        boxShadow:
                            '0 1px 0 rgba(255,255,255,0.85) inset, 0 8px 24px -10px rgba(63, 33, 46, 0.22)',
                        color: PLUM_DEEP,
                    }}
                >
                    <ChevronLeft className="h-5 w-5 transition-transform duration-200 ease-in-out group-hover/btn:-translate-x-0.5" aria-hidden />
                </button>
                <button
                    type="button"
                    aria-label={nextLabel}
                    aria-controls={liveRegionId}
                    onClick={() => scrollByDirection(1)}
                    disabled={!canScrollNext}
                    className="pointer-events-auto group/btn relative flex h-12 w-12 items-center justify-center rounded-full transition-all duration-200 ease-in-out disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(91,59,74,0.55)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                    style={{
                        background: NAV_BUTTON_GLASS,
                        backdropFilter: 'blur(20px) saturate(1.5)',
                        WebkitBackdropFilter: 'blur(20px) saturate(1.5)',
                        border: '1px solid rgba(91, 59, 74, 0.22)',
                        boxShadow:
                            '0 1px 0 rgba(255,255,255,0.85) inset, 0 8px 24px -10px rgba(63, 33, 46, 0.22)',
                        color: PLUM_DEEP,
                    }}
                >
                    <ChevronRight className="h-5 w-5 transition-transform duration-200 ease-in-out group-hover/btn:translate-x-0.5" aria-hidden />
                </button>
            </div>

            {/* Pagination dots */}
            {items.length > 1 ? (
                <div
                    className="mt-2 flex items-center justify-center gap-2"
                    role="tablist"
                    aria-label={carouselLabel}
                >
                    {items.map((procedure, index) => {
                        const isActive = index === activeIndex;
                        return (
                            <button
                                key={procedure.id}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                aria-label={t('carousel.goToSlide', { index: index + 1 })}
                                onClick={() => scrollToIndex(index)}
                                className="group/dot inline-flex h-2.5 items-center justify-center rounded-full transition-all duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(91,59,74,0.55)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                                style={{
                                    width: isActive ? '1.5rem' : '0.625rem',
                                    background: isActive
                                        ? 'linear-gradient(90deg, rgba(91,59,74,0.85) 0%, rgba(151,124,137,0.85) 100%)'
                                        : 'rgba(143, 116, 129, 0.32)',
                                    border: '1px solid rgba(91, 59, 74, 0.22)',
                                }}
                            />
                        );
                    })}
                </div>
            ) : null}

            {/* SR-only live region for navigation announcements */}
            <p id={liveRegionId} aria-live="polite" className="sr-only">
                {items[activeIndex]
                    ? `${activeIndex + 1} / ${items.length}: ${items[activeIndex]!.name}`
                    : ''}
            </p>
        </section>
    );
}

/** Helper used by server boundaries to pre-resolve the locale-aware base path. */
export function resolveProceduresBasePathForLocale(locale: string): string {
    const safe: SupportedLocale = SUPPORTED_LOCALES.includes(locale as SupportedLocale)
        ? (locale as SupportedLocale)
        : 'pl';
    return `/${safe}/${PROCEDURES_ROUTE_SEGMENT[safe]}`;
}

/** Hook variant for client boundaries that already know their locale via pathname. */
export function useProceduresBasePath(fallbackLocale: string): string {
    const pathname = usePathname();
    return useMemo(() => {
        const segments = pathname?.split('/').filter(Boolean) ?? [];
        const localeFromPath = segments[0];
        const isSupported = SUPPORTED_LOCALES.includes(localeFromPath as SupportedLocale);
        const locale = isSupported ? (localeFromPath as SupportedLocale) : (fallbackLocale as SupportedLocale);
        const safeLocale = SUPPORTED_LOCALES.includes(locale) ? locale : 'pl';
        return `/${safeLocale}/${PROCEDURES_ROUTE_SEGMENT[safeLocale]}`;
    }, [pathname, fallbackLocale]);
}

export default FeaturedProceduresCarousel;
