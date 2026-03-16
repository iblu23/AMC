import { Plus, Save, X, Trash2 } from 'lucide-react';
import type React from 'react';
import AIFormFillButton from '../AIFormFillButton';
import { formatCurrencyValue } from '../../../lib/currency';
import { buildDisplayPriceText } from '../pricingDisplay';
import { createDefaultPricingConfig, syncBasePricingConfig } from '../ProcedurePricingConfigEditor';
import type {
    ExchangeRatesSnapshot,
    PriceManagerEntry,
    ProcedurePricingConfig,
    Staff,
} from '../../../services/adminApi';

type CreateMode = 'new' | 'existing';

type PriceEditorFormState = {
    price: number;
    price_text: string;
    pricing_config: ProcedurePricingConfig;
    dont_show: boolean;
    category: string;
};

export type AdditionalCostEntry = {
    id: string;
    name: string;
    price: number;
    displayPrice: string;
};

export type PriceMode = 'exact' | 'range';

type CreateFormState = {
    name: string;
    category: string;
    subcategory: string;
    description: string;
    duration_minutes: number;
    price: number;
    price_text: string;
    pricing_config: ProcedurePricingConfig;
    dont_show: boolean;
    price_mode: PriceMode;
    price_range_text: string;
    custom_display_price: string;
    additional_costs: AdditionalCostEntry[];
};

type ProcedurePricingConfigEditorProps = {
    value: ProcedurePricingConfig;
    onChange: (pricing_config: ProcedurePricingConfig) => void;
};

type PriceEditorPanelProps = {
    showEditModal: boolean;
    showCreatePanel: boolean;
    editingEntry: PriceManagerEntry | null;
    loadingScopedPricing: boolean;
    pricingDoctors: Staff[];
    procedureCategories: string[];
    selectedCreateDoctorId: number | null;
    selectedEditDoctorId: number | null;
    setSelectedCreateDoctorId: (value: number | null) => void;
    setSelectedEditDoctorId: (value: number | null) => void;
    editingDoctorPriceExists: boolean;
    saving: boolean;
    createMode: CreateMode;
    setCreateMode: (mode: CreateMode) => void;
    categoryFilter: string;
    setSelectedExistingEntryId: (id: number | null) => void;
    selectedExistingEntryId: number | null;
    allPriceEntriesForSelection: PriceManagerEntry[];
    createForm: CreateFormState;
    setCreateForm: React.Dispatch<React.SetStateAction<CreateFormState>>;
    editForm: PriceEditorFormState;
    setEditForm: React.Dispatch<React.SetStateAction<PriceEditorFormState>>;
    syncPriceTextWithRates: boolean;
    setSyncPriceTextWithRates: (value: boolean) => void;
    exchangeRatesSnapshot: ExchangeRatesSnapshot | null;
    onClosePriceEditor: () => void;
    onOpenCreateEntry: () => void;
    onAiFillCreateForm: (data: Record<string, string | number>) => void;
    onAiFillEditForm: (data: Record<string, string | number>) => void;
    onCreatePriceEntry: () => void;
    onSavePrice: () => void;
    ProcedurePricingConfigEditorComponent: React.ComponentType<ProcedurePricingConfigEditorProps>;
};

