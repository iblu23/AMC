'use client';

import { logger } from '@/lib/client-logger';
import {
    useState,
    useEffect,
    useRef,
    useDeferredValue,
    useCallback,
    useMemo,
    type ComponentType,
} from 'react';
import {
    adminApi,
    AdminApiError,
    type PriceManagerEntry,
    type PriceCategoryInfo,
    type ExchangeRatesSnapshot,
    type ProcedurePricingConfig,
    type ProcedureDoctorPriceOverride,
    type Staff,
    type ManagedCategoryOption,
    type ManagedProcedureNameOption,
    type ManagedAdditionalCostLabelOption,
    type PriceDropdownProcedureOption,
} from '@/services/adminApi';
import { createDefaultPricingConfig, syncBasePricingConfig } from '../ProcedurePricingConfigEditor';
import { useManagedSubcategories } from '@/hooks/useManagedSubcategories';
import TranslationTabs from '@/components/admin/TranslationTabs';
import PriceFilters from './PriceFilters';
import PriceEntryList from './PriceEntryList';
import PriceBulkSelectionMenu from './PriceBulkSelectionMenu';
import PriceListSeoConfig from './PriceListSeoConfig';
import SubcategoryPanel from './SubcategoryPanel';
import PriceEntryForm, {
    createEmptyForm,
    createFormFromEntry,
    type PriceFormData,
    type DoctorPriceAssignment,
    type AdditionalFieldInput,
    type AdditionalCostInput,
} from './PriceEntryForm';
import { Plus, Download, FileText, Trash2, Layers } from 'lucide-react';

// ─── Types ─────────────

type EditorState =
    | { mode: 'closed' }
    | { mode: 'create' }
    | { mode: 'edit'; entry: PriceManagerEntry };

type PricingConfigEditorProps = {
    value: ProcedurePricingConfig;
    onChange: (config: ProcedurePricingConfig) => void;
};

const PRICE_INCLUDES_FIELD_KEY = 'price_includes';
const ADDITIONAL_COST_NOTE_FIELD_KEY = 'additional_cost_note';
const SHOW_FROM_LABEL_FIELD_KEY = 'show_from_price';

export type PriceManagerProps = {
    userRole?: string | null;
    PricingConfigEditor?: ComponentType<PricingConfigEditorProps>;
};

// ─── Helpers ─────────────

const sanitizePricingConfig = (
    config: ProcedurePricingConfig | null | undefined
): ProcedurePricingConfig | null => {
    if (!config || !Array.isArray(config.groups)) return null;
    const baseGroup = config.groups[0];
    if (!baseGroup || !Array.isArray(baseGroup.components) || baseGroup.components.length === 0) {
        return null;
    }

    return {
        ...config,
        advanced: config.advanced
            ? {
                  ...config.advanced,
                  promotions: [],
                  dynamicRules: [],
              }
            : config.advanced,
        groups: [
            {
                ...baseGroup,
                isCollapsible: false,
                sortOrder: 0,
            },
        ],
    };
};

const mapAdditionalFields = (
    rows: AdditionalFieldInput[],
    priceIncludesRaw: string,
    additionalCostNoteRaw: string,
    showFromLabelGeneral: boolean
): Record<string, string> | null => {
    const result: Record<string, string> = {};

    for (const row of rows) {
        const key = row.key.trim();
        const value = row.value.trim();

        if (!key && !value) continue;
        if (!key || !value) {
            throw new Error('Każde dodatkowe pole wymaga klucza i wartości.');
        }

        if (result[key]) {
            throw new Error(`Pole „${key}” zostało podane więcej niż raz.`);
        }

        result[key] = value;
    }

    const priceIncludes = priceIncludesRaw.trim();
    if (priceIncludes) {
        if (result[PRICE_INCLUDES_FIELD_KEY]) {
            throw new Error(
                'Pole „price_includes” jest zarządzane automatycznie przez sekcję PRICE INCLUDES.'
            );
        }
        result[PRICE_INCLUDES_FIELD_KEY] = priceIncludes;
    }

    const additionalCostNote = additionalCostNoteRaw.trim();
    if (additionalCostNote) {
        if (result[ADDITIONAL_COST_NOTE_FIELD_KEY]) {
            throw new Error(
                'Pole „additional_cost_note” jest zarządzane automatycznie przez sekcję DO CENY ZABIEGU NALEŻY DOLICZYĆ.'
            );
        }
        result[ADDITIONAL_COST_NOTE_FIELD_KEY] = additionalCostNote;
    }

    if (showFromLabelGeneral) {
        if (result[SHOW_FROM_LABEL_FIELD_KEY]) {
            throw new Error(
                'Pole „show_from_price” jest zarządzane automatycznie przez checkbox FROM.'
            );
        }
        result[SHOW_FROM_LABEL_FIELD_KEY] = 'true';
    }

    return Object.keys(result).length > 0 ? result : null;
};

const mapAdditionalCosts = (
    rows: AdditionalCostInput[]
): Array<{
    label: string;
    amountMode?: 'exact' | 'range';
    amount: number;
    amountMin?: number;
    amountMax?: number;
    required?: boolean;
    countsTowardMax?: boolean;
}> | null => {
    const result: Array<{
        label: string;
        amountMode?: 'exact' | 'range';
        amount: number;
        amountMin?: number;
        amountMax?: number;
        required?: boolean;
        countsTowardMax?: boolean;
    }> = [];

    for (const row of rows) {
        const label = row.label.trim();
        const amountRaw = row.amount.trim();
        const amountMinRaw = row.amountMin.trim();
        const amountMaxRaw = row.amountMax.trim();
        const mode = row.amountMode ?? 'exact';
        const hasAnyValue = Boolean(label || amountRaw || amountMinRaw || amountMaxRaw);

        if (!hasAnyValue) continue;
        if (!label) {
            throw new Error('Każdy dodatkowy koszt wymaga nazwy.');
        }

        const isRange = mode === 'range' || amountMinRaw.length > 0 || amountMaxRaw.length > 0;

        if (isRange) {
            if (!amountMinRaw || !amountMaxRaw) {
                throw new Error(`Zakres kosztu „${label}” wymaga kwoty minimalnej i maksymalnej.`);
            }

            const amountMin = Number.parseFloat(amountMinRaw.replace(',', '.'));
            const amountMax = Number.parseFloat(amountMaxRaw.replace(',', '.'));

            if (!Number.isFinite(amountMin) || amountMin < 0) {
                throw new Error(
                    `Kwota minimalna dla kosztu „${label}” musi być prawidłową liczbą >= 0.`
                );
            }
            if (!Number.isFinite(amountMax) || amountMax < 0) {
                throw new Error(
                    `Kwota maksymalna dla kosztu „${label}” musi być prawidłową liczbą >= 0.`
                );
            }
            if (amountMin > amountMax) {
                throw new Error(
                    `Zakres kosztu „${label}” jest nieprawidłowy: „od” nie może być większe niż „do”.`
                );
            }

            result.push({
                label,
                amountMode: 'range',
                amount: Math.round(amountMin * 100) / 100,
                amountMin: Math.round(amountMin * 100) / 100,
                amountMax: Math.round(amountMax * 100) / 100,
                ...(row.required && { required: true }),
                ...(row.countsTowardMax && { countsTowardMax: true }),
            });

            continue;
        }

        if (!amountRaw) {
            throw new Error('Każdy dodatkowy koszt wymaga nazwy i kwoty.');
        }

        const amount = Number.parseFloat(amountRaw.replace(',', '.'));
        if (!Number.isFinite(amount) || amount < 0) {
            throw new Error(`Kwota dla kosztu „${label}” musi być prawidłową liczbą >= 0.`);
        }

        result.push({
            label,
            amount: Math.round(amount * 100) / 100,
            ...(row.required && { required: true }),
            ...(row.countsTowardMax && { countsTowardMax: true }),
        });
    }

    return result.length > 0 ? result : null;
};

