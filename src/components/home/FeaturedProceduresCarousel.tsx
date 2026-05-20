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
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { domBatch } from '@/lib/performance/domBatch';
import SmartImage from '@/components/images/SmartImage';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import { MOTION_EASING } from '@/motion/tokens';
import {
    SUPPORTED_LOCALES,
    PROCEDURES_ROUTE_SEGMENT,
    type SupportedLocale,
    type FeaturedProcedurePublic,
} from './featuredProceduresShared';

// ─── Lightweight types for modal integration ──────────────────────────────────

/**
 * Minimal shape of the public `/api/procedures/[slug]` GET response used by the
 * carousel modal. Kept local so the home bundle does not import the full adminApi
 * module or the Procedure type.
 */
interface RawProcedureDetail {
    slug: string;
    name: string;
    description?: string | null;
    detailed_description?: string | null;
    image_url?: string | null;
    duration_minutes?: number | null;
    requirements?: string | null;
    preparations?: string | null;
    contraindications?: string | null;
    adverse_events?: string | null;
    subcategory?: string | null;
    treatment?: { duration?: string | null } | null;
    assigned_staff?: Array<{
        id: number;
        name: string;
        title?: string;
        specialization?: string;
        image_url?: string;
    }>;
    steps?: Array<{
        id?: number;
        title?: string;
        instructions?: string;
        image_url?: string;
    }>;
    mediaAssets?: Array<{
        id: number;
        mediaType: 'image' | 'video';
        url: string;
        cdnUrl?: string | null;
        posterUrl?: string | null;
        mimeType?: string;
        originalName?: string | null;
    }>;
    normalizedFaqs?: Array<{ question: string; answer: string }>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    normalizedStructuredSections?: any[];
}

/**
 * Matches the `ProcedureItemLike` interface consumed by `ProcedureModalBridge`.
 * Defined here so the carousel does not depend on the bridge's internal types.
 */
interface ModalProcedureItem {
    slug?: string;
    title: string;
    description: string;
    longDescription?: string;
    image?: string;
    durationDisplay?: string;
    duration?: number;
    requirements?: string;
    preparations?: string;
    contraindications?: string;
    adverseEvents?: string;
    steps?: Array<{ id?: number; title?: string; instructions?: string; image_url?: string }>;
    mediaAssets?: Array<{
        id: number;
        mediaType: 'image' | 'video';
        url: string;
        cdnUrl?: string | null;
        posterUrl?: string | null;
        mimeType?: string;
        originalName?: string | null;
    }>;
    assignedStaff?: Array<{
        id: number;
        name: string;
        title?: string;
        specialization?: string;
        image_url?: string;
    }>;
    faqs?: Array<{ question: string; answer: string }>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    structuredSections?: any[];
}

// ─── Dynamic import — modal chunk is loaded only when a card is first opened ──

const ProcedureModalBridgeLazy = dynamic(
    () => import('@/components/ProcedureModalBridge').then((mod) => mod.ProcedureModal),
    { ssr: false, loading: () => null }
);

// Module-level flag so the prefetch fires only once regardless of how many
// carousel instances exist on the page.
let _carouselModalChunkPrefetched = false;
function preloadCarouselModalChunk(): void {
    if (_carouselModalChunkPrefetched) return;
    _carouselModalChunkPrefetched = true;
    void import('@/components/ProcedureModalBridge').catch(() => {
        _carouselModalChunkPrefetched = false;
    });
}

// ─── Public procedure fetch (no auth required for GET) ───────────────────────

