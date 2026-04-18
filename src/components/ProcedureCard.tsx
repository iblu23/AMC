'use client';

import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Clock, ArrowRight, Layers } from 'lucide-react';
import { SharedElement } from './motion/SharedElement';
import SmartImage from '@/components/images/SmartImage';

const procedureAndCategoryNameFontFamily =
    "var(--font-josefin-sans), 'Josefin Sans', 'Proxima Nova', var(--font-body), sans-serif";

// ─── Types ────────────────────────────────────────────────────────────────────

export type ProcedureStatus = 'new' | 'popular' | 'featured' | 'available';

// ─── Badge config ─────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
    ProcedureStatus,
    { labelKey: string; defaultLabel: string; classes: string; dotClass: string }
> = {
    new: {
        labelKey: 'procedures.status.new',
        defaultLabel: 'Nowość',
        classes:
            'bg-[rgba(206,163,120,0.22)] border-[rgba(206,163,120,0.50)] text-[#7a4f2a] dark:bg-[rgba(206,163,120,0.18)] dark:border-[rgba(206,163,120,0.35)] dark:text-[#d4a572]',
        dotClass: 'bg-[#cea378]',
    },
    popular: {
        labelKey: 'procedures.status.popular',
        defaultLabel: 'Popularne',
        classes:
            'bg-[rgba(119,82,98,0.16)] border-[rgba(119,82,98,0.38)] text-[#5b3b4a] dark:bg-[rgba(174,145,157,0.18)] dark:border-[rgba(174,145,157,0.35)] dark:text-[#c5a0b0]',
        dotClass: 'bg-[#775262]',
    },
    featured: {
        labelKey: 'procedures.status.featured',
        defaultLabel: 'Polecane',
        classes:
            'bg-[rgba(91,59,74,0.14)] border-[rgba(91,59,74,0.40)] text-[#3f212e] dark:bg-[rgba(119,82,98,0.22)] dark:border-[rgba(119,82,98,0.50)] dark:text-[#e0b8c8]',
        dotClass: 'bg-[#5b3b4a]',
    },
    available: {
        labelKey: 'procedures.status.available',
        defaultLabel: 'Dostępne',
        classes:
            'bg-[rgba(180,210,190,0.22)] border-[rgba(120,170,140,0.40)] text-[#2d5a3e] dark:bg-[rgba(80,140,100,0.18)] dark:border-[rgba(100,175,130,0.35)] dark:text-[#7ec8a0]',
        dotClass: 'bg-[#4a9e6b]',
    },
};

// ─── StepProgress ─────────────────────────────────────────────────────────────

const StepProgress = ({ count, max = 5 }: { count: number; max?: number }) => {
    const dots = Math.min(count, max);
    return (
        <div className="flex items-center gap-1" role="img" aria-label={`${count} kroków zabiegu`}>
            {Array.from({ length: dots }).map((_, i) => (
                <span
                    key={i}
                    className="block h-1.5 rounded-full transition-all duration-300"
                    style={{
                        width: i === 0 ? '1.25rem' : '0.375rem',
                        backgroundColor:
                            i === 0 ? '#775262' : `rgba(119, 82, 98, ${0.6 - i * 0.1})`,
                    }}
                />
            ))}
            {count > max && (
                <span className="ml-0.5 text-[0.6rem] font-semibold text-[#775262] dark:text-[#ae919d]">
                    +{count - max}
                </span>
            )}
        </div>
    );
};

// ─── Props ────────────────────────────────────────────────────────────────────

interface ProcedureCardProps {
    categoryKey: string;
    subCategoryKey: string | null;
    itemKey: string;
    name?: string;
    image?: string;
    description?: string;
    duration?: number;
    price?: number;
    stepCount?: number;
    status?: ProcedureStatus;
    index?: number;
    onClick: (e: React.MouseEvent) => void;
}

// ─── ProcedureCard ────────────────────────────────────────────────────────────

