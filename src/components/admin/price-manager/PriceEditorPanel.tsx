import { Plus, Save, X } from 'lucide-react';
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
};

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

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                            Nazwa pozycji *
                                        </label>
                                        <input
                                            type="text"
                                            value={createForm.name}
                                            aria-label="Nazwa pozycji *"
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
                                    <div>
                                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                            Czas trwania (min)
                                        </label>
                                        <input
                                            type="number"
                                            value={createForm.duration_minutes}
                                            aria-label="Czas trwania (min)"
                                            disabled={createMode === 'existing'}
                                            onChange={(event) =>
                                                setCreateForm((prev) => ({
                                                    ...prev,
                                                    duration_minutes:
                                                        parseInt(event.target.value, 10) || 60,
                                                }))
                                            }
                                            min="15"
                                            step="15"
                                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                            Kategoria
                                        </label>
                                        <input
                                            type="text"
                                            value={createForm.category}
                                            aria-label="Kategoria"
                                            disabled={createMode === 'existing'}
                                            onChange={(event) =>
                                                setCreateForm((prev) => ({
                                                    ...prev,
                                                    category: event.target.value,
                                                }))
                                            }
                                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                            Podkategoria
                                        </label>
                                        <input
                                            type="text"
                                            value={createForm.subcategory}
                                            aria-label="Podkategoria"
                                            disabled={createMode === 'existing'}
                                            onChange={(event) =>
                                                setCreateForm((prev) => ({
                                                    ...prev,
                                                    subcategory: event.target.value,
                                                }))
                                            }
                                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Opis wiersza cennika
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
                                        rows={3}
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y"
                                    />
                                </div>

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
                                    DON'T SHOW
                                </label>
                            </>
                        )}

                        {showEditModal && !showCreatePanel && (
                            <label className="inline-flex items-center gap-2 rounded-lg bg-[#F7F9FB] px-3 py-2 text-sm text-[#5A6A7E]">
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
                                DON'T SHOW
                            </label>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Cena (PLN)
                                </label>
                                <input
                                    type="number"
                                    value={showCreatePanel ? createForm.price : editForm.price}
                                    aria-label="Cena (PLN)"
                                    onChange={(event) => {
                                        const nextPrice = parseFloat(event.target.value) || 0;
                                        if (showCreatePanel) {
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
                                            return;
                                        }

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
                                    value={
                                        showCreatePanel
                                            ? createForm.price_text
                                            : editForm.price_text
                                    }
                                    aria-label="Cena (tekst wyświetlany)"
                                    onChange={(event) => {
                                        const nextValue = event.target.value;
                                        setSyncPriceTextWithRates(nextValue.trim().length === 0);
                                        if (showCreatePanel) {
                                            setCreateForm((prev) => ({
                                                ...prev,
                                                price_text: nextValue,
                                                pricing_config: syncBasePricingConfig(
                                                    prev.pricing_config,
                                                    prev.price,
                                                    nextValue
                                                ),
                                            }));
                                            return;
                                        }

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
                            value={
                                showCreatePanel
                                    ? createForm.pricing_config
                                    : editForm.pricing_config
                            }
                            onChange={(pricing_config) =>
                                showCreatePanel
                                    ? setCreateForm((prev) => ({
                                          ...prev,
                                          pricing_config,
                                      }))
                                    : setEditForm((prev) => ({ ...prev, pricing_config }))
                            }
                        />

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
