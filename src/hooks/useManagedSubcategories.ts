import { useCallback, useEffect, useState } from 'react';
import { adminApi, type ManagedSubcategoryOption } from '@/services/adminApi';
import type { ManagedTaxonomyLocaleLabels } from '@/lib/pricing/taxonomyTranslation';

type ManagedSubcategoryInput = {
    name: string;
    description?: string | null;
    is_visible?: boolean;
    localized_labels?: ManagedTaxonomyLocaleLabels | null;
};

type UseManagedSubcategoriesOptions = {
    enabled?: boolean;
    onChanged?: () => void | Promise<void>;
};

export const useManagedSubcategories = (
    options: UseManagedSubcategoriesOptions = {}
): {
    subcategories: ManagedSubcategoryOption[];
    loading: boolean;
    reload: () => Promise<void>;
    createSubcategory: (input: ManagedSubcategoryInput) => Promise<ManagedSubcategoryOption | null>;
    updateSubcategory: (
        id: number,
        input: ManagedSubcategoryInput
    ) => Promise<ManagedSubcategoryOption | null>;
    deleteSubcategory: (id: number, replacementSubcategoryId?: number | null) => Promise<void>;
    reorderSubcategories: (ids: number[]) => Promise<ManagedSubcategoryOption[]>;
} => {
    const { enabled = true, onChanged } = options;
    const [subcategories, setSubcategories] = useState<ManagedSubcategoryOption[]>([]);
    const [loading, setLoading] = useState(false);

    const reload = useCallback(async () => {
        if (!enabled) return;

        setLoading(true);
        try {
            const response = await adminApi.getManagedSubcategories();
            setSubcategories(response.data || []);
        } finally {
            setLoading(false);
        }
    }, [enabled]);

    useEffect(() => {
        void reload();
    }, [reload]);

    const runAfterChange = useCallback(async () => {
        await reload();
        if (onChanged) {
            await onChanged();
        }
    }, [onChanged, reload]);

    const createSubcategory = useCallback(
        async (input: ManagedSubcategoryInput) => {
            const result = await adminApi.createManagedSubcategory(input);
            await runAfterChange();
            return result.data ?? null;
        },
        [runAfterChange]
    );

    const updateSubcategory = useCallback(
        async (id: number, input: ManagedSubcategoryInput) => {
            const result = await adminApi.updateManagedSubcategory(id, input);
            await runAfterChange();
            return result.data ?? null;
        },
        [runAfterChange]
    );

    const deleteSubcategory = useCallback(
        async (id: number, replacementSubcategoryId?: number | null) => {
            await adminApi.deleteManagedSubcategory(id, replacementSubcategoryId);
            await runAfterChange();
        },
        [runAfterChange]
    );

    const reorderSubcategories = useCallback(
        async (ids: number[]) => {
            const result = await adminApi.reorderManagedSubcategories(ids);
            await runAfterChange();
            return result.data ?? [];
        },
        [runAfterChange]
    );

    return {
        subcategories,
        loading,
        reload,
        createSubcategory,
        updateSubcategory,
        deleteSubcategory,
        reorderSubcategories,
    };
};
