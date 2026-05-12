'use client';

import { useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { usePathname } from 'next/navigation';
import {
    TreatmentProcedureModal,
    type Treatment,
    type TreatmentMedia,
} from '@/features/procedures/components';
import {
    stripLegacyProcedureFieldsOverlappingStructuredSections,
    type TreatmentStructuredSection,
} from '@/features/procedures/utils/treatmentStructuredSections';

interface ProcedureStepLike {
    id?: number;
    title?: string;
    instructions?: string;
    image_url?: string;
}

interface ProcedureStaffLike {
    id: number;
    name: string;
    title?: string;
    specialization?: string;
    image_url?: string;
}

interface ProcedureItemLike {
    slug?: string;
    title: string;
    description: string;
    longDescription?: string;
    image?: string;
    /** Human-readable time line (e.g. `45 min`, `1–2 h`); from admin `treatment.duration`. */
    durationDisplay?: string;
    duration?: number;
    requirements?: string;
    preparations?: string;
    contraindications?: string;
    adverseEvents?: string;
    steps?: ProcedureStepLike[];
    mediaAssets?: Array<{
        id: number;
        mediaType: 'image' | 'video';
        url: string;
        cdnUrl?: string | null;
        posterUrl?: string | null;
        mimeType?: string;
        originalName?: string | null;
    }>;
    assignedStaff?: ProcedureStaffLike[];
    faqs?: Array<{
        question: string;
        answer: string;
    }>;
    structuredSections?: TreatmentStructuredSection[];
}

interface ProcedureModalBridgeProps {
    selectedItem: ProcedureItemLike | null;
    onClose: () => void;
    loading?: boolean;
    hasPrev?: boolean;
    hasNext?: boolean;
    onNavigatePrev?: () => void;
    onNavigateNext?: () => void;
}

const SUPPORTED_LOCALES = ['pl', 'en', 'de'] as const;

function resolveLocaleFromPathname(pathname: string | null): string | null {
    if (!pathname) {
        return null;
    }

    const firstSegment = pathname.split('/').filter(Boolean)[0];
    if (
        firstSegment &&
        SUPPORTED_LOCALES.includes(firstSegment as (typeof SUPPORTED_LOCALES)[number])
    ) {
        return firstSegment;
    }

    return null;
}

function textToList(value?: string): string[] {
    if (!value || value.trim().length === 0) {
        return [];
    }

    return value
        .split(/\n|\.|;|\u2022|-/g)
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > 0);
}

function mapProcedureToTreatment(item: ProcedureItemLike, minutesLabel: string): Treatment {
    const structuredSections = item.structuredSections ?? [];
    const hasStructuredSections = structuredSections.length > 0;
    const legacy = hasStructuredSections
        ? {
              requirements: '',
              adverseEvents: '',
              longDescription: '',
              preparations: '',
          }
        : stripLegacyProcedureFieldsOverlappingStructuredSections(structuredSections, {
              requirements: item.requirements,
              adverseEvents: item.adverseEvents,
              longDescription: item.longDescription,
              preparations: item.preparations,
          });

    const media: TreatmentMedia[] = [];

    for (const step of item.steps || []) {
        if (!step.image_url) {
            continue;
        }

        media.push({
            id: `${item.slug || item.title}-step-${step.id || media.length + 1}`,
            type: 'image',
            url: step.image_url,
            alt: step.title || item.title,
            caption: step.instructions || '',
        });
    }

    for (const asset of item.mediaAssets || []) {
        const resolvedUrl = asset.cdnUrl || asset.url;
        if (!resolvedUrl) continue;

        const dedupeKey = `${asset.mediaType}:${resolvedUrl}`;
        if (media.some((entry) => `${entry.type}:${entry.url}` === dedupeKey)) {
            continue;
        }

        media.push({
            id: `${item.slug || item.title}-asset-${asset.id}`,
            type: asset.mediaType,
            url: resolvedUrl,
            thumbnailUrl: asset.posterUrl || undefined,
            alt: asset.originalName || item.title,
            caption: asset.mimeType || '',
        });
    }

    return {
        id: item.slug || item.title.toLowerCase().replace(/\s+/g, '-'),
        name: item.title,
        summary: hasStructuredSections ? '' : item.description,
        indications: textToList(legacy.requirements),
        dosage: '',
        administrationRoute: '',
        duration:
            item.durationDisplay?.trim() ||
            (item.duration != null && item.duration > 0 ? `${item.duration} ${minutesLabel}` : ''),
        contraindications: textToList(item.contraindications),
        sideEffects: textToList(legacy.adverseEvents),
        notes: legacy.longDescription || legacy.preparations || '',
        doctors: (item.assignedStaff ?? []).map((staff) => ({
            id: String(staff.id),
            name: staff.name,
            title: staff.title || '',
            specialization: staff.specialization || '',
            imageUrl: staff.image_url,
        })),
        faqs: (item.faqs ?? []).map((faq) => ({
            question: faq.question,
            answer: faq.answer,
        })),
        structuredSections,
        media,
    };
}

export function ProcedureModal({
    selectedItem,
    onClose,
    loading,
    hasPrev,
    hasNext,
    onNavigatePrev,
    onNavigateNext,
}: ProcedureModalBridgeProps) {
    const { t, i18n } = useTranslation();
    const pathname = usePathname();

    // Keep the last valid treatment in a ref so TreatmentProcedureModal stays
    // mounted (open=false) after the user closes the modal. This amortises the
    // component-instantiation cost so subsequent opens are near-instant.
    const lastTreatmentRef = useRef<NonNullable<ReturnType<typeof mapProcedureToTreatment>> | null>(
        null
    );

    const freshTreatment = useMemo(() => {
        if (!selectedItem) {
            return null;
        }

        return mapProcedureToTreatment(
            selectedItem,
            t('procedureModal.minutes', { defaultValue: 'min' })
        );
    }, [selectedItem, t]);

    // Persist the last valid treatment so the warm-standby render keeps a stable prop.
    if (freshTreatment !== null) {
        lastTreatmentRef.current = freshTreatment;
    }

    const treatment = freshTreatment ?? lastTreatmentRef.current;

    const faqPagePath = useMemo(() => {
        if (!selectedItem?.slug) {
            return '/';
        }
        const lang =
            resolveLocaleFromPathname(pathname) ||
            (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];
        const safe = lang === 'en' || lang === 'de' || lang === 'pl' ? lang : 'pl';
        return `/${safe}/zabiegi/${selectedItem.slug}`;
    }, [i18n.language, i18n.resolvedLanguage, pathname, selectedItem?.slug]);

    // No treatment yet — first render before any procedure was ever selected.
    if (!treatment) {
        return null;
    }

    const open = !!selectedItem;

    return (
        <TreatmentProcedureModal
            treatment={treatment}
            faqPagePath={open ? faqPagePath : '/'}
            open={open}
            onClose={onClose}
            lazyLoadHeavyContent
            loading={loading}
            className="max-w-6xl"
            hasPrev={hasPrev}
            hasNext={hasNext}
            onNavigatePrev={onNavigatePrev}
            onNavigateNext={onNavigateNext}
        />
    );
}

export default ProcedureModal;