async function fetchProcedureForModal(slug: string, lang: string): Promise<RawProcedureDetail> {
    const params = new URLSearchParams({ include_media: 'true' });
    if (lang && lang !== 'pl') params.append('lang', lang);
    const res = await fetch(`/api/procedures/${encodeURIComponent(slug)}?${params.toString()}`, {
        headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
        throw new Error(`Procedure fetch failed: ${res.status}`);
    }
    const json: { data?: RawProcedureDetail } | RawProcedureDetail = await res.json();
    return ('data' in json && json.data ? json.data : json) as RawProcedureDetail;
}

function mapDetailToModalItem(
    raw: RawProcedureDetail,
    fallback: FeaturedProcedurePublic
): ModalProcedureItem {
    return {
        slug: raw.slug ?? fallback.slug,
        title: raw.name ?? fallback.name,
        description: raw.description ?? fallback.description ?? '',
        longDescription: raw.detailed_description ?? undefined,
        image:
            resolveMediaUrl(raw.image_url ?? '') ||
            resolveMediaUrl(fallback.image_url ?? '') ||
            undefined,
        durationDisplay: raw.treatment?.duration?.trim() || undefined,
        duration: raw.duration_minutes ?? fallback.duration_minutes ?? undefined,
        requirements: raw.requirements ?? undefined,
        preparations: raw.preparations ?? undefined,
        contraindications: raw.contraindications ?? undefined,
        adverseEvents: raw.adverse_events ?? undefined,
        steps: (raw.steps ?? []).map((s) => ({
            id: s.id,
            title: s.title,
            instructions: s.instructions,
            image_url: resolveMediaUrl(s.image_url ?? '') || undefined,
        })),
        mediaAssets: (raw.mediaAssets ?? []).map((a) => ({
            id: a.id,
            mediaType: a.mediaType,
            url: resolveMediaUrl(a.url) || a.url,
            cdnUrl: a.cdnUrl ?? undefined,
            posterUrl: a.posterUrl ?? undefined,
            mimeType: a.mimeType,
            originalName: a.originalName ?? undefined,
        })),
        assignedStaff: (raw.assigned_staff ?? []).map((s) => ({
            id: s.id,
            name: s.name,
            title: s.title,
            specialization: s.specialization,
            image_url: resolveMediaUrl(s.image_url ?? '') || undefined,
        })),
        faqs: raw.normalizedFaqs ?? [],
        structuredSections: raw.normalizedStructuredSections ?? [],
    };
}

/** Optimistic preview built from the trimmed carousel data (no fetch required). */
function buildOptimisticModalItem(procedure: FeaturedProcedurePublic): ModalProcedureItem {
    return {
        slug: procedure.slug,
        title: procedure.name,
        description: procedure.description ?? procedure.detailed_description ?? '',
        image: resolveMediaUrl(procedure.image_url ?? '') || undefined,
        duration: procedure.duration_minutes ?? undefined,
        steps: [],
        mediaAssets: [],
        assignedStaff: [],
        faqs: [],
        structuredSections: [],
    };
}

export type { FeaturedProcedurePublic };

export interface FeaturedProceduresCarouselProps {
    procedures: FeaturedProcedurePublic[];
    /** Locale-aware base path for procedure detail pages, e.g. `/pl/zabiegi`. */
    localizedBasePath: string;
}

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
    learnMoreLabel,
    onCardOpen,
    onCardHover,
}: {
    procedure: FeaturedProcedurePublic;
    href: string;
    fallbackDescription: string;
    learnMoreLabel: string;
    /** When provided, clicking the card body opens the modal preview instead of navigating. */
    onCardOpen?: () => void;
    /** Called on pointer-enter to warm up the modal chunk and prefetch procedure data. */
    onCardHover?: () => void;
}) {
    const description = clampDescription(
        procedure.description ?? procedure.detailed_description,
        fallbackDescription
    );
    const resolvedImage = resolveMediaUrl(procedure.image_url ?? '');
    const imageSrc = resolvedImage || '/images/procedures/general.png';
    const imageAlt = procedure.image_alt?.trim() || procedure.name;
    const category = (procedure.subcategory ?? procedure.category ?? '').trim();

    const handleArticleKey = (e: KeyboardEvent<HTMLElement>) => {
        if (onCardOpen && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onCardOpen();
        }
    };

    return (
        <article
            onPointerEnter={onCardHover}
            onFocus={onCardHover}
            /*
             * Modal open pattern — event delegation on the article element:
             *   • Click on card body → article onClick fires → modal opens.
             *   • Click on "Learn more" Link → Link's onClick/onPointerDown calls
             *     stopPropagation, so the event never reaches the article handler.
             *     The Link navigates normally to the procedure page.
             * No invisible overlay button: avoids stacking-context and scroll-container
             * hit-testing ambiguities that were silently swallowing all card clicks.
             */
            onClick={onCardOpen}
            onKeyDown={handleArticleKey}
            tabIndex={onCardOpen ? 0 : undefined}
            role={onCardOpen ? 'button' : undefined}
            aria-label={onCardOpen ? procedure.name : undefined}
            className={[
                'group/card relative isolate flex h-full flex-col overflow-hidden rounded-[1.75rem]',
                'ring-0 ring-[rgba(91,59,74,0.22)] outline-none transition-shadow duration-300 ease-out',
                'hover:ring-2 hover:shadow-[0_20px_48px_-22px_rgba(63,33,46,0.22)]',
                'focus-within:ring-2 focus-within:ring-[rgba(91,59,74,0.55)] focus-within:ring-offset-2 focus-within:ring-offset-transparent',
                onCardOpen
                    ? 'cursor-pointer focus-visible:ring-2 focus-visible:ring-[rgba(91,59,74,0.55)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent'
                    : '',
            ].join(' ')}
            style={{
                background: CARD_GLASS_BG,
                backdropFilter: 'blur(28px) saturate(1.55) brightness(1.02)',
                WebkitBackdropFilter: 'blur(28px) saturate(1.55) brightness(1.02)',
                border: '1px solid rgba(206, 163, 120, 0.20)',
                boxShadow: INNER_GLOW,
            }}
        >
            <span
                aria-hidden
                className="pointer-events-none absolute inset-0 z-[4] rounded-[1.75rem]"
                style={{
                    padding: '1.5px',
                    background: PLUM_BORDER_GRADIENT,
                    WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                    WebkitMaskComposite: 'xor',
                    maskComposite: 'exclude',
                    opacity: 0.55,
                    transition: 'opacity 220ms ease-in-out',
                }}
            />
            <span
                aria-hidden
                className="pointer-events-none absolute inset-0 z-[5] rounded-[1.75rem] opacity-0 transition-opacity duration-300 ease-in-out group-hover/card:opacity-100 group-focus-within/card:opacity-100"
                style={{
                    padding: '1.5px',
                    background: PLUM_BORDER_GRADIENT,
                    WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                    WebkitMaskComposite: 'xor',
                    maskComposite: 'exclude',
                }}
            />

            <div className="relative z-[10] flex min-h-0 flex-1 shrink-0 flex-col overflow-hidden rounded-t-[1.75rem]">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-t-[1.75rem]">
                    <SmartImage
                        src={imageSrc}
                        alt={imageAlt}
                        fill
                        sizes="(min-width: 1280px) 22rem, (min-width: 1024px) 26vw, (min-width: 768px) 32vw, (min-width: 640px) 40vw, 78vw"
                        className="object-cover transition-transform duration-500 ease-out group-hover/card:scale-[1.02]"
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

                <div className="relative flex flex-1 flex-col gap-3 px-5 pb-2 pt-5 sm:px-6 sm:pt-6">
                    <h3
                        className="font-script text-xl sm:text-[1.4rem] font-semibold leading-tight tracking-tight"
                        style={{ color: PLUM_TEXT }}
                    >
                        {procedure.name}
                    </h3>

                    <p
                        className="text-sm leading-relaxed font-light line-clamp-4"
                        style={{ color: PLUM_INK }}
                    >
                        {description}
                    </p>
                </div>
            </div>

            <footer className="relative z-[30] mt-auto flex flex-wrap items-center justify-between gap-3 px-5 pb-5 pt-1 sm:px-6 sm:pb-6">
                <div className="flex min-w-0 flex-1 items-center" />

                <Link
                    href={href}
                    prefetch={false}
                    data-bp="featured-procedure-cta"
                    onClick={(event) => event.stopPropagation()}
                    className="relative z-[40] inline-flex min-h-[2.75rem] shrink-0 cursor-pointer pointer-events-auto touch-manipulation items-center gap-2 rounded-full border border-[rgba(91,59,74,0.22)] bg-[rgba(255,253,250,0.62)] px-4 py-2 text-sm font-semibold leading-none text-[rgb(91,59,74)] shadow-[0_1px_0_rgba(255,255,255,0.72)_inset] transition-all duration-200 ease-in-out hover:border-[rgba(91,59,74,0.38)] hover:bg-[rgba(255,253,250,0.92)] hover:gap-2.5 hover:shadow-[0_10px_26px_-14px_rgba(63,33,46,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(91,59,74,0.45)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent group-hover/card:border-[rgba(91,59,74,0.35)] group-hover/card:bg-[rgba(255,253,250,0.88)]"
                    aria-label={`${learnMoreLabel} — ${procedure.name}`}
                >
                    <span className="whitespace-nowrap underline-offset-4 decoration-[rgba(91,59,74,0.55)] transition-[text-decoration-color] duration-200 ease-in-out [text-decoration-thickness:1.5px] [text-decoration-color:transparent] group-hover/card:[text-decoration-color:rgba(91,59,74,0.55)] focus-visible:[text-decoration-color:rgba(91,59,74,0.55)]">
                        {learnMoreLabel}
                    </span>
                    <ArrowUpRight
                        className="h-4 w-4 shrink-0 text-[rgb(91,59,74)] transition-transform duration-200 ease-in-out group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5 motion-reduce:transform-none"
                        aria-hidden
                    />
                </Link>
            </footer>
        </article>
    );
}

