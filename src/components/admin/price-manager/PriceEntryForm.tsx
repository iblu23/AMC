'use client';

import {
    useState,
    useCallback,
    type Dispatch,
    type SetStateAction,
    type ComponentType,
} from 'react';
import { Plus, Save, X, Trash2, Check, UserPlus } from 'lucide-react';
import { buildDisplayPriceText } from '@/components/admin/pricingDisplay';
import {
    createDefaultPricingConfig,
    syncBasePricingConfig,
} from '@/components/admin/ProcedurePricingConfigEditor';
import type {
    ExchangeRatesSnapshot,
    PriceManagerEntry,
    ProcedurePricingConfig,
    Staff,
} from '@/services/adminApi';

// ─── Types ─────────────

export type AdditionalCostField = {
    id: string;
    name: string;
    price: number;
    displayPrice: string;
};

export type DoctorPriceAssignment = {
    doctorId: number;
    doctorName: string;
    price: number;
    priceText: string;
    priceMode: 'exact' | 'range';
    priceRangeText: string;
};

export type PriceFormData = {
    name: string;
    category: string;
    subcategory: string;
    description: string;
    durationMinutes: number;
    price: number;
    priceText: string;
    pricingConfig: ProcedurePricingConfig;
    isHidden: boolean;
    priceMode: 'exact' | 'range';
    priceRangeText: string;
    customDisplayPrice: string;
    additionalCosts: AdditionalCostField[];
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
    procedureNames: string[];
    availableDoctors: Staff[];
    exchangeRates: ExchangeRatesSnapshot | null;
    saving: boolean;
    editingEntry?: PriceManagerEntry | null;
    onSave: () => void;
    onCancel: () => void;
    onCreateCategory: (name: string) => Promise<void>;
    onCreateProcedureName: (name: string) => Promise<void>;
    PricingConfigEditor: ComponentType<PricingConfigEditorProps>;
};

const generateId = (): string => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export function createEmptyForm(
    exchangeRates: ExchangeRatesSnapshot | null,
    category = ''
): PriceFormData {
    return {
        name: '',
        category,
        subcategory: '',
        description: '',
        durationMinutes: 60,
        price: 0,
        priceText: '',
        pricingConfig: createDefaultPricingConfig(0, ''),
        isHidden: false,
        priceMode: 'exact',
        priceRangeText: '',
        customDisplayPrice: '',
        additionalCosts: [],
        doctorAssignments: [],
    };
}

export function createFormFromEntry(
    entry: PriceManagerEntry,
    _exchangeRates: ExchangeRatesSnapshot | null
): PriceFormData {
    return {
        name: entry.name,
        category: entry.category ?? '',
        subcategory: entry.subcategory ?? '',
        description: entry.description ?? '',
        durationMinutes: entry.duration_minutes ?? 60,
        price: entry.price,
        priceText: entry.price_text ?? '',
        pricingConfig: syncBasePricingConfig(
            entry.pricing_config ?? createDefaultPricingConfig(entry.price, entry.price_text ?? ''),
            entry.price,
            entry.price_text ?? ''
        ),
        isHidden: !entry.is_active,
        priceMode: 'exact',
        priceRangeText: '',
        customDisplayPrice: '',
        additionalCosts: [],
        doctorAssignments: [],
    };
}

// ─── Component ─────────────

