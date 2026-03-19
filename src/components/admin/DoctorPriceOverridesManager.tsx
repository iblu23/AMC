'use client';
import { logger } from '@/lib/client-logger';

import { useEffect, useMemo, useState } from 'react';
import {
    adminApi,
    AdminApiError,
    type ExchangeRatesSnapshot,
    type Procedure,
    type ProcedureDoctorPriceOverride,
    type ProcedurePricingConfig,
    type Staff,
} from '@/services/adminApi';
import { formatCurrencyValue } from '@/lib/currency';
import { ADMIN_MODAL_HEADER_P6_CLASS } from '@/components/admin/sharedClasses';
import ProcedurePricingConfigEditor, {
    createDefaultPricingConfig,
    syncBasePricingConfig,
} from '@/components/admin/ProcedurePricingConfigEditor';
import { buildDisplayPriceText } from '@/components/admin/pricingDisplay';
import { BadgeDollarSign, Edit2, Plus, Save, Search, Trash2, UserRound, X } from 'lucide-react';

interface DoctorPriceOverridesManagerProps {
    procedures: Procedure[];
    exchangeRatesSnapshot: ExchangeRatesSnapshot | null;
}

interface DoctorPriceFormState {
    procedure_id: number;
    staff_id: number;
    price: number;
    price_text: string;
    pricing_config: ProcedurePricingConfig;
    price_mode: 'exact' | 'range';
    price_range_min: number | null;
    price_range_max: number | null;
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
    doctorPrice?: ProcedureDoctorPriceOverride | null
): DoctorPriceFormState {
    const resolvedProcedureId = doctorPrice?.procedure_id ?? procedure?.id ?? 0;
    const resolvedStaffId = doctorPrice?.staff_id ?? staffId;
    const resolvedPrice = doctorPrice?.price ?? procedure?.price ?? 0;
    const resolvedPriceText =
        doctorPrice?.price_text ??
        procedure?.price_text ??
        buildDisplayPriceText(resolvedPrice, exchangeRatesSnapshot);

    return {
        procedure_id: resolvedProcedureId,
        staff_id: resolvedStaffId,
        price: resolvedPrice,
        price_text: resolvedPriceText,
        pricing_config:
            doctorPrice?.pricing_config ||
            syncBasePricingConfig(
                getProcedureDefaultConfig(procedure, exchangeRatesSnapshot),
                resolvedPrice,
                resolvedPriceText
            ),
        price_mode: doctorPrice?.price_mode ?? 'exact',
        price_range_min: doctorPrice?.price_range_min ?? null,
        price_range_max: doctorPrice?.price_range_max ?? null,
    };
}