export function FeaturedProceduresCarousel({
    procedures,
    localizedBasePath,
}: FeaturedProceduresCarouselProps) {
    const t = useTranslations('home.recommended');
    const locale = useLocale();
    const trackRef = useRef<HTMLDivElement>(null);
    const [activeIndex, setActiveIndex] = useState(0);
    const reducedMotion = useReducedMotion();
    const headingId = useId();
    const trackId = useId();
    const liveRegionId = useId();

    // ─── Modal state ──────────────────────────────────────────────────────────
    const [selectedProcedure, setSelectedProcedure] = useState<ModalProcedureItem | null>(null);
    const [loadingDetail, setLoadingDetail] = useState(false);
    const latestModalRequestRef = useRef(0);
    // Tracks whether the modal has ever been opened so we can keep it warm in the
    // React tree (open=false) after the user closes it — eliminating instantiation
    // cost on re-opens.
    const [hasEverOpened, setHasEverOpened] = useState(false);

    // Per-slug fetch promise cache populated on pointer-enter.
    // Reusing a pre-warmed promise on click makes the detail data arrive immediately
    // if the user hovered the card even briefly before clicking.
    const prefetchCacheRef = useRef<Map<string, Promise<RawProcedureDetail>>>(new Map());

    const handleCardPrefetch = useCallback(
        (procedure: FeaturedProcedurePublic) => {
            preloadCarouselModalChunk();
            if (prefetchCacheRef.current.has(procedure.slug)) return;
            const promise = fetchProcedureForModal(procedure.slug, locale).catch((err: unknown) => {
                // Remove failed entries so a subsequent hover or click retries.
                prefetchCacheRef.current.delete(procedure.slug);
                return Promise.reject(err instanceof Error ? err : new Error(String(err)));
            });
            prefetchCacheRef.current.set(procedure.slug, promise);
        },
        [locale]
    );

    const handleCardOpen = useCallback(
        (procedure: FeaturedProcedurePublic) => {
            const requestId = ++latestModalRequestRef.current;

            // Optimistic open: show basic card data immediately so the modal appears
            // on the same frame as the click (zero-latency perceived response).
            setSelectedProcedure(buildOptimisticModalItem(procedure));
            setLoadingDetail(true);
            setHasEverOpened(true);

            // Reuse a pre-warmed fetch promise if available (populated on pointer-enter),
            // otherwise start a fresh fetch.
            const pending =
                prefetchCacheRef.current.get(procedure.slug) ??
                fetchProcedureForModal(procedure.slug, locale);

            pending
                .then((raw) => {
                    if (latestModalRequestRef.current !== requestId) return;
                    setSelectedProcedure(mapDetailToModalItem(raw, procedure));
                })
                .catch(() => {
                    // Optimistic data is still shown; detail-loading ends gracefully.
                })
                .finally(() => {
                    if (latestModalRequestRef.current === requestId) {
                        setLoadingDetail(false);
                    }
                });
        },
        [locale]
    );

    const handleModalClose = useCallback(() => {
        latestModalRequestRef.current++;
        setSelectedProcedure(null);
        setLoadingDetail(false);
        // hasEverOpened stays true — keeps the modal component in the tree (open=false)
        // so subsequent opens skip instantiation entirely.
    }, []);

    const items = useMemo(
        () =>
            (procedures ?? []).filter(
                (item): item is FeaturedProcedurePublic =>
                    Boolean(item) && typeof item.id === 'number' && Boolean(item.slug)
            ),
        [procedures]
    );

    // Preload the modal JS chunk on idle once the carousel has items — same
    // strategy as DetailedProcedures so the chunk is ready before any click.
    const hasItems = items.length > 0;
    useEffect(() => {
        if (!hasItems || typeof window === 'undefined') return;
        let idleId: number | undefined;
        let timeoutId: ReturnType<typeof setTimeout> | undefined;
        const run = () => preloadCarouselModalChunk();
        if ('requestIdleCallback' in window) {
            idleId = (
                window as Window & {
                    requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number;
                }
            ).requestIdleCallback(run, { timeout: 2000 });
        } else {
            timeoutId = setTimeout(run, 0);
        }
        return () => {
            if (timeoutId !== undefined) clearTimeout(timeoutId);
            if (idleId !== undefined && 'cancelIdleCallback' in window) {
                (
                    window as Window & { cancelIdleCallback: (id: number) => void }
                ).cancelIdleCallback(idleId);
            }
        };
    }, [hasItems]);

    const fallbackDescription = t('defaultDescription');
    const learnMoreLabel = t('carousel.learnMore');
    const previousLabel = t('carousel.previous');
    const nextLabel = t('carousel.next');
    const carouselLabel = t('carousel.label');

    /**
     * Update scroll state with batched DOM reads to prevent layout thrashing.
     * Uses domBatch.measure() to batch all geometry queries in a single frame.
     */
    const updateScrollState = useCallback(() => {
        const node = trackRef.current;
        if (!node) return;

        domBatch.measure(() => {
            const { scrollLeft, clientWidth } = node;
            const cards = node.querySelectorAll<HTMLElement>('[data-carousel-card]');
            if (cards.length === 0) return;

            // Batch all geometry reads to prevent forced reflow
            const cardGeometries: Array<{ offsetLeft: number; offsetWidth: number }> = [];
            cards.forEach((card) => {
                cardGeometries.push({
                    offsetLeft: card.offsetLeft,
                    offsetWidth: card.offsetWidth,
                });
            });

            const center = scrollLeft + clientWidth / 2;
            let bestIndex = 0;
            let bestDistance = Number.POSITIVE_INFINITY;

            cardGeometries.forEach((geo, index) => {
                const cardCenter = geo.offsetLeft + geo.offsetWidth / 2;
                const distance = Math.abs(cardCenter - center);
                if (distance < bestDistance) {
                    bestDistance = distance;
                    bestIndex = index;
                }
            });

            setActiveIndex(bestIndex);
        });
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

    /**
     * Scroll to index with batched DOM measurement to prevent forced reflow.
     * All geometry reads are batched via domBatch.measure().
     */
    const scrollToIndex = useCallback(
        (index: number) => {
            const node = trackRef.current;
            if (!node) return;

            domBatch.measure(() => {
                const cards = node.querySelectorAll<HTMLElement>('[data-carousel-card]');
                const safeIndex = Math.max(0, Math.min(cards.length - 1, index));
                const target = cards[safeIndex];
                if (!target) return;

                // Batch all geometry reads
                const targetOffsetLeft = target.offsetLeft;
                const targetOffsetWidth = target.offsetWidth;
                const nodeClientWidth = node.clientWidth;

                const left = targetOffsetLeft - (nodeClientWidth - targetOffsetWidth) / 2;

                // Perform scroll (DOM write) outside the measurement phase
                requestAnimationFrame(() => {
                    node.scrollTo({
                        left: Math.max(0, left),
                        behavior: reducedMotion ? 'auto' : 'smooth',
                    });
                });
            });
        },
        [reducedMotion]
    );

    const scrollByDirection = useCallback(
        (direction: 1 | -1) => {
            const total = items.length;
            if (total === 0) return;

            const node = trackRef.current;
            if (node) {
                const maxLeft = Math.max(0, node.scrollWidth - node.clientWidth);
                const atStart = node.scrollLeft <= 8;
                const atEnd = node.scrollLeft >= maxLeft - 8;

                if (direction === 1 && atEnd) {
                    scrollToIndex(0);
                    return;
                }

                if (direction === -1 && atStart) {
                    scrollToIndex(total - 1);
                    return;
                }
            }

            const nextIndex = (((activeIndex + direction) % total) + total) % total;
            scrollToIndex(nextIndex);
        },
        [activeIndex, items.length, scrollToIndex]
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
                id={trackId}
                ref={trackRef}
                role="group"
                tabIndex={0}
                onKeyDown={handleKeyDown}
                className="featured-procedures-track min-w-0 flex-1 flex gap-5 sm:gap-6 lg:gap-7 overflow-x-auto scroll-smooth pb-6 px-1 sm:px-2 outline-none focus-visible:[box-shadow:0_0_0_2px_rgba(91,59,74,0.45)] rounded-[1.75rem] [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                style={trackStyle}
                aria-live="off"
            >
                {items.map((procedure, index) => {
                    const href = buildLocalizedHref(localizedBasePath, procedure.slug);
                    const initial = reducedMotion ? false : { opacity: 0, y: 18 };
                    const animate = reducedMotion ? { opacity: 1, y: 0 } : { opacity: 1, y: 0 };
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
                            className="snap-center shrink-0 first:pl-2 last:pr-2 w-[min(82%,20rem)] xs:w-[min(76%,20.5rem)] sm:w-[min(52%,21rem)] md:w-[min(40%,21.5rem)] lg:w-[min(32%,22rem)] xl:w-[min(26%,22.5rem)] 2xl:w-[min(22%,23rem)]"
                        >
                            <ProcedureCard
                                procedure={procedure}
                                href={href}
                                fallbackDescription={fallbackDescription}
                                learnMoreLabel={learnMoreLabel}
                                onCardOpen={() => handleCardOpen(procedure)}
                                onCardHover={() => handleCardPrefetch(procedure)}
                            />
                        </motion.div>
                    );
                })}
            </div>

            {/* Pagination dots */}
            {items.length > 1 ? (
                <div className="relative mt-2 flex items-center justify-center gap-3 sm:gap-4">
                    <button
                        type="button"
                        aria-label={previousLabel}
                        aria-controls={trackId}
                        onClick={() => scrollByDirection(-1)}
                        className="hidden sm:flex shrink-0 group/btn relative z-20 h-11 w-11 cursor-pointer pointer-events-auto touch-manipulation select-none items-center justify-center rounded-full transition-all duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(91,59,74,0.55)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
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
                        <ChevronLeft
                            className="pointer-events-none h-5 w-5 transition-transform duration-200 ease-in-out group-hover/btn:-translate-x-0.5"
                            aria-hidden
                        />
                    </button>

                    <div
                        role="tablist"
                        aria-label={carouselLabel}
                        className="relative z-10 flex items-center gap-2"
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
                                    className="group/dot inline-flex h-2.5 cursor-pointer items-center justify-center rounded-full transition-all duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(91,59,74,0.55)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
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

                    <button
                        type="button"
                        aria-label={nextLabel}
                        aria-controls={trackId}
                        onClick={() => scrollByDirection(1)}
                        className="hidden sm:flex shrink-0 group/btn relative z-20 h-11 w-11 cursor-pointer pointer-events-auto touch-manipulation select-none items-center justify-center rounded-full transition-all duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(91,59,74,0.55)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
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
                        <ChevronRight
                            className="pointer-events-none h-5 w-5 transition-transform duration-200 ease-in-out group-hover/btn:translate-x-0.5"
                            aria-hidden
                        />
                    </button>
                </div>
            ) : null}

            {/* SR-only live region for navigation announcements */}
            <p id={liveRegionId} aria-live="polite" className="sr-only">
                {items[activeIndex]
                    ? `${activeIndex + 1} / ${items.length}: ${items[activeIndex]!.name}`
                    : ''}
            </p>

            {/* Procedure detail modal — lazily loaded; portal-rendered to document.body.
                Kept in the tree (selectedItem=null) after first open so the component stays
                warm and re-opens are near-instant (no re-instantiation cost). */}
            {hasEverOpened && (
                <ProcedureModalBridgeLazy
                    selectedItem={selectedProcedure}
                    onClose={handleModalClose}
                    loading={loadingDetail}
                />
            )}
        </section>
    );
}

/** Hook variant for client components that derive the base path from the current pathname. */
export function useProceduresBasePath(fallbackLocale: string): string {
    const pathname = usePathname();
    return useMemo(() => {
        const segments = pathname?.split('/').filter(Boolean) ?? [];
        const localeFromPath = segments[0] as SupportedLocale | undefined;
        const safeLocale: SupportedLocale =
            localeFromPath && SUPPORTED_LOCALES.includes(localeFromPath)
                ? localeFromPath
                : SUPPORTED_LOCALES.includes(fallbackLocale as SupportedLocale)
                  ? (fallbackLocale as SupportedLocale)
                  : 'pl';
        return `/${safeLocale}/${PROCEDURES_ROUTE_SEGMENT[safeLocale]}`;
    }, [pathname, fallbackLocale]);
}

export default FeaturedProceduresCarousel;