export default function PriceEntryForm({
    mode,
    form,
    setForm,
    categories,
    procedureNames,
    availableDoctors,
    exchangeRates,
    saving,
    editingEntry,
    onSave,
    onCancel,
    onCreateCategory,
    onCreateProcedureName,
    PricingConfigEditor,
}: PriceEntryFormProps) {
    const isCreate = mode === 'create';

    // Inline add states
    const [addingCategory, setAddingCategory] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');
    const [creatingCategory, setCreatingCategory] = useState(false);

    const [addingProcName, setAddingProcName] = useState(false);
    const [newProcName, setNewProcName] = useState('');
    const [creatingProcName, setCreatingProcName] = useState(false);

    // Track auto-sync pricing text
    const [syncPriceText, setSyncPriceText] = useState(true);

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

    const handleAddCost = useCallback(() => {
        setForm((prev) => ({
            ...prev,
            additionalCosts: [
                ...prev.additionalCosts,
                { id: `cost-${generateId()}`, name: '', price: 0, displayPrice: '' },
            ],
        }));
    }, [setForm]);

    const handleUpdateCost = useCallback(
        (id: string, field: keyof AdditionalCostField, value: string | number) => {
            setForm((prev) => ({
                ...prev,
                additionalCosts: prev.additionalCosts.map((c) =>
                    c.id === id ? { ...c, [field]: value } : c
                ),
            }));
        },
        [setForm]
    );

    const handleRemoveCost = useCallback(
        (id: string) => {
            setForm((prev) => ({
                ...prev,
                additionalCosts: prev.additionalCosts.filter((c) => c.id !== id),
            }));
        },
        [setForm]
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
                    priceRangeText: '',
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

    const assignedDoctorIds = new Set(form.doctorAssignments.map((d) => d.doctorId));

    return (
        <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] overflow-hidden">
            {/* Header */}
            <div className="p-5 border-b bg-white flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-bold text-[#1A2332]">
                        {isCreate ? 'Nowa pozycja cennika' : 'Edytuj pozycję cennika'}
                    </h3>
                    <p className="text-sm text-[#5A6A7E] mt-0.5">
                        {isCreate
                            ? 'Utwórz nową pozycję z cenami lekarzy i kosztami dodatkowymi'
                            : editingEntry?.name}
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
                        <input
                            type="text"
                            value={form.subcategory}
                            onChange={(e) =>
                                setForm((prev) => ({ ...prev, subcategory: e.target.value }))
                            }
                            placeholder="np. Plastyka powiek"
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                        />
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
                                onClick={() => setForm((prev) => ({ ...prev, priceMode: m }))}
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
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                            {form.priceMode === 'range' ? 'Cena bazowa (PLN)' : 'Cena (PLN)'}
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
                    {form.priceMode === 'range' && (
                        <div>
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                Zakres cenowy
                            </label>
                            <input
                                type="text"
                                value={form.priceRangeText}
                                onChange={(e) =>
                                    setForm((prev) => ({ ...prev, priceRangeText: e.target.value }))
                                }
                                placeholder="np. 5 000 – 8 000 zł"
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                            />
                        </div>
                    )}
                </div>

                {/* Display price text */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                            Cena wyświetlana (tekst własny)
                        </label>
                        <input
                            type="text"
                            value={form.customDisplayPrice}
                            onChange={(e) => {
                                const v = e.target.value;
                                setSyncPriceText(v.trim().length === 0);
                                setForm((prev) => ({
                                    ...prev,
                                    customDisplayPrice: v,
                                    priceText: v || prev.priceText,
                                    pricingConfig: syncBasePricingConfig(
                                        prev.pricingConfig,
                                        prev.price,
                                        v || prev.priceText
                                    ),
                                }));
                            }}
                            placeholder="np. od 5 000 zł + znieczulenie"
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                        />
                        <p className="text-xs text-[#8FA0B4] mt-1">
                            Opcjonalnie: własny tekst wyświetlany pacjentom
                        </p>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                            Cena (tekst wyświetlany)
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
                            placeholder="np. 39.000 zł + klej tkankowy"
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                        />
                    </div>
                </div>

                {/* Description */}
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
                                                {da.priceMode === 'range'
                                                    ? 'Zakres cenowy'
                                                    : 'Tekst ceny'}
                                            </label>
                                            <input
                                                type="text"
                                                value={
                                                    da.priceMode === 'range'
                                                        ? da.priceRangeText
                                                        : da.priceText
                                                }
                                                onChange={(e) =>
                                                    handleUpdateDoctor(
                                                        idx,
                                                        da.priceMode === 'range'
                                                            ? { priceRangeText: e.target.value }
                                                            : { priceText: e.target.value }
                                                    )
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

                {/* ─── Additional Costs ───────── */}
                <div className="border border-[#E8ECF0] rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                        <div>
                            <h4 className="text-sm font-semibold text-[#1A2332]">
                                Koszty dodatkowe
                            </h4>
                            <p className="text-xs text-[#8FA0B4] mt-0.5">
                                Znieczulenie, koszty dodatkowe, preparaty itp. — bez limitu pól
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={handleAddCost}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#EAF1FB] text-[#1D5394] rounded-lg hover:bg-[#D6E5F8] transition-colors text-sm font-medium"
                        >
                            <Plus size={14} /> Dodaj koszt
                        </button>
                    </div>

                    {form.additionalCosts.length === 0 ? (
                        <div className="text-center py-6 text-sm text-[#8FA0B4]">
                            Brak kosztów dodatkowych. Kliknij „Dodaj koszt" aby utworzyć pole.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {form.additionalCosts.map((cost, costIdx) => (
                                <div
                                    key={cost.id}
                                    className="flex items-start gap-3 p-3 bg-[#F7F9FB] rounded-lg"
                                >
                                    <div className="flex-shrink-0 w-6 h-6 rounded-full bg-[#E8ECF0] flex items-center justify-center text-xs font-medium text-[#5A6A7E] mt-1">
                                        {costIdx + 1}
                                    </div>
                                    <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3">
                                        <div>
                                            <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                                Nazwa kosztu
                                            </label>
                                            <input
                                                type="text"
                                                value={cost.name}
                                                onChange={(e) =>
                                                    handleUpdateCost(
                                                        cost.id,
                                                        'name',
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="np. Znieczulenie"
                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                                Cena (PLN)
                                            </label>
                                            <input
                                                type="number"
                                                value={cost.price}
                                                onChange={(e) =>
                                                    handleUpdateCost(
                                                        cost.id,
                                                        'price',
                                                        parseFloat(e.target.value) || 0
                                                    )
                                                }
                                                min={0}
                                                step={0.01}
                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                                Tekst wyświetlany
                                            </label>
                                            <input
                                                type="text"
                                                value={cost.displayPrice}
                                                onChange={(e) =>
                                                    handleUpdateCost(
                                                        cost.id,
                                                        'displayPrice',
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="np. od 500 zł"
                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                                            />
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveCost(cost.id)}
                                        className="flex-shrink-0 p-1.5 text-[#8FA0B4] hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors mt-5"
                                        aria-label={`Usuń koszt ${costIdx + 1}`}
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
        </div>
    );
}