export default function DoctorPriceOverridesManager({
    procedures,
    exchangeRatesSnapshot,
}: DoctorPriceOverridesManagerProps) {
    const [pricingDoctors, setPricingDoctors] = useState<Staff[]>([]);
    const [selectedDoctorId, setSelectedDoctorId] = useState<number>(0);
    const [doctorSearchQuery, setDoctorSearchQuery] = useState('');
    const [doctorPrices, setDoctorPrices] = useState<ProcedureDoctorPriceOverride[]>([]);
    const [loadingDoctors, setLoadingDoctors] = useState(true);
    const [loadingDoctorPrices, setLoadingDoctorPrices] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [editingDoctorPrice, setEditingDoctorPrice] =
        useState<ProcedureDoctorPriceOverride | null>(null);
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
        const blockedIds = new Set(
            doctorPrices
                .filter(
                    (doctorPrice) => !editingDoctorPrice || doctorPrice.id !== editingDoctorPrice.id
                )
                .flatMap((doctorPrice) => [
                    doctorPrice.procedure_id,
                    doctorPrice.price_catalog_entry_id,
                ])
        );

        return procedures.filter((procedure) => {
            if (blockedIds.has(procedure.id)) {
                return false;
            }

            if (!query) {
                return true;
            }

            return `${procedure.name} ${procedure.category || ''} ${procedure.subcategory || ''}`
                .toLowerCase()
                .includes(query);
        });
    }, [doctorPrices, editingDoctorPrice, procedureSearchQuery, procedures]);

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
                logger.error('Failed to load pricing doctors:', { error: error });
            } finally {
                setLoadingDoctors(false);
            }
        };

        void loadDoctors();
    }, []);

    useEffect(() => {
        if (!selectedDoctorId) {
            setDoctorPrices([]);
            return;
        }

        const loadDoctorPrices = async () => {
            setLoadingDoctorPrices(true);
            try {
                const response = await adminApi.getProcedureDoctorPrices({
                    staffId: selectedDoctorId,
                });
                setDoctorPrices(response.data || []);
            } catch (error) {
                logger.error('Failed to load doctor price overrides:', { error: error });
            } finally {
                setLoadingDoctorPrices(false);
            }
        };

        void loadDoctorPrices();
    }, [selectedDoctorId]);

    useEffect(() => {
        if (!showForm || !syncPriceTextWithRates) {
            return;
        }

        setFormData((prev) => {
            const hasRangeDisplayMode = prev.pricing_config?.displayMode === 'from';
            const hasExistingRangeLikeText =
                typeof prev.price_text === 'string' &&
                (prev.price_text.includes('–') || prev.price_text.includes('-'));

            if (hasRangeDisplayMode && hasExistingRangeLikeText) {
                return prev;
            }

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
            alert('Wybierz lekarza, aby dodać cenę lekarza.');
            return;
        }

        const firstAvailableProcedure = availableProcedures[0];
        setEditingDoctorPrice(null);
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

    const openEditForm = (doctorPrice: ProcedureDoctorPriceOverride) => {
        const procedure = procedures.find((item) => item.id === doctorPrice.procedure_id);
        setEditingDoctorPrice(doctorPrice);
        setSyncPriceTextWithRates(false);
        setProcedureSearchQuery('');
        setFormData(
            createDoctorPriceFormState(
                procedure,
                doctorPrice.staff_id,
                exchangeRatesSnapshot,
                doctorPrice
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

        setSyncPriceTextWithRates(!editingDoctorPrice);
        setFormData((prev) => ({
            ...prev,
            procedure_id: procedure.id,
            price: editingDoctorPrice ? prev.price : procedure.price,
            price_text: editingDoctorPrice ? prev.price_text : fallbackPriceText,
            pricing_config: editingDoctorPrice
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

        if (
            formData.price_mode === 'range' &&
            formData.price_range_min != null &&
            formData.price_range_max != null &&
            formData.price_range_min > formData.price_range_max
        ) {
            alert('Zakres cenowy jest nieprawidłowy: wartość „od" nie może być większa niż „do".');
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
                price_mode: formData.price_mode,
                price_range_min: formData.price_mode === 'range' ? formData.price_range_min : null,
                price_range_max: formData.price_mode === 'range' ? formData.price_range_max : null,
            };

            if (editingDoctorPrice) {
                await adminApi.updateProcedureDoctorPrice(editingDoctorPrice.id, payload);
            } else {
                try {
                    await adminApi.createProcedureDoctorPrice(payload);
                } catch (createError) {
                    if (
                        createError instanceof AdminApiError &&
                        createError.status === 409 &&
                        createError.message.includes('already has a custom price')
                    ) {
                        const existingRes = await adminApi.getProcedureDoctorPrices({
                            staffId: formData.staff_id,
                            procedureId: formData.procedure_id,
                        });
                        const existing = (existingRes.data ?? [])[0];
                        if (existing) {
                            openEditForm(existing);
                            return;
                        }
                    }
                    throw createError;
                }
            }

            const response = await adminApi.getProcedureDoctorPrices({
                staffId: formData.staff_id,
            });
            setDoctorPrices(response.data || []);
            setSelectedDoctorId(formData.staff_id);
            setShowForm(false);
        } catch (error) {
            logger.error('Failed to save doctor price override:', { error: error });
            alert(
                error instanceof Error && error.message
                    ? error.message
                    : 'Nie udało się zapisać ceny lekarza.'
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (doctorPrice: ProcedureDoctorPriceOverride) => {
        if (!confirm(`Usunąć cenę lekarza dla ${doctorPrice.staff_name}?`)) {
            return;
        }

        try {
            await adminApi.deleteProcedureDoctorPrice(doctorPrice.id);
            setDoctorPrices((current) => current.filter((item) => item.id !== doctorPrice.id));
        } catch (error) {
            logger.error('Failed to delete doctor price override:', { error: error });
            alert('Nie udało się usunąć ceny lekarza.');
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
                        Ceny lekarzy
                    </h3>
                    <p className="text-sm text-[#5A6A7E] mt-1">
                        Zarządzaj cenami przypisanymi do lekarzy dla poszczególnych zabiegów.
                    </p>
                </div>

                <button
                    onClick={openCreateForm}
                    disabled={!selectedDoctorId || availableProcedures.length === 0}
                    className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50"
                >
                    <Plus size={18} /> Dodaj cenę lekarza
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

            {loadingDoctorPrices ? (
                <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]"></div>
                </div>
            ) : !selectedDoctorId ? (
                <div className="text-center py-10 text-[#5A6A7E]">
                    Wybierz lekarza z listy, aby zobaczyć jego ceny.
                </div>
            ) : doctorPrices.length === 0 ? (
                <div className="text-center py-10 text-[#5A6A7E]">
                    Ten lekarz nie ma jeszcze przypisanych cen.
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
                                    Cena bazowa
                                </th>
                                <th className="px-4 py-3 text-right text-sm font-medium text-[#5A6A7E]">
                                    Cena lekarza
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
                            {doctorPrices.map((doctorPrice) => (
                                <tr key={doctorPrice.id} className="hover:bg-[#F7F9FB]">
                                    <td className="px-4 py-3">
                                        <div className="font-medium text-[#1A2332]">
                                            {doctorPrice.procedure_name}
                                        </div>
                                        <div className="text-xs text-[#5A6A7E]">
                                            {doctorPrice.procedure_category || 'Bez kategorii'}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-sm text-[#5A6A7E]">
                                        <div className="font-medium text-[#1A2332]">
                                            {doctorPrice.staff_name}
                                        </div>
                                        <div>{doctorPrice.staff_title || 'Lekarz'}</div>
                                    </td>
                                    <td className="px-4 py-3 text-right text-sm text-[#5A6A7E]">
                                        {doctorPrice.default_price_text ||
                                            (doctorPrice.default_price != null
                                                ? formatCurrencyValue(
                                                      doctorPrice.default_price,
                                                      'PLN'
                                                  )
                                                : '—')}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <div className="font-semibold text-[#1D5394]">
                                            {doctorPrice.price_mode === 'range' &&
                                            doctorPrice.price_range_min != null &&
                                            doctorPrice.price_range_max != null
                                                ? `${formatCurrencyValue(doctorPrice.price_range_min, 'PLN')} – ${formatCurrencyValue(doctorPrice.price_range_max, 'PLN')}`
                                                : doctorPrice.price_text ||
                                                  formatCurrencyValue(doctorPrice.price, 'PLN')}
                                        </div>
                                        <div className="text-xs text-[#0F7A52]">
                                            Cena przypisana lekarzowi
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-sm text-[#5A6A7E]">
                                        {new Date(doctorPrice.updated_at).toLocaleString('pl-PL')}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-end gap-1">
                                            <button
                                                onClick={() => openEditForm(doctorPrice)}
                                                className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors"
                                                title="Edytuj cenę lekarza"
                                            >
                                                <Edit2 size={18} />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(doctorPrice)}
                                                className="p-2 text-[#8FA0B4] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                title="Usuń cenę lekarza"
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
                        <div className={`${ADMIN_MODAL_HEADER_P6_CLASS} bg-white`}>
                            <h3 className="text-xl font-bold text-[#1A2332]">
                                {editingDoctorPrice ? 'Edytuj cenę lekarza' : 'Nowa cena lekarza'}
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
                                        {editingDoctorPrice &&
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
                                        Cena bazowa zabiegu
                                    </div>
                                    <div>
                                        {selectedProcedure.price_text ||
                                            formatCurrencyValue(selectedProcedure.price, 'PLN')}
                                    </div>
                                </div>
                            ) : null}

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
                                                setFormData((prev) => ({
                                                    ...prev,
                                                    price_mode: m,
                                                    price_range_min:
                                                        m === 'range' ? prev.price_range_min : null,
                                                    price_range_max:
                                                        m === 'range' ? prev.price_range_max : null,
                                                }))
                                            }
                                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                                                formData.price_mode === m
                                                    ? 'bg-[#1D5394] text-white'
                                                    : 'bg-[#F0F4F8] text-[#5A6A7E] hover:bg-[#E8ECF0]'
                                            }`}
                                        >
                                            {m === 'exact' ? 'Cena dokładna' : 'Zakres cenowy'}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {formData.price_mode === 'exact' ? (
                                <div className="grid gap-4 md:grid-cols-2">
                                    <div>
                                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                            Cena lekarza (PLN) *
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
                                            Cena lekarza (tekst)
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.price_text}
                                            onChange={(event) => {
                                                const nextValue = event.target.value;
                                                const shouldAutoSync =
                                                    nextValue.trim().length === 0;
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
                            ) : (
                                <div className="space-y-4">
                                    <div className="grid gap-4 md:grid-cols-3">
                                        <div>
                                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                                Cena bazowa (PLN) *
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
                                                        pricing_config: syncBasePricingConfig(
                                                            prev.pricing_config,
                                                            nextPrice,
                                                            prev.price_text
                                                        ),
                                                    }));
                                                }}
                                                required
                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                                Zakres od (PLN)
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={formData.price_range_min ?? ''}
                                                onChange={(event) =>
                                                    setFormData((prev) => ({
                                                        ...prev,
                                                        price_range_min:
                                                            event.target.value === ''
                                                                ? null
                                                                : Number(event.target.value),
                                                    }))
                                                }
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
                                                min="0"
                                                step="0.01"
                                                value={formData.price_range_max ?? ''}
                                                onChange={(event) =>
                                                    setFormData((prev) => ({
                                                        ...prev,
                                                        price_range_max:
                                                            event.target.value === ''
                                                                ? null
                                                                : Number(event.target.value),
                                                    }))
                                                }
                                                placeholder="np. 8000"
                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                            Cena lekarza (tekst)
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.price_text}
                                            onChange={(event) => {
                                                const nextValue = event.target.value;
                                                const shouldAutoSync =
                                                    nextValue.trim().length === 0;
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
                                            placeholder="np. 5 000 – 8 000 zł"
                                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                        />
                                        <p className="text-xs text-[#8FA0B4] mt-1">
                                            Jeśli puste, tekst zostanie wygenerowany automatycznie z
                                            zakresu
                                        </p>
                                    </div>
                                </div>
                            )}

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
                                    {saving ? 'Zapisywanie...' : 'Zapisz cenę lekarza'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
