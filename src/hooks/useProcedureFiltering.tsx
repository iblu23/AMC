import { useState, useRef, useCallback } from 'react';

import type { TreatmentStructuredSection } from '@/features/procedures/utils/treatmentStructuredSections';
import type { Staff, ProcedureStep, ProcedureMediaAsset } from '../services/adminApi';

export interface SelectedProcedure {
    slug?: string;
    title: string;
    description: string;
    longDescription?: string;
    image?: string;
    price?: number;
    /** Shown in procedure modal; from `treatment.duration` when set, else derived from minutes. */
    durationDisplay?: string;
    duration?: number;
    requirements?: string;
    preparations?: string;
    contraindications?: string;
    adverseEvents?: string;
    subcategory?: string;
    assignedStaff?: Staff[];
    steps?: ProcedureStep[];
    mediaAssets?: ProcedureMediaAsset[];
    faqs?: Array<{
        question: string;
        answer: string;
    }>;
    structuredSections?: TreatmentStructuredSection[];
}

export const useProcedureFiltering = () => {
    const [selectedProcedure, setSelectedProcedure] = useState<SelectedProcedure | null>(null);
    const [expandedCategory, setExpandedCategory] = useState<string[]>([]);
    const [expandedSubcategory, setExpandedSubcategory] = useState<string[]>([]);
    const scrollPositionRef = useRef(0);

    const handleCategoryToggle = useCallback((categoryKey: string) => {
        scrollPositionRef.current = window.scrollY;

        setExpandedCategory((prev) => {
            if (prev.includes(categoryKey)) {
                return prev.filter((key) => key !== categoryKey);
            }
            return [...prev, categoryKey];
        });

        requestAnimationFrame(() => {
            window.scrollTo({ top: scrollPositionRef.current, behavior: 'auto' });
        });
    }, []);

    const handleSubcategoryToggle = useCallback((subcategoryKey: string) => {
        scrollPositionRef.current = window.scrollY;

        setExpandedSubcategory((prev) => {
            if (prev.includes(subcategoryKey)) {
                return prev.filter((key) => key !== subcategoryKey);
            }
            return [...prev, subcategoryKey];
        });

        requestAnimationFrame(() => {
            window.scrollTo({ top: scrollPositionRef.current, behavior: 'auto' });
        });
    }, []);

    const handleProcedureClick = useCallback(
        (
            e: React.MouseEvent,
            categoryKey: string,
            subCategoryKey: string | null,
            itemKey: string,
            t: (key: string, options?: { defaultValue?: string }) => string
        ) => {
            e.stopPropagation();

            const baseKey = subCategoryKey
                ? `proceduresDetailed.categories.${categoryKey}.subcategories.${subCategoryKey}.items.${itemKey}`
                : `proceduresDetailed.categories.${categoryKey}.items.${itemKey}`;

            const title = t(`${baseKey}.name`);
            const description = t(`${baseKey}.desc`);
            const longDescription = t(`${baseKey}.longDescription`, { defaultValue: '' });

            setSelectedProcedure({
                title,
                description,
                longDescription: longDescription || undefined,
                image: t(`${baseKey}.image`, { defaultValue: '' }) || undefined,
            });
        },
        []
    );

    return {
        selectedProcedure,
        setSelectedProcedure,
        expandedCategory,
        expandedSubcategory,
        handleCategoryToggle,
        handleSubcategoryToggle,
        handleProcedureClick,
        setExpandedCategory,
    };
};
