import { useState, useEffect, useDeferredValue } from 'react';
import Image from 'next/image';
import {
    adminApi,
    type Procedure,
    type PriceHistory,
    type Staff,
    type ExchangeRatesSnapshot,
    type ExchangeRateSettingsSnapshot,
} from '../../services/adminApi';
import { generateSeoSlug } from '../../lib/procedureSeo';
import { formatCurrencyValue } from '../../lib/currency';
import ProcedurePricingConfigEditor, {
    createDefaultPricingConfig,
    syncBasePricingConfig,
} from './ProcedurePricingConfigEditor';
import DoctorPriceOverridesManager from './DoctorPriceOverridesManager';
import {
    Plus,
    Edit2,
    Trash2,
    X,
    Save,
    Upload,
    Clock,
    DollarSign,
    History,
    RefreshCw,
    Search,
    Filter,
} from 'lucide-react';

type SupportedForeignCurrency = 'EUR' | 'USD';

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

export default function PriceManager() {
    const [procedures, setProcedures] = useState<Procedure[]>([]);
    const [staff, setStaff] = useState<Staff[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [showHistory, setShowHistory] = useState(false);
    const [showBulkUpdate, setShowBulkUpdate] = useState(false);
    const [editingProcedure, setEditingProcedure] = useState<Procedure | null>(null);
    const [selectedProcedure, setSelectedProcedure] = useState<Procedure | null>(null);
    const [priceHistory, setPriceHistory] = useState<PriceHistory[]>([]);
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
    const [syncPriceTextWithRates, setSyncPriceTextWithRates] = useState(true);

    const [formData, setFormData] = useState({
        name: '',
        category: '',
        subcategory: '',
        description: '',
        requirements: '',
        preparations: '',
        contraindications: '',
        adverse_events: '',
        price: 0,
        price_text: '',
        pricing_config: createDefaultPricingConfig(0, ''),
        duration_minutes: 60,
        staff_ids: [] as number[],
    });
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    useEffect(() => {
        if (!syncPriceTextWithRates) {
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
    }, [exchangeRatesSnapshot, syncPriceTextWithRates, formData.price]);

    const loadData = async () => {
        try {
            const [proceduresRes, staffRes, ratesRes, rateSettingsRes] = await Promise.all([
                adminApi.getProcedures({ activeOnly: true }),
                adminApi.getStaff(false),
                adminApi.getExchangeRates(),
                adminApi.getExchangeRateSettings(),
            ]);
            setProcedures(proceduresRes.data || []);
            setStaff(staffRes.data || []);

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

            const uniqueCategories = [
                ...new Set((proceduresRes.data || []).map((p) => p.category).filter(Boolean)),
            ] as string[];
            setCategories(uniqueCategories);
        } catch (error) {
            console.error('Failed to load data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (procedure: Procedure) => {
        setSyncPriceTextWithRates(false);
        setEditingProcedure(procedure);
        setFormData({
            name: procedure.name,
            category: procedure.category || '',
            subcategory: procedure.subcategory || '',
            description: procedure.description || '',
            requirements: procedure.requirements || '',
            preparations: procedure.preparations || '',
            contraindications: procedure.contraindications || '',
            adverse_events: procedure.adverse_events || '',
            price: procedure.price,
            price_text: procedure.price_text || '',
            pricing_config:
                procedure.pricing_config ||
                createDefaultPricingConfig(procedure.price, procedure.price_text || ''),
            duration_minutes: procedure.duration_minutes,
            staff_ids: procedure.assigned_staff_ids || procedure.staff_ids || [],
        });
        setImagePreview(procedure.image_url || null);
        setShowForm(true);
    };

    const handleNew = () => {
        setSyncPriceTextWithRates(true);
        setEditingProcedure(null);
        setFormData({
            name: '',
            category: '',
            subcategory: '',
            description: '',
            requirements: '',
            preparations: '',
            contraindications: '',
            adverse_events: '',
            price: 0,
            price_text: '',
            pricing_config: createDefaultPricingConfig(0, ''),
            duration_minutes: 60,
            staff_ids: [],
        });
        setImageFile(null);
        setImagePreview(null);
        setShowForm(true);
    };

    const handleViewHistory = async (procedure: Procedure) => {
        setSelectedProcedure(procedure);
        try {
            const response = await adminApi.getPriceHistory(procedure.id);
            setPriceHistory(response.data || []);
            setShowHistory(true);
        } catch (error) {
            console.error('Failed to load price history:', error);
        }
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);

        try {
            const data = new FormData();
            data.append('name', formData.name);
            data.append('category', formData.category);
            data.append('subcategory', formData.subcategory);
            data.append('description', formData.description);
            data.append('requirements', formData.requirements);
            data.append('preparations', formData.preparations);
            data.append('contraindications', formData.contraindications);
            data.append('adverse_events', formData.adverse_events);
            data.append('price', String(formData.price));
            data.append('price_text', formData.price_text);
            data.append('pricing_config', JSON.stringify(formData.pricing_config));
            data.append('duration_minutes', String(formData.duration_minutes));
            data.append('staff_ids', JSON.stringify(formData.staff_ids));
            const resolvedSlug = editingProcedure?.slug || generateSeoSlug(formData.name);
            if (resolvedSlug) {
                data.append('slug', resolvedSlug);
            }
            if (imageFile) {
                data.append('image', imageFile);
            }

            if (editingProcedure) {
                await adminApi.updateProcedure(editingProcedure.id, data);
            } else {
                await adminApi.createProcedure(data);
            }

            setShowForm(false);
            loadData();
        } catch (error) {
            console.error('Failed to save procedure:', error);
            const message =
                error instanceof Error && error.message ? error.message : 'Nie udało się zapisać';
            alert(message);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Czy na pewno chcesz usunąć ten zabieg?')) return;

        try {
            await adminApi.deleteProcedure(id);
            loadData();
        } catch (error) {
            console.error('Failed to delete procedure:', error);
            alert('Nie udało się usunąć');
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
            .map((bp) => ({ id: bp.id, price: bp.price }));

        if (updates.length === 0) {
            alert('Brak zmian do zapisania');
            return;
        }

        try {
            await adminApi.bulkUpdatePrices(updates);
            setShowBulkUpdate(false);
            loadData();
        } catch (error) {
            console.error('Failed to bulk update prices:', error);
            alert('Nie udało się zaktualizować cen');
        }
    };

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
                source: 'admin-manual',
            });

            const ratesData = response.data;
            if (ratesData) {
                setExchangeRatesSnapshot(ratesData);
                setRatesMeta({
                    source: ratesData.source,
                    fetchedAt: ratesData.fetchedAt,
                    stale: ratesData.stale,
                });
            }
        } catch (error) {
            console.error('Failed to update exchange rates:', error);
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
            console.error('Failed to update exchange rate settings:', error);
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
        {} as Record<string, Procedure[]>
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
                <h2 className="text-2xl font-bold text-[#1A2332]">Zarządzanie cenami zabiegów</h2>
                <div className="flex gap-2">
                    <button
                        onClick={handleOpenBulkUpdate}
                        className="flex items-center gap-2 px-4 py-2 bg-[#F0F4F8] text-[#5A6A7E] rounded-lg hover:bg-[#E8ECF0] transition-colors"
                    >
                        <RefreshCw size={20} /> Aktualizacja zbiorcza
                    </button>
                    <button
                        onClick={handleNew}
                        className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors"
                    >
                        <Plus size={20} /> Dodaj zabieg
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
                procedures={procedures}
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
                                                    onClick={() => handleViewHistory(procedure)}
                                                    className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-blue-50 rounded-lg transition-colors"
                                                    title="Historia cen"
                                                >
                                                    <History size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleEdit(procedure)}
                                                    className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors"
                                                    title="Edytuj"
                                                >
                                                    <Edit2 size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(procedure.id)}
                                                    className="p-2 text-[#8FA0B4] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                    title="Usuń"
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
                        : 'Brak zabiegów. Kliknij "Dodaj zabieg" aby dodać pierwszy.'}
                </div>
            )}

            {/* Form Modal */}
            {showForm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] w-full max-w-5xl max-h-[95vh] overflow-y-auto">
                        <div className="p-6 border-b flex justify-between items-center sticky top-0 bg-white">
                            <h3 className="text-xl font-bold">
                                {editingProcedure ? 'Edytuj zabieg' : 'Nowy zabieg'}
                            </h3>
                            <button
                                onClick={() => setShowForm(false)}
                                className="p-2 hover:bg-[#F0F4F8] rounded-lg"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            {/* Image Upload */}
                            <div className="flex items-center gap-4">
                                <div className="w-24 h-24 rounded-lg bg-gray-200 overflow-hidden flex-shrink-0">
                                    {imagePreview ? (
                                        <Image
                                            src={imagePreview}
                                            alt="Preview"
                                            className="w-full h-full object-cover"
                                            width={96}
                                            height={96}
                                            unoptimized
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-[#8FA0B4]">
                                            <Upload size={24} />
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <label className="block">
                                        <span className="px-4 py-2 bg-[#F0F4F8] hover:bg-[#E8ECF0] rounded-lg cursor-pointer inline-block transition-colors">
                                            Wybierz zdjęcie
                                        </span>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleImageChange}
                                            className="hidden"
                                        />
                                    </label>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Nazwa zabiegu *
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.name}
                                        onChange={(e) =>
                                            setFormData({ ...formData, name: e.target.value })
                                        }
                                        required
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Kategoria
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.category}
                                        onChange={(e) =>
                                            setFormData({ ...formData, category: e.target.value })
                                        }
                                        placeholder="np. Chirurgia plastyczna"
                                        list="categories-list"
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                    <datalist id="categories-list">
                                        {categories.map((cat) => (
                                            <option key={cat} value={cat} />
                                        ))}
                                    </datalist>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Podkategoria
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.subcategory}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                subcategory: e.target.value,
                                            })
                                        }
                                        placeholder="np. Twarz"
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Opis
                                </label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) =>
                                        setFormData({ ...formData, description: e.target.value })
                                    }
                                    rows={8}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Wymagania (np. "Na czczo")
                                </label>
                                <input
                                    type="text"
                                    value={formData.requirements}
                                    onChange={(e) =>
                                        setFormData({ ...formData, requirements: e.target.value })
                                    }
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Przygotowania do zabiegu
                                </label>
                                <textarea
                                    value={formData.preparations}
                                    onChange={(e) =>
                                        setFormData({ ...formData, preparations: e.target.value })
                                    }
                                    rows={8}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Przeciwwskazania
                                </label>
                                <textarea
                                    value={formData.contraindications}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            contraindications: e.target.value,
                                        })
                                    }
                                    rows={8}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Zdarzenia niepożądane
                                </label>
                                <textarea
                                    value={formData.adverse_events}
                                    onChange={(e) =>
                                        setFormData({ ...formData, adverse_events: e.target.value })
                                    }
                                    rows={8}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y"
                                />
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Cena (PLN) *
                                    </label>
                                    <input
                                        type="number"
                                        value={formData.price}
                                        onChange={(e) =>
                                            setFormData((prev) => {
                                                const nextPrice = parseFloat(e.target.value) || 0;
                                                return {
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
                                                };
                                            })
                                        }
                                        min="0"
                                        step="0.01"
                                        required
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Cena (tekst wyświetlany)
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.price_text}
                                        onChange={(e) => {
                                            const nextValue = e.target.value;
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
                                        placeholder="np. 39.000 zł + klej tkankowy"
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Czas trwania (min) *
                                    </label>
                                    <input
                                        type="number"
                                        value={formData.duration_minutes}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                duration_minutes: parseInt(e.target.value) || 60,
                                            })
                                        }
                                        min="15"
                                        step="15"
                                        required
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

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Przypisany personel
                                </label>
                                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto border rounded-lg p-2">
                                    {staff.map((member) => (
                                        <label
                                            key={member.id}
                                            className="flex items-center gap-2 p-2 hover:bg-[#F7F9FB] rounded cursor-pointer"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={formData.staff_ids.includes(member.id)}
                                                onChange={(e) => {
                                                    if (e.target.checked) {
                                                        setFormData({
                                                            ...formData,
                                                            staff_ids: [
                                                                ...formData.staff_ids,
                                                                member.id,
                                                            ],
                                                        });
                                                    } else {
                                                        setFormData({
                                                            ...formData,
                                                            staff_ids: formData.staff_ids.filter(
                                                                (id) => id !== member.id
                                                            ),
                                                        });
                                                    }
                                                }}
                                                className="w-4 h-4 text-[#1D5394] rounded focus:ring-[#1D5394]"
                                            />
                                            <span className="text-sm">{member.name}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 pt-4">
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
                                    {saving ? 'Zapisywanie...' : 'Zapisz'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Price History Modal */}
            {showHistory && selectedProcedure && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] w-full max-w-3xl max-h-[92vh] overflow-hidden">
                        <div className="p-6 border-b flex justify-between items-center">
                            <div>
                                <h3 className="text-xl font-bold">Historia cen</h3>
                                <p className="text-sm text-[#5A6A7E]">{selectedProcedure.name}</p>
                            </div>
                            <button
                                onClick={() => setShowHistory(false)}
                                className="p-2 hover:bg-[#F0F4F8] rounded-lg"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto max-h-[72vh]">
                            {priceHistory.length === 0 ? (
                                <p className="text-center text-[#5A6A7E]">
                                    Brak historii zmian cen
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    {priceHistory.map((entry) => (
                                        <div
                                            key={entry.id}
                                            className="flex items-center justify-between p-3 bg-[#F7F9FB] rounded-lg"
                                        >
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-red-500 line-through">
                                                        {entry.old_price.toFixed(2)} PLN
                                                    </span>
                                                    <span className="text-[#8FA0B4]">→</span>
                                                    <span className="text-green-600 font-semibold">
                                                        {entry.new_price.toFixed(2)} PLN
                                                    </span>
                                                </div>
                                                <p className="text-xs text-[#5A6A7E] mt-1">
                                                    {entry.changed_by_name || 'System'} •{' '}
                                                    {new Date(entry.changed_at).toLocaleDateString(
                                                        'pl-PL',
                                                        {
                                                            day: 'numeric',
                                                            month: 'long',
                                                            year: 'numeric',
                                                            hour: '2-digit',
                                                            minute: '2-digit',
                                                        }
                                                    )}
                                                </p>
                                            </div>
                                            <div
                                                className={`text-sm font-medium ${entry.new_price > entry.old_price ? 'text-green-600' : 'text-red-600'}`}
                                            >
                                                {entry.new_price > entry.old_price ? '+' : ''}
                                                {(
                                                    ((entry.new_price - entry.old_price) /
                                                        entry.old_price) *
                                                    100
                                                ).toFixed(1)}
                                                %
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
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