// ─── Component ─────────────

export default function PriceManager({ userRole, PricingConfigEditor }: PriceManagerProps) {
    const FETCH_PAGE_LIMIT = 200;
    const canManage = userRole == null || userRole === 'admin' || userRole === 'superadmin';

    // Data
    const [loading, setLoading] = useState(true);
    const [entries, setEntries] = useState<PriceManagerEntry[]>([]);
    const [entriesTotal, setEntriesTotal] = useState(0);
    const [entriesPage, setEntriesPage] = useState(1);
    const [entriesLimit, setEntriesLimit] = useState(50);
    const [entriesTotalPages, setEntriesTotalPages] = useState(1);
    const [categories, setCategories] = useState<PriceCategoryInfo[]>([]);
    const [dropdownCategories, setDropdownCategories] = useState<string[]>([]);
    const [procedureNameOptions, setProcedureNameOptions] = useState<string[]>([]);
    const [procedureOptions, setProcedureOptions] = useState<PriceDropdownProcedureOption[]>([]);
    const [additionalCostLabels, setAdditionalCostLabels] = useState<string[]>([]);
    const [pricingDoctors, setPricingDoctors] = useState<Staff[]>([]);
    const [managedCategories, setManagedCategories] = useState<ManagedCategoryOption[]>([]);
    const [managedProcNames, setManagedProcNames] = useState<ManagedProcedureNameOption[]>([]);
    const [managedAdditionalCostLabels, setManagedAdditionalCostLabels] = useState<
        ManagedAdditionalCostLabelOption[]
    >([]);
    const [exchangeRates, setExchangeRates] = useState<ExchangeRatesSnapshot | null>(null);

    // Filters
    const [searchQuery, setSearchQuery] = useState('');
    const deferredSearch = useDeferredValue(searchQuery);
    const [categoryFilter, setCategoryFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState<'active' | 'inactive' | ''>('');
    const [sortBy, setSortBy] = useState<
        'display_order' | 'name' | 'price' | 'category' | 'updated_at'
    >('display_order');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

    // Editor
    const [editor, setEditor] = useState<EditorState>({ mode: 'closed' });
    const [form, setForm] = useState<PriceFormData>(() => createEmptyForm(null));
    const [saving, setSaving] = useState(false);
    const editorPanelRef = useRef<HTMLDivElement>(null);

    // Row actions
    const [pendingRowId, setPendingRowId] = useState<number | null>(null);

    // Batch selection
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [batchDeleting, setBatchDeleting] = useState(false);

    const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set());
    const [categoryOrder, setCategoryOrder] = useState<string[]>([]);
    const [showSubcategoryPanel, setShowSubcategoryPanel] = useState(false);

    const canReorderEntries =
        canManage &&
        sortBy === 'display_order' &&
        sortOrder === 'asc' &&
        deferredSearch.trim().length === 0 &&
        statusFilter === '';

    // ─── Derived ─────────────

    const allCategories = useMemo(() => {
        const managedOrdered = [...managedCategories]
            .filter((category) => category.name?.trim())
            .sort(
                (left, right) =>
                    left.order_index - right.order_index ||
                    left.name.localeCompare(right.name, 'pl', { sensitivity: 'base' })
            )
            .map((category) => category.name.trim());

        const managedKeys = new Set(managedOrdered.map((name) => name.toLocaleLowerCase('pl-PL')));

        const fallback = new Set<string>();
        for (const c of categories) {
            const normalized = c.category?.trim();
            if (!normalized) continue;
            if (!managedKeys.has(normalized.toLocaleLowerCase('pl-PL'))) {
                fallback.add(normalized);
            }
        }
        for (const c of dropdownCategories) {
            const normalized = c?.trim();
            if (!normalized) continue;
            if (!managedKeys.has(normalized.toLocaleLowerCase('pl-PL'))) {
                fallback.add(normalized);
            }
        }

        const fallbackSorted = [...fallback].sort((a, b) => a.localeCompare(b, 'pl'));
        return [...managedOrdered, ...fallbackSorted];
    }, [categories, dropdownCategories, managedCategories]);

    const allProcedureNames = useMemo(() => {
        const s = new Set<string>();
        for (const n of procedureNameOptions) if (n?.trim()) s.add(n.trim());
        for (const n of managedProcNames) if (n.name?.trim()) s.add(n.name.trim());
        return [...s].sort((a, b) => a.localeCompare(b, 'pl'));
    }, [procedureNameOptions, managedProcNames]);

    const allAdditionalCostLabels = useMemo(() => {
        const uniqueByLower = new Map<string, string>();

        for (const label of additionalCostLabels) {
            const normalized = label?.trim();
            if (!normalized) continue;
            const key = normalized.toLocaleLowerCase('pl-PL');
            if (!uniqueByLower.has(key)) {
                uniqueByLower.set(key, normalized);
            }
        }

        for (const entry of entries) {
            if (!entry.additional_costs) continue;
            for (const cost of entry.additional_costs) {
                const normalized = cost.label?.trim();
                if (!normalized) continue;
                const key = normalized.toLocaleLowerCase('pl-PL');
                if (!uniqueByLower.has(key)) {
                    uniqueByLower.set(key, normalized);
                }
            }
        }

        return [...uniqueByLower.values()].sort((a, b) => a.localeCompare(b, 'pl'));
    }, [additionalCostLabels, entries]);

    const groupedEntries = useMemo(() => {
        const grouped: Record<string, PriceManagerEntry[]> = {};

        for (const categoryName of allCategories) {
            grouped[categoryName] = [];
        }

        for (const entry of entries) {
            const categoryName = entry.category?.trim() || 'Inne';
            if (!grouped[categoryName]) {
                grouped[categoryName] = [];
            }
            grouped[categoryName].push(entry);
        }

        return Object.fromEntries(
            Object.entries(grouped).filter(([, categoryEntries]) => categoryEntries.length > 0)
        );
    }, [allCategories, entries]);

    const selectedManagedCategoryIndex = useMemo(() => {
        const selectedCategory = form.category.trim();
        if (!selectedCategory) return -1;

        const normalized = selectedCategory.toLocaleLowerCase('pl-PL');
        return [...managedCategories]
            .sort(
                (left, right) =>
                    left.order_index - right.order_index ||
                    left.name.localeCompare(right.name, 'pl', { sensitivity: 'base' })
            )
            .findIndex((category) => category.name.toLocaleLowerCase('pl-PL') === normalized);
    }, [form.category, managedCategories]);

    // ─── Data Loading ─────────────

    const loadData = useCallback(async () => {
        if (!canManage) {
            setLoading(false);
            return;
        }

        setLoading(true);
        try {
            const baseFilters = {
                search: deferredSearch || undefined,
                category: categoryFilter || undefined,
                status: statusFilter || undefined,
                sortBy,
                sortOrder,
            } as const;

            const results = await Promise.allSettled([
                adminApi.getPriceEntries({ ...baseFilters, page: 1, limit: FETCH_PAGE_LIMIT }),
                adminApi.getPriceCategories(),
                adminApi.getPriceDropdownOptions(),
                adminApi.getExchangeRates(),
                adminApi.getPricingDoctors(),
            ]);

            const [entriesRes, categoriesRes, dropdownRes, ratesRes, doctorsRes] = results;

            if (entriesRes.status === 'fulfilled') {
                const firstPageEntries = entriesRes.value.data || [];
                const totalPages = Math.max(entriesRes.value.pagination?.totalPages ?? 1, 1);
                const totalFromApi =
                    entriesRes.value.pagination?.total ?? firstPageEntries.length ?? 0;

                if (totalPages > 1) {
                    const additionalRequests: Promise<{
                        data?: PriceManagerEntry[];
                        pagination?: {
                            page: number;
                            limit: number;
                            total: number;
                            totalPages: number;
                        };
                    }>[] = [];

                    for (let page = 2; page <= totalPages; page += 1) {
                        additionalRequests.push(
                            adminApi.getPriceEntries({
                                ...baseFilters,
                                page,
                                limit: FETCH_PAGE_LIMIT,
                            }) as Promise<{
                                data?: PriceManagerEntry[];
                                pagination?: {
                                    page: number;
                                    limit: number;
                                    total: number;
                                    totalPages: number;
                                };
                            }>
                        );
                    }

                    const additionalSettled = await Promise.allSettled(additionalRequests);
                    const mergedEntries = [...firstPageEntries];
                    for (const additionalResult of additionalSettled) {
                        if (additionalResult.status !== 'fulfilled') continue;
                        mergedEntries.push(...(additionalResult.value.data || []));
                    }

                    setEntries(mergedEntries);
                    setEntriesTotal(totalFromApi || mergedEntries.length);
                    setEntriesPage(1);
                    setEntriesTotalPages(1);
                } else {
                    setEntries(firstPageEntries);
                    setEntriesTotal(totalFromApi);
                    setEntriesPage(1);
                    setEntriesTotalPages(1);
                }
            } else {
                logger.error('Failed to load entries:', { error: entriesRes.reason });
                setEntries([]);
            }

            if (categoriesRes.status === 'fulfilled') setCategories(categoriesRes.value.data || []);
            else logger.error('Failed to load categories:', { error: categoriesRes.reason });

            if (dropdownRes.status === 'fulfilled') {
                setDropdownCategories(dropdownRes.value.data?.categories || []);
                setProcedureNameOptions(dropdownRes.value.data?.procedureNames || []);
                setProcedureOptions(dropdownRes.value.data?.procedureOptions || []);
                setAdditionalCostLabels(dropdownRes.value.data?.additionalCostLabels || []);
            } else logger.error('Failed to load dropdowns:', { error: dropdownRes.reason });

            if (ratesRes.status === 'fulfilled' && ratesRes.value.data) {
                setExchangeRates(ratesRes.value.data);
            }

            if (doctorsRes.status === 'fulfilled') setPricingDoctors(doctorsRes.value.data || []);
            else logger.error('Failed to load doctors:', { error: doctorsRes.reason });
        } catch (error) {
            logger.error('Failed to load price data:', { error });
        } finally {
            setLoading(false);
        }
    }, [canManage, deferredSearch, categoryFilter, statusFilter, sortBy, sortOrder]);

    useEffect(() => {
        void loadData();
    }, [loadData]);

    const {
        subcategories: managedSubcategories,
        createSubcategory,
        updateSubcategory,
        deleteSubcategory,
        reorderSubcategories,
    } = useManagedSubcategories({
        enabled: canManage,
        onChanged: loadData,
    });

    const selectedManagedSubcategoryIndex = useMemo(() => {
        const orderedSubcategories = [...managedSubcategories]
            .filter((subcategory) => subcategory.name?.trim() && !subcategory.is_deleted)
            .sort(
                (left, right) =>
                    left.order_index - right.order_index ||
                    left.name.localeCompare(right.name, 'pl', { sensitivity: 'base' })
            );

        if (form.subcategoryId != null) {
            return orderedSubcategories.findIndex(
                (subcategory) => subcategory.id === form.subcategoryId
            );
        }

        const selectedSubcategory = form.subcategory.trim();
        if (!selectedSubcategory) return -1;

        const normalized = selectedSubcategory.toLocaleLowerCase('pl-PL');
        return orderedSubcategories.findIndex(
            (subcategory) => subcategory.name.toLocaleLowerCase('pl-PL') === normalized
        );
    }, [form.subcategory, form.subcategoryId, managedSubcategories]);

    const visibleManagedSubcategoriesCount = useMemo(
        () =>
            managedSubcategories.filter(
                (subcategory) => subcategory.name?.trim() && !subcategory.is_deleted
            ).length,
        [managedSubcategories]
    );

    const loadManagedData = useCallback(async () => {
        if (!canManage) return;
        try {
            const [catRes, procRes, costRes] = await Promise.allSettled([
                adminApi.getManagedCategories(),
                adminApi.getManagedProcedureNames(),
                adminApi.getManagedAdditionalCostLabels(),
            ]);
            if (catRes.status === 'fulfilled') setManagedCategories(catRes.value.data || []);
            if (procRes.status === 'fulfilled') setManagedProcNames(procRes.value.data || []);
            if (costRes.status === 'fulfilled') {
                setManagedAdditionalCostLabels(costRes.value.data || []);
            }
        } catch (error) {
            logger.error('Failed to load managed data:', { error });
        }
    }, [canManage]);

    useEffect(() => {
        void loadManagedData();
    }, [loadManagedData]);

    // Sync category order with allCategories
    useEffect(() => {
        setCategoryOrder(allCategories);
    }, [allCategories]);

    useEffect(() => {
        setEntriesPage(1);
    }, [deferredSearch, categoryFilter, statusFilter, sortBy, sortOrder, entriesLimit]);

    useEffect(() => {
        if (editor.mode === 'closed' || !editorPanelRef.current) {
            return;
        }

        editorPanelRef.current.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
        });
    }, [editor.mode]);

    // ─── Editor Actions ─────────────

    const handleOpenCreate = useCallback(() => {
        setForm(createEmptyForm(exchangeRates, categoryFilter));
        setEditor({ mode: 'create' });
    }, [exchangeRates, categoryFilter]);

    const handleEditEntry = useCallback(
        (entry: PriceManagerEntry) => {
            setForm(createFormFromEntry(entry, exchangeRates));
            setEditor({ mode: 'edit', entry });
        },
        [exchangeRates]
    );

    const handleCloseEditor = useCallback(() => {
        setEditor({ mode: 'closed' });
    }, []);

    const handleCreateCategory = useCallback(
        async (name: string) => {
            await adminApi.createManagedCategory(name);
            await loadManagedData();
            await loadData();
        },
        [loadData, loadManagedData]
    );

    const handleMoveSelectedCategory = useCallback(
        async (direction: 'up' | 'down') => {
            const selectedCategory = form.category.trim();
            if (!selectedCategory) return;

            const normalized = selectedCategory.toLocaleLowerCase('pl-PL');
            const orderedManaged = [...managedCategories]
                .filter((category) => category.name?.trim())
                .sort(
                    (left, right) =>
                        left.order_index - right.order_index ||
                        left.name.localeCompare(right.name, 'pl', { sensitivity: 'base' })
                );

            const index = orderedManaged.findIndex(
                (category) => category.name.toLocaleLowerCase('pl-PL') === normalized
            );
            if (index === -1) return;

            const targetIndex = direction === 'up' ? index - 1 : index + 1;
            if (targetIndex < 0 || targetIndex >= orderedManaged.length) return;

            const [moved] = orderedManaged.splice(index, 1);
            orderedManaged.splice(targetIndex, 0, moved);

            await adminApi.reorderManagedCategories(orderedManaged.map((category) => category.id));
            await loadManagedData();
            await loadData();
        },
        [form.category, loadData, loadManagedData, managedCategories]
    );

    const handleCategoryDragEnd = useCallback(
        async (activeId: string, overId: string) => {
            const oldIndex = categoryOrder.indexOf(activeId);
            const newIndex = categoryOrder.indexOf(overId);
            if (oldIndex === -1 || newIndex === -1) return;

            const newOrder = [...categoryOrder];
            const [removed] = newOrder.splice(oldIndex, 1);
            newOrder.splice(newIndex, 0, removed);

            setCategoryOrder(newOrder);

            // Find managed categories and their IDs for the new order
            const orderedManaged = [...managedCategories]
                .filter((category) => category.name?.trim())
                .sort(
                    (left, right) =>
                        left.order_index - right.order_index ||
                        left.name.localeCompare(right.name, 'pl', { sensitivity: 'base' })
                );

            // Create a map of category name -> id
            const categoryIdMap = new Map<string, number>();
            for (const cat of orderedManaged) {
                const normalizedName = cat.name.trim();
                categoryIdMap.set(normalizedName.toLocaleLowerCase('pl-PL'), cat.id);
            }

            // Build new order based on the new category order
            const newCategoryIds: number[] = [];
            for (const catName of newOrder) {
                const id = categoryIdMap.get(catName.toLocaleLowerCase('pl-PL'));
                if (id != null) {
                    newCategoryIds.push(id);
                }
            }

            if (newCategoryIds.length > 0) {
                await adminApi.reorderManagedCategories(newCategoryIds);
                await loadManagedData();
            }
        },
        [categoryOrder, managedCategories, loadManagedData]
    );

    const handleMoveEntry = useCallback(
        async (entryId: number, direction: 'up' | 'down') => {
            if (!canReorderEntries) {
                return;
            }

            const entry = entries.find((item) => item.id === entryId);
            if (!entry) return;

            const categoryName = entry.category?.trim() || 'Inne';
            const normalizedSubcategory = entry.subcategory?.trim() ?? '';
            const scopedEntries = (groupedEntries[categoryName] ?? []).filter(
                (item) => (item.subcategory?.trim() ?? '') === normalizedSubcategory
            );
            if (scopedEntries.length <= 1) return;

            const currentIndex = scopedEntries.findIndex((item) => item.id === entryId);
            if (currentIndex === -1) return;

            const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
            if (targetIndex < 0 || targetIndex >= scopedEntries.length) return;

            const reordered = [...scopedEntries];
            const [moved] = reordered.splice(currentIndex, 1);
            reordered.splice(targetIndex, 0, moved);

            setPendingRowId(entryId);
            try {
                await adminApi.reorderCategoryEntries(
                    categoryName,
                    reordered.map((item) => item.id),
                    normalizedSubcategory.length > 0 ? normalizedSubcategory : null
                );
                await loadData();
            } finally {
                setPendingRowId(null);
            }
        },
        [canReorderEntries, entries, groupedEntries, loadData]
    );

    const handleEntryDragEnd = useCallback(
        async (category: string, activeId: number, overId: number) => {
            if (!canReorderEntries) {
                return;
            }

            const normalizedCategory = category.trim() || 'Inne';
            const categoryEntries = groupedEntries[normalizedCategory] ?? [];
            if (categoryEntries.length <= 1) return;

            const activeEntry = categoryEntries.find((item) => item.id === activeId);
            const overEntry = categoryEntries.find((item) => item.id === overId);
            if (!activeEntry || !overEntry) return;

            const normalizedSubcategory = activeEntry.subcategory?.trim() ?? '';
            if ((overEntry.subcategory?.trim() ?? '') !== normalizedSubcategory) {
                return;
            }

            const scopedEntries = categoryEntries.filter(
                (item) => (item.subcategory?.trim() ?? '') === normalizedSubcategory
            );
            if (scopedEntries.length <= 1) return;

            const oldIndex = scopedEntries.findIndex((e) => e.id === activeId);
            const newIndex = scopedEntries.findIndex((e) => e.id === overId);
            if (oldIndex === -1 || newIndex === -1) return;

            const reordered = [...scopedEntries];
            const [moved] = reordered.splice(oldIndex, 1);
            reordered.splice(newIndex, 0, moved);

            const reorderedIds = reordered.map((item) => item.id);

            // Optimistic reorder in UI so dropped row does not snap back while saving.
            setEntries((prev) => {
                const byId = new Map(prev.map((item) => [item.id, item]));
                const categoryIdSet = new Set(reorderedIds);
                const reorderedItems = reorderedIds
                    .map((id) => byId.get(id))
                    .filter((item): item is PriceManagerEntry => Boolean(item));

                let cursor = 0;
                return prev.map((item) => {
                    const itemCategory = item.category?.trim() || 'Inne';
                    if (itemCategory !== normalizedCategory || !categoryIdSet.has(item.id)) {
                        return item;
                    }

                    const nextItem = reorderedItems[cursor];
                    cursor += 1;
                    return nextItem ?? item;
                });
            });

            setPendingRowId(activeId);
            try {
                await adminApi.reorderCategoryEntries(
                    normalizedCategory,
                    reorderedIds,
                    normalizedSubcategory.length > 0 ? normalizedSubcategory : null
                );
                await loadData();
            } catch (error) {
                logger.error('Failed to reorder category entries via drag and drop', {
                    error,
                    category: normalizedCategory,
                    activeId,
                    overId,
                });
                await loadData();
            } finally {
                setPendingRowId(null);
            }
        },
        [canReorderEntries, groupedEntries, loadData]
    );

    const handleMoveSelectedSubcategory = useCallback(
        async (direction: 'up' | 'down') => {
            const orderedManaged = [...managedSubcategories]
                .filter((subcategory) => subcategory.name?.trim() && !subcategory.is_deleted)
                .sort(
                    (left, right) =>
                        left.order_index - right.order_index ||
                        left.name.localeCompare(right.name, 'pl', { sensitivity: 'base' })
                );

            let index = -1;
            if (form.subcategoryId != null) {
                index = orderedManaged.findIndex(
                    (subcategory) => subcategory.id === form.subcategoryId
                );
            }

            if (index === -1) {
                const selectedSubcategory = form.subcategory.trim().toLocaleLowerCase('pl-PL');
                if (!selectedSubcategory) return;
                index = orderedManaged.findIndex(
                    (subcategory) =>
                        subcategory.name.toLocaleLowerCase('pl-PL') === selectedSubcategory
                );
            }

            if (index === -1) return;

            const targetIndex = direction === 'up' ? index - 1 : index + 1;
            if (targetIndex < 0 || targetIndex >= orderedManaged.length) return;

            const reordered = [...orderedManaged];
            const [moved] = reordered.splice(index, 1);
            reordered.splice(targetIndex, 0, moved);

            await reorderSubcategories(reordered.map((subcategory) => subcategory.id));
        },
        [form.subcategory, form.subcategoryId, managedSubcategories, reorderSubcategories]
    );

    const handleCreateProcedureName = useCallback(
        async (name: string) => {
            await adminApi.createManagedProcedureName(name);
            await loadManagedData();
        },
        [loadManagedData]
    );

    const handleCreateSubcategory = useCallback(
        async (input: {
            name: string;
            description?: string | null;
            is_visible?: boolean;
            localized_labels?:
                | import('@/lib/pricing/taxonomyTranslation').ManagedTaxonomyLocaleLabels
                | null;
        }) => {
            await createSubcategory(input);
        },
        [createSubcategory]
    );

    const handleCreateAdditionalCostLabel = useCallback(
        async (name: string) => {
            await adminApi.createManagedAdditionalCostLabel(name);
            await loadManagedData();
            await loadData();
        },
        [loadData, loadManagedData]
    );

    const handleUpdateCategory = useCallback(
        async (id: number, name: string) => {
            const result = await adminApi.updateManagedCategory(id, name);
            await loadManagedData();
            await loadData();
            return result.data;
        },
        [loadData, loadManagedData]
    );

    const handleDeleteCategory = useCallback(
        async (id: number, name: string) => {
            if (!confirm(`Czy na pewno chcesz usunąć kategorię „${name}” z zapisanych opcji?`)) {
                return;
            }

            await adminApi.deleteManagedCategory(id);
            setForm((prev) =>
                prev.category.trim().toLocaleLowerCase('pl-PL') ===
                name.trim().toLocaleLowerCase('pl-PL')
                    ? { ...prev, category: '' }
                    : prev
            );
            await loadManagedData();
            await loadData();
        },
        [loadData, loadManagedData]
    );

    const handleUpdateProcedureName = useCallback(
        async (id: number, name: string) => {
            const result = await adminApi.updateManagedProcedureName(id, name);
            await loadManagedData();
            await loadData();
            return result.data;
        },
        [loadData, loadManagedData]
    );

    const handleDeleteProcedureName = useCallback(
        async (id: number, name: string) => {
            if (
                !confirm(
                    `Czy na pewno chcesz usunąć nazwę zabiegu „${name}”? Powiązane pozycje cennika zostaną usunięte z bazy.`
                )
            ) {
                return;
            }

            await adminApi.deleteManagedProcedureName(id);
            setForm((prev) =>
                prev.name.trim().toLocaleLowerCase('pl-PL') ===
                name.trim().toLocaleLowerCase('pl-PL')
                    ? { ...prev, name: '' }
                    : prev
            );
            await loadManagedData();
            await loadData();
        },
        [loadData, loadManagedData]
    );

    const handleUpdateSubcategory = useCallback(
        async (
            id: number,
            input: {
                name: string;
                description?: string | null;
                is_visible?: boolean;
                localized_labels?:
                    | import('@/lib/pricing/taxonomyTranslation').ManagedTaxonomyLocaleLabels
                    | null;
            }
        ) => {
            const updated = await updateSubcategory(id, input);
            return updated ?? undefined;
        },
        [updateSubcategory]
    );

    const handleDeleteSubcategory = useCallback(
        async (id: number) => {
            await deleteSubcategory(id);
            setForm((prev) =>
                prev.subcategoryId === id ? { ...prev, subcategory: '', subcategoryId: null } : prev
            );
        },
        [deleteSubcategory]
    );

    const handleUpdateAdditionalCostLabel = useCallback(
        async (id: number, name: string) => {
            const result = await adminApi.updateManagedAdditionalCostLabel(id, name);
            await loadManagedData();
            await loadData();
            return result.data;
        },
        [loadData, loadManagedData]
    );

    // ─── Save Logic ─────────────

    const saveDoctorAssignments = async (
        entryId: number,
        procedureId: number | null,
        assignments: DoctorPriceAssignment[]
    ) => {
        const effectiveProcedureId = procedureId ?? entryId;
        const desiredDoctorIds = new Set(assignments.map((assignment) => assignment.doctorId));
        const retainedOverrideIds = new Set(
            assignments
                .map((assignment) => assignment.overrideId)
                .filter((overrideId): overrideId is number => overrideId != null)
        );

        let existingOverrides: ProcedureDoctorPriceOverride[] = [];
        try {
            const existing = await adminApi.getProcedureDoctorPrices({
                procedureId: effectiveProcedureId,
            });
            existingOverrides = existing.data ?? [];
        } catch {
            existingOverrides = [];
        }

        for (const existingOverride of existingOverrides) {
            const shouldDelete =
                !retainedOverrideIds.has(existingOverride.id) &&
                !desiredDoctorIds.has(existingOverride.staff_id);
            if (!shouldDelete) {
                continue;
            }

            await adminApi.deleteProcedureDoctorPrice(existingOverride.id);
        }

        for (const da of assignments) {
            const effectiveText = da.priceText.trim() || null;
            const doctorPricingConfig = {
                ...syncBasePricingConfig(
                    createDefaultPricingConfig(da.price, effectiveText ?? ''),
                    da.price,
                    effectiveText ?? ''
                ),
                displayMode: da.showFromLabelDoctor ? ('from' as const) : ('exact' as const),
            };
            const payload = {
                procedure_id: effectiveProcedureId,
                staff_id: da.doctorId,
                price: da.price,
                price_text: effectiveText,
                price_mode: da.priceMode,
                pricing_config: doctorPricingConfig,
            };

            if (da.overrideId != null) {
                await adminApi.updateProcedureDoctorPrice(da.overrideId, payload);
                continue;
            }

            // Try to look up existing override; if GET fails, skip to create
            let existingRecord: ProcedureDoctorPriceOverride | null = null;
            try {
                const existing = await adminApi.getProcedureDoctorPrices({
                    staffId: da.doctorId,
                    procedureId: effectiveProcedureId,
                });
                existingRecord = existing.data?.[0] ?? null;
            } catch {
                // GET failed — fall through to create directly
            }

            if (existingRecord) {
                await adminApi.updateProcedureDoctorPrice(existingRecord.id, payload);
            } else {
                try {
                    await adminApi.createProcedureDoctorPrice(payload);
                } catch (error) {
                    if (
                        error instanceof AdminApiError &&
                        error.status === 409 &&
                        error.message.includes('already has a custom price')
                    ) {
                        let conflictRecord: ProcedureDoctorPriceOverride | null = null;
                        try {
                            const conflict = await adminApi.getProcedureDoctorPrices({
                                staffId: da.doctorId,
                                procedureId: effectiveProcedureId,
                            });
                            conflictRecord = conflict.data?.[0] ?? null;
                        } catch {
                            // Conflict resolution GET also failed — skip
                        }
                        if (conflictRecord) {
                            await adminApi.updateProcedureDoctorPrice(conflictRecord.id, payload);
                            continue;
                        }
                    }
                    throw error;
                }
            }
        }
    };

    const handleSave = useCallback(async () => {
        if (!form.name.trim() || !form.category.trim()) {
            alert('Nazwa i kategoria są wymagane.');
            return;
        }

        if (
            form.priceRangeMin != null &&
            form.priceRangeMax != null &&
            form.priceRangeMin > form.priceRangeMax
        ) {
            alert('Zakres cenowy jest nieprawidłowy: wartość „od” nie może być większa niż „do”.');
            return;
        }

        setSaving(true);
        try {
            const additionalFields = mapAdditionalFields(
                form.additionalFields,
                form.priceIncludes,
                form.additionalCostNote,
                form.showFromLabelGeneral
            );
            const additionalCosts = mapAdditionalCosts(form.additionalCosts);
            const baseConfig = syncBasePricingConfig(
                form.pricingConfig,
                form.price,
                form.priceText
            );
            const sanitizedConfig = sanitizePricingConfig(baseConfig);

            const derivedRangeText =
                form.priceMode === 'range' &&
                form.priceRangeMin != null &&
                form.priceRangeMax != null
                    ? `${form.priceRangeMin.toLocaleString('pl-PL')} – ${form.priceRangeMax.toLocaleString('pl-PL')} zł`
                    : null;

            const effectivePriceText = form.priceText.trim() || derivedRangeText || null;

            const effectiveExactPrice = form.priceMode === 'exact' ? form.exactPrice : null;
            const effectiveRangeMin = form.priceMode === 'range' ? form.priceRangeMin : null;
            const effectiveRangeMax = form.priceMode === 'range' ? form.priceRangeMax : null;

            if (editor.mode === 'create') {
                const res = await adminApi.createPriceEntry({
                    name: form.name.trim(),
                    procedure_id: form.selectedProcedureId,
                    procedure_name: form.name.trim(),
                    category: form.category.trim() || null,
                    subcategory: form.subcategory.trim() || null,
                    subcategory_id: form.subcategoryId,
                    short_description: null,
                    description: null,
                    additional_fields: additionalFields,
                    additional_costs: additionalCosts,
                    exact_price: effectiveExactPrice,
                    price_range_min: effectiveRangeMin,
                    price_range_max: effectiveRangeMax,
                    duration_minutes: form.durationMinutes,
                    price: form.price,
                    price_text: effectivePriceText,
                    pricing_config: sanitizedConfig,
                    is_active: !form.isHidden,
                });

                const newId = res.data?.id;
                if (newId && form.doctorAssignments.length > 0) {
                    await saveDoctorAssignments(
                        newId,
                        form.selectedProcedureId ?? null,
                        form.doctorAssignments
                    );
                }
            } else if (editor.mode === 'edit') {
                const entry = editor.entry;
                await adminApi.updatePriceEntry(entry.id, {
                    procedure_id: form.selectedProcedureId,
                    procedure_name: form.name.trim(),
                    name: form.name.trim(),
                    price: form.price,
                    price_text: effectivePriceText,
                    pricing_config: sanitizedConfig,
                    is_active: !form.isHidden,
                    category: form.category.trim() || null,
                    subcategory: form.subcategory.trim() || null,
                    subcategory_id: form.subcategoryId,
                    short_description: entry.short_description,
                    description: entry.description,
                    additional_fields: additionalFields,
                    additional_costs: additionalCosts,
                    exact_price: effectiveExactPrice,
                    price_range_min: effectiveRangeMin,
                    price_range_max: effectiveRangeMax,
                });

                await saveDoctorAssignments(
                    entry.id,
                    form.selectedProcedureId ?? null,
                    form.doctorAssignments
                );
            }

            setEditor({ mode: 'closed' });
            await loadData();
        } catch (error) {
            const msg = error instanceof Error ? error.message : 'Nie udało się zapisać';
            alert(msg);
        } finally {
            setSaving(false);
        }
    }, [editor, form, loadData]);

    // ─── Row Actions ─────────────

    const handleToggleActive = useCallback(
        async (entry: PriceManagerEntry) => {
            const next = !entry.is_active;
            if (
                !confirm(
                    `Czy na pewno chcesz ${next ? 'aktywować' : 'dezaktywować'} „${entry.name}"?`
                )
            )
                return;
            setPendingRowId(entry.id);
            try {
                await adminApi.updatePriceEntry(entry.id, { is_active: next });
                await loadData();
            } catch (error) {
                alert(error instanceof Error ? error.message : 'Błąd');
            } finally {
                setPendingRowId(null);
            }
        },
        [loadData]
    );

    // ─── Selection Actions ─────────────

    const toggleCategory = useCallback((cat: string) => {
        setCollapsedCategories((prev) => {
            const next = new Set(prev);
            if (next.has(cat)) next.delete(cat);
            else next.add(cat);
            return next;
        });
    }, []);

    const handleToggleSelect = useCallback((id: number) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }, []);

    const handleSelectAll = useCallback((ids: number[], selected: boolean) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            for (const id of ids) {
                if (selected) next.add(id);
                else next.delete(id);
            }
            return next;
        });
    }, []);

    const handleBatchDelete = useCallback(async () => {
        if (selectedIds.size === 0) return;
        if (
            !confirm(
                `Czy na pewno chcesz trwale usunąć ${selectedIds.size} ${selectedIds.size === 1 ? 'pozycję' : 'pozycji'} cennika? Ta operacja jest nieodwracalna.`
            )
        )
            return;

        setBatchDeleting(true);
        try {
            const ids = [...selectedIds];
            await adminApi.batchDeletePriceEntries(ids);
            setSelectedIds(new Set());
            await loadData();
        } catch (error) {
            alert(error instanceof Error ? error.message : 'Nie udało się usunąć pozycji');
        } finally {
            setBatchDeleting(false);
        }
    }, [selectedIds, loadData]);

    // ─── Export ─────────────

    const handleExport = useCallback(async (format: 'csv' | 'json') => {
        try {
            const res = await adminApi.exportPriceData({ format: 'json' });
            const rows = (res.data || []) as unknown as Record<string, unknown>[];
            if (rows.length === 0) {
                alert('Brak danych');
                return;
            }

            if (format === 'csv') {
                const headers = Object.keys(rows[0]);
                const csv = [
                    headers.join(','),
                    ...rows.map((r) =>
                        headers
                            .map((h) => {
                                const s = r[h] == null ? '' : String(r[h]);
                                return s.includes(',') || s.includes('"')
                                    ? `"${s.replace(/"/g, '""')}"`
                                    : s;
                            })
                            .join(',')
                    ),
                ].join('\n');
                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = `price-export-${new Date().toISOString().split('T')[0]}.csv`;
                link.click();
            } else {
                const blob = new Blob([JSON.stringify(rows, null, 2)], {
                    type: 'application/json',
                });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = `price-export-${new Date().toISOString().split('T')[0]}.json`;
                link.click();
            }
        } catch {
            alert('Nie udało się wyeksportować');
        }
    }, []);

    // ─── Render ─────────────

    if (loading && entries.length === 0) {
        return (
            <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]" />
            </div>
        );
    }

    const DefaultPricingConfigEditor = ({
        value: _value,
        onChange: _onChange,
    }: {
        value: ProcedurePricingConfig;
        onChange: (v: ProcedurePricingConfig) => void;
    }) => (
        <div className="text-xs text-[#8FA0B4] italic p-2">
            Zaawansowany edytor konfiguracji cenowej (PricingConfigEditor nie przekazany)
        </div>
    );

    const ConfigEditor = PricingConfigEditor ?? DefaultPricingConfigEditor;
    const additionalCostLabelFields = form.additionalCosts
        .map((cost, index) => ({
            key: `additional_cost_label_${index + 1}`,
            label: `Koszt dodatkowy #${index + 1}`,
            sourceValue: cost.label.trim(),
        }))
        .filter((item) => item.sourceValue.length > 0);

    const translationFields = [
        { key: 'name', label: 'Nazwa', type: 'text' as const },
        { key: 'category', label: 'Kategoria', type: 'text' as const },
        { key: 'subcategory', label: 'Podkategoria', type: 'text' as const },
        {
            key: 'price_includes',
            label: 'Cena zawiera',
            type: 'textarea' as const,
        },
        {
            key: 'additional_cost_note',
            label: 'Notatka kosztów dodatkowych',
            type: 'textarea' as const,
        },
        ...additionalCostLabelFields.map((item) => ({
            key: item.key,
            label: item.label,
            type: 'text' as const,
        })),
    ];
    const translationSourceValues: Record<string, string> = {
        name: form.name,
        category: form.category,
        subcategory: form.subcategory,
        price_includes:
            form.priceIncludes ||
            (editor.mode === 'edit'
                ? editor.entry.additional_fields?.[PRICE_INCLUDES_FIELD_KEY]
                : '') ||
            '',
        additional_cost_note:
            form.additionalCostNote ||
            (editor.mode === 'edit'
                ? editor.entry.additional_fields?.[ADDITIONAL_COST_NOTE_FIELD_KEY]
                : '') ||
            '',
    };
    for (const item of additionalCostLabelFields) {
        translationSourceValues[item.key] = item.sourceValue;
    }

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-[#1A2332]">Zarządzanie cenami</h2>
                    <p className="text-sm text-[#5A6A7E] mt-1">
                        Twórz, edytuj i zarządzaj cenami zabiegów z cenami lekarzy i kosztami
                        dodatkowymi
                    </p>
                    <div className="mt-2 inline-flex items-center rounded-full bg-[#EAF6EF] px-2.5 py-1 text-xs font-medium text-[#0F7A52]">
                        Widok kategorii: scalony
                    </div>
                </div>
                <div className="flex gap-2 flex-wrap">
                    {canManage && (
                        <button
                            onClick={() => setShowSubcategoryPanel((prev) => !prev)}
                            className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors text-sm ${
                                showSubcategoryPanel
                                    ? 'bg-[#EAF1FB] border-[#1D5394] text-[#1D5394] font-medium'
                                    : 'bg-[#F0F4F8] border-[#E8ECF0] text-[#5A6A7E] hover:bg-[#E8ECF0]'
                            }`}
                            aria-pressed={showSubcategoryPanel}
                            aria-label="Zarządzaj podkategoriami"
                        >
                            <Layers size={16} />
                            Podkategorie
                        </button>
                    )}
                    {canManage && entries.length > 0 && (
                        <PriceBulkSelectionMenu
                            entries={entries}
                            selectedIds={selectedIds}
                            onToggleSelect={handleToggleSelect}
                            onSelectAll={handleSelectAll}
                        />
                    )}
                    {canManage && selectedIds.size > 0 && (
                        <button
                            onClick={() => void handleBatchDelete()}
                            disabled={batchDeleting}
                            className="flex items-center gap-2 px-3 py-2 bg-rose-600 text-white rounded-lg hover:bg-rose-700 disabled:opacity-50 transition-colors duration-200 ease-in-out text-sm"
                            aria-label={`Usuń trwale zaznaczone (${selectedIds.size})`}
                        >
                            <Trash2 size={16} />
                            {batchDeleting ? 'Usuwanie…' : `Usuń trwale (${selectedIds.size})`}
                        </button>
                    )}
                    <button
                        onClick={handleOpenCreate}
                        className="flex items-center gap-2 px-3 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors text-sm"
                    >
                        <Plus size={16} /> Dodaj pozycję
                    </button>
                    <button
                        onClick={() => void handleExport('csv')}
                        className="flex items-center gap-2 px-3 py-2 bg-[#F0F4F8] text-[#5A6A7E] rounded-lg hover:bg-[#E8ECF0] transition-colors text-sm"
                    >
                        <Download size={16} /> CSV
                    </button>
                    <button
                        onClick={() => void handleExport('json')}
                        className="flex items-center gap-2 px-3 py-2 bg-[#F0F4F8] text-[#5A6A7E] rounded-lg hover:bg-[#E8ECF0] transition-colors text-sm"
                    >
                        <FileText size={16} /> JSON
                    </button>
                </div>
            </div>

            {selectedIds.size > 0 && (
                <div className="rounded-xl border border-[#FDE2E2] bg-[#FFF6F6] px-4 py-3 text-sm text-[#8F2D2D]">
                    Zaznaczono: {selectedIds.size}
                </div>
            )}

            {/* Marketing price list page SEO configuration (JSON-LD + hreflang) */}
            <PriceListSeoConfig canManage={canManage} />

            {/* Editor (create or edit) */}
            {editor.mode !== 'closed' && (
                <div ref={editorPanelRef} className="space-y-3">
                    <PriceEntryForm
                        mode={editor.mode}
                        form={form}
                        setForm={setForm}
                        categories={allCategories}
                        procedureOptions={procedureOptions}
                        procedureNames={allProcedureNames}
                        additionalCostLabels={allAdditionalCostLabels}
                        managedCategories={managedCategories}
                        managedProcedureNames={managedProcNames}
                        managedSubcategories={managedSubcategories}
                        managedAdditionalCostLabels={managedAdditionalCostLabels}
                        availableDoctors={pricingDoctors}
                        exchangeRates={exchangeRates}
                        saving={saving}
                        editingEntry={editor.mode === 'edit' ? editor.entry : null}
                        onSave={() => void handleSave()}
                        onCancel={handleCloseEditor}
                        onCreateCategory={handleCreateCategory}
                        onCreateProcedureName={handleCreateProcedureName}
                        onCreateSubcategory={handleCreateSubcategory}
                        onCreateAdditionalCostLabel={handleCreateAdditionalCostLabel}
                        onUpdateCategory={handleUpdateCategory}
                        onDeleteCategory={handleDeleteCategory}
                        onUpdateProcedureName={handleUpdateProcedureName}
                        onDeleteProcedureName={handleDeleteProcedureName}
                        onUpdateSubcategory={handleUpdateSubcategory}
                        onDeleteSubcategory={handleDeleteSubcategory}
                        onUpdateAdditionalCostLabel={handleUpdateAdditionalCostLabel}
                        onMoveCategoryUp={() => void handleMoveSelectedCategory('up')}
                        onMoveCategoryDown={() => void handleMoveSelectedCategory('down')}
                        canMoveCategoryUp={selectedManagedCategoryIndex > 0}
                        canMoveCategoryDown={
                            selectedManagedCategoryIndex >= 0 &&
                            selectedManagedCategoryIndex < managedCategories.length - 1
                        }
                        onMoveSubcategoryUp={() => void handleMoveSelectedSubcategory('up')}
                        onMoveSubcategoryDown={() => void handleMoveSelectedSubcategory('down')}
                        canMoveSubcategoryUp={selectedManagedSubcategoryIndex > 0}
                        canMoveSubcategoryDown={
                            selectedManagedSubcategoryIndex >= 0 &&
                            selectedManagedSubcategoryIndex < visibleManagedSubcategoriesCount - 1
                        }
                        PricingConfigEditor={ConfigEditor}
                    />

                    {editor.mode === 'edit' && (
                        <TranslationTabs
                            entityType="price_catalog_entries"
                            entityId={editor.entry.id}
                            fields={translationFields}
                            sourceValues={translationSourceValues}
                        />
                    )}
                </div>
            )}

            {/* Subcategory management panel */}
            {showSubcategoryPanel && canManage && (
                <SubcategoryPanel
                    subcategories={managedSubcategories}
                    entries={entries}
                    onReorder={async (ids) => {
                        await reorderSubcategories(ids);
                    }}
                    onCreate={handleCreateSubcategory}
                    onUpdate={handleUpdateSubcategory}
                    onDelete={handleDeleteSubcategory}
                />
            )}

            {/* Filters */}
            <PriceFilters
                searchQuery={searchQuery}
                onSearchQueryChange={setSearchQuery}
                categoryFilter={categoryFilter}
                onCategoryFilterChange={setCategoryFilter}
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
                sortBy={sortBy}
                sortOrder={sortOrder}
                onSortChange={(sb, so) => {
                    setSortBy(sb);
                    setSortOrder(so);
                }}
                entriesLimit={entriesLimit}
                onEntriesLimitChange={(limit) => {
                    setEntriesLimit(limit);
                    setEntriesPage(1);
                }}
                categories={categories}
            />

            {/* Entry List */}
            <PriceEntryList
                groupedEntries={groupedEntries}
                collapsedCategories={collapsedCategories}
                pendingRowId={pendingRowId}
                exchangeRates={exchangeRates}
                selectedIds={selectedIds}
                onToggleCategory={toggleCategory}
                onEdit={handleEditEntry}
                onToggleActive={handleToggleActive}
                onToggleSelect={handleToggleSelect}
                onSelectAll={handleSelectAll}
                entries={entries}
                entriesTotal={entriesTotal}
                entriesPage={entriesPage}
                entriesLimit={entriesLimit}
                entriesTotalPages={entriesTotalPages}
                loading={loading}
                onEntriesPageChange={setEntriesPage}
                categoryIds={categoryOrder}
                onCategoryDragEnd={handleCategoryDragEnd}
                onMoveEntry={handleMoveEntry}
                onEntryDragEnd={handleEntryDragEnd}
                managedSubcategories={managedSubcategories}
                onSubcategoryReorder={reorderSubcategories}
                canManage={canManage}
                canReorderEntries={canReorderEntries}
            />
        </div>
    );
}
