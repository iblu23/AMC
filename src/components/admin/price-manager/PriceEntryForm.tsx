'use client';

import {
    useState,
    useCallback,
    useMemo,
    useEffect,
    useRef,
    type Dispatch,
    type SetStateAction,
    type ComponentType,
} from 'react';
import {
    Plus,
    Save,
    X,
    Trash2,
    Check,
    UserPlus,
    ChevronUp,
    ChevronDown,
    Edit2,
    Settings2,
    AlertTriangle,
} from 'lucide-react';
import { buildDisplayPriceText } from '@/components/admin/pricingDisplay';
import {
    createDefaultPricingConfig,
    syncBasePricingConfig,
} from '@/components/admin/ProcedurePricingConfigEditor';
import {
    adminApi,
    type ExchangeRatesSnapshot,
    type ManagedAdditionalCostLabelOption,
    type ManagedCategoryOption,
    type ManagedProcedureNameOption,
    type ManagedSubcategoryOption,
    type PriceDropdownProcedureOption,
    type PriceManagerEntry,
    type ProcedurePricingConfig,
    type Staff,
} from '@/services/adminApi';

// ─── Types ─────────────

export type DoctorPriceAssignment = {
    overrideId?: number;
    doctorId: number;
    doctorName: string;
    price: number;
    priceText: string;
    priceMode: 'exact' | 'range';
};

export type AdditionalFieldInput = {
    key: string;
    value: string;
};

export type AdditionalCostInput = {
    label: string;
    amountMode: 'exact' | 'range';
    amount: string;
    amountMin: string;
    amountMax: string;
    /** Included in minimum total sum; always selected when computing min */
    required?: boolean;
    /** Counts toward maximum allowed amount (e.g. optional anesthesia) */
    countsTowardMax?: boolean;
};

export type PriceFormData = {
    selectedProcedureId: number | null;
    name: string;
    category: string;
    subcategory: string;
    subcategoryId: number | null;
    shortDescription: string;
    description: string;
    additionalFields: AdditionalFieldInput[];
    additionalCosts: AdditionalCostInput[];
    durationMinutes: number;
    price: number;
    exactPrice: number | null;
    priceRangeMin: number | null;
    priceRangeMax: number | null;
    priceText: string;
    pricingConfig: ProcedurePricingConfig;
    isHidden: boolean;
    priceMode: 'exact' | 'range';
    doctorAssignments: DoctorPriceAssignment[];
};

type PricingConfigEditorProps = {
    value: ProcedurePricingConfig;
    onChange: (config: ProcedurePricingConfig) => void;
};

export type PriceEntryFormProps = {
    mode: 'create' | 'edit';
    form: PriceFormData;
    setForm: Dispatch<SetStateAction<PriceFormData>>;
    categories: string[];
    procedureOptions: PriceDropdownProcedureOption[];
    procedureNames: string[];
    additionalCostLabels: string[];
    managedCategories: ManagedCategoryOption[];
    managedProcedureNames: ManagedProcedureNameOption[];
    managedSubcategories: ManagedSubcategoryOption[];
    managedAdditionalCostLabels: ManagedAdditionalCostLabelOption[];
    availableDoctors: Staff[];
    exchangeRates: ExchangeRatesSnapshot | null;
    saving: boolean;
    editingEntry?: PriceManagerEntry | null;
    onSave: () => void;
    onCancel: () => void;
    onCreateCategory: (name: string) => Promise<void>;
    onCreateProcedureName: (name: string) => Promise<void>;
    onCreateSubcategory: (input: {
        name: string;
        description?: string | null;
        is_visible?: boolean;
    }) => Promise<void>;
    onCreateAdditionalCostLabel: (name: string) => Promise<void>;
    onUpdateCategory: (id: number, name: string) => Promise<ManagedCategoryOption | undefined>;
    onDeleteCategory: (id: number) => Promise<void>;
    onUpdateProcedureName: (
        id: number,
        name: string
    ) => Promise<ManagedProcedureNameOption | undefined>;
    onDeleteProcedureName: (id: number) => Promise<void>;
    onUpdateSubcategory: (
        id: number,
        input: { name: string; description?: string | null; is_visible?: boolean }
    ) => Promise<ManagedSubcategoryOption | undefined>;
    onDeleteSubcategory: (id: number, replacementSubcategoryId?: number | null) => Promise<void>;
    onUpdateAdditionalCostLabel: (
        id: number,
        name: string
    ) => Promise<ManagedAdditionalCostLabelOption | undefined>;
    onDeleteAdditionalCostLabel: (id: number) => Promise<void>;
    onMoveCategoryUp: () => void;
    onMoveCategoryDown: () => void;
    canMoveCategoryUp: boolean;
    canMoveCategoryDown: boolean;
    PricingConfigEditor: ComponentType<PricingConfigEditorProps>;
};

type ManagedOptionKind = 'category' | 'procedure-name' | 'additional-cost-label' | 'subcategory';

type ManagedOptionEditorState = {
    kind: ManagedOptionKind;
    id: number;
    currentName: string;
};

type ManagedOptionDeleteState = {
    kind: ManagedOptionKind;
    id: number;
    name: string;
};

type ManagedOptionMenuItem = {
    id: number;
    name: string;
};

type ManagedOptionMenuProps = {
    label: string;
    items: ManagedOptionMenuItem[];
    selectedValue: string;
    emptyMessage: string;
    onSelect: (value: string) => void;
    onEdit: (item: ManagedOptionMenuItem) => void;
    onDelete: (item: ManagedOptionMenuItem) => void;
};

