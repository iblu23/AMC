'use client';

import { useEffect, useMemo, useState } from 'react';
import {
    adminApi,
    type ExchangeRatesSnapshot,
    type Procedure,
    type ProcedureDoctorPriceOverride,
    type ProcedurePricingConfig,
    type Staff,
} from '@/services/adminApi';
import { formatCurrencyValue } from '@/lib/currency';
import ProcedurePricingConfigEditor, {
    createDefaultPricingConfig,
    syncBasePricingConfig,
} from '@/components/admin/ProcedurePricingConfigEditor';
import { BadgeDollarSign, Edit2, Plus, Save, Search, Trash2, UserRound, X } from 'lucide-react';

interface DoctorPriceOverridesManagerProps {
    procedures: Procedure[];
    exchangeRatesSnapshot: ExchangeRatesSnapshot | null;
}

type SupportedForeignCurrency = 'EUR' | 'USD';

interface DoctorPriceFormState {
    procedure_id: number;
    staff_id: number;
    price: number;
    price_text: string;
    pricing_config: ProcedurePricingConfig;
}

function normalizeRoundingIncrement(roundingIncrement: number): number {
    if (!Number.isFinite(roundingIncrement) || roundingIncrement <= 0) {
        return 0.01;
    }

    return roundingIncrement;
}

function roundAmount(
    amount: number,
    roundingMode: 'HALF_UP' | 'UP' | 'DOWN',
    roundingIncrement: number
): number {
    const increment = normalizeRoundingIncrement(roundingIncrement);
    const scaled = amount / increment;

    if (roundingMode === 'UP') {
        return Math.ceil(scaled) * increment;
    }

    if (roundingMode === 'DOWN') {
        return Math.floor(scaled) * increment;
    }

    return Math.round(scaled) * increment;
}

function convertFromPlnForDisplay(
    amountPln: number,
    currency: SupportedForeignCurrency,
    rates: ExchangeRatesSnapshot
): number | null {
    const rate = rates.effectiveRates[currency] ?? rates.rates[currency];
    if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
        return null;
    }

    const settings = rates.settings[currency];
    const rounded = roundAmount(
        amountPln * rate,
        settings.roundingMode,
        settings.roundingIncrement
    );
    return Math.round(rounded * 100) / 100;
}

function buildDisplayPriceText(
    pricePln: number,
    ratesSnapshot: ExchangeRatesSnapshot | null
): string {
    if (!Number.isFinite(pricePln) || pricePln <= 0) {
        return '';
    }

    const parts: string[] = [formatCurrencyValue(pricePln, 'PLN')];

    if (!ratesSnapshot) {
        return parts.join(' • ');
    }

    const eurPrice = convertFromPlnForDisplay(pricePln, 'EUR', ratesSnapshot);
    if (eurPrice != null) {
        parts.push(formatCurrencyValue(eurPrice, 'EUR'));
    }

    const usdPrice = convertFromPlnForDisplay(pricePln, 'USD', ratesSnapshot);
    if (usdPrice != null) {
        parts.push(formatCurrencyValue(usdPrice, 'USD'));
    }

    return parts.join(' • ');
}

function getProcedureDefaultConfig(
    procedure: Procedure | undefined,
    exchangeRatesSnapshot: ExchangeRatesSnapshot | null
) {
    if (!procedure) {
        return createDefaultPricingConfig(0, '');
    }

    const fallbackPriceText =
        procedure.price_text || buildDisplayPriceText(procedure.price, exchangeRatesSnapshot);

    return syncBasePricingConfig(
        procedure.pricing_config || createDefaultPricingConfig(procedure.price, fallbackPriceText),
        procedure.price,
        fallbackPriceText
    );
}

function createDoctorPriceFormState(
    procedure: Procedure | undefined,
    staffId: number,
    exchangeRatesSnapshot: ExchangeRatesSnapshot | null,
    override?: ProcedureDoctorPriceOverride | null
): DoctorPriceFormState {
    const resolvedProcedureId = override?.procedure_id ?? procedure?.id ?? 0;
    const resolvedStaffId = override?.staff_id ?? staffId;
    const resolvedPrice = override?.price ?? procedure?.price ?? 0;
    const resolvedPriceText =
        override?.price_text ??
        procedure?.price_text ??
        buildDisplayPriceText(resolvedPrice, exchangeRatesSnapshot);

    return {
        procedure_id: resolvedProcedureId,
        staff_id: resolvedStaffId,
        price: resolvedPrice,
        price_text: resolvedPriceText,
        pricing_config:
            override?.pricing_config ||
            syncBasePricingConfig(
                getProcedureDefaultConfig(procedure, exchangeRatesSnapshot),
                resolvedPrice,
                resolvedPriceText
            ),
    };
}

