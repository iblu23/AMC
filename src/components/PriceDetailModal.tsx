'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Clock, ChevronRight, Sparkles, Tag, User, Check, Star } from 'lucide-react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import {
    apiService,
    type PriceCatalogDetail,
    type PriceCatalogDetailGroup,
    type PriceCatalogDetailLineItem,
    type PriceCategory,
    type PriceItem,
    type PricingDoctor,
} from '@/services/api';
import type { DisplayCurrency } from '@/lib/currency';

interface PriceDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    procedureId: number | null;
    procedureName: string;
    currency: DisplayCurrency;
    lang: string;
}

interface ModalDoctorOption {
    staffId: number | null;
    staffName: string;
    title: string | null;
    imageUrl: string | null;
    label: string;
    formattedPrice: string;
    pricePln: number | null;
    isLowest: boolean;
    isDefault: boolean;
}

function findProcedurePriceItem(categories: PriceCategory[] | undefined, procedureId: number) {
    if (!categories || categories.length === 0) {
        return null;
    }

    for (const category of categories) {
        const matched = category.items.find((item) => item.id === procedureId);
        if (matched) {
            return matched;
        }
    }

    return null;
}

function toSelectionKey(staffId: number | null) {
    return staffId == null ? 'default' : `staff:${staffId}`;
}

const chargeTypeIcon: Record<string, string> = {
    base: '◆',
    addon: '◇',
    anesthesia: '⬡',
    accommodation: '⌂',
    supplementary: '○',
    custom: '▸',
};

function LineItemRow({ item }: { item: PriceCatalogDetailLineItem }) {
    const isIncluded = item.chargeType === 'included';
    return (
        <div
            className={`flex items-start justify-between gap-4 py-3 px-4 rounded-xl transition-all duration-300 ${
                item.selected ? 'bg-white/8 hover:bg-white/12' : 'opacity-50'
            }`}
        >
            <div className="flex items-start gap-3 min-w-0 flex-1">
                <span className="text-xs text-primary/60 mt-1 shrink-0">
                    {chargeTypeIcon[item.componentType] ?? '▸'}
                </span>
                <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-light text-foreground/85 leading-snug">
                            {item.label}
                        </span>
                        {item.required && (
                            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.15em] text-primary">
                                Required
                            </span>
                        )}
                        {!isIncluded && (
                            <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.15em] text-amber-600">
                                Additional
                            </span>
                        )}
                        {item.recurrence !== 'one_time' && (
                            <span className="rounded-full bg-violet-500/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.15em] text-violet-600">
                                {item.billingUnitLabel ?? item.recurrence}
                            </span>
                        )}
                    </div>
                    {item.description && (
                        <p className="text-xs text-foreground/50 mt-1 leading-relaxed">
                            {item.description}
                        </p>
                    )}
                    {item.quantity > 1 && (
                        <p className="text-xs text-foreground/40 mt-0.5">
                            {item.quantity} × {item.unitPrice}
                        </p>
                    )}
                </div>
            </div>
            <span
                className={`text-sm font-medium shrink-0 ${
                    isIncluded ? 'text-foreground/80' : 'text-amber-600/80'
                }`}
            >
                {item.totalPrice}
            </span>
        </div>
    );
}

function PricingGroup({ group }: { group: PriceCatalogDetailGroup }) {
    const hasItems = group.items.length > 0;
    if (!hasItems) return null;

    return (
        <div className="space-y-1">
            <div className="flex items-center gap-3 mb-3">
                <h4 className="text-xs font-medium uppercase tracking-[0.2em] text-foreground/50">
                    {group.groupLabel}
                </h4>
                <div className="flex-1 h-px bg-gradient-to-r from-primary/10 via-primary/5 to-transparent" />
            </div>
            <div className="space-y-0.5">
                {group.items.map((item) => (
                    <LineItemRow key={item.componentKey} item={item} />
                ))}
            </div>
        </div>
    );
}