function ManagedOptionMenu({
    label,
    items,
    selectedValue,
    emptyMessage,
    onSelect,
    onEdit,
    onDelete,
}: ManagedOptionMenuProps) {
    const [open, setOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!open) return;

        const handlePointerDown = (event: MouseEvent) => {
            if (!menuRef.current?.contains(event.target as Node)) {
                setOpen(false);
            }
        };

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
            }
        };

        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('keydown', handleEscape);

        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [open]);

    return (
        <div ref={menuRef} className="relative flex-shrink-0">
            <button
                type="button"
                aria-label={`Zarządzaj pozycjami: ${label}`}
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={() => setOpen((value) => !value)}
                className="p-2 text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg flex-shrink-0"
                title={`Zarządzaj zapisanymi pozycjami: ${label}`}
            >
                <Settings2 size={16} />
            </button>

            {open && (
                <div className="absolute right-0 top-full z-30 mt-2 w-[320px] overflow-hidden rounded-xl border border-[#DDE2E8] bg-white shadow-[0_12px_32px_rgba(45,65,90,0.16)]">
                    <div className="border-b border-[#E8ECF0] px-3 py-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#5A6A7E]">
                        {label}
                    </div>
                    <div className="max-h-72 overflow-y-auto py-1.5">
                        {items.length === 0 ? (
                            <div className="px-3 py-4 text-sm text-[#8FA0B4]">{emptyMessage}</div>
                        ) : (
                            items.map((item) => {
                                const isSelected =
                                    selectedValue.trim().toLocaleLowerCase('pl-PL') ===
                                    item.name.trim().toLocaleLowerCase('pl-PL');

                                return (
                                    <div
                                        key={item.id}
                                        className="flex items-center gap-2 px-2 py-1.5"
                                    >
                                        <button
                                            type="button"
                                            role="menuitem"
                                            onClick={() => {
                                                onSelect(item.name);
                                                setOpen(false);
                                            }}
                                            className={`flex-1 rounded-lg px-2 py-2 text-left text-sm transition-colors ${
                                                isSelected
                                                    ? 'bg-[#EAF1FB] text-[#1D5394]'
                                                    : 'text-[#1A2332] hover:bg-[#F7F9FB]'
                                            }`}
                                        >
                                            {item.name}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                onEdit(item);
                                                setOpen(false);
                                            }}
                                            className="rounded-lg p-2 text-[#8FA0B4] hover:bg-[#EAF1FB] hover:text-[#1D5394]"
                                            title="Edytuj"
                                        >
                                            <Edit2 size={14} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                onDelete(item);
                                                setOpen(false);
                                            }}
                                            className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"
                                            title="Usuń"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export function createEmptyForm(
    exchangeRates: ExchangeRatesSnapshot | null,
    category = ''
): PriceFormData {
    return {
        selectedProcedureId: null,
        name: '',
        category,
        subcategory: '',
        subcategoryId: null,
        shortDescription: '',
        description: '',
        additionalFields: [{ key: '', value: '' }],
        additionalCosts: [
            { label: '', amountMode: 'exact', amount: '', amountMin: '', amountMax: '' },
        ],
        durationMinutes: 60,
        price: 0,
        exactPrice: null,
        priceRangeMin: null,
        priceRangeMax: null,
        priceText: '',
        pricingConfig: createDefaultPricingConfig(0, ''),
        isHidden: false,
        priceMode: 'exact',
        doctorAssignments: [],
    };
}

export function createFormFromEntry(
    entry: PriceManagerEntry,
    _exchangeRates: ExchangeRatesSnapshot | null
): PriceFormData {
    const priceMode =
        entry.price_range_min != null || entry.price_range_max != null ? 'range' : 'exact';
    const additionalFields = entry.additional_fields
        ? Object.entries(entry.additional_fields).map(([key, value]) => ({ key, value }))
        : [];
    const additionalCosts = entry.additional_costs
        ? entry.additional_costs.map((cost) => ({
              label: cost.label,
              amountMode:
                  cost.amountMode === 'range' || cost.amountMin != null || cost.amountMax != null
                      ? ('range' as const)
                      : ('exact' as const),
              amount:
                  cost.amount != null
                      ? String(cost.amount)
                      : cost.amountMin != null
                        ? String(cost.amountMin)
                        : '',
              amountMin: cost.amountMin != null ? String(cost.amountMin) : '',
              amountMax: cost.amountMax != null ? String(cost.amountMax) : '',
              required: cost.required ?? false,
              countsTowardMax: cost.countsTowardMax ?? false,
          }))
        : [];

    return {
        selectedProcedureId: entry.procedure_id,
        name: entry.name,
        category: entry.category ?? '',
        subcategory: entry.subcategory ?? '',
        subcategoryId: entry.subcategory_id ?? null,
        shortDescription: entry.short_description ?? '',
        description: entry.description ?? '',
        additionalFields: additionalFields.length > 0 ? additionalFields : [{ key: '', value: '' }],
        additionalCosts:
            additionalCosts.length > 0
                ? additionalCosts
                : [{ label: '', amountMode: 'exact', amount: '', amountMin: '', amountMax: '' }],
        durationMinutes: entry.duration_minutes ?? 60,
        price: entry.price,
        exactPrice: entry.exact_price,
        priceRangeMin: entry.price_range_min,
        priceRangeMax: entry.price_range_max,
        priceText: entry.price_text ?? '',
        pricingConfig: syncBasePricingConfig(
            entry.pricing_config ?? createDefaultPricingConfig(entry.price, entry.price_text ?? ''),
            entry.price,
            entry.price_text ?? ''
        ),
        isHidden: !entry.is_active,
        priceMode,
        doctorAssignments: [],
    };
}

// ─── Component ─────────────

export default function PriceEntryForm({
    mode,
    form,
    setForm,
    categories,
    procedureOptions,
    procedureNames,
    additionalCostLabels,
    managedCategories,
    managedProcedureNames,
    managedSubcategories,
    managedAdditionalCostLabels,
    availableDoctors,
    exchangeRates,
    saving,
    editingEntry,
    onSave,
    onCancel,
    onCreateCategory,
    onCreateProcedureName,
    onCreateSubcategory,
    onCreateAdditionalCostLabel,
    onUpdateCategory,
    onDeleteCategory,
    onUpdateProcedureName,
    onDeleteProcedureName,
    onUpdateSubcategory,
    onDeleteSubcategory,
    onUpdateAdditionalCostLabel,
    onDeleteAdditionalCostLabel,
    onMoveCategoryUp,
    onMoveCategoryDown,
    canMoveCategoryUp,
    canMoveCategoryDown,
    PricingConfigEditor,
}: PriceEntryFormProps) {
    const isCreate = mode === 'create';

    // Track which entry we're fetching for to avoid applying stale results
    const fetchingEntryIdRef = useRef<number | null>(null);

    // Load doctor assignments when editing an entry
    useEffect(() => {
        if (!editingEntry) return;

        const procedureOrEntryId = editingEntry.procedure_id ?? editingEntry.id;
        const entryId = editingEntry.id;
        fetchingEntryIdRef.current = entryId;

        const loadDoctorAssignments = async () => {
            try {
                const res = await adminApi.getProcedureDoctorPrices({
                    procedureId: procedureOrEntryId,
                });
                const overrides =
                    (
                        res as {
                            data?: Array<{
                                id?: number;
                                staff_id: number;
                                staff_name: string;
                                staff_title?: string | null;
                                price: number;
                                price_text?: string | null;
                            }>;
                        }
                    )?.data ?? [];

                setForm((prev) => {
                    // Only update if still editing the same entry (avoid race if user switched quickly)
                    if (fetchingEntryIdRef.current !== entryId) return prev;
                    return {
                        ...prev,
                        doctorAssignments: overrides.map((o) => ({
                            overrideId: o.id,
                            doctorId: o.staff_id,
                            doctorName:
                                [o.staff_name, o.staff_title].filter(Boolean).join(' — ') ||
                                o.staff_name,
                            price: o.price,
                            priceText: o.price_text ?? '',
                            priceMode: 'exact' as const,
                        })),
                    };
                });
            } catch {
                // Silently ignore – doctor section will stay empty, user can add manually
            }
        };

        void loadDoctorAssignments();
        return () => {
            fetchingEntryIdRef.current = null;
        };
    }, [editingEntry?.id, editingEntry?.procedure_id, setForm]);

    // Inline add states
    const [addingCategory, setAddingCategory] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');
    const [creatingCategory, setCreatingCategory] = useState(false);

    const [addingProcName, setAddingProcName] = useState(false);
    const [newProcName, setNewProcName] = useState('');
    const [creatingProcName, setCreatingProcName] = useState(false);
    const [addingSubcategory, setAddingSubcategory] = useState(false);
    const [newSubcategoryName, setNewSubcategoryName] = useState('');
    const [creatingSubcategory, setCreatingSubcategory] = useState(false);

    const [addingCostLabelIndex, setAddingCostLabelIndex] = useState<number | null>(null);
    const [newCostLabelName, setNewCostLabelName] = useState('');
    const [creatingCostLabel, setCreatingCostLabel] = useState(false);
    const [managedOptionEditor, setManagedOptionEditor] = useState<ManagedOptionEditorState | null>(
        null
    );
    const [managedOptionDelete, setManagedOptionDelete] = useState<ManagedOptionDeleteState | null>(
        null
    );
    const [managedOptionDraft, setManagedOptionDraft] = useState('');
    const [managedOptionSaving, setManagedOptionSaving] = useState(false);

    // Track auto-sync pricing text
    const [syncPriceText, setSyncPriceText] = useState(true);

    const handleProcedureLinkChange = useCallback(
        (rawValue: string) => {
            const nextProcedureId = rawValue ? Number.parseInt(rawValue, 10) : null;
            const linkedProcedure =
                nextProcedureId != null
                    ? (procedureOptions.find((option) => option.id === nextProcedureId) ?? null)
                    : null;

            setForm((prev) => ({
                ...prev,
                selectedProcedureId: nextProcedureId,
                name: linkedProcedure?.name ?? prev.name,
                category: linkedProcedure?.category ?? prev.category,
                subcategory: linkedProcedure?.subcategory ?? prev.subcategory,
                subcategoryId: linkedProcedure?.subcategory ? null : prev.subcategoryId,
                durationMinutes: linkedProcedure?.duration_minutes ?? prev.durationMinutes,
            }));
        },
        [procedureOptions, setForm]
    );

    // ─── Handlers ─────────────

    const handleInlineCreateCategory = useCallback(async () => {
        const trimmed = newCategoryName.trim();
        if (!trimmed) return;
        setCreatingCategory(true);
        try {
            await onCreateCategory(trimmed);
            setForm((prev) => ({ ...prev, category: trimmed }));
            setNewCategoryName('');
            setAddingCategory(false);
        } catch (error) {
            const msg = error instanceof Error ? error.message : 'Nie udało się dodać kategorii';
            alert(msg);
        } finally {
            setCreatingCategory(false);
        }
    }, [newCategoryName, onCreateCategory, setForm]);

    const handleInlineCreateProcName = useCallback(async () => {
        const trimmed = newProcName.trim();
        if (!trimmed) return;
        setCreatingProcName(true);
        try {
            await onCreateProcedureName(trimmed);
            setForm((prev) => ({ ...prev, name: trimmed }));
            setNewProcName('');
            setAddingProcName(false);
        } catch (error) {
            const msg = error instanceof Error ? error.message : 'Nie udało się dodać nazwy';
            alert(msg);
        } finally {
            setCreatingProcName(false);
        }
    }, [newProcName, onCreateProcedureName, setForm]);

    const handleInlineCreateSubcategory = useCallback(async () => {
        const trimmed = newSubcategoryName.trim();
        if (!trimmed) return;
        setCreatingSubcategory(true);
        try {
            await onCreateSubcategory({ name: trimmed, is_visible: true });
            setForm((prev) => ({ ...prev, subcategory: trimmed, subcategoryId: null }));
            setNewSubcategoryName('');
            setAddingSubcategory(false);
        } catch (error) {
            const msg = error instanceof Error ? error.message : 'Nie udało się dodać podkategorii';
            alert(msg);
        } finally {
            setCreatingSubcategory(false);
        }
    }, [newSubcategoryName, onCreateSubcategory, setForm]);

    const handleInlineCreateCostLabel = useCallback(
        async (index: number) => {
            const trimmed = newCostLabelName.trim();
            if (!trimmed) return;
            setCreatingCostLabel(true);
            try {
                await onCreateAdditionalCostLabel(trimmed);
                setForm((prev) => ({
                    ...prev,
                    additionalCosts: prev.additionalCosts.map((item, i) =>
                        i === index ? { ...item, label: trimmed } : item
                    ),
                }));
                setNewCostLabelName('');
                setAddingCostLabelIndex(null);
            } catch (error) {
                const msg =
                    error instanceof Error ? error.message : 'Nie udało się dodać etykiety kosztu';
                alert(msg);
            } finally {
                setCreatingCostLabel(false);
            }
        },
        [newCostLabelName, onCreateAdditionalCostLabel, setForm]
    );

    const orderedManagedCategories = useMemo(
        () =>
            [...managedCategories]
                .filter((item) => item.name?.trim())
                .sort(
                    (left, right) =>
                        left.order_index - right.order_index ||
                        left.name.localeCompare(right.name, 'pl', { sensitivity: 'base' })
                )
                .map((item) => ({ id: item.id, name: item.name })),
        [managedCategories]
    );

    const orderedManagedProcedureNames = useMemo(
        () =>
            [...managedProcedureNames]
                .filter((item) => item.name?.trim())
                .sort((left, right) => left.name.localeCompare(right.name, 'pl'))
                .map((item) => ({ id: item.id, name: item.name })),
        [managedProcedureNames]
    );

    const orderedManagedAdditionalCostLabels = useMemo(
        () =>
            [...managedAdditionalCostLabels]
                .filter((item) => item.name?.trim())
                .sort(
                    (left, right) =>
                        left.order_index - right.order_index ||
                        left.name.localeCompare(right.name, 'pl', { sensitivity: 'base' })
                )
                .map((item) => ({ id: item.id, name: item.name })),
        [managedAdditionalCostLabels]
    );

    const orderedManagedSubcategories = useMemo(
        () =>
            [...managedSubcategories]
                .filter((item) => item.name?.trim() && !item.is_deleted)
                .sort(
                    (left, right) =>
                        left.order_index - right.order_index ||
                        left.name.localeCompare(right.name, 'pl', { sensitivity: 'base' })
                )
                .map((item) => ({ id: item.id, name: item.name })),
        [managedSubcategories]
    );

    const resetManagedOptionDialogs = useCallback(() => {
        setManagedOptionEditor(null);
        setManagedOptionDelete(null);
        setManagedOptionDraft('');
        setManagedOptionSaving(false);
    }, []);

    const handleManagedOptionSave = useCallback(async () => {
        if (!managedOptionEditor) return;

        const nextName = managedOptionDraft.trim();
        if (!nextName) {
            alert('Nazwa jest wymagana.');
            return;
        }

        setManagedOptionSaving(true);
        try {
            if (managedOptionEditor.kind === 'category') {
                const updated = await onUpdateCategory(managedOptionEditor.id, nextName);
                if (
                    form.category.trim().toLocaleLowerCase('pl-PL') ===
                    managedOptionEditor.currentName.trim().toLocaleLowerCase('pl-PL')
                ) {
                    setForm((prev) => ({ ...prev, category: updated?.name ?? nextName }));
                }
            } else if (managedOptionEditor.kind === 'procedure-name') {
                const updated = await onUpdateProcedureName(managedOptionEditor.id, nextName);
                if (
                    form.name.trim().toLocaleLowerCase('pl-PL') ===
                    managedOptionEditor.currentName.trim().toLocaleLowerCase('pl-PL')
                ) {
                    setForm((prev) => ({ ...prev, name: updated?.name ?? nextName }));
                }
            } else if (managedOptionEditor.kind === 'subcategory') {
                const updated = await onUpdateSubcategory(managedOptionEditor.id, {
                    name: nextName,
                    is_visible: true,
                });
                if (
                    form.subcategory.trim().toLocaleLowerCase('pl-PL') ===
                    managedOptionEditor.currentName.trim().toLocaleLowerCase('pl-PL')
                ) {
                    setForm((prev) => ({
                        ...prev,
                        subcategory: updated?.name ?? nextName,
                        subcategoryId: updated?.id ?? prev.subcategoryId,
                    }));
                }
            } else {
                const updated = await onUpdateAdditionalCostLabel(managedOptionEditor.id, nextName);
                setForm((prev) => ({
                    ...prev,
                    additionalCosts: prev.additionalCosts.map((item) =>
                        item.label.trim().toLocaleLowerCase('pl-PL') ===
                        managedOptionEditor.currentName.trim().toLocaleLowerCase('pl-PL')
                            ? { ...item, label: updated?.name ?? nextName }
                            : item
                    ),
                }));
            }

            resetManagedOptionDialogs();
        } catch (error) {
            alert(error instanceof Error ? error.message : 'Nie udało się zapisać zmiany.');
            setManagedOptionSaving(false);
        }
    }, [
        form.category,
        form.name,
        managedOptionDraft,
        managedOptionEditor,
        onUpdateAdditionalCostLabel,
        onUpdateCategory,
        onUpdateProcedureName,
        onUpdateSubcategory,
        resetManagedOptionDialogs,
        setForm,
    ]);

    const handleManagedOptionDelete = useCallback(async () => {
        if (!managedOptionDelete) return;

        setManagedOptionSaving(true);
        try {
            if (managedOptionDelete.kind === 'category') {
                await onDeleteCategory(managedOptionDelete.id);
                if (
                    form.category.trim().toLocaleLowerCase('pl-PL') ===
                    managedOptionDelete.name.trim().toLocaleLowerCase('pl-PL')
                ) {
                    setForm((prev) => ({ ...prev, category: '' }));
                }
            } else if (managedOptionDelete.kind === 'procedure-name') {
                await onDeleteProcedureName(managedOptionDelete.id);
                if (
                    form.name.trim().toLocaleLowerCase('pl-PL') ===
                    managedOptionDelete.name.trim().toLocaleLowerCase('pl-PL')
                ) {
                    setForm((prev) => ({ ...prev, name: '' }));
                }
            } else if (managedOptionDelete.kind === 'subcategory') {
                await onDeleteSubcategory(managedOptionDelete.id);
                if (
                    form.subcategory.trim().toLocaleLowerCase('pl-PL') ===
                    managedOptionDelete.name.trim().toLocaleLowerCase('pl-PL')
                ) {
                    setForm((prev) => ({ ...prev, subcategory: '', subcategoryId: null }));
                }
            } else {
                await onDeleteAdditionalCostLabel(managedOptionDelete.id);
                setForm((prev) => ({
                    ...prev,
                    additionalCosts: prev.additionalCosts.map((item) =>
                        item.label.trim().toLocaleLowerCase('pl-PL') ===
                        managedOptionDelete.name.trim().toLocaleLowerCase('pl-PL')
                            ? { ...item, label: '' }
                            : item
                    ),
                }));
            }

            resetManagedOptionDialogs();
        } catch (error) {
            alert(error instanceof Error ? error.message : 'Nie udało się usunąć pozycji.');
            setManagedOptionSaving(false);
        }
    }, [
        form.category,
        form.name,
        managedOptionDelete,
        onDeleteAdditionalCostLabel,
        onDeleteCategory,
        onDeleteProcedureName,
        onDeleteSubcategory,
        resetManagedOptionDialogs,
        setForm,
    ]);

    const handlePriceChange = useCallback(
        (nextPrice: number) => {
            setForm((prev) => {
                const nextPriceText = syncPriceText
                    ? buildDisplayPriceText(nextPrice, exchangeRates)
                    : prev.priceText;
                return {
                    ...prev,
                    price: nextPrice,
                    priceText: nextPriceText,
                    pricingConfig: syncBasePricingConfig(
                        prev.pricingConfig,
                        nextPrice,
                        nextPriceText
                    ),
                };
            });
        },
        [exchangeRates, setForm, syncPriceText]
    );

    const handleAddDoctor = useCallback(() => {
        const assignedIds = new Set(form.doctorAssignments.map((d) => d.doctorId));
        const available = availableDoctors.filter((d) => !assignedIds.has(d.id));
        if (available.length === 0) {
            alert('Wszyscy dostępni lekarze zostali już przypisani.');
            return;
        }
        const doctor = available[0];
        setForm((prev) => ({
            ...prev,
            doctorAssignments: [
                ...prev.doctorAssignments,
                {
                    doctorId: doctor.id,
                    doctorName: doctor.name,
                    price: prev.price,
                    priceText: prev.priceText,
                    priceMode: 'exact',
                },
            ],
        }));
    }, [availableDoctors, form.doctorAssignments, setForm]);

    const handleUpdateDoctor = useCallback(
        (index: number, updates: Partial<DoctorPriceAssignment>) => {
            setForm((prev) => ({
                ...prev,
                doctorAssignments: prev.doctorAssignments.map((d, i) =>
                    i === index ? { ...d, ...updates } : d
                ),
            }));
        },
        [setForm]
    );

    const handleChangeDoctorSelection = useCallback(
        (index: number, doctorId: number) => {
            const doctor = availableDoctors.find((d) => d.id === doctorId);
            if (!doctor) return;
            handleUpdateDoctor(index, { doctorId: doctor.id, doctorName: doctor.name });
        },
        [availableDoctors, handleUpdateDoctor]
    );

    const handleRemoveDoctor = useCallback(
        (index: number) => {
            setForm((prev) => ({
                ...prev,
                doctorAssignments: prev.doctorAssignments.filter((_, i) => i !== index),
            }));
        },
        [setForm]
    );

    const handleAdditionalFieldChange = useCallback(
        (index: number, patch: Partial<AdditionalFieldInput>) => {
            setForm((prev) => ({
                ...prev,
                additionalFields: prev.additionalFields.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, ...patch } : item
                ),
            }));
        },
        [setForm]
    );

    const handleAddAdditionalField = useCallback(() => {
        setForm((prev) => ({
            ...prev,
            additionalFields: [...prev.additionalFields, { key: '', value: '' }],
        }));
    }, [setForm]);

    const handleRemoveAdditionalField = useCallback(
        (index: number) => {
            setForm((prev) => {
                const next = prev.additionalFields.filter((_, itemIndex) => itemIndex !== index);
                return {
                    ...prev,
                    additionalFields: next.length > 0 ? next : [{ key: '', value: '' }],
                };
            });
        },
        [setForm]
    );

    const handleAdditionalCostChange = useCallback(
        (index: number, patch: Partial<AdditionalCostInput>) => {
            setForm((prev) => ({
                ...prev,
                additionalCosts: prev.additionalCosts.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, ...patch } : item
                ),
            }));
        },
        [setForm]
    );

    const handleAddAdditionalCost = useCallback(() => {
        setForm((prev) => ({
            ...prev,
            additionalCosts: [
                ...prev.additionalCosts,
                { label: '', amountMode: 'exact', amount: '', amountMin: '', amountMax: '' },
            ],
        }));
    }, [setForm]);

    const handleRemoveAdditionalCost = useCallback(
        (index: number) => {
            setForm((prev) => {
                const next = prev.additionalCosts.filter((_, itemIndex) => itemIndex !== index);
                return {
                    ...prev,
                    additionalCosts:
                        next.length > 0
                            ? next
                            : [
                                  {
                                      label: '',
                                      amountMode: 'exact',
                                      amount: '',
                                      amountMin: '',
                                      amountMax: '',
                                  },
                              ],
                };
            });
        },
        [setForm]
    );

    const assignedDoctorIds = new Set(form.doctorAssignments.map((d) => d.doctorId));

    // Merge global labels with saved labels from current form so dropdown always shows saved values.
    // Use exact-match check so saved labels with different casing (e.g. "znieczulenie" vs "Znieczulenie")
    // are included, since HTML select matches option value exactly.
    const costLabelOptions = useMemo(() => {
        const result = [...additionalCostLabels];
        const inResult = new Set(result);
        for (const cost of form.additionalCosts) {
            const label = cost.label?.trim();
            if (label && !inResult.has(label)) {
                result.push(label);
                inResult.add(label);
            }
        }
        return result;
    }, [additionalCostLabels, form.additionalCosts]);

    return (
        <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] overflow-hidden">
            {/* Header */}
            <div className="p-5 border-b bg-white flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-bold text-[#1A2332]">
                        {isCreate ? 'Nowa pozycja cennika' : 'Edytuj pozycję cennika'}
                    </h3>
                    <p className="text-sm text-[#5A6A7E] mt-0.5">
                        {isCreate ? 'Utwórz nową pozycję z cenami lekarzy' : editingEntry?.name}
                    </p>
                </div>
                <button
                    onClick={onCancel}
                    className="p-2 hover:bg-[#F0F4F8] rounded-lg transition-colors"
                    aria-label="Zamknij formularz"
                >
                    <X size={20} />
                </button>
            </div>

            <div className="p-5 space-y-5">
                {/* Category + Name */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Category */}
                    <div>
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                            Kategoria *
                        </label>
                        {addingCategory ? (
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={newCategoryName}
                                    onChange={(e) => setNewCategoryName(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') void handleInlineCreateCategory();
                                        if (e.key === 'Escape') {
                                            setAddingCategory(false);
                                            setNewCategoryName('');
                                        }
                                    }}
                                    autoFocus
                                    placeholder="Nazwa nowej kategorii..."
                                    className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                                />
                                <button
                                    type="button"
                                    onClick={() => void handleInlineCreateCategory()}
                                    disabled={creatingCategory || !newCategoryName.trim()}
                                    className="p-2 text-green-600 hover:bg-green-50 rounded-lg disabled:opacity-50"
                                    title="Utwórz"
                                >
                                    <Check size={16} />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setAddingCategory(false);
                                        setNewCategoryName('');
                                    }}
                                    className="p-2 text-[#8FA0B4] hover:bg-[#E8ECF0] rounded-lg"
                                    title="Anuluj"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2">
                                <select
                                    value={form.category}
                                    aria-label="Kategoria"
                                    onChange={(e) =>
                                        setForm((prev) => ({ ...prev, category: e.target.value }))
                                    }
                                    className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent bg-white text-sm"
                                >
                                    <option value="">Wybierz kategorię</option>
                                    {categories.map((cat) => (
                                        <option key={cat} value={cat}>
                                            {cat}
                                        </option>
                                    ))}
                                </select>
                                <button
                                    type="button"
                                    onClick={() => setAddingCategory(true)}
                                    className="p-2 text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg flex-shrink-0"
                                    title="Dodaj nową kategorię"
                                >
                                    <Plus size={16} />
                                </button>
                                <ManagedOptionMenu
                                    label="Kategorie"
                                    items={orderedManagedCategories}
                                    selectedValue={form.category}
                                    emptyMessage="Brak zapisanych kategorii."
                                    onSelect={(value) =>
                                        setForm((prev) => ({ ...prev, category: value }))
                                    }
                                    onEdit={(item) => {
                                        setManagedOptionEditor({
                                            kind: 'category',
                                            id: item.id,
                                            currentName: item.name,
                                        });
                                        setManagedOptionDraft(item.name);
                                    }}
                                    onDelete={(item) =>
                                        setManagedOptionDelete({
                                            kind: 'category',
                                            id: item.id,
                                            name: item.name,
                                        })
                                    }
                                />
                                <button
                                    type="button"
                                    onClick={onMoveCategoryUp}
                                    disabled={!canMoveCategoryUp}
                                    className="p-2 text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg flex-shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
                                    title="Przenieś kategorię wyżej"
                                >
                                    <ChevronUp size={16} />
                                </button>
                                <button
                                    type="button"
                                    onClick={onMoveCategoryDown}
                                    disabled={!canMoveCategoryDown}
                                    className="p-2 text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg flex-shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
                                    title="Przenieś kategorię niżej"
                                >
                                    <ChevronDown size={16} />
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Procedure name */}
                    <div>
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                            Nazwa zabiegu *
                        </label>
                        {addingProcName ? (
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={newProcName}
                                    onChange={(e) => setNewProcName(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') void handleInlineCreateProcName();
                                        if (e.key === 'Escape') {
                                            setAddingProcName(false);
                                            setNewProcName('');
                                        }
                                    }}
                                    autoFocus
                                    placeholder="Nazwa nowego zabiegu..."
                                    className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                                />
                                <button
                                    type="button"
                                    onClick={() => void handleInlineCreateProcName()}
                                    disabled={creatingProcName || !newProcName.trim()}
                                    className="p-2 text-green-600 hover:bg-green-50 rounded-lg disabled:opacity-50"
                                    title="Utwórz"
                                >
                                    <Check size={16} />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setAddingProcName(false);
                                        setNewProcName('');
                                    }}
                                    className="p-2 text-[#8FA0B4] hover:bg-[#E8ECF0] rounded-lg"
                                    title="Anuluj"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2">
                                <select
                                    value={form.name}
                                    aria-label="Nazwa zabiegu"
                                    onChange={(e) =>
                                        setForm((prev) => ({ ...prev, name: e.target.value }))
                                    }
                                    className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent bg-white text-sm"
                                >
                                    <option value="">Wybierz nazwę zabiegu</option>
                                    {procedureNames.map((n) => (
                                        <option key={n} value={n}>
                                            {n}
                                        </option>
                                    ))}
                                    {form.name && !procedureNames.includes(form.name) && (
                                        <option value={form.name}>{form.name}</option>
                                    )}
                                </select>
                                <button
                                    type="button"
                                    onClick={() => setAddingProcName(true)}
                                    className="p-2 text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg flex-shrink-0"
                                    title="Dodaj nową nazwę zabiegu"
                                >
                                    <Plus size={16} />
                                </button>
                                <ManagedOptionMenu
                                    label="Nazwy zabiegów"
                                    items={orderedManagedProcedureNames}
                                    selectedValue={form.name}
                                    emptyMessage="Brak zapisanych nazw zabiegów."
                                    onSelect={(value) =>
                                        setForm((prev) => ({ ...prev, name: value }))
                                    }
                                    onEdit={(item) => {
                                        setManagedOptionEditor({
                                            kind: 'procedure-name',
                                            id: item.id,
                                            currentName: item.name,
                                        });
                                        setManagedOptionDraft(item.name);
                                    }}
                                    onDelete={(item) =>
                                        setManagedOptionDelete({
                                            kind: 'procedure-name',
                                            id: item.id,
                                            name: item.name,
                                        })
                                    }
                                />
                            </div>
                        )}
                    </div>
                </div>

                {/* Subcategory + Duration */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                            Podkategoria
                        </label>
                        {addingSubcategory ? (
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={newSubcategoryName}
                                    onChange={(e) => setNewSubcategoryName(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') void handleInlineCreateSubcategory();
                                        if (e.key === 'Escape') {
                                            setAddingSubcategory(false);
                                            setNewSubcategoryName('');
                                        }
                                    }}
                                    autoFocus
                                    placeholder="Nazwa nowej podkategorii..."
                                    className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                                />
                                <button
                                    type="button"
                                    onClick={() => void handleInlineCreateSubcategory()}
                                    disabled={creatingSubcategory || !newSubcategoryName.trim()}
                                    className="p-2 text-green-600 hover:bg-green-50 rounded-lg disabled:opacity-50"
                                    title="Utwórz"
                                >
                                    <Check size={16} />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setAddingSubcategory(false);
                                        setNewSubcategoryName('');
                                    }}
                                    className="p-2 text-[#8FA0B4] hover:bg-[#E8ECF0] rounded-lg"
                                    title="Anuluj"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2">
                                <select
                                    value={form.subcategoryId ?? ''}
                                    aria-label="Podkategoria"
                                    onChange={(e) => {
                                        const nextId = e.target.value ? Number(e.target.value) : null;
                                        const selected = orderedManagedSubcategories.find(
                                            (item) => item.id === nextId
                                        );
                                        setForm((prev) => ({
                                            ...prev,
                                            subcategoryId: nextId,
                                            subcategory: selected?.name ?? '',
                                        }));
                                    }}
                                    className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent bg-white text-sm"
                                >
                                    <option value="">Wybierz podkategorię</option>
                                    {orderedManagedSubcategories.map((sub) => (
                                        <option key={sub.id} value={sub.id}>
                                            {sub.name}
                                        </option>
                                    ))}
                                </select>
                                <button
                                    type="button"
                                    onClick={() => setAddingSubcategory(true)}
                                    className="p-2 text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg flex-shrink-0"
                                    title="Dodaj nową podkategorię"
                                >
                                    <Plus size={16} />
                                </button>
                                <ManagedOptionMenu
                                    label="Podkategorie"
                                    items={orderedManagedSubcategories}
                                    selectedValue={form.subcategory}
                                    emptyMessage="Brak zapisanych podkategorii."
                                    onSelect={(value) => {
                                        const selected = orderedManagedSubcategories.find(
                                            (item) => item.name === value
                                        );
                                        setForm((prev) => ({
                                            ...prev,
                                            subcategory: value,
                                            subcategoryId: selected?.id ?? null,
                                        }));
                                    }}
                                    onEdit={(item) => {
                                        setManagedOptionEditor({
                                            kind: 'subcategory',
                                            id: item.id,
                                            currentName: item.name,
                                        });
                                        setManagedOptionDraft(item.name);
                                    }}
                                    onDelete={(item) =>
                                        setManagedOptionDelete({
                                            kind: 'subcategory',
                                            id: item.id,
                                            name: item.name,
                                        })
                                    }
                                />
                            </div>
                        )}
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                            Czas trwania (min)
                        </label>
                        <input
                            type="number"
                            value={form.durationMinutes}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    durationMinutes: parseInt(e.target.value, 10) || 60,
                                }))
                            }
                            min={15}
                            step={15}
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                        Powiązana procedura
                    </label>
                    <select
                        value={form.selectedProcedureId ?? ''}
                        aria-label="Powiązana procedura"
                        onChange={(e) => handleProcedureLinkChange(e.target.value)}
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent bg-white text-sm"
                    >
                        <option value="">Samodzielna pozycja cennika</option>
                        {procedureOptions.map((option) => (
                            <option key={option.id} value={option.id}>
                                {option.name}
                                {option.category ? ` • ${option.category}` : ''}
                            </option>
                        ))}
                        {form.selectedProcedureId != null &&
                            !procedureOptions.some(
                                (option) => option.id === form.selectedProcedureId
                            ) && (
                                <option value={form.selectedProcedureId}>
                                    Aktualnie powiązana procedura #{form.selectedProcedureId}
                                </option>
                            )}
                    </select>
                </div>

                {/* Price Mode Toggle */}
                <div>
                    <label className="block text-sm font-medium text-[#5A6A7E] mb-2">
                        Typ ceny
                    </label>
                    <div className="flex gap-2">
                        {(['exact', 'range'] as const).map((m) => (
                            <button
                                key={m}
                                type="button"
                                onClick={() =>
                                    setForm((prev) => ({
                                        ...prev,
                                        priceMode: m,
                                        exactPrice: m === 'exact' ? prev.exactPrice : null,
                                        priceRangeMin: m === 'range' ? prev.priceRangeMin : null,
                                        priceRangeMax: m === 'range' ? prev.priceRangeMax : null,
                                    }))
                                }
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                                    form.priceMode === m
                                        ? 'bg-[#1D5394] text-white'
                                        : 'bg-[#F0F4F8] text-[#5A6A7E] hover:bg-[#E8ECF0]'
                                }`}
                            >
                                {m === 'exact' ? 'Cena dokładna' : 'Zakres cenowy'}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Price Fields */}
                {form.priceMode === 'exact' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                Cena (PLN)
                            </label>
                            <input
                                type="number"
                                value={form.price}
                                aria-label="Cena (PLN)"
                                onChange={(e) => handlePriceChange(parseFloat(e.target.value) || 0)}
                                min={0}
                                step={0.01}
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                Cena dokładna (PLN)
                            </label>
                            <input
                                type="number"
                                value={form.exactPrice ?? ''}
                                onChange={(e) =>
                                    setForm((prev) => ({
                                        ...prev,
                                        exactPrice:
                                            e.target.value === '' ? null : Number(e.target.value),
                                    }))
                                }
                                min={0}
                                step={0.01}
                                placeholder="Opcjonalna cena dokładna"
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                            />
                            <p className="text-xs text-[#8FA0B4] mt-1">
                                Jeśli puste, wyświetlana jest cena bazowa
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        <div>
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                Cena bazowa (PLN)
                            </label>
                            <input
                                type="number"
                                value={form.price}
                                aria-label="Cena (PLN)"
                                onChange={(e) => handlePriceChange(parseFloat(e.target.value) || 0)}
                                min={0}
                                step={0.01}
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                Zakres od (PLN)
                            </label>
                            <input
                                type="number"
                                value={form.priceRangeMin ?? ''}
                                onChange={(e) =>
                                    setForm((prev) => ({
                                        ...prev,
                                        priceRangeMin:
                                            e.target.value === '' ? null : Number(e.target.value),
                                    }))
                                }
                                min={0}
                                step={0.01}
                                placeholder="np. 5000"
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                Zakres do (PLN)
                            </label>
                            <input
                                type="number"
                                value={form.priceRangeMax ?? ''}
                                onChange={(e) =>
                                    setForm((prev) => ({
                                        ...prev,
                                        priceRangeMax:
                                            e.target.value === '' ? null : Number(e.target.value),
                                    }))
                                }
                                min={0}
                                step={0.01}
                                placeholder="np. 8000"
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                Powiązana procedura
                            </label>
                            <select
                                value={form.selectedProcedureId ?? ''}
                                aria-label="Powiązana procedura"
                                onChange={(e) => handleProcedureLinkChange(e.target.value)}
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent bg-white text-sm"
                            >
                                <option value="">Samodzielna pozycja cennika</option>
                                {procedureOptions.map((option) => (
                                    <option key={option.id} value={option.id}>
                                        {option.name}
                                        {option.category ? ` • ${option.category}` : ''}
                                    </option>
                                ))}
                                {form.selectedProcedureId != null &&
                                    !procedureOptions.some(
                                        (option) => option.id === form.selectedProcedureId
                                    ) && (
                                        <option value={form.selectedProcedureId}>
                                            Aktualnie powiązana procedura #
                                            {form.selectedProcedureId}
                                        </option>
                                    )}
                            </select>
                        </div>
                    </div>
                )}

                {/* Display price text */}
                <div>
                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                        Cena wyświetlana (tekst własny)
                    </label>
                    <input
                        type="text"
                        value={form.priceText}
                        onChange={(e) => {
                            const v = e.target.value;
                            setSyncPriceText(v.trim().length === 0);
                            setForm((prev) => ({
                                ...prev,
                                priceText: v,
                                pricingConfig: syncBasePricingConfig(
                                    prev.pricingConfig,
                                    prev.price,
                                    v
                                ),
                            }));
                        }}
                        placeholder="np. od 5 000 zł + znieczulenie"
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                    />
                    <p className="text-xs text-[#8FA0B4] mt-1">
                        Opcjonalnie: własny tekst wyświetlany pacjentom zamiast ceny numerycznej
                    </p>
                </div>

                {/* Description */}
                <div>
                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                        Krótki opis
                    </label>
                    <textarea
                        value={form.shortDescription}
                        onChange={(e) =>
                            setForm((prev) => ({ ...prev, shortDescription: e.target.value }))
                        }
                        rows={2}
                        placeholder="Krótki opis widoczny przy pozycji cennika..."
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y text-sm"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">Opis</label>
                    <textarea
                        value={form.description}
                        onChange={(e) =>
                            setForm((prev) => ({ ...prev, description: e.target.value }))
                        }
                        rows={2}
                        placeholder="Krótki opis pozycji cennika..."
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y text-sm"
                    />
                </div>

                <div className="space-y-4 rounded-xl border border-[#E8ECF0] bg-[#F9FBFD] p-4">
                    <h4 className="text-sm font-semibold text-[#1A2332]">
                        Dodatkowe informacje i koszty
                    </h4>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <label className="block text-sm font-medium text-[#5A6A7E]">
                                Dodatkowe pola
                            </label>
                            <button
                                type="button"
                                onClick={handleAddAdditionalField}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#EAF1FB] px-2.5 py-1 text-xs font-medium text-[#1D5394] hover:bg-[#D6E5F8]"
                            >
                                <Plus size={12} /> Dodaj pole
                            </button>
                        </div>

                        <div className="space-y-2">
                            {form.additionalFields.map((field, index) => (
                                <div
                                    key={`field-${index}`}
                                    className="grid grid-cols-1 gap-2 md:grid-cols-[1fr_1fr_auto]"
                                >
                                    <input
                                        type="text"
                                        value={field.key}
                                        onChange={(e) =>
                                            handleAdditionalFieldChange(index, {
                                                key: e.target.value,
                                            })
                                        }
                                        placeholder="Klucz (np. znieczulenie)"
                                        className="w-full rounded-lg border px-3 py-2 text-sm focus:border-transparent focus:ring-2 focus:ring-[#1D5394]"
                                    />
                                    <input
                                        type="text"
                                        value={field.value}
                                        onChange={(e) =>
                                            handleAdditionalFieldChange(index, {
                                                value: e.target.value,
                                            })
                                        }
                                        placeholder="Wartość (np. od 1200 zł)"
                                        className="w-full rounded-lg border px-3 py-2 text-sm focus:border-transparent focus:ring-2 focus:ring-[#1D5394]"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveAdditionalField(index)}
                                        className="inline-flex h-10 items-center justify-center rounded-lg border border-[#F3D2D2] px-3 text-[#C44A4A] hover:bg-[#FFF3F3]"
                                        aria-label="Usuń dodatkowe pole"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <label className="block text-sm font-medium text-[#5A6A7E]">
                                Dodatkowe koszty
                            </label>
                            <button
                                type="button"
                                onClick={handleAddAdditionalCost}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#EAF1FB] px-2.5 py-1 text-xs font-medium text-[#1D5394] hover:bg-[#D6E5F8]"
                            >
                                <Plus size={12} /> Dodaj koszt
                            </button>
                        </div>

                        <div className="space-y-3">
                            {form.additionalCosts.map((cost, index) => (
                                <div
                                    key={`cost-${index}`}
                                    className="rounded-lg border border-[#E8ECF0] p-3 space-y-3"
                                >
                                    <div className="grid grid-cols-1 gap-2 md:grid-cols-[1fr_180px_auto]">
                                        {addingCostLabelIndex === index ? (
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="text"
                                                    value={newCostLabelName}
                                                    onChange={(e) =>
                                                        setNewCostLabelName(e.target.value)
                                                    }
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter')
                                                            void handleInlineCreateCostLabel(index);
                                                        if (e.key === 'Escape') {
                                                            setAddingCostLabelIndex(null);
                                                            setNewCostLabelName('');
                                                        }
                                                    }}
                                                    autoFocus
                                                    placeholder="Nazwa nowej etykiety kosztu..."
                                                    className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        void handleInlineCreateCostLabel(index)
                                                    }
                                                    disabled={
                                                        creatingCostLabel ||
                                                        !newCostLabelName.trim()
                                                    }
                                                    className="p-2 text-green-600 hover:bg-green-50 rounded-lg disabled:opacity-50"
                                                    title="Utwórz"
                                                >
                                                    <Check size={16} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setAddingCostLabelIndex(null);
                                                        setNewCostLabelName('');
                                                    }}
                                                    className="p-2 text-[#8FA0B4] hover:bg-[#E8ECF0] rounded-lg"
                                                    title="Anuluj"
                                                >
                                                    <X size={16} />
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2">
                                                <select
                                                    value={cost.label}
                                                    aria-label="Etykieta kosztu"
                                                    onChange={(e) =>
                                                        handleAdditionalCostChange(index, {
                                                            label: e.target.value,
                                                        })
                                                    }
                                                    className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent bg-white text-sm"
                                                >
                                                    <option value="">
                                                        Wybierz etykietę kosztu
                                                    </option>
                                                    {costLabelOptions.map((label) => (
                                                        <option key={label} value={label}>
                                                            {label}
                                                        </option>
                                                    ))}
                                                </select>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setAddingCostLabelIndex(index);
                                                        setNewCostLabelName('');
                                                    }}
                                                    className="p-2 text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg flex-shrink-0"
                                                    title="Dodaj nową etykietę kosztu"
                                                >
                                                    <Plus size={16} />
                                                </button>
                                                <ManagedOptionMenu
                                                    label="Etykiety kosztów"
                                                    items={orderedManagedAdditionalCostLabels}
                                                    selectedValue={cost.label}
                                                    emptyMessage="Brak zapisanych etykiet kosztów."
                                                    onSelect={(value) =>
                                                        handleAdditionalCostChange(index, {
                                                            label: value,
                                                        })
                                                    }
                                                    onEdit={(item) => {
                                                        setManagedOptionEditor({
                                                            kind: 'additional-cost-label',
                                                            id: item.id,
                                                            currentName: item.name,
                                                        });
                                                        setManagedOptionDraft(item.name);
                                                    }}
                                                    onDelete={(item) =>
                                                        setManagedOptionDelete({
                                                            kind: 'additional-cost-label',
                                                            id: item.id,
                                                            name: item.name,
                                                        })
                                                    }
                                                />
                                            </div>
                                        )}
                                        <select
                                            value={cost.amountMode ?? 'exact'}
                                            aria-label="Typ kosztu"
                                            onChange={(e) => {
                                                const nextMode = e.target.value as
                                                    | 'exact'
                                                    | 'range';
                                                handleAdditionalCostChange(index, {
                                                    amountMode: nextMode,
                                                    amount: nextMode === 'exact' ? cost.amount : '',
                                                    amountMin:
                                                        nextMode === 'range'
                                                            ? cost.amountMin || cost.amount
                                                            : '',
                                                    amountMax:
                                                        nextMode === 'range' ? cost.amountMax : '',
                                                });
                                            }}
                                            className="w-full rounded-lg border px-3 py-2 text-sm focus:border-transparent focus:ring-2 focus:ring-[#1D5394]"
                                        >
                                            <option value="exact">Kwota</option>
                                            <option value="range">Zakres</option>
                                        </select>
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveAdditionalCost(index)}
                                            className="inline-flex h-10 items-center justify-center rounded-lg border border-[#F3D2D2] px-3 text-[#C44A4A] hover:bg-[#FFF3F3]"
                                            aria-label="Usuń dodatkowy koszt"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>

                                    {cost.amountMode === 'range' ? (
                                        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                                            <input
                                                type="number"
                                                min={0}
                                                step={0.01}
                                                value={cost.amountMin}
                                                onChange={(e) =>
                                                    handleAdditionalCostChange(index, {
                                                        amountMin: e.target.value,
                                                    })
                                                }
                                                placeholder="Kwota od (PLN)"
                                                className="w-full rounded-lg border px-3 py-2 text-sm focus:border-transparent focus:ring-2 focus:ring-[#1D5394]"
                                            />
                                            <input
                                                type="number"
                                                min={0}
                                                step={0.01}
                                                value={cost.amountMax}
                                                onChange={(e) =>
                                                    handleAdditionalCostChange(index, {
                                                        amountMax: e.target.value,
                                                    })
                                                }
                                                placeholder="Kwota do (PLN)"
                                                className="w-full rounded-lg border px-3 py-2 text-sm focus:border-transparent focus:ring-2 focus:ring-[#1D5394]"
                                            />
                                        </div>
                                    ) : (
                                        <input
                                            type="number"
                                            min={0}
                                            step={0.01}
                                            value={cost.amount}
                                            onChange={(e) =>
                                                handleAdditionalCostChange(index, {
                                                    amount: e.target.value,
                                                })
                                            }
                                            placeholder="Kwota (PLN)"
                                            className="w-full rounded-lg border px-3 py-2 text-sm focus:border-transparent focus:ring-2 focus:ring-[#1D5394]"
                                        />
                                    )}

                                    <div className="flex flex-wrap gap-4 pt-1">
                                        <label className="inline-flex items-center gap-2 text-xs text-[#5A6A7E]">
                                            <input
                                                type="checkbox"
                                                checked={cost.required ?? false}
                                                onChange={(e) =>
                                                    handleAdditionalCostChange(index, {
                                                        required: e.target.checked,
                                                    })
                                                }
                                                className="h-3.5 w-3.5 rounded text-[#1D5394]"
                                            />
                                            Wliczony w minimum
                                        </label>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <p className="text-xs text-[#8FA0B4]">
                            Każdy koszt możesz zapisać jako pojedynczą kwotę lub zakres kwot.
                        </p>
                    </div>
                </div>

                {/* Hide checkbox */}
                <label className="inline-flex items-center gap-2 rounded-lg bg-[#F7F9FB] px-3 py-2 text-sm text-[#5A6A7E]">
                    <input
                        type="checkbox"
                        checked={form.isHidden}
                        onChange={(e) =>
                            setForm((prev) => ({ ...prev, isHidden: e.target.checked }))
                        }
                        className="w-4 h-4 rounded text-[#1D5394]"
                    />
                    Ukryj w cenniku
                </label>

                {/* ─── Doctor Assignments ───────── */}
                <div className="border border-[#E8ECF0] rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                        <div>
                            <h4 className="text-sm font-semibold text-[#1A2332]">Lekarze i ceny</h4>
                            <p className="text-xs text-[#8FA0B4] mt-0.5">
                                Przypisz lekarzy z indywidualnymi cenami lub zakresami cenowymi
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={handleAddDoctor}
                            disabled={assignedDoctorIds.size >= availableDoctors.length}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#EAF1FB] text-[#1D5394] rounded-lg hover:bg-[#D6E5F8] transition-colors text-sm font-medium disabled:opacity-50"
                        >
                            <UserPlus size={14} /> Dodaj lekarza
                        </button>
                    </div>

                    {form.doctorAssignments.length === 0 ? (
                        <div className="text-center py-6 text-sm text-[#8FA0B4]">
                            Brak przypisanych lekarzy. Kliknij „Dodaj lekarza" aby przypisać.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {form.doctorAssignments.map((da, idx) => (
                                <div
                                    key={`${da.doctorId}-${idx}`}
                                    className="flex items-start gap-3 p-3 bg-[#F7F9FB] rounded-lg"
                                >
                                    <div className="flex-shrink-0 w-6 h-6 rounded-full bg-[#1D5394] flex items-center justify-center text-xs font-medium text-white mt-1">
                                        {idx + 1}
                                    </div>
                                    <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-3">
                                        <div>
                                            <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                                Lekarz
                                            </label>
                                            <select
                                                value={da.doctorId}
                                                onChange={(e) =>
                                                    handleChangeDoctorSelection(
                                                        idx,
                                                        parseInt(e.target.value, 10)
                                                    )
                                                }
                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent bg-white text-sm"
                                            >
                                                {availableDoctors
                                                    .filter(
                                                        (d) =>
                                                            d.id === da.doctorId ||
                                                            !assignedDoctorIds.has(d.id)
                                                    )
                                                    .map((d) => (
                                                        <option key={d.id} value={d.id}>
                                                            {d.name}
                                                            {d.title ? ` — ${d.title}` : ''}
                                                        </option>
                                                    ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                                Typ ceny
                                            </label>
                                            <select
                                                value={da.priceMode}
                                                onChange={(e) =>
                                                    handleUpdateDoctor(idx, {
                                                        priceMode: e.target.value as
                                                            | 'exact'
                                                            | 'range',
                                                    })
                                                }
                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent bg-white text-sm"
                                            >
                                                <option value="exact">Dokładna</option>
                                                <option value="range">Zakres</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                                Cena (PLN)
                                            </label>
                                            <input
                                                type="number"
                                                value={da.price}
                                                onChange={(e) =>
                                                    handleUpdateDoctor(idx, {
                                                        price: parseFloat(e.target.value) || 0,
                                                    })
                                                }
                                                min={0}
                                                step={0.01}
                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                                Cena wyświetlana (tekst)
                                            </label>
                                            <input
                                                type="text"
                                                value={da.priceText}
                                                onChange={(e) =>
                                                    handleUpdateDoctor(idx, {
                                                        priceText: e.target.value,
                                                    })
                                                }
                                                placeholder={
                                                    da.priceMode === 'range'
                                                        ? 'np. 5 000 – 8 000 zł'
                                                        : 'np. od 5 000 zł'
                                                }
                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                                            />
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveDoctor(idx)}
                                        className="flex-shrink-0 p-1.5 text-[#8FA0B4] hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors mt-5"
                                        aria-label={`Usuń lekarza ${idx + 1}`}
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Advanced Pricing Config */}
                <PricingConfigEditor
                    value={form.pricingConfig}
                    onChange={(pricingConfig) => setForm((prev) => ({ ...prev, pricingConfig }))}
                />

                {/* Actions */}
                <div className="flex justify-end gap-3 pt-4 border-t border-[#E8ECF0]">
                    <button
                        onClick={onCancel}
                        className="px-4 py-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg transition-colors"
                    >
                        Anuluj
                    </button>
                    <button
                        onClick={onSave}
                        disabled={saving || !form.name.trim() || !form.category.trim()}
                        className="flex items-center gap-2 px-5 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50"
                    >
                        <Save size={18} />
                        {saving ? 'Zapisywanie...' : isCreate ? 'Utwórz pozycję' : 'Zapisz zmiany'}
                    </button>
                </div>
            </div>

            {managedOptionEditor && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E8ECF0] bg-white shadow-[0_12px_40px_rgba(45,65,90,0.18)]">
                        <div className="flex items-center justify-between border-b border-[#E8ECF0] px-5 py-4">
                            <div>
                                <h4 className="text-lg font-semibold text-[#1A2332]">
                                    Edytuj pozycję
                                </h4>
                                <p className="text-sm text-[#5A6A7E] mt-0.5">
                                    Zmień nazwę zapisanej pozycji formularza.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={resetManagedOptionDialogs}
                                className="rounded-lg p-2 text-[#8FA0B4] hover:bg-[#F0F4F8]"
                                aria-label="Zamknij edytor"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <div className="space-y-4 px-5 py-5">
                            <div>
                                <label className="mb-1 block text-sm font-medium text-[#5A6A7E]">
                                    Nazwa
                                </label>
                                <input
                                    type="text"
                                    value={managedOptionDraft}
                                    onChange={(event) => setManagedOptionDraft(event.target.value)}
                                    onKeyDown={(event) => {
                                        if (event.key === 'Enter') {
                                            event.preventDefault();
                                            void handleManagedOptionSave();
                                        }
                                    }}
                                    autoFocus
                                    className="w-full rounded-lg border px-3 py-2 text-sm focus:border-transparent focus:ring-2 focus:ring-[#1D5394]"
                                />
                            </div>
                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={resetManagedOptionDialogs}
                                    className="rounded-lg px-4 py-2 text-sm text-[#5A6A7E] hover:bg-[#F0F4F8]"
                                >
                                    Anuluj
                                </button>
                                <button
                                    type="button"
                                    onClick={() => void handleManagedOptionSave()}
                                    disabled={managedOptionSaving}
                                    className="inline-flex items-center gap-2 rounded-lg bg-[#1D5394] px-4 py-2 text-sm font-medium text-white hover:bg-[#174680] disabled:opacity-50"
                                >
                                    <Save size={14} />
                                    {managedOptionSaving ? 'Zapisywanie...' : 'Zapisz zmiany'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {managedOptionDelete && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E8ECF0] bg-white shadow-[0_12px_40px_rgba(45,65,90,0.18)]">
                        <div className="flex gap-4 px-5 py-5">
                            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl border border-rose-100 bg-rose-50 text-rose-600">
                                <AlertTriangle size={22} />
                            </div>
                            <div>
                                <h4 className="text-lg font-semibold text-[#1A2332]">
                                    Usuń pozycję
                                </h4>
                                <p className="mt-1 text-sm text-[#5A6A7E]">
                                    Czy na pewno chcesz trwale usunąć pozycję
                                    <span className="font-semibold text-[#1A2332]">
                                        {' '}
                                        „{managedOptionDelete.name}”
                                    </span>
                                    ?
                                </p>
                            </div>
                        </div>
                        <div className="flex justify-end gap-3 border-t border-[#E8ECF0] px-5 py-4">
                            <button
                                type="button"
                                onClick={resetManagedOptionDialogs}
                                className="rounded-lg px-4 py-2 text-sm text-[#5A6A7E] hover:bg-[#F0F4F8]"
                                disabled={managedOptionSaving}
                            >
                                Anuluj
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleManagedOptionDelete()}
                                disabled={managedOptionSaving}
                                className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                            >
                                <Trash2 size={14} />
                                {managedOptionSaving ? 'Usuwanie...' : 'Usuń trwale'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