export default function DoctorPriceOverridesManager({
    procedures,
    exchangeRatesSnapshot,
}: DoctorPriceOverridesManagerProps) {
    const [pricingDoctors, setPricingDoctors] = useState<Staff[]>([]);
    const [selectedDoctorId, setSelectedDoctorId] = useState<number>(0);
    const [doctorSearchQuery, setDoctorSearchQuery] = useState('');
    const [doctorOverrides, setDoctorOverrides] = useState<ProcedureDoctorPriceOverride[]>([]);
    const [loadingDoctors, setLoadingDoctors] = useState(true);
    const [loadingOverrides, setLoadingOverrides] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [editingOverride, setEditingOverride] = useState<ProcedureDoctorPriceOverride | null>(
        null
    );
    const [syncPriceTextWithRates, setSyncPriceTextWithRates] = useState(true);
    const [procedureSearchQuery, setProcedureSearchQuery] = useState('');
    const [formData, setFormData] = useState<DoctorPriceFormState>(() =>
        createDoctorPriceFormState(undefined, 0, exchangeRatesSnapshot)
    );

    const filteredDoctors = useMemo(() => {
        const query = doctorSearchQuery.trim().toLowerCase();
        if (!query) {
            return pricingDoctors;
        }

        return pricingDoctors.filter((doctor) => {
            const searchable = `${doctor.name} ${doctor.title || ''} ${doctor.specialization || ''}`;
            return searchable.toLowerCase().includes(query);
        });
    }, [doctorSearchQuery, pricingDoctors]);

    const availableProcedures = useMemo(() => {
        const query = procedureSearchQuery.trim().toLowerCase();
        const blockedProcedureIds = new Set(
            doctorOverrides
                .filter((override) => !editingOverride || override.id !== editingOverride.id)
                .map((override) => override.procedure_id)
        );

        return procedures.filter((procedure) => {
            if (blockedProcedureIds.has(procedure.id)) {
                return false;
            }

            if (!query) {
                return true;
            }

            return `${procedure.name} ${procedure.category || ''} ${procedure.subcategory || ''}`
                .toLowerCase()
                .includes(query);
        });
    }, [doctorOverrides, editingOverride, procedureSearchQuery, procedures]);

    const selectedDoctor = pricingDoctors.find((doctor) => doctor.id === selectedDoctorId) ?? null;
    const selectedProcedure = procedures.find(
        (procedure) => procedure.id === formData.procedure_id
    );

    useEffect(() => {
        const loadDoctors = async () => {
            try {
                const response = await adminApi.getPricingDoctors();
                const doctors = response.data || [];
                setPricingDoctors(doctors);
                setSelectedDoctorId((current) => current || doctors[0]?.id || 0);
            } catch (error) {
                console.error('Failed to load pricing doctors:', error);
            } finally {
                setLoadingDoctors(false);
            }
        };

        void loadDoctors();
    }, []);

    useEffect(() => {
        if (!selectedDoctorId) {
            setDoctorOverrides([]);
            return;
        }

        const loadOverrides = async () => {
            setLoadingOverrides(true);
            try {
                const response = await adminApi.getProcedureDoctorPrices({
                    staffId: selectedDoctorId,
                });
                setDoctorOverrides(response.data || []);
            } catch (error) {
                console.error('Failed to load doctor price overrides:', error);
            } finally {
                setLoadingOverrides(false);
            }
        };

        void loadOverrides();
    }, [selectedDoctorId]);

    useEffect(() => {
        if (!showForm || !syncPriceTextWithRates) {
            return;
        }

        setFormData((prev) => {
            const nextPriceText = buildDisplayPriceText(prev.price, exchangeRatesSnapshot);
            if (prev.price_text === nextPriceText) {
                return prev;
            }

            return {
                ...prev,
                price_text: nextPriceText,
                pricing_config: syncBasePricingConfig(
                    prev.pricing_config,
                    prev.price,
                    nextPriceText
                ),
            };
        });
    }, [exchangeRatesSnapshot, showForm, syncPriceTextWithRates, formData.price]);

    const openCreateForm = () => {
        if (!selectedDoctorId) {
            alert('Wybierz lekarza, aby dodać cenę indywidualną.');
            return;
        }

        const firstAvailableProcedure = availableProcedures[0];
        setEditingOverride(null);
        setSyncPriceTextWithRates(true);
        setProcedureSearchQuery('');
        setFormData(
            createDoctorPriceFormState(
                firstAvailableProcedure,
                selectedDoctorId,
                exchangeRatesSnapshot
            )
        );
        setShowForm(true);
    };

    const openEditForm = (override: ProcedureDoctorPriceOverride) => {
        const procedure = procedures.find((item) => item.id === override.procedure_id);
        setEditingOverride(override);
        setSyncPriceTextWithRates(false);
        setProcedureSearchQuery('');
        setFormData(
            createDoctorPriceFormState(
                procedure,
                override.staff_id,
                exchangeRatesSnapshot,
                override
            )
        );
        setShowForm(true);
    };

    const handleProcedureChange = (procedureId: number) => {
        const procedure = procedures.find((item) => item.id === procedureId);
        if (!procedure) {
            return;
        }

        const fallbackPriceText =
            procedure.price_text || buildDisplayPriceText(procedure.price, exchangeRatesSnapshot);

        setSyncPriceTextWithRates(!editingOverride);
        setFormData((prev) => ({
            ...prev,
            procedure_id: procedure.id,
            price: editingOverride ? prev.price : procedure.price,
            price_text: editingOverride ? prev.price_text : fallbackPriceText,
            pricing_config: editingOverride
                ? prev.pricing_config
                : syncBasePricingConfig(
                      getProcedureDefaultConfig(procedure, exchangeRatesSnapshot),
                      procedure.price,
                      fallbackPriceText
                  ),
        }));
    };

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();

        if (!formData.staff_id || !formData.procedure_id) {
            alert('Wybierz lekarza i zabieg.');
            return;
        }

        setSaving(true);

        try {
            const payload = {
                staff_id: formData.staff_id,
                procedure_id: formData.procedure_id,
                price: formData.price,
                price_text: formData.price_text,
                pricing_config: formData.pricing_config,
            };

            if (editingOverride) {
                await adminApi.updateProcedureDoctorPrice(editingOverride.id, payload);
            } else {
                await adminApi.createProcedureDoctorPrice(payload);
            }

            const response = await adminApi.getProcedureDoctorPrices({
                staffId: formData.staff_id,
            });
            setDoctorOverrides(response.data || []);
            setSelectedDoctorId(formData.staff_id);
            setShowForm(false);
        } catch (error) {
            console.error('Failed to save doctor price override:', error);
            alert(
                error instanceof Error && error.message
                    ? error.message
                    : 'Nie udało się zapisać ceny indywidualnej.'
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (override: ProcedureDoctorPriceOverride) => {
        if (!confirm(`Usunąć cenę indywidualną dla ${override.staff_name}?`)) {
            return;
        }

        try {
            await adminApi.deleteProcedureDoctorPrice(override.id);
            setDoctorOverrides((current) => current.filter((item) => item.id !== override.id));
        } catch (error) {
            console.error('Failed to delete doctor price override:', error);
            alert('Nie udało się usunąć ceny indywidualnej.');
        }
    };

    if (loadingDoctors) {
        return (
            <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-6 mb-6">
                <div className="flex justify-center py-6">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-6 mb-6">
            <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 mb-5">
                <div>
                    <h3 className="text-lg font-semibold text-[#1A2332] flex items-center gap-2">
                        <BadgeDollarSign size={20} className="text-[#1D5394]" />
                        Ceny indywidualne dla lekarzy
                    </h3>
                    <p className="text-sm text-[#5A6A7E] mt-1">
                        Nadpisz cenę domyślną dla wybranego lekarza i zabiegu. Ceny lekarza mają
                        priorytet w kalkulacji wycen.
                    </p>
                </div>

                <button
                    onClick={openCreateForm}
                    disabled={!selectedDoctorId || availableProcedures.length === 0}
                    className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50"
                >
                    <Plus size={18} /> Dodaj cenę indywidualną
                </button>
            </div>

            <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr] mb-5">
                <div className="relative">
                    <Search
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8FA0B4]"
                    />
                    <input
                        type="text"
                        value={doctorSearchQuery}
                        onChange={(event) => setDoctorSearchQuery(event.target.value)}
                        placeholder="Szukaj lekarza po imieniu, tytule lub specjalizacji..."
                        className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                    />
                </div>

                <div className="relative">
                    <UserRound
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8FA0B4]"
                    />
                    <select
                        value={selectedDoctorId}
                        onChange={(event) => setSelectedDoctorId(Number(event.target.value) || 0)}
                        className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent bg-white"
                    >
                        <option value={0}>Wybierz lekarza</option>
                        {filteredDoctors.map((doctor) => (
                            <option key={doctor.id} value={doctor.id}>
                                {doctor.name} — {doctor.title}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {selectedDoctor ? (
                <div className="mb-4 rounded-xl border border-[#E8ECF0] bg-[#F7F9FB] px-4 py-3 flex flex-wrap items-center gap-3">
                    <span className="text-sm font-medium text-[#1A2332]">Wybrany lekarz:</span>
                    <span className="text-sm text-[#1D5394] font-semibold">
                        {selectedDoctor.name}
                    </span>
                    <span className="text-sm text-[#5A6A7E]">{selectedDoctor.title}</span>
                </div>
            ) : null}

            {loadingOverrides ? (
                <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]"></div>
                </div>
            ) : !selectedDoctorId ? (
                <div className="text-center py-10 text-[#5A6A7E]">
                    Wybierz lekarza z listy, aby zobaczyć jego ceny indywidualne.
                </div>
            ) : doctorOverrides.length === 0 ? (
                <div className="text-center py-10 text-[#5A6A7E]">
                    Ten lekarz nie ma jeszcze przypisanych indywidualnych cen.
                </div>
            ) : (
                <div className="overflow-hidden rounded-xl border border-[#E8ECF0]">
                    <table className="w-full">
                        <thead className="bg-[#F7F9FB]">
                            <tr>
                                <th className="px-4 py-3 text-left text-sm font-medium text-[#5A6A7E]">
                                    Zabieg
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-[#5A6A7E]">
                                    Lekarz
                                </th>
                                <th className="px-4 py-3 text-right text-sm font-medium text-[#5A6A7E]">
                                    Cena domyślna
                                </th>
                                <th className="px-4 py-3 text-right text-sm font-medium text-[#5A6A7E]">
                                    Cena indywidualna
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-[#5A6A7E]">
                                    Ostatnia zmiana
                                </th>
                                <th className="px-4 py-3 text-right text-sm font-medium text-[#5A6A7E]">
                                    Akcje
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E8ECF0] bg-white">
                            {doctorOverrides.map((override) => (
                                <tr key={override.id} className="hover:bg-[#F7F9FB]">
                                    <td className="px-4 py-3">
                                        <div className="font-medium text-[#1A2332]">
                                            {override.procedure_name}
                                        </div>
                                        <div className="text-xs text-[#5A6A7E]">
                                            {override.procedure_category || 'Bez kategorii'}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-sm text-[#5A6A7E]">
                                        <div className="font-medium text-[#1A2332]">
                                            {override.staff_name}
                                        </div>
                                        <div>{override.staff_title || 'Lekarz'}</div>
                                    </td>
                                    <td className="px-4 py-3 text-right text-sm text-[#5A6A7E]">
                                        {override.default_price_text ||
                                            (override.default_price != null
                                                ? formatCurrencyValue(override.default_price, 'PLN')
                                                : '—')}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <div className="font-semibold text-[#1D5394]">
                                            {override.price_text ||
                                                formatCurrencyValue(override.price, 'PLN')}
                                        </div>
                                        <div className="text-xs text-[#0F7A52]">
                                            Nadpisuje cenę domyślną
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-sm text-[#5A6A7E]">
                                        {new Date(override.updated_at).toLocaleString('pl-PL')}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-end gap-1">
                                            <button
                                                onClick={() => openEditForm(override)}
                                                className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors"
                                                title="Edytuj cenę indywidualną"
                                            >
                                                <Edit2 size={18} />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(override)}
                                                className="p-2 text-[#8FA0B4] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                title="Usuń cenę indywidualną"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {showForm ? (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] w-full max-w-5xl max-h-[95vh] overflow-y-auto">
                        <div className="p-6 border-b flex justify-between items-center sticky top-0 bg-white z-10">
                            <h3 className="text-xl font-bold text-[#1A2332]">
                                {editingOverride
                                    ? 'Edytuj cenę indywidualną lekarza'
                                    : 'Nowa cena indywidualna lekarza'}
                            </h3>
                            <button
                                onClick={() => setShowForm(false)}
                                className="p-2 hover:bg-[#F0F4F8] rounded-lg"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-5">
                            <div className="grid gap-4 md:grid-cols-2">
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Lekarz *
                                    </label>
                                    <select
                                        value={formData.staff_id}
                                        onChange={(event) => {
                                            const nextStaffId = Number(event.target.value) || 0;
                                            setFormData((prev) => ({
                                                ...prev,
                                                staff_id: nextStaffId,
                                            }));
                                        }}
                                        required
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent bg-white"
                                    >
                                        <option value={0}>Wybierz lekarza</option>
                                        {pricingDoctors.map((doctor) => (
                                            <option key={doctor.id} value={doctor.id}>
                                                {doctor.name} — {doctor.title}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Szukaj zabiegu
                                    </label>
                                    <div className="relative">
                                        <Search
                                            size={18}
                                            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8FA0B4]"
                                        />
                                        <input
                                            type="text"
                                            value={procedureSearchQuery}
                                            onChange={(event) =>
                                                setProcedureSearchQuery(event.target.value)
                                            }
                                            placeholder="Filtruj listę zabiegów..."
                                            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                        />
                                    </div>
                                </div>

                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Zabieg *
                                    </label>
                                    <select
                                        value={formData.procedure_id}
                                        onChange={(event) =>
                                            handleProcedureChange(Number(event.target.value) || 0)
                                        }
                                        required
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent bg-white"
                                    >
                                        <option value={0}>Wybierz zabieg</option>
                                        {availableProcedures.map((procedure) => (
                                            <option key={procedure.id} value={procedure.id}>
                                                {procedure.name} —{' '}
                                                {procedure.category || 'Bez kategorii'}
                                            </option>
                                        ))}
                                        {editingOverride &&
                                        selectedProcedure &&
                                        !availableProcedures.some(
                                            (item) => item.id === selectedProcedure.id
                                        ) ? (
                                            <option value={selectedProcedure.id}>
                                                {selectedProcedure.name} —{' '}
                                                {selectedProcedure.category || 'Bez kategorii'}
                                            </option>
                                        ) : null}
                                    </select>
                                </div>
                            </div>

                            {selectedProcedure ? (
                                <div className="rounded-xl border border-[#E8ECF0] bg-[#F7F9FB] px-4 py-3 text-sm text-[#5A6A7E]">
                                    <div className="font-medium text-[#1A2332] mb-1">
                                        Cena domyślna zabiegu
                                    </div>
                                    <div>
                                        {selectedProcedure.price_text ||
                                            formatCurrencyValue(selectedProcedure.price, 'PLN')}
                                    </div>
                                </div>
                            ) : null}

                            <div className="grid gap-4 md:grid-cols-2">
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Cena indywidualna (PLN) *
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={formData.price}
                                        onChange={(event) => {
                                            const nextPrice =
                                                Number.parseFloat(event.target.value) || 0;
                                            setFormData((prev) => ({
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
                                        required
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Cena indywidualna (tekst)
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.price_text}
                                        onChange={(event) => {
                                            const nextValue = event.target.value;
                                            const shouldAutoSync = nextValue.trim().length === 0;
                                            setSyncPriceTextWithRates(shouldAutoSync);
                                            setFormData((prev) => ({
                                                ...prev,
                                                price_text: nextValue,
                                                pricing_config: syncBasePricingConfig(
                                                    prev.pricing_config,
                                                    prev.price,
                                                    nextValue
                                                ),
                                            }));
                                        }}
                                        placeholder="np. 12 900 PLN • konsultacja w cenie"
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                            </div>

                            <ProcedurePricingConfigEditor
                                value={formData.pricing_config}
                                onChange={(pricing_config) =>
                                    setFormData((prev) => ({
                                        ...prev,
                                        pricing_config,
                                    }))
                                }
                            />

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    className="px-4 py-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg transition-colors"
                                >
                                    Anuluj
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50"
                                >
                                    <Save size={18} />
                                    {saving ? 'Zapisywanie...' : 'Zapisz cenę indywidualną'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