const PriceDetailModal = ({
    isOpen,
    onClose,
    procedureId,
    procedureName,
    currency,
    lang,
}: PriceDetailModalProps) => {
    const { t } = useTranslation();
    const [detail, setDetail] = useState<PriceCatalogDetail | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [selectedDetailStaffId, setSelectedDetailStaffId] = useState<number | null>(null);
    const [initializingOptions, setInitializingOptions] = useState(false);
    const [detailCache, setDetailCache] = useState<Record<string, PriceCatalogDetail | null>>({});
    const [doctorOptions, setDoctorOptions] = useState<ModalDoctorOption[]>([]);

    useEffect(() => {
        if (!isOpen || !procedureId) {
            setSelectedDetailStaffId(null);
            setInitializingOptions(false);
            setDetailCache({});
            setDoctorOptions([]);
            return;
        }

        let cancelled = false;

        const resolveLowestPriceOption = async () => {
            setInitializingOptions(true);
            setDetailCache({});
            setError(null);
            setDoctorOptions([]);

            const optionCandidates: Array<{
                staffId: number | null;
                staffName: string;
                title: string | null;
                imageUrl: string | null;
                item: PriceItem;
            }> = [];

            try {
                const defaultList = await apiService.getPriceList(lang, currency);
                const defaultItem = findProcedurePriceItem(defaultList.data, procedureId);
                if (defaultItem) {
                    optionCandidates.push({
                        staffId: null,
                        staffName: t('pricing.detail.defaultPriceOption', 'Default clinic price'),
                        title: null,
                        imageUrl: null,
                        item: defaultItem,
                    });
                }

                const doctorsResponse = await apiService.getPricingDoctors();
                const doctors: PricingDoctor[] = doctorsResponse.data ?? [];
                const doctorResults = await Promise.allSettled(
                    doctors.map(async (doctor) => {
                        const response = await apiService.getPriceList(lang, currency, doctor.id);
                        const item = findProcedurePriceItem(response.data, procedureId);
                        if (!item) return null;
                        return {
                            staffId: doctor.id,
                            staffName: doctor.name,
                            title: doctor.title ?? null,
                            imageUrl: doctor.image_url ?? null,
                            item,
                        };
                    })
                );

                for (const result of doctorResults) {
                    if (result.status === 'fulfilled' && result.value) {
                        optionCandidates.push(result.value);
                    }
                }

                if (cancelled) {
                    return;
                }

                const optionsByKey = new Map<string, ModalDoctorOption>();
                for (const candidate of optionCandidates) {
                    const key = toSelectionKey(candidate.staffId);
                    if (!optionsByKey.has(key)) {
                        optionsByKey.set(key, {
                            staffId: candidate.staffId,
                            staffName: candidate.staffName,
                            title: candidate.title,
                            imageUrl: candidate.imageUrl,
                            label: candidate.staffId
                                ? `${candidate.staffName}`
                                : candidate.staffName,
                            formattedPrice: candidate.item.price,
                            pricePln:
                                typeof candidate.item.pricePln === 'number'
                                    ? candidate.item.pricePln
                                    : null,
                            isLowest: false,
                            isDefault: candidate.staffId == null,
                        });
                    }
                }

                const options = Array.from(optionsByKey.values());
                if (options.length === 0) {
                    setSelectedDetailStaffId(null);
                    setDoctorOptions([]);
                    return;
                }

                const sortedByLowest = [...options].sort((left, right) => {
                    const leftValue = left.pricePln ?? Number.POSITIVE_INFINITY;
                    const rightValue = right.pricePln ?? Number.POSITIVE_INFINITY;

                    if (leftValue === rightValue) {
                        return (left.label || '').localeCompare(right.label || '');
                    }

                    return leftValue - rightValue;
                });

                if (sortedByLowest.length > 0) {
                    sortedByLowest[0].isLowest = true;
                }

                setSelectedDetailStaffId(sortedByLowest[0]?.staffId ?? null);
                setDoctorOptions(sortedByLowest);
            } catch {
                if (!cancelled) {
                    setSelectedDetailStaffId(null);
                    setDoctorOptions([]);
                }
            } finally {
                if (!cancelled) {
                    setInitializingOptions(false);
                }
            }
        };

        void resolveLowestPriceOption();

        return () => {
            cancelled = true;
        };
    }, [isOpen, procedureId, currency, lang, t]);

    const handleDoctorSelect = useCallback((staffId: number | null) => {
        setSelectedDetailStaffId(staffId);
    }, []);

    const _selectedDoctorOption = useMemo(
        () => doctorOptions.find((opt) => opt.staffId === selectedDetailStaffId) ?? null,
        [doctorOptions, selectedDetailStaffId]
    );

    const hasDoctorOptions = doctorOptions.length > 1;

    const fetchDetail = useCallback(async () => {
        if (!procedureId) return;
        const cacheKey = toSelectionKey(selectedDetailStaffId);

        if (detailCache[cacheKey] !== undefined) {
            setDetail(detailCache[cacheKey]);
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const response = await apiService.getPriceCatalogDetail(
                procedureId,
                currency,
                lang,
                selectedDetailStaffId ?? undefined
            );
            const resolvedDetail = response.data ?? null;
            setDetail(resolvedDetail);
            setDetailCache((previous) => ({
                ...previous,
                [cacheKey]: resolvedDetail,
            }));
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load pricing details');
        } finally {
            setLoading(false);
        }
    }, [procedureId, currency, lang, selectedDetailStaffId, detailCache]);

    useEffect(() => {
        if (isOpen && procedureId && !initializingOptions) {
            void fetchDetail();
        } else {
            setDetail(null);
            setError(null);
        }
    }, [isOpen, procedureId, fetchDetail, initializingOptions]);

    const handleEscape = useCallback(
        (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        },
        [onClose]
    );

    const handleBackdropClick = useCallback(
        (e: React.MouseEvent) => {
            if (e.target === e.currentTarget) onClose();
        },
        [onClose]
    );

    useEffect(() => {
        if (isOpen) {
            const originalOverflow = document.body.style.overflow;
            document.body.style.overflow = 'hidden';
            document.addEventListener('keydown', handleEscape);
            return () => {
                document.body.style.overflow = originalOverflow;
                document.removeEventListener('keydown', handleEscape);
            };
        }
        return undefined;
    }, [isOpen, handleEscape]);

    const modalContent = (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                >
                    {/* Backdrop */}
                    <motion.div
                        className="absolute inset-0 bg-black/60 backdrop-blur-md"
                        onClick={handleBackdropClick}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        aria-hidden="true"
                    />

                    {/* Modal */}
                    <motion.div
                        className="relative w-full max-w-2xl max-h-[90vh]"
                        initial={{ scale: 0.92, opacity: 0, y: 24 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.92, opacity: 0, y: 24 }}
                        transition={{ type: 'spring', damping: 28, stiffness: 320 }}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="price-detail-title"
                    >
                        {/* Glow effect */}
                        <div className="relative group">
                            <div
                                className="absolute -inset-1 rounded-[1.25rem] blur-lg transition-all duration-300"
                                style={{
                                    background:
                                        'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)',
                                    opacity: 'var(--glow-opacity, 0.35)',
                                }}
                            />

                            {/* Main panel */}
                            <div className="relative overflow-hidden rounded-[1.5rem] bg-gradient-medical shadow-2xl border border-primary/10">
                                <div className="relative z-10">
                                    <div className="rounded-[1.5rem] border border-white/40 dark:border-white/10 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl shadow-xl overflow-hidden">
                                        {/* Header */}
                                        <div className="relative px-8 pt-8 pb-6">
                                            {/* Decorative gradient line */}
                                            <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />

                                            <div className="flex items-start justify-between gap-4">
                                                <div className="min-w-0 flex-1">
                                                    <h2
                                                        id="price-detail-title"
                                                        className="text-2xl font-light tracking-wide text-foreground/90 leading-tight"
                                                    >
                                                        {procedureName}
                                                    </h2>
                                                    {detail?.category && (
                                                        <p className="mt-2 text-xs font-medium uppercase tracking-[0.2em] text-primary/60">
                                                            {detail.category}
                                                            {detail.subcategory && (
                                                                <span className="inline-flex items-center">
                                                                    <ChevronRight className="w-3 h-3 mx-1 text-primary/30" />
                                                                    {detail.subcategory}
                                                                </span>
                                                            )}
                                                        </p>
                                                    )}
                                                </div>

                                                <motion.button
                                                    onClick={onClose}
                                                    className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors duration-300 shrink-0"
                                                    whileHover={{ scale: 1.1, rotate: 90 }}
                                                    whileTap={{ scale: 0.9 }}
                                                    aria-label={t('buttons.close')}
                                                >
                                                    <X className="w-5 h-5 text-foreground/60" />
                                                </motion.button>
                                            </div>

                                            {/* Meta badges */}
                                            {detail && (
                                                <div className="flex flex-wrap items-center gap-2 mt-4">
                                                    {detail.durationMinutes != null &&
                                                        detail.durationMinutes > 0 && (
                                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/50 dark:bg-white/10 px-3 py-1 text-[11px] font-medium tracking-wider text-foreground/60">
                                                                <Clock className="w-3 h-3" />
                                                                {detail.durationMinutes} min
                                                            </span>
                                                        )}
                                                    {detail.displayMode === 'from' && (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-medium tracking-wider text-primary">
                                                            {t(
                                                                'pricing.badges.startingFrom',
                                                                'Starting from'
                                                            )}
                                                        </span>
                                                    )}
                                                    {detail.priceSource === 'doctor' &&
                                                        detail.staffName && (
                                                            <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/10 px-3 py-1 text-[11px] font-medium tracking-wider text-violet-700">
                                                                <Tag className="w-3 h-3" />
                                                                {detail.staffName}
                                                            </span>
                                                        )}
                                                    {detail.summary?.hasPromotions && (
                                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-[11px] font-medium tracking-wider text-emerald-600">
                                                            <Sparkles className="w-3 h-3" />
                                                            {t(
                                                                'pricing.badges.promoAvailable',
                                                                'Promotion'
                                                            )}
                                                        </span>
                                                    )}
                                                </div>
                                            )}

                                            {/* Separator */}
                                            <div className="mt-6 h-px bg-gradient-to-r from-transparent via-primary/15 to-transparent" />
                                        </div>

                                        {/* Doctor Selection Panel */}
                                        {hasDoctorOptions && !initializingOptions && (
                                            <div className="px-8 pb-4">
                                                <div className="relative overflow-hidden rounded-2xl border border-white/25 dark:border-white/10">
                                                    {/* Frosted glass background */}
                                                    <div
                                                        className="absolute inset-0 backdrop-blur-2xl"
                                                        style={{
                                                            background:
                                                                'linear-gradient(135deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.2) 50%, rgba(var(--beige-richest-rgb, 206,162,119), 0.08) 100%)',
                                                        }}
                                                    />
                                                    {/* Inner highlight */}
                                                    <div
                                                        className="absolute inset-0 pointer-events-none"
                                                        style={{
                                                            background:
                                                                'radial-gradient(ellipse at 20% 0%, rgba(255,255,255,0.2) 0%, transparent 50%)',
                                                        }}
                                                    />

                                                    <div className="relative z-10 p-4">
                                                        {/* Section label */}
                                                        <div className="flex items-center gap-2 mb-3">
                                                            <User className="w-3.5 h-3.5 text-primary/60" />
                                                            <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-foreground/50">
                                                                {t(
                                                                    'pricing.detail.selectDoctor',
                                                                    'Choose physician'
                                                                )}
                                                            </span>
                                                            <div className="flex-1 h-px bg-gradient-to-r from-primary/10 to-transparent" />
                                                        </div>

                                                        {/* Doctor cards */}
                                                        <div className="grid gap-2">
                                                            {doctorOptions.map((option) => {
                                                                const isSelected =
                                                                    option.staffId ===
                                                                    selectedDetailStaffId;

                                                                return (
                                                                    <motion.button
                                                                        key={toSelectionKey(
                                                                            option.staffId
                                                                        )}
                                                                        type="button"
                                                                        onClick={() =>
                                                                            handleDoctorSelect(
                                                                                option.staffId
                                                                            )
                                                                        }
                                                                        className={`relative w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                                                                            isSelected
                                                                                ? 'bg-white/60 dark:bg-white/15 shadow-[0_4px_16px_-4px_rgba(0,0,0,0.1),inset_0_1px_0_rgba(255,255,255,0.5)] border border-primary/20'
                                                                                : 'bg-white/20 dark:bg-white/5 hover:bg-white/40 dark:hover:bg-white/10 border border-transparent hover:border-white/20'
                                                                        }`}
                                                                        whileHover={{
                                                                            scale: 1.005,
                                                                        }}
                                                                        whileTap={{ scale: 0.995 }}
                                                                    >
                                                                        {/* Doctor avatar / icon */}
                                                                        <div
                                                                            className={`relative w-10 h-10 rounded-full overflow-hidden shrink-0 ${
                                                                                isSelected
                                                                                    ? 'ring-2 ring-primary/30 ring-offset-1 ring-offset-white/50'
                                                                                    : ''
                                                                            }`}
                                                                        >
                                                                            {option.imageUrl ? (
                                                                                <Image
                                                                                    src={
                                                                                        option.imageUrl
                                                                                    }
                                                                                    alt={
                                                                                        option.staffName
                                                                                    }
                                                                                    fill
                                                                                    className="object-cover"
                                                                                    sizes="40px"
                                                                                />
                                                                            ) : (
                                                                                <div
                                                                                    className={`w-full h-full flex items-center justify-center ${
                                                                                        option.isDefault
                                                                                            ? 'bg-gradient-to-br from-primary/20 to-primary/10'
                                                                                            : 'bg-gradient-to-br from-violet-500/20 to-violet-500/10'
                                                                                    }`}
                                                                                >
                                                                                    <User
                                                                                        className={`w-4 h-4 ${
                                                                                            option.isDefault
                                                                                                ? 'text-primary/60'
                                                                                                : 'text-violet-600/60'
                                                                                        }`}
                                                                                    />
                                                                                </div>
                                                                            )}
                                                                        </div>

                                                                        {/* Doctor info */}
                                                                        <div className="min-w-0 flex-1">
                                                                            <div className="flex items-center gap-2">
                                                                                <span
                                                                                    className={`text-sm font-medium leading-tight truncate ${
                                                                                        isSelected
                                                                                            ? 'text-foreground/90'
                                                                                            : 'text-foreground/70'
                                                                                    }`}
                                                                                >
                                                                                    {option.staffName ||
                                                                                        option.label}
                                                                                </span>
                                                                                {option.isLowest && (
                                                                                    <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-emerald-600 shrink-0">
                                                                                        <Star className="w-2.5 h-2.5" />
                                                                                        {t(
                                                                                            'pricing.detail.bestPrice',
                                                                                            'Best'
                                                                                        )}
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                            {option.title && (
                                                                                <p className="text-[11px] text-foreground/45 mt-0.5 truncate">
                                                                                    {option.title}
                                                                                </p>
                                                                            )}
                                                                        </div>

                                                                        {/* Price */}
                                                                        <div className="flex items-center gap-2 shrink-0">
                                                                            <span
                                                                                className={`text-sm font-medium tracking-wide ${
                                                                                    isSelected
                                                                                        ? 'text-primary'
                                                                                        : 'text-foreground/60'
                                                                                }`}
                                                                            >
                                                                                {
                                                                                    option.formattedPrice
                                                                                }
                                                                            </span>

                                                                            {/* Selection indicator */}
                                                                            <div
                                                                                className={`w-5 h-5 rounded-full flex items-center justify-center transition-all duration-300 ${
                                                                                    isSelected
                                                                                        ? 'bg-primary/20 text-primary'
                                                                                        : 'bg-white/30 text-transparent'
                                                                                }`}
                                                                            >
                                                                                <Check className="w-3 h-3" />
                                                                            </div>
                                                                        </div>
                                                                    </motion.button>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {/* Body */}
                                        <div className="px-8 pb-8 overflow-y-auto max-h-[calc(90vh-280px)]">
                                            {/* Loading state */}
                                            {loading && (
                                                <div className="flex flex-col items-center justify-center py-16">
                                                    <div className="relative">
                                                        <div className="w-10 h-10 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                                                        <div
                                                            className="absolute inset-0 w-10 h-10 border-2 border-transparent border-t-primary/20 rounded-full animate-spin"
                                                            style={{
                                                                animationDirection: 'reverse',
                                                                animationDuration: '1.5s',
                                                            }}
                                                        />
                                                    </div>
                                                    <p className="mt-4 text-sm text-foreground/50 font-light tracking-wide">
                                                        {t(
                                                            'pricing.loadingDetail',
                                                            'Loading pricing details...'
                                                        )}
                                                    </p>
                                                </div>
                                            )}

                                            {/* Error state */}
                                            {error && !loading && (
                                                <div className="flex flex-col items-center justify-center py-12">
                                                    <div className="inline-block px-6 py-4 bg-red-50/80 dark:bg-red-900/20 backdrop-blur-xl border border-red-200/50 dark:border-red-800/30 rounded-2xl text-red-600 dark:text-red-400 text-sm">
                                                        {error}
                                                    </div>
                                                    <button
                                                        onClick={() => void fetchDetail()}
                                                        className="mt-4 text-sm text-primary/70 hover:text-primary transition-colors underline underline-offset-4"
                                                    >
                                                        {t('pricing.retry', 'Try again')}
                                                    </button>
                                                </div>
                                            )}

                                            {/* Content */}
                                            {detail && !loading && !error && (
                                                <div className="space-y-6">
                                                    {/* Description */}
                                                    {detail.description && (
                                                        <p className="text-sm text-foreground/60 leading-relaxed font-light">
                                                            {detail.description}
                                                        </p>
                                                    )}

                                                    {/* Price groups breakdown */}
                                                    {detail.groups.length > 0 && (
                                                        <div className="space-y-5">
                                                            {detail.groups.map((group) => (
                                                                <PricingGroup
                                                                    key={group.groupKey}
                                                                    group={group}
                                                                />
                                                            ))}
                                                        </div>
                                                    )}

                                                    {/* Promotions */}
                                                    {detail.promotions.length > 0 && (
                                                        <div className="space-y-2">
                                                            <div className="flex items-center gap-3 mb-3">
                                                                <h4 className="text-xs font-medium uppercase tracking-[0.2em] text-emerald-600/70 flex items-center gap-1.5">
                                                                    <Tag className="w-3 h-3" />
                                                                    {t(
                                                                        'pricing.promotions',
                                                                        'Promotions'
                                                                    )}
                                                                </h4>
                                                                <div className="flex-1 h-px bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-transparent" />
                                                            </div>
                                                            {detail.promotions.map((promo) => (
                                                                <div
                                                                    key={promo.id}
                                                                    className="flex items-center justify-between gap-4 py-3 px-4 rounded-xl bg-emerald-500/5"
                                                                >
                                                                    <span className="text-sm font-light text-foreground/75">
                                                                        {promo.label}
                                                                    </span>
                                                                    <span className="text-sm font-medium text-emerald-600">
                                                                        {promo.discountType ===
                                                                        'percentage'
                                                                            ? `-${promo.value}%`
                                                                            : `-${promo.value} PLN`}
                                                                    </span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}

                                                    {/* Pricing note */}
                                                    {detail.pricingNote && (
                                                        <div className="rounded-xl bg-amber-50/50 dark:bg-amber-900/10 border border-amber-200/30 dark:border-amber-800/20 px-5 py-4">
                                                            <p className="text-xs text-amber-700/80 dark:text-amber-400/80 leading-relaxed">
                                                                {detail.pricingNote}
                                                            </p>
                                                        </div>
                                                    )}

                                                    {/* Totals summary */}
                                                    <div className="mt-6 pt-6 border-t border-primary/10 space-y-3">
                                                        {detail.hasDetailedPricing && (
                                                            <>
                                                                <div className="flex items-center justify-between text-sm">
                                                                    <span className="text-foreground/50 font-light">
                                                                        {t(
                                                                            'pricing.detail.included',
                                                                            'Included'
                                                                        )}
                                                                    </span>
                                                                    <span className="text-foreground/70">
                                                                        {detail.totals.included}
                                                                    </span>
                                                                </div>
                                                                {detail.summary
                                                                    ?.hasAdditionalOptions && (
                                                                    <div className="flex items-center justify-between text-sm">
                                                                        <span className="text-foreground/50 font-light">
                                                                            {t(
                                                                                'pricing.detail.additional',
                                                                                'Additional Options'
                                                                            )}
                                                                        </span>
                                                                        <span className="text-amber-600/80">
                                                                            +{' '}
                                                                            {
                                                                                detail.totals
                                                                                    .additional
                                                                            }
                                                                        </span>
                                                                    </div>
                                                                )}
                                                                {detail.totals.discounts &&
                                                                    detail.totals.discounts !==
                                                                        detail.totals.included && (
                                                                        <div className="flex items-center justify-between text-sm">
                                                                            <span className="text-foreground/50 font-light">
                                                                                {t(
                                                                                    'pricing.detail.discounts',
                                                                                    'Discounts'
                                                                                )}
                                                                            </span>
                                                                            <span className="text-emerald-600">
                                                                                −{' '}
                                                                                {
                                                                                    detail.totals
                                                                                        .discounts
                                                                                }
                                                                            </span>
                                                                        </div>
                                                                    )}
                                                                {detail.totals.tax && (
                                                                    <div className="flex items-center justify-between text-sm">
                                                                        <span className="text-foreground/50 font-light">
                                                                            {t(
                                                                                'pricing.detail.tax',
                                                                                'Tax'
                                                                            )}
                                                                        </span>
                                                                        <span className="text-foreground/60">
                                                                            {detail.totals.tax}
                                                                        </span>
                                                                    </div>
                                                                )}
                                                                <div className="h-px bg-gradient-to-r from-transparent via-primary/10 to-transparent" />
                                                            </>
                                                        )}

                                                        {/* Grand total */}
                                                        <div className="flex items-center justify-between pt-1">
                                                            <span className="text-base font-medium text-foreground/70 tracking-wide">
                                                                {detail.displayMode === 'from'
                                                                    ? t(
                                                                          'pricing.detail.startingFrom',
                                                                          'Starting from'
                                                                      )
                                                                    : t(
                                                                          'pricing.detail.totalPrice',
                                                                          'Total'
                                                                      )}
                                                            </span>
                                                            <span className="text-2xl font-light text-primary tracking-wide">
                                                                {detail.hasDetailedPricing
                                                                    ? detail.totals.grossTotal
                                                                    : detail.price}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {/* Validity info */}
                                                    {detail.validity &&
                                                        (detail.validity.validFrom ||
                                                            detail.validity.validUntil) && (
                                                            <p className="text-[11px] text-foreground/40 text-right">
                                                                {detail.validity.validFrom &&
                                                                    `${t('pricing.detail.validFrom', 'Valid from')} ${detail.validity.validFrom}`}
                                                                {detail.validity.validFrom &&
                                                                    detail.validity.validUntil &&
                                                                    ' · '}
                                                                {detail.validity.validUntil &&
                                                                    `${t('pricing.detail.validUntil', 'until')} ${detail.validity.validUntil}`}
                                                            </p>
                                                        )}
                                                </div>
                                            )}
                                        </div>

                                        {/* Footer CTA */}
                                        <div className="px-8 pb-8">
                                            <motion.a
                                                href="/konsultacja"
                                                className="block w-full text-center py-4 rounded-2xl font-light text-sm tracking-wider uppercase transition-all duration-300 border border-primary/20 hover:border-primary/40"
                                                style={{
                                                    background:
                                                        'linear-gradient(135deg, rgba(255,255,255,0.85) 0%, rgba(var(--beige-richest-rgb), 0.2) 100%)',
                                                    boxShadow:
                                                        '0 8px 24px -12px rgba(var(--beige-richest-rgb), 0.25), inset 0 1px 0 rgba(255,255,255,0.5)',
                                                }}
                                                whileHover={{ y: -1, scale: 1.01 }}
                                                whileTap={{ scale: 0.99 }}
                                            >
                                                <span className="text-foreground/80">
                                                    {t(
                                                        'pricing.bookConsultation',
                                                        'Book Consultation'
                                                    )}
                                                </span>
                                            </motion.a>
                                        </div>

                                        {/* Shimmer effect */}
                                        <motion.div
                                            className="absolute inset-0 pointer-events-none rounded-[1.5rem]"
                                            style={{
                                                background:
                                                    'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.08) 50%, transparent 60%)',
                                            }}
                                            initial={{ x: '-100%' }}
                                            animate={{ x: '200%' }}
                                            transition={{
                                                duration: 2.5,
                                                delay: 0.5,
                                                ease: 'easeInOut',
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );

    if (typeof document !== 'undefined') {
        return createPortal(modalContent, document.body);
    }

    return null;
};

export default PriceDetailModal;