const ProcedureCard = ({
    categoryKey,
    subCategoryKey,
    itemKey,
    name,
    image,
    description,
    duration,
    price: _price,
    stepCount,
    status = 'available',
    index = 0,
    onClick,
}: ProcedureCardProps) => {
    const { t } = useTranslation();
    const cardRef = useRef<HTMLDivElement>(null);
    const isInView = useInView(cardRef, { once: true, amount: 0.12 });
    const prefersReducedMotion = useReducedMotion();

    const displayName =
        name ||
        t(
            subCategoryKey
                ? `proceduresDetailed.categories.${categoryKey}.subcategories.${subCategoryKey}.items.${itemKey}.name`
                : `proceduresDetailed.categories.${categoryKey}.items.${itemKey}.name`
        );

    const badge = STATUS_CONFIG[status];
    const previewText = description
        ? `${description.trim().replace(/\s+/g, ' ').slice(0, 72)}${
              description.trim().replace(/\s+/g, ' ').length > 72 ? '...' : ''
          }`
        : null;

    const cardVariants = {
        hidden: { opacity: 0, y: 20, scale: 0.96 },
        visible: {
            opacity: 1,
            y: 0,
            scale: 1,
            transition: {
                duration: prefersReducedMotion ? 0.01 : 0.52,
                delay: prefersReducedMotion ? 0 : Math.min(index * 0.06, 0.42),
                ease: [0.22, 1, 0.36, 1] as const,
            },
        },
    };

    return (
        <motion.div
            ref={cardRef}
            variants={cardVariants}
            initial="hidden"
            animate={isInView ? 'visible' : 'hidden'}
            className="h-full"
        >
            {/* Outer wrapper: handles lift + glass surface + focus ring */}
            <motion.div
                whileHover={prefersReducedMotion ? undefined : { y: -5, scale: 1.012 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.975 }}
                transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                onClick={onClick}
                onKeyDown={(e: React.KeyboardEvent) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onClick(e as unknown as React.MouseEvent);
                    }
                }}
                role="button"
                tabIndex={0}
                aria-label={t('procedures.openDetails', {
                    name: displayName,
                    defaultValue: `Otwórz szczegóły zabiegu: ${displayName}`,
                })}
                className={[
                    /* Layout */
                    'group/card relative flex flex-col h-full rounded-2xl sm:rounded-[1.5rem] overflow-hidden cursor-pointer',
                    /* Glass surface — light */
                    'backdrop-blur-[12px]',
                    'bg-gradient-to-br from-[rgba(255,253,250,0.72)] to-[rgba(250,245,238,0.68)]',
                    /* Glass surface — dark */
                    'dark:from-[rgba(30,18,25,0.78)] dark:to-[rgba(20,10,17,0.74)]',
                    /* Border */
                    'border border-[rgba(206,163,120,0.18)] dark:border-[rgba(119,82,98,0.26)]',
                    /* Shadow */
                    'shadow-[0_4px_24px_rgba(46,25,43,0.06),inset_0_1px_0_rgba(255,255,255,0.55)]',
                    'dark:shadow-[0_4px_24px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.06)]',
                    /* Hover — intensify glass */
                    'hover:backdrop-blur-[16px]',
                    'hover:from-[rgba(255,253,250,0.82)] hover:to-[rgba(250,245,238,0.78)]',
                    'dark:hover:from-[rgba(42,24,34,0.86)] dark:hover:to-[rgba(30,16,25,0.82)]',
                    'hover:border-[rgba(206,163,120,0.38)] dark:hover:border-[rgba(174,145,157,0.38)]',
                    'hover:shadow-[0_16px_48px_rgba(46,25,43,0.14),inset_0_1px_0_rgba(255,255,255,0.65)]',
                    'dark:hover:shadow-[0_16px_48px_rgba(0,0,0,0.50),inset_0_1px_0_rgba(255,255,255,0.09)]',
                    /* Focus ring (WCAG AA) */
                    'focus-visible:outline-none',
                    'focus-visible:ring-2 focus-visible:ring-[#775262] focus-visible:ring-offset-2',
                    'dark:focus-visible:ring-[#ae919d]',
                    /* Transition */
                    'transition-all duration-300 will-change-transform',
                ].join(' ')}
            >
                {/* ── Ambient glow layer (hover) ─────────────────────── */}
                <div
                    className="pointer-events-none absolute -inset-4 rounded-[2rem] opacity-0 group-hover/card:opacity-100 transition-opacity duration-500 blur-2xl"
                    style={{
                        background:
                            'radial-gradient(ellipse at 55% 35%, rgba(206,163,120,0.18) 0%, rgba(119,82,98,0.10) 60%, transparent 100%)',
                    }}
                    aria-hidden="true"
                />

                {/* ── Top edge highlight ─────────────────────────────── */}
                <div
                    className="pointer-events-none absolute inset-x-0 top-0 h-px z-10"
                    style={{
                        background:
                            'linear-gradient(90deg, transparent 5%, rgba(255,255,255,0.75) 50%, transparent 95%)',
                    }}
                    aria-hidden="true"
                />

                {/* ── Image section ──────────────────────────────────── */}
                <div className="relative overflow-hidden flex-shrink-0 aspect-[4/3]">
                    <SharedElement
                        layoutId={`procedure-image-${itemKey}`}
                        className="absolute inset-0"
                    >
                        <SmartImage
                            src={image || '/images/procedures/general.png'}
                            fallbackSrc="/images/procedures/general.webp"
                            alt={displayName}
                            fill
                            wrapperClassName="h-full w-full"
                            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                            blurSeed={displayName}
                            className={[
                                'w-full h-full object-cover',
                                'transition-transform duration-700 ease-out',
                                'group-hover/card:scale-110',
                            ].join(' ')}
                        />
                    </SharedElement>

                    {/* Gradient overlay for text readability */}
                    <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                            background:
                                'linear-gradient(to bottom, rgba(46,25,43,0.02) 0%, rgba(46,25,43,0.45) 100%)',
                        }}
                        aria-hidden="true"
                    />

                    {/* Shimmer sweep on hover */}
                    {!prefersReducedMotion && (
                        <motion.div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                                background:
                                    'linear-gradient(105deg, transparent 35%, rgba(255,249,240,0.50) 50%, transparent 65%)',
                            }}
                            initial={{ x: '-110%' }}
                            whileHover={{ x: '210%' }}
                            transition={{ duration: 0.85, ease: 'easeInOut' }}
                            aria-hidden="true"
                        />
                    )}

                    {/* Status badge — top-left */}
                    <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 z-10">
                        <span
                            className={[
                                'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5',
                                'text-[0.6rem] sm:text-[0.65rem] font-semibold tracking-[0.12em] uppercase',
                                'backdrop-blur-[8px]',
                                badge.classes,
                            ].join(' ')}
                        >
                            <span
                                className={`block w-1.5 h-1.5 rounded-full ${badge.dotClass} flex-shrink-0`}
                                aria-hidden="true"
                            />
                            {t(badge.labelKey, badge.defaultLabel)}
                        </span>
                    </div>

                    {/* Duration chip — top-right */}
                    {duration && (
                        <div className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 z-10">
                            <span
                                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[0.6rem] sm:text-[0.65rem] font-semibold backdrop-blur-[10px] bg-[linear-gradient(135deg,rgba(255,253,250,0.95),rgba(250,244,236,0.88))] border-[rgba(206,163,120,0.38)] text-[rgba(63,33,46,0.85)] shadow-[0_8px_18px_rgba(63,33,46,0.12),inset_0_1px_0_rgba(255,255,255,0.7)] dark:bg-[rgba(30,18,25,0.88)] dark:border-[rgba(119,82,98,0.42)] dark:text-[rgba(243,232,225,0.88)]"
                                style={{ fontFamily: procedureAndCategoryNameFontFamily }}
                            >
                                <Clock
                                    size={9}
                                    strokeWidth={2.5}
                                    className="flex-shrink-0 text-[rgba(119,82,98,0.9)] dark:text-[rgba(174,145,157,0.92)]"
                                    aria-hidden="true"
                                />
                                <span>{duration}&nbsp;min</span>
                            </span>
                        </div>
                    )}
                </div>

                {/* ── Content section ────────────────────────────────── */}
                <div className="flex flex-col flex-1 gap-2 p-3 sm:p-3.5">
                    {/* Title */}
                    <SharedElement layoutId={`procedure-title-${itemKey}`}>
                        <h3
                            className="text-[0.95rem] sm:text-base font-semibold leading-snug tracking-tight text-[#2e192b] dark:text-[#f3e8f0] line-clamp-2"
                            style={{ fontFamily: procedureAndCategoryNameFontFamily }}
                        >
                            {displayName}
                        </h3>
                    </SharedElement>

                    {/* Description — visible only on sm+ */}
                    {previewText && (
                        <p
                            className="hidden sm:block text-[0.76rem] sm:text-[0.8rem] leading-relaxed text-[rgba(46,25,43,0.60)] dark:text-[rgba(243,232,225,0.55)] line-clamp-1"
                            style={{ fontFamily: procedureAndCategoryNameFontFamily }}
                        >
                            {previewText}
                        </p>
                    )}

                    {/* Step progress — sm+ only */}
                    {stepCount && stepCount > 0 && (
                        <div className="hidden sm:flex items-center gap-2 mt-auto pt-1">
                            <Layers
                                size={10}
                                className="flex-shrink-0 text-[#775262] dark:text-[#ae919d] opacity-70"
                                aria-hidden="true"
                            />
                            <StepProgress count={stepCount} />
                            <span className="text-[0.6rem] font-medium text-[rgba(46,25,43,0.50)] dark:text-[rgba(243,232,225,0.45)]">
                                {t('procedures.steps', {
                                    count: stepCount,
                                    defaultValue: `${stepCount} kroków`,
                                })}
                            </span>
                        </div>
                    )}

                    {/* Separator */}
                    <div
                        className="my-1 h-px w-full"
                        style={{
                            background:
                                'linear-gradient(90deg, transparent, rgba(206,163,120,0.25) 40%, rgba(206,163,120,0.25) 60%, transparent)',
                        }}
                        aria-hidden="true"
                    />

                    {/* Action area */}
                    <div className="flex items-center gap-2 mt-auto">
                        {/* Primary CTA */}
                        <button
                            type="button"
                            className={[
                                'flex-1 flex items-center justify-center gap-1.5 rounded-full min-h-[36px]',
                                'px-3 py-1.5 sm:px-4 sm:py-2',
                                'text-[0.65rem] sm:text-xs font-semibold tracking-[0.08em] uppercase text-white',
                                'bg-gradient-to-r from-[#775262] to-[#5b3b4a]',
                                'dark:from-[#977c89] dark:to-[#775262]',
                                'shadow-[0_4px_14px_rgba(91,59,74,0.38)] dark:shadow-[0_4px_14px_rgba(0,0,0,0.45)]',
                                'hover:from-[#866877] hover:to-[#775262]',
                                'dark:hover:from-[#ae919d] dark:hover:to-[#977c89]',
                                'hover:shadow-[0_6px_20px_rgba(91,59,74,0.50)]',
                                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/70 focus-visible:ring-offset-1',
                                'active:scale-95',
                                'transition-all duration-200 ease-out will-change-transform',
                            ].join(' ')}
                            aria-label={t('procedures.learnMore', {
                                name: displayName,
                                defaultValue: `Szczegóły: ${displayName}`,
                            })}
                        >
                            {t('procedures.learn', { defaultValue: 'Szczegóły' })}
                            <ArrowRight
                                size={10}
                                strokeWidth={2.5}
                                className={
                                    prefersReducedMotion
                                        ? ''
                                        : 'group-hover/card:translate-x-0.5 transition-transform duration-200'
                                }
                                aria-hidden="true"
                            />
                        </button>

                        {/* Secondary: icon button - info */}
                        <button
                            type="button"
                            className={[
                                'flex-shrink-0 flex items-center justify-center',
                                'w-[36px] h-[36px] rounded-full',
                                'backdrop-blur-[8px]',
                                'bg-transparent border border-[rgba(206,163,120,0.32)] dark:border-[rgba(119,82,98,0.38)]',
                                'text-[rgba(46,25,43,0.55)] dark:text-[rgba(243,232,225,0.55)]',
                                'hover:bg-[rgba(206,163,120,0.12)] dark:hover:bg-[rgba(119,82,98,0.18)]',
                                'hover:border-[rgba(206,163,120,0.55)] dark:hover:border-[rgba(174,145,157,0.50)]',
                                'hover:text-[#775262] dark:hover:text-[#ae919d]',
                                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/70 focus-visible:ring-offset-1',
                                'active:scale-90',
                                'transition-all duration-200 ease-out',
                            ].join(' ')}
                            onClick={(e) => e.stopPropagation()}
                            aria-label={t('procedures.moreInfo', {
                                name: displayName,
                                defaultValue: `Więcej informacji: ${displayName}`,
                            })}
                        >
                            <svg
                                width="12"
                                height="12"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <circle cx="12" cy="12" r="10" />
                                <path d="M12 16v-4M12 8h.01" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* ── Bottom edge champagne reflection ───────────────── */}
                <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-px"
                    style={{
                        background:
                            'linear-gradient(90deg, transparent 5%, rgba(206,163,120,0.20) 50%, transparent 95%)',
                    }}
                    aria-hidden="true"
                />

                {/* ── Corner champagne sparkle (hover only) ──────────── */}
                <div
                    className="absolute top-0 right-0 w-14 h-14 opacity-0 group-hover/card:opacity-100 transition-opacity duration-500 pointer-events-none"
                    aria-hidden="true"
                >
                    <div className="absolute top-2.5 right-2.5 w-1.5 h-1.5 rounded-full bg-[rgba(206,163,120,0.80)] shadow-[0_0_6px_rgba(206,163,120,0.55)]" />
                </div>
            </motion.div>
        </motion.div>
    );
};

export default ProcedureCard;
