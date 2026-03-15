import { logger } from '@/lib/client-logger';
import { useState, useEffect, useDeferredValue } from 'react';
import Image from 'next/image';
import {
    adminApi,
    type Procedure,
    type PriceManagerEntry,
    type ExchangeRatesSnapshot,
    type ExchangeRateSettingsSnapshot,
} from '../../services/adminApi';
import DoctorPriceOverridesManager from './DoctorPriceOverridesManager';
import { buildDisplayPriceText } from './pricingDisplay';
import { Trash2, X, Save, Clock, DollarSign, RefreshCw, Search, Filter } from 'lucide-react';

export default function PriceManager() {
    const [procedures, setProcedures] = useState<PriceManagerEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [showBulkUpdate, setShowBulkUpdate] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const deferredSearchQuery = useDeferredValue(searchQuery);
    const [categoryFilter, setCategoryFilter] = useState('');
    const [categories, setCategories] = useState<string[]>([]);
    const [bulkPrices, setBulkPrices] = useState<{ id: number; price: number; name: string }[]>([]);
    const [rateForm, setRateForm] = useState({ eur: '', usd: '' });
    const [ratesMeta, setRatesMeta] = useState<{
        source: string;
        fetchedAt: string | null;
        stale: boolean;
    }>({
        source: 'manual',
        fetchedAt: null,
        stale: false,
    });
    const [savingRates, setSavingRates] = useState(false);
    const [rateSettingsForm, setRateSettingsForm] = useState({
        eurMarginBps: '0',
        usdMarginBps: '0',
    });
    const [savingRateSettings, setSavingRateSettings] = useState(false);
    const [exchangeRatesSnapshot, setExchangeRatesSnapshot] =
        useState<ExchangeRatesSnapshot | null>(null);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [proceduresRes, ratesRes, rateSettingsRes, categoriesRes] = await Promise.all([
                adminApi.getPriceEntries({ limit: 500 }),
                adminApi.getExchangeRates(),
                adminApi.getExchangeRateSettings(),
                adminApi.getPriceCategories(),
            ]);
            setProcedures(proceduresRes.data || []);

            const ratesData = ratesRes.data as ExchangeRatesSnapshot | undefined;
            if (ratesData) {
                setExchangeRatesSnapshot(ratesData);
                setRateForm({
                    eur: ratesData.rates.EUR != null ? String(ratesData.rates.EUR) : '',
                    usd: ratesData.rates.USD != null ? String(ratesData.rates.USD) : '',
                });
                setRatesMeta({
                    source: ratesData.source,
                    fetchedAt: ratesData.fetchedAt,
                    stale: ratesData.stale,
                });
            } else {
                setExchangeRatesSnapshot(null);
            }

            const rateSettingsData = rateSettingsRes.data as
                | ExchangeRateSettingsSnapshot
                | undefined;
            if (rateSettingsData) {
                setRateSettingsForm({
                    eurMarginBps: String(rateSettingsData.settings.EUR.marginBps),
                    usdMarginBps: String(rateSettingsData.settings.USD.marginBps),
                });
            }

            setCategories((categoriesRes.data || []).map((item) => item.category));
        } catch (error) {
            logger.error('Failed to load data:', { error: error });
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Czy na pewno chcesz przenieść ten zabieg do archiwum?')) return;

        try {
            await adminApi.archivePriceEntries({ ids: [id] });
            loadData();
        } catch (error) {
            logger.error('Failed to delete procedure:', { error: error });
            alert('Nie udało się przenieść do archiwum');
        }
    };

    const handlePermanentDelete = async (id: number) => {
        if (
            !confirm('Czy na pewno chcesz TRWALE usunąć ten zabieg? Tej operacji nie można cofnąć.')
        )
            return;

        try {
            await adminApi.permanentlyDeletePriceEntries({ ids: [id] });
            loadData();
        } catch (error) {
            logger.error('Failed to permanently delete procedure:', { error: error });
            alert('Nie udało się trwale usunąć');
        }
    };

    const handleOpenBulkUpdate = () => {
        setBulkPrices(procedures.map((p) => ({ id: p.id, price: p.price, name: p.name })));
        setShowBulkUpdate(true);
    };

    const handleBulkPriceChange = (id: number, newPrice: number) => {
        setBulkPrices((prev) => prev.map((p) => (p.id === id ? { ...p, price: newPrice } : p)));
    };

    const handleBulkUpdate = async () => {
        const updates = bulkPrices
            .filter((bp) => {
                const original = procedures.find((p) => p.id === bp.id);
                return original && original.price !== bp.price;
            })
            .map((bp) => ({
                id: bp.id,
                price: bp.price,
                price_text: buildDisplayPriceText(bp.price, exchangeRatesSnapshot),
            }));

        if (updates.length === 0) {
            alert('Brak zmian do zapisania');
            return;
        }

        try {
            await adminApi.bulkUpdatePriceEntries({ updates });
            setShowBulkUpdate(false);
            loadData();
        } catch (error) {
            logger.error('Failed to bulk update prices:', { error: error });
            alert('Nie udało się zaktualizować cen');
        }
    };

    const doctorPricingProcedures: Procedure[] = procedures.map((entry) => ({
        id: entry.id,
        name: entry.name,
        slug: entry.slug,
        category: entry.category ?? undefined,
        subcategory: entry.subcategory ?? undefined,
        description: entry.description ?? undefined,
        price: entry.price,
        price_text: entry.price_text ?? undefined,
        pricing_config: entry.pricing_config ?? null,
        duration_minutes: entry.duration_minutes,
        image_url: entry.image_url ?? undefined,
        assigned_staff_ids: entry.assigned_staff_ids,
        service_id: entry.service_id ?? undefined,
        service_name: entry.service_name ?? undefined,
        is_active: entry.is_active,
        is_archived: entry.is_archived,
        is_featured: entry.is_featured,
        created_at: entry.created_at,
        updated_at: entry.updated_at,
    }));

    const handleSaveExchangeRates = async () => {
        const eur = Number.parseFloat(rateForm.eur);
        const usd = Number.parseFloat(rateForm.usd);

        if (!Number.isFinite(eur) || eur <= 0 || !Number.isFinite(usd) || usd <= 0) {
            alert('Podaj poprawne dodatnie kursy EUR i USD');
            return;
        }

        setSavingRates(true);
        try {
            const response = await adminApi.updateExchangeRates({
                eur,
                usd,
            });
            const ratesData = response.data as ExchangeRatesSnapshot | undefined;
            if (ratesData) {
                setExchangeRatesSnapshot(ratesData);
                setRateForm({
                    eur: ratesData.rates.EUR != null ? String(ratesData.rates.EUR) : '',
                    usd: ratesData.rates.USD != null ? String(ratesData.rates.USD) : '',
                });
                setRatesMeta({
                    source: ratesData.source,
                    fetchedAt: ratesData.fetchedAt,
                    stale: ratesData.stale,
                });
            }
        } catch (error) {
            logger.error('Failed to update exchange rates:', { error: error });
            alert('Nie udało się zapisać kursów walut');
        } finally {
            setSavingRates(false);
        }
    };

    const handleSaveRateSettings = async () => {
        const eurMarginBps = Number.parseInt(rateSettingsForm.eurMarginBps, 10);
        const usdMarginBps = Number.parseInt(rateSettingsForm.usdMarginBps, 10);

        if (
            !Number.isInteger(eurMarginBps) ||
            eurMarginBps < 0 ||
            eurMarginBps > 5000 ||
            !Number.isInteger(usdMarginBps) ||
            usdMarginBps < 0 ||
            usdMarginBps > 5000
        ) {
            alert('Podaj poprawną marżę w punktach bazowych (0-5000)');
            return;
        }

        setSavingRateSettings(true);
        try {
            await adminApi.updateExchangeRateSettings({
                eur: {
                    marginBps: eurMarginBps,
                    roundingMode: 'HALF_UP',
                    roundingIncrement: 0.01,
                },
                usd: {
                    marginBps: usdMarginBps,
                    roundingMode: 'HALF_UP',
                    roundingIncrement: 0.01,
                },
                source: 'admin-manual',
                reason: 'price-manager-update',
            });

            const ratesResponse = await adminApi.getExchangeRates();
            if (ratesResponse.data) {
                setExchangeRatesSnapshot(ratesResponse.data);
            }
        } catch (error) {
            logger.error('Failed to update exchange rate settings:', { error: error });
            alert('Nie udało się zapisać ustawień marży kursowej');
        } finally {
            setSavingRateSettings(false);
        }
    };

    const filteredProcedures = procedures.filter((p) => {
        const matchesSearch =
            !deferredSearchQuery ||
            p.name.toLowerCase().includes(deferredSearchQuery.toLowerCase()) ||
            p.description?.toLowerCase().includes(deferredSearchQuery.toLowerCase());
        const matchesCategory = !categoryFilter || p.category === categoryFilter;
        return matchesSearch && matchesCategory;
    });

    const groupedProcedures = filteredProcedures.reduce(
        (acc, procedure) => {
            const category = procedure.category || 'Inne';
            if (!acc[category]) acc[category] = [];
            acc[category].push(procedure);
            return acc;
        },
        {} as Record<string, PriceManagerEntry[]>
    );

    if (loading) {
        return (
            <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]"></div>
            </div>
        );
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-[#1A2332]">Zarządzanie cenami lekarzy</h2>
                <div className="flex gap-2">
                    <button
                        onClick={handleOpenBulkUpdate}
                        className="flex items-center gap-2 px-4 py-2 bg-[#F0F4F8] text-[#5A6A7E] rounded-lg hover:bg-[#E8ECF0] transition-colors"
                    >
                        <RefreshCw size={20} /> Aktualizacja zbiorcza
                    </button>
                </div>
            </div>

            {/* Search and Filter */}
            <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-4 mb-6">
                <div className="flex flex-col lg:flex-row lg:items-end gap-4">
                    <div>
                        <h3 className="text-sm font-semibold text-[#1A2332]">
                            Kursy walut (1 PLN)
                        </h3>
                        <p className="text-xs text-[#5A6A7E] mt-1">
                            Źródło: {ratesMeta.source} •{' '}
                            {ratesMeta.fetchedAt
                                ? new Date(ratesMeta.fetchedAt).toLocaleString('pl-PL')
                                : 'brak danych'}
                            {ratesMeta.stale ? ' • dane mogą być nieaktualne' : ''}
                        </p>
                    </div>

                    <div className="flex items-end gap-3">
                        <label className="text-xs text-[#5A6A7E]">
                            EUR
                            <input
                                type="number"
                                min="0"
                                step="0.000001"
                                value={rateForm.eur}
                                onChange={(e) =>
                                    setRateForm((prev) => ({ ...prev, eur: e.target.value }))
                                }
                                className="mt-1 w-36 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                            />
                        </label>

                        <label className="text-xs text-[#5A6A7E]">
                            USD
                            <input
                                type="number"
                                min="0"
                                step="0.000001"
                                value={rateForm.usd}
                                onChange={(e) =>
                                    setRateForm((prev) => ({ ...prev, usd: e.target.value }))
                                }
                                className="mt-1 w-36 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                            />
                        </label>

                        <button
                            onClick={handleSaveExchangeRates}
                            disabled={savingRates}
                            className="h-10 px-4 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50 text-sm"
                        >
                            {savingRates ? 'Zapisywanie...' : 'Zapisz kursy'}
                        </button>
                    </div>

                    <div className="flex items-end gap-3">
                        <label className="text-xs text-[#5A6A7E]">
                            Marża EUR (bps)
                            <input
                                type="number"
                                min="0"
                                max="5000"
                                step="1"
                                value={rateSettingsForm.eurMarginBps}
                                onChange={(e) =>
                                    setRateSettingsForm((prev) => ({
                                        ...prev,
                                        eurMarginBps: e.target.value,
                                    }))
                                }
                                className="mt-1 w-36 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                            />
                        </label>

                        <label className="text-xs text-[#5A6A7E]">
                            Marża USD (bps)
                            <input
                                type="number"
                                min="0"
                                max="5000"
                                step="1"
                                value={rateSettingsForm.usdMarginBps}
                                onChange={(e) =>
                                    setRateSettingsForm((prev) => ({
                                        ...prev,
                                        usdMarginBps: e.target.value,
                                    }))
                                }
                                className="mt-1 w-36 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                            />
                        </label>

                        <button
                            onClick={handleSaveRateSettings}
                            disabled={savingRateSettings}
                            className="h-10 px-4 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50 text-sm"
                        >
                            {savingRateSettings ? 'Zapisywanie...' : 'Zapisz marże'}
                        </button>
                    </div>
                </div>
            </div>

            <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-4 mb-6 flex gap-4">
                <div className="flex-1 relative">
                    <Search
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8FA0B4]"
                    />
                    <input
                        type="text"
                        placeholder="Szukaj zabiegu..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                    />
                </div>
                <div className="relative">
                    <Filter
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8FA0B4]"
                    />
                    <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="pl-10 pr-8 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent appearance-none bg-white"
                    >
                        <option value="">Wszystkie kategorie</option>
                        {categories.map((cat) => (
                            <option key={cat} value={cat}>
                                {cat}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <DoctorPriceOverridesManager
                procedures={doctorPricingProcedures}
                exchangeRatesSnapshot={exchangeRatesSnapshot}
            />

            {/* Procedures by Category */}
            {Object.entries(groupedProcedures).map(([category, categoryProcedures]) => (
                <div key={category} className="mb-8">
                    <h3 className="text-lg font-semibold text-[#5A6A7E] mb-4">{category}</h3>
                    <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] overflow-hidden">
                        <table className="w-full">
                            <thead className="bg-[#F7F9FB]">
                                <tr>
                                    <th className="px-4 py-3 text-left text-sm font-medium text-[#5A6A7E]">
                                        Nazwa
                                    </th>
                                    <th className="px-4 py-3 text-left text-sm font-medium text-[#5A6A7E]">
                                        Podkategoria
                                    </th>
                                    <th className="px-4 py-3 text-center text-sm font-medium text-[#5A6A7E]">
                                        Czas
                                    </th>
                                    <th className="px-4 py-3 text-right text-sm font-medium text-[#5A6A7E]">
                                        Cena (PLN)
                                    </th>
                                    <th className="px-4 py-3 text-left text-sm font-medium text-[#5A6A7E]">
                                        Personel
                                    </th>
                                    <th className="px-4 py-3 text-center text-sm font-medium text-[#5A6A7E]">
                                        Status
                                    </th>
                                    <th className="px-4 py-3 text-right text-sm font-medium text-[#5A6A7E]">
                                        Akcje
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E8ECF0]">
                                {categoryProcedures.map((procedure) => (
                                    <tr key={procedure.id} className="hover:bg-[#F7F9FB]">
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                {procedure.image_url ? (
                                                    <Image
                                                        src={procedure.image_url}
                                                        alt=""
                                                        className="w-10 h-10 rounded-lg object-cover"
                                                        width={40}
                                                        height={40}
                                                        unoptimized
                                                    />
                                                ) : (
                                                    <div className="w-10 h-10 rounded-lg bg-[#EAF1FB] flex items-center justify-center text-[#1D5394] font-bold">
                                                        {procedure.name.charAt(0)}
                                                    </div>
                                                )}
                                                <span className="font-medium text-[#1A2332]">
                                                    {procedure.name}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-[#5A6A7E]">
                                            {procedure.subcategory || '-'}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className="flex items-center justify-center gap-1 text-sm text-[#5A6A7E]">
                                                <Clock size={14} /> {procedure.duration_minutes} min
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <span className="flex items-center justify-end gap-1 text-[#1D5394] font-semibold">
                                                <DollarSign size={14} />{' '}
                                                {procedure.price_text ||
                                                    `${procedure.price.toFixed(2)} PLN`}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-[#5A6A7E]">
                                            {procedure.assigned_staff_ids?.length || 0} osób
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span
                                                className={`px-2 py-1 text-xs rounded-full ${procedure.is_active ? 'bg-[#EAF6EF] text-[#0F7A52]' : 'bg-[#F0F4F8] text-[#5A6A7E]'}`}
                                            >
                                                {procedure.is_active ? 'Aktywny' : 'Nieaktywny'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center justify-end gap-1">
                                                <button
                                                    onClick={() =>
                                                        procedure.is_archived
                                                            ? handlePermanentDelete(procedure.id)
                                                            : handleDelete(procedure.id)
                                                    }
                                                    className={
                                                        procedure.is_archived
                                                            ? 'p-2 text-rose-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors'
                                                            : 'p-2 text-[#8FA0B4] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors'
                                                    }
                                                    title={
                                                        procedure.is_archived
                                                            ? 'Usuń trwale'
                                                            : 'Przenieś do archiwum'
                                                    }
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
                </div>
            ))}

            {filteredProcedures.length === 0 && (
                <div className="text-center py-12 text-[#5A6A7E]">
                    {searchQuery || categoryFilter
                        ? 'Brak wyników dla podanych filtrów'
                        : 'Brak zabiegów.'}
                </div>
            )}

            {/* Bulk Update Modal */}
            {showBulkUpdate && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] w-full max-w-4xl max-h-[92vh] overflow-hidden">
                        <div className="p-6 border-b flex justify-between items-center">
                            <h3 className="text-xl font-bold">Aktualizacja zbiorcza cen</h3>
                            <button
                                onClick={() => setShowBulkUpdate(false)}
                                className="p-2 hover:bg-[#F0F4F8] rounded-lg"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto max-h-[72vh]">
                            <div className="space-y-2">
                                {bulkPrices.map((bp) => {
                                    const original = procedures.find((p) => p.id === bp.id);
                                    const hasChanged = original && original.price !== bp.price;
                                    return (
                                        <div
                                            key={bp.id}
                                            className={`flex items-center justify-between p-3 rounded-lg ${hasChanged ? 'bg-yellow-50' : 'bg-[#F7F9FB]'}`}
                                        >
                                            <span className="font-medium">{bp.name}</span>
                                            <div className="flex items-center gap-2">
                                                {hasChanged && (
                                                    <span className="text-sm text-[#5A6A7E] line-through">
                                                        {original?.price.toFixed(2)}
                                                    </span>
                                                )}
                                                <input
                                                    type="number"
                                                    value={bp.price}
                                                    onChange={(e) =>
                                                        handleBulkPriceChange(
                                                            bp.id,
                                                            parseFloat(e.target.value) || 0
                                                        )
                                                    }
                                                    min="0"
                                                    step="0.01"
                                                    className="w-32 px-3 py-1 border rounded-lg text-right focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                                />
                                                <span className="text-sm text-[#5A6A7E]">PLN</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="p-6 border-t flex justify-end gap-3">
                            <button
                                onClick={() => setShowBulkUpdate(false)}
                                className="px-4 py-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg transition-colors"
                            >
                                Anuluj
                            </button>
                            <button
                                onClick={handleBulkUpdate}
                                className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors"
                            >
                                <Save size={18} /> Zapisz zmiany
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
