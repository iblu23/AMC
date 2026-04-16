'use client';

import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
    TreatmentProcedureModal,
    type Treatment,
    type TreatmentMedia,
} from '@/features/procedures/components';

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
    duration?: number;
    requirements?: string;
    preparations?: string;
    contraindications?: string;
    adverseEvents?: string;
    steps?: ProcedureStepLike[];
    assignedStaff?: ProcedureStaffLike[];
    faqs?: Array<{
        question: string;
        answer: string;
    }>;
}

interface ProcedureModalBridgeProps {
    selectedItem: ProcedureItemLike | null;
    onClose: () => void;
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
    const media: TreatmentMedia[] = [];

    if (item.image) {
        media.push({
            id: `${item.slug || item.title}-cover`,
            type: 'image',
            url: item.image,
            alt: item.title,
            caption: item.longDescription || item.description,
        });
    }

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

    return {
        id: item.slug || item.title.toLowerCase().replace(/\s+/g, '-'),
        name: item.title,
        summary: item.description,
        indications: textToList(item.requirements),
        dosage: '',
        administrationRoute: '',
        duration: item.duration ? `${item.duration} ${minutesLabel}` : '',
        contraindications: textToList(item.contraindications),
        sideEffects: textToList(item.adverseEvents),
        notes: item.longDescription || item.preparations || '',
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
        media,
    };
}

export function ProcedureModal({ selectedItem, onClose }: ProcedureModalBridgeProps) {
    const { t } = useTranslation();

    const treatment = useMemo(() => {
        if (!selectedItem) {
            return null;
        }

        return mapProcedureToTreatment(
            selectedItem,
            t('procedureModal.minutes', { defaultValue: 'min' })
        );
    }, [selectedItem, t]);

    if (!selectedItem || !treatment) {
        return null;
    }

    return (
        <TreatmentProcedureModal
            treatment={treatment}
            open
            onClose={onClose}
            lazyLoadHeavyContent
            className="max-w-6xl"
        />
    );
}

export default ProcedureModal;