export default function PriceEditorPanel({
    showEditModal,
    showCreatePanel,
    editingEntry,
    loadingScopedPricing,
    pricingDoctors,
    procedureCategories,
    selectedCreateDoctorId,
    selectedEditDoctorId,
    setSelectedCreateDoctorId,
    setSelectedEditDoctorId,
    editingDoctorPriceExists,
    saving,
    createMode,
    setCreateMode,
    categoryFilter,
    setSelectedExistingEntryId,
    selectedExistingEntryId,
    allPriceEntriesForSelection,
    createForm,
    setCreateForm,
    editForm,
    setEditForm,
    syncPriceTextWithRates,
    setSyncPriceTextWithRates,
    exchangeRatesSnapshot,
    onClosePriceEditor,
    onOpenCreateEntry,
    onAiFillCreateForm,
    onAiFillEditForm,
    onCreatePriceEntry,
    onSavePrice,
    ProcedurePricingConfigEditorComponent,
}: PriceEditorPanelProps) {
    return (
        <>
            <div className="bg-white border border-[#E8ECF0] rounded-xl p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <h3 className="text-lg font-semibold text-[#1A2332]">
                            Szczegółowy edytor cen
                        </h3>
                        <p className="text-sm text-[#5A6A7E] mt-1">
                            Zaawansowana konfiguracja cenowa jest dostępna wyłącznie w zakładce
                            Cennik, aby oddzielić cennik od listy zabiegów.
                        </p>
                    </div>
                    {showEditModal && editingEntry ? (
                        <button
                            onClick={onClosePriceEditor}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-[#F0F4F8] text-[#5A6A7E] rounded-lg hover:bg-[#E8ECF0] transition-colors text-sm"
                        >
                            <X size={16} /> Zamknij edytor
                        </button>
                    ) : showCreatePanel ? (
                        <button
                            onClick={onClosePriceEditor}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-[#F0F4F8] text-[#5A6A7E] rounded-lg hover:bg-[#E8ECF0] transition-colors text-sm"
                        >
                            <X size={16} /> Zamknij formularz
                        </button>
                    ) : (
                        <div className="flex items-center gap-3">
                            <span className="text-sm text-[#1D5394] font-medium">
                                Wybierz „Edytuj cenę” przy pozycji z listy lub dodaj nową pozycję
                                tylko do cennika.
                            </span>
                            <button
                                onClick={onOpenCreateEntry}
                                className="inline-flex items-center gap-2 px-4 py-2 bg-[#EAF1FB] text-[#1D5394] rounded-lg hover:bg-[#D6E5F8] transition-colors text-sm"
                            >
                                <Plus size={16} /> Dodaj pozycję
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {(showCreatePanel || (showEditModal && editingEntry)) && (
                <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] overflow-hidden">
                    <div className="p-6 border-b bg-white z-10">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h3 className="text-xl font-bold">
                                    {showCreatePanel
                                        ? 'Nowa pozycja cennika'
                                        : 'Szczegółowy edytor cen'}
                                </h3>
                                <p className="text-sm text-[#5A6A7E]">
                                    {showCreatePanel
                                        ? 'Ta pozycja będzie widoczna w cenniku bez dodawania jej do listy zabiegów.'
                                        : editingEntry?.name}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <AIFormFillButton
                                    formType="price_management"
                                    onFill={showCreatePanel ? onAiFillCreateForm : onAiFillEditForm}
                                    disabled={saving}
                                />
                                <button
                                    onClick={onClosePriceEditor}
                                    className="self-start p-2 hover:bg-[#F0F4F8] rounded-lg"
                                    aria-label={
                                        showCreatePanel
                                            ? 'Zamknij formularz nowej pozycji cennika'
                                            : 'Zamknij szczegółowy edytor cen'
                                    }
                                >
                                    <X size={20} />
                                </button>
                            </div>
                        </div>
                    </div>
                    <div className="p-6 space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label
                                    htmlFor="price-scope-select"
                                    className="block text-sm font-medium text-[#5A6A7E] mb-1"
                                >
                                    Lekarz *
                                </label>
                                <select
                                    id="price-scope-select"
                                    value={
                                        showCreatePanel
                                            ? (selectedCreateDoctorId ?? '')
                                            : (selectedEditDoctorId ?? '')
                                    }
                                    onChange={(event) => {
                                        const value = event.target.value;
                                        const nextDoctorId = value
                                            ? Number.parseInt(value, 10)
                                            : null;

                                        if (showCreatePanel) {
                                            setSelectedCreateDoctorId(nextDoctorId);
                                            return;
                                        }

                                        setSelectedEditDoctorId(nextDoctorId);
                                    }}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent bg-white"
                                >
                                    <option value="">Wybierz lekarza</option>
                                    {pricingDoctors.map((doctor) => (
                                        <option key={doctor.id} value={doctor.id}>
                                            {doctor.name}
                                            {doctor.title ? ` — ${doctor.title}` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="rounded-lg border border-[#E8ECF0] bg-[#F7F9FB] px-4 py-3 text-sm text-[#5A6A7E]">
                                {showCreatePanel ? (
                                    selectedCreateDoctorId != null ? (
                                        <>Tworzysz pozycję i dodajesz cenę dla wybranego lekarza.</>
                                    ) : (
                                        <>Wybierz lekarza, aby kontynuować.</>
                                    )
                                ) : loadingScopedPricing ? (
                                    <>Ładowanie ceny lekarza...</>
                                ) : selectedEditDoctorId != null ? (
                                    editingDoctorPriceExists ? (
                                        <>
                                            Edytujesz istniejącą cenę lekarza dla wybranego lekarza.
                                        </>
                                    ) : (
                                        <>
                                            Ten lekarz nie ma jeszcze ceny dla tej pozycji.
                                            Zapisanie formularza utworzy nowy rekord.
                                        </>
                                    )
                                ) : (
                                    <>Wybierz lekarza, aby edytować cenę.</>
                                )}
                            </div>
                        </div>

                        {showCreatePanel && (
                            <>
                                {/* Create Mode Toggle */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                            Tryb dodawania
                                        </label>
                                        <select
                                            value={createMode}
                                            onChange={(event) => {
                                                const mode = event.target.value as CreateMode;
                                                setCreateMode(mode);
                                                setSelectedExistingEntryId(null);
                                                if (mode === 'new') {
                                                    setCreateForm({
                                                        name: '',
                                                        category: categoryFilter || '',
                                                        subcategory: '',
                                                        description: '',
                                                        duration_minutes: 60,
                                                        price: 0,
                                                        price_text: '',
                                                        pricing_config: createDefaultPricingConfig(
                                                            0,
                                                            ''
                                                        ),
                                                        dont_show: false,
                                                        price_mode: 'exact',
                                                        price_range_text: '',
                                                        custom_display_price: '',
                                                        additional_costs: [],
                                                    });
                                                    setSyncPriceTextWithRates(true);
                                                    return;
                                                }
                                                if (allPriceEntriesForSelection.length > 0) {
                                                    setSelectedExistingEntryId(
                                                        allPriceEntriesForSelection[0].id
                                                    );
                                                }
                                            }}
                                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                        >
                                            <option value="new">Nowa pozycja</option>
                                            <option value="existing">
                                                Istniejąca pozycja (z listy cen)
                                            </option>
                                        </select>
                                    </div>

                                    {createMode === 'existing' && (
                                        <div>
                                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                                Istniejąca pozycja cennika *
                                            </label>
                                            <select
                                                value={selectedExistingEntryId ?? ''}
                                                onChange={(event) => {
                                                    const value = event.target.value;
                                                    setSelectedExistingEntryId(
                                                        value ? Number.parseInt(value, 10) : null
                                                    );
                                                }}
                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent bg-white"
                                            >
                                                <option value="">
                                                    Wybierz pozycję z istniejących cen
                                                </option>
                                                {allPriceEntriesForSelection.map((entry) => (
                                                    <option key={entry.id} value={entry.id}>
                                                        {entry.name} —{' '}
                                                        {formatCurrencyValue(entry.price, 'PLN')}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    )}
                                </div>

                                {/* Main Category Dropdown + Name */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                            Kategoria główna *
                                        </label>
                                        <input
                                            type="text"
                                            list="price-create-category-options"
                                            value={createForm.category}
                                            aria-label="Kategoria główna"
                                            disabled={createMode === 'existing'}
                                            onChange={(event) =>
                                                setCreateForm((prev) => ({
                                                    ...prev,
                                                    category: event.target.value,
                                                }))
                                            }
                                            placeholder="Wybierz lub wpisz kategorię"
                                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent bg-white"
                                        />
                                        <datalist id="price-create-category-options">
                                            {procedureCategories.map((cat) => (
                                                <option key={cat} value={cat} />
                                            ))}
                                        </datalist>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                            Nazwa pozycji *
                                        </label>
                                        <input
                                            type="text"
                                            value={createForm.name}
                                            aria-label="Nazwa pozycji"
                                            disabled={createMode === 'existing'}
                                            onChange={(event) =>
                                                setCreateForm((prev) => ({
                                                    ...prev,
                                                    name: event.target.value,
                                                }))
                                            }
                                            placeholder="np. Konsultacja premium"
                                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                        />
                                    </div>
                                </div>

                                {/* Price Mode Toggle */}
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-2">
                                        Typ ceny
                                    </label>
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setCreateForm((prev) => ({
                                                    ...prev,
                                                    price_mode: 'exact' as const,
                                                }))
                                            }
                                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                                                createForm.price_mode === 'exact'
                                                    ? 'bg-[#1D5394] text-white'
                                                    : 'bg-[#F0F4F8] text-[#5A6A7E] hover:bg-[#E8ECF0]'
                                            }`}
                                        >
                                            Cena dokładna
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setCreateForm((prev) => ({
                                                    ...prev,
                                                    price_mode: 'range' as const,
                                                }))
                                            }
                                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                                                createForm.price_mode === 'range'
                                                    ? 'bg-[#1D5394] text-white'
                                                    : 'bg-[#F0F4F8] text-[#5A6A7E] hover:bg-[#E8ECF0]'
                                            }`}
                                        >
                                            Zakres cenowy
                                        </button>
                                    </div>
                                </div>

                                {/* Price Fields */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                            {createForm.price_mode === 'range'
                                                ? 'Cena bazowa (PLN)'
                                                : 'Cena (PLN)'}
                                        </label>
                                        <input
                                            type="number"
                                            value={createForm.price}
                                            aria-label="Cena (PLN)"
                                            onChange={(event) => {
                                                const nextPrice =
                                                    parseFloat(event.target.value) || 0;
                                                setCreateForm((prev) => ({
                                                    ...prev,
                                                    price: nextPrice,
                                                    price_text: syncPriceTextWithRates
                                                        ? buildDisplayPriceText(
                                                              nextPrice,
                                                              exchangeRatesSnapshot
                                                          )
                                                        : prev.price_text,
                                                    pricing_config: syncBasePricingConfig(
                                                        prev.pricing_config,
                                                        nextPrice,
                                                        syncPriceTextWithRates
                                                            ? buildDisplayPriceText(
                                                                  nextPrice,
                                                                  exchangeRatesSnapshot
                                                              )
                                                            : prev.price_text
                                                    ),
                                                }));
                                            }}
                                            min="0"
                                            step="0.01"
                                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                        />
                                    </div>
                                    {createForm.price_mode === 'range' && (
                                        <div>
                                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                                Zakres cenowy
                                            </label>
                                            <input
                                                type="text"
                                                value={createForm.price_range_text}
                                                aria-label="Zakres cenowy"
                                                onChange={(event) =>
                                                    setCreateForm((prev) => ({
                                                        ...prev,
                                                        price_range_text: event.target.value,
                                                    }))
                                                }
                                                placeholder="np. 5 000 – 8 000 zł"
                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                            />
                                            <p className="text-xs text-[#8FA0B4] mt-1">
                                                Tekst zakresu wyświetlany pacjentom
                                            </p>
                                        </div>
                                    )}
                                </div>

                                {/* Custom Display Price */}
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Cena wyświetlana (tekst własny)
                                    </label>
                                    <input
                                        type="text"
                                        value={createForm.custom_display_price}
                                        aria-label="Cena wyświetlana"
                                        onChange={(event) => {
                                            const nextValue = event.target.value;
                                            setSyncPriceTextWithRates(
                                                nextValue.trim().length === 0
                                            );
                                            setCreateForm((prev) => ({
                                                ...prev,
                                                custom_display_price: nextValue,
                                                price_text: nextValue || prev.price_text,
                                                pricing_config: syncBasePricingConfig(
                                                    prev.pricing_config,
                                                    prev.price,
                                                    nextValue || prev.price_text
                                                ),
                                            }));
                                        }}
                                        placeholder="np. od 5 000 zł + znieczulenie"
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                    <p className="text-xs text-[#8FA0B4] mt-1">
                                        Opcjonalnie: wpisz własny tekst ceny wyświetlany pacjentom.
                                        Jeśli puste, cena zostanie sformatowana automatycznie.
                                    </p>
                                </div>

                                {/* Additional Costs Section */}
                                <div className="border border-[#E8ECF0] rounded-xl p-4">
                                    <div className="flex items-center justify-between mb-3">
                                        <div>
                                            <h4 className="text-sm font-semibold text-[#1A2332]">
                                                Koszty dodatkowe
                                            </h4>
                                            <p className="text-xs text-[#8FA0B4] mt-0.5">
                                                Dodaj dodatkowe pozycje kosztowe wyświetlane przy
                                                zabiegu
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setCreateForm((prev) => ({
                                                    ...prev,
                                                    additional_costs: [
                                                        ...prev.additional_costs,
                                                        {
                                                            id: `cost-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                                                            name: '',
                                                            price: 0,
                                                            displayPrice: '',
                                                        },
                                                    ],
                                                }))
                                            }
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#EAF1FB] text-[#1D5394] rounded-lg hover:bg-[#D6E5F8] transition-colors text-sm font-medium"
                                        >
                                            <Plus size={14} /> Dodaj koszt
                                        </button>
                                    </div>

                                    {createForm.additional_costs.length === 0 ? (
                                        <div className="text-center py-6 text-sm text-[#8FA0B4]">
                                            Brak dodatkowych kosztów. Kliknij „Dodaj koszt" aby
                                            utworzyć nową pozycję.
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            {createForm.additional_costs.map((cost, costIndex) => (
                                                <div
                                                    key={cost.id}
                                                    className="flex items-start gap-3 p-3 bg-[#F7F9FB] rounded-lg"
                                                >
                                                    <div className="flex-shrink-0 w-6 h-6 rounded-full bg-[#E8ECF0] flex items-center justify-center text-xs font-medium text-[#5A6A7E] mt-1">
                                                        {costIndex + 1}
                                                    </div>
                                                    <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3">
                                                        <div>
                                                            <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                                                Nazwa kosztu
                                                            </label>
                                                            <input
                                                                type="text"
                                                                value={cost.name}
                                                                aria-label={`Nazwa kosztu ${costIndex + 1}`}
                                                                onChange={(event) =>
                                                                    setCreateForm((prev) => ({
                                                                        ...prev,
                                                                        additional_costs:
                                                                            prev.additional_costs.map(
                                                                                (c) =>
                                                                                    c.id === cost.id
                                                                                        ? {
                                                                                              ...c,
                                                                                              name: event
                                                                                                  .target
                                                                                                  .value,
                                                                                          }
                                                                                        : c
                                                                            ),
                                                                    }))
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
                                                                aria-label={`Cena kosztu ${costIndex + 1}`}
                                                                onChange={(event) =>
                                                                    setCreateForm((prev) => ({
                                                                        ...prev,
                                                                        additional_costs:
                                                                            prev.additional_costs.map(
                                                                                (c) =>
                                                                                    c.id === cost.id
                                                                                        ? {
                                                                                              ...c,
                                                                                              price:
                                                                                                  parseFloat(
                                                                                                      event
                                                                                                          .target
                                                                                                          .value
                                                                                                  ) ||
                                                                                                  0,
                                                                                          }
                                                                                        : c
                                                                            ),
                                                                    }))
                                                                }
                                                                min="0"
                                                                step="0.01"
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
                                                                aria-label={`Tekst wyświetlany kosztu ${costIndex + 1}`}
                                                                onChange={(event) =>
                                                                    setCreateForm((prev) => ({
                                                                        ...prev,
                                                                        additional_costs:
                                                                            prev.additional_costs.map(
                                                                                (c) =>
                                                                                    c.id === cost.id
                                                                                        ? {
                                                                                              ...c,
                                                                                              displayPrice:
                                                                                                  event
                                                                                                      .target
                                                                                                      .value,
                                                                                          }
                                                                                        : c
                                                                            ),
                                                                    }))
                                                                }
                                                                placeholder="np. od 500 zł"
                                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                                                            />
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setCreateForm((prev) => ({
                                                                ...prev,
                                                                additional_costs:
                                                                    prev.additional_costs.filter(
                                                                        (c) => c.id !== cost.id
                                                                    ),
                                                            }))
                                                        }
                                                        className="flex-shrink-0 p-1.5 text-[#8FA0B4] hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors mt-5"
                                                        aria-label={`Usuń koszt ${costIndex + 1}`}
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Description (optional) */}
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Opis (opcjonalnie)
                                    </label>
                                    <textarea
                                        value={createForm.description}
                                        aria-label="Opis wiersza cennika"
                                        disabled={createMode === 'existing'}
                                        onChange={(event) =>
                                            setCreateForm((prev) => ({
                                                ...prev,
                                                description: event.target.value,
                                            }))
                                        }
                                        rows={2}
                                        placeholder="Krótki opis pozycji cennika..."
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y text-sm"
                                    />
                                </div>

                                {/* Don't Show */}
                                <label className="inline-flex items-center gap-2 rounded-lg bg-[#F7F9FB] px-3 py-2 text-sm text-[#5A6A7E]">
                                    <input
                                        type="checkbox"
                                        checked={createForm.dont_show}
                                        onChange={(event) =>
                                            setCreateForm((prev) => ({
                                                ...prev,
                                                dont_show: event.target.checked,
                                            }))
                                        }
                                        className="w-4 h-4 rounded text-[#1D5394]"
                                    />
                                    Ukryj w cenniku
                                </label>
                            </>
                        )}

                        {/* Edit Mode Fields */}
                        {showEditModal && !showCreatePanel && (
                            <>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                            Kategoria
                                        </label>
                                        <input
                                            type="text"
                                            list="price-edit-category-options"
                                            value={editForm.category}
                                            aria-label="Kategoria"
                                            onChange={(event) =>
                                                setEditForm((prev) => ({
                                                    ...prev,
                                                    category: event.target.value,
                                                }))
                                            }
                                            placeholder="Wybierz lub wpisz kategorię"
                                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent bg-white"
                                        />
                                        <datalist id="price-edit-category-options">
                                            {procedureCategories.map((cat) => (
                                                <option key={cat} value={cat} />
                                            ))}
                                        </datalist>
                                    </div>
                                    <label className="inline-flex items-center gap-2 rounded-lg bg-[#F7F9FB] px-3 py-2 text-sm text-[#5A6A7E] self-end mb-0.5">
                                        <input
                                            type="checkbox"
                                            checked={editForm.dont_show}
                                            onChange={(event) =>
                                                setEditForm((prev) => ({
                                                    ...prev,
                                                    dont_show: event.target.checked,
                                                }))
                                            }
                                            className="w-4 h-4 rounded text-[#1D5394]"
                                        />
                                        Ukryj w cenniku
                                    </label>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                            Cena (PLN)
                                        </label>
                                        <input
                                            type="number"
                                            value={editForm.price}
                                            aria-label="Cena (PLN)"
                                            onChange={(event) => {
                                                const nextPrice =
                                                    parseFloat(event.target.value) || 0;
                                                setEditForm((prev) => ({
                                                    ...prev,
                                                    price: nextPrice,
                                                    price_text: syncPriceTextWithRates
                                                        ? buildDisplayPriceText(
                                                              nextPrice,
                                                              exchangeRatesSnapshot
                                                          )
                                                        : prev.price_text,
                                                    pricing_config: syncBasePricingConfig(
                                                        prev.pricing_config,
                                                        nextPrice,
                                                        syncPriceTextWithRates
                                                            ? buildDisplayPriceText(
                                                                  nextPrice,
                                                                  exchangeRatesSnapshot
                                                              )
                                                            : prev.price_text
                                                    ),
                                                }));
                                            }}
                                            min="0"
                                            step="0.01"
                                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                            Cena (tekst wyświetlany)
                                        </label>
                                        <input
                                            type="text"
                                            value={editForm.price_text}
                                            aria-label="Cena (tekst wyświetlany)"
                                            onChange={(event) => {
                                                const nextValue = event.target.value;
                                                setSyncPriceTextWithRates(
                                                    nextValue.trim().length === 0
                                                );
                                                setEditForm((prev) => ({
                                                    ...prev,
                                                    price_text: nextValue,
                                                    pricing_config: syncBasePricingConfig(
                                                        prev.pricing_config,
                                                        prev.price,
                                                        nextValue
                                                    ),
                                                }));
                                            }}
                                            placeholder="np. 39.000 zł + klej tkankowy"
                                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                        />
                                    </div>
                                </div>

                                <ProcedurePricingConfigEditorComponent
                                    value={editForm.pricing_config}
                                    onChange={(pricing_config) =>
                                        setEditForm((prev) => ({ ...prev, pricing_config }))
                                    }
                                />
                            </>
                        )}

                        <div className="flex justify-end gap-3 pt-4">
                            <button
                                onClick={onClosePriceEditor}
                                className="px-4 py-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg transition-colors"
                            >
                                Anuluj
                            </button>
                            <button
                                onClick={showCreatePanel ? onCreatePriceEntry : onSavePrice}
                                disabled={
                                    saving ||
                                    loadingScopedPricing ||
                                    (showCreatePanel
                                        ? selectedCreateDoctorId == null
                                        : selectedEditDoctorId == null)
                                }
                                className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50"
                            >
                                <Save size={18} />{' '}
                                {loadingScopedPricing
                                    ? 'Ładowanie...'
                                    : saving
                                      ? 'Zapisywanie...'
                                      : showCreatePanel
                                        ? 'Utwórz pozycję'
                                        : 'Zapisz'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
