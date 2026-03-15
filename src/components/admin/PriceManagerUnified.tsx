'use client';
import { logger } from '@/lib/client-logger';

import { useState, useEffect, useDeferredValue, useCallback, useMemo, useRef } from 'react';
import {
    adminApi,
    type PriceManagerEntry,
    type PriceManagerStatsData,
    type PriceCategoryInfo,
    type PriceAuditLogEntry,
    type ExchangeRatesSnapshot,
    type ExchangeRateSettingsSnapshot,
    type ProcedurePriceComponent,
    type ProcedurePriceGroup,
    type ProcedurePricingConfig,
    type ProcedureDoctorPriceOverride,
    type Procedure,
    type Staff,
} from '../../services/adminApi';
import { formatCurrencyValue } from '../../lib/currency';
import ProcedurePricingConfigEditor, {
    createDefaultPricingConfig,
    syncBasePricingConfig,
} from './ProcedurePricingConfigEditor';
import AIFormFillButton from './AIFormFillButton';
import { buildDisplayPriceText } from './pricingDisplay';
import {
    Plus,
    Search,
    Filter,
    Edit2,
    X,
    Save,
    Clock,
    DollarSign,
    History,
    RefreshCw,
    Archive,
    ArchiveRestore,
    Copy,
    Download,
    ChevronDown,
    ChevronRight,
    BarChart3,
    TrendingUp,
    Users,
    FileText,
    Shield,
    Languages,
    Trash2,
    Power,
} from 'lucide-react';

// ─── Tab type ─────────────

type PriceTab = 'dashboard' | 'list' | 'bulk' | 'audit' | 'exchange-rates';

const TAB_LABELS: Record<PriceTab, string> = {
    dashboard: 'Dashboard',
    list: 'Cennik',
    bulk: 'Zbiorcza aktualizacja',
    audit: 'Historia zmian',
    'exchange-rates': 'Kursy walut',
};

type AiSectionComponent = {
    name: string;
    amountPln: number;
    type: ProcedurePriceComponent['type'];
    chargeType: ProcedurePriceComponent['chargeType'];
    recurrence: ProcedurePriceComponent['recurrence'];
};

type AiSectionGroup = {
    name: string;
    selectionMode: ProcedurePriceGroup['selectionMode'];
    components: AiSectionComponent[];
};

type PrerequisitesCheckState = {
    loading: boolean;
    ready: boolean | null;
    missing: string[];
    error: string | null;
};

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null;

const buildAiPricingId = (prefix: string): string =>
    `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const normalizeComponentType = (value: unknown): ProcedurePriceComponent['type'] => {
    if (typeof value !== 'string') return 'custom';
    if (value === 'base') return 'base';
    if (value === 'addon') return 'addon';
    if (value === 'anesthesia') return 'anesthesia';
    if (value === 'accommodation') return 'accommodation';
    if (value === 'supplementary') return 'supplementary';
    return 'custom';
};

const normalizeChargeType = (value: unknown): ProcedurePriceComponent['chargeType'] => {
    if (value === 'included') return 'included';
    return 'additional';
};

const normalizeRecurrence = (value: unknown): ProcedurePriceComponent['recurrence'] => {
    if (value === 'per_day') return 'per_day';
    if (value === 'per_unit') return 'per_unit';
    return 'one_time';
};

const normalizeSelectionMode = (value: unknown): ProcedurePriceGroup['selectionMode'] => {
    if (value === 'single') return 'single';
    return 'multiple';
};

const parseCsvSuggestions = (value: unknown): string[] => {
    if (typeof value !== 'string') return [];
    return value
        .split(',')
        .map((part) => part.trim())
        .filter((part) => part.length > 0);
};

const parseAiSectionBlueprint = (value: unknown): AiSectionGroup[] => {
    if (typeof value !== 'string' || value.trim().length === 0) {
        return [];
    }

    try {
        const parsed = JSON.parse(value) as unknown;
        if (!Array.isArray(parsed)) {
            return [];
        }

        return parsed
            .map((section): AiSectionGroup | null => {
                if (!isObject(section)) return null;

                const sectionName =
                    typeof section.name === 'string'
                        ? section.name.trim()
                        : String(section.name || '').trim();
                if (!sectionName) return null;

                const componentsRaw = Array.isArray(section.components) ? section.components : [];
                const components = componentsRaw
                    .map((component): AiSectionComponent | null => {
                        if (!isObject(component)) return null;

                        const componentName =
                            typeof component.name === 'string'
                                ? component.name.trim()
                                : String(component.name || '').trim();
                        if (!componentName) return null;

                        const amount =
                            typeof component.amountPln === 'number'
                                ? component.amountPln
                                : Number.parseFloat(String(component.amountPln || '')) || 0;

                        return {
                            name: componentName,
                            amountPln: Number.isFinite(amount) ? Math.max(0, amount) : 0,
                            type: normalizeComponentType(component.type),
                            chargeType: normalizeChargeType(component.chargeType),
                            recurrence: normalizeRecurrence(component.recurrence),
                        };
                    })
                    .filter((component): component is AiSectionComponent => component !== null);

                return {
                    name: sectionName,
                    selectionMode: normalizeSelectionMode(section.selectionMode),
                    components:
                        components.length > 0
                            ? components
                            : [
                                  {
                                      name: sectionName,
                                      amountPln: 0,
                                      type: 'custom',
                                      chargeType: 'additional',
                                      recurrence: 'one_time',
                                  },
                              ],
                };
            })
            .filter((section): section is AiSectionGroup => section !== null);
    } catch {
        return [];
    }
};

const buildPricingConfigFromAiSections = (
    currentConfig: ProcedurePricingConfig,
    sections: AiSectionGroup[],
    basePrice: number,
    priceText: string
): ProcedurePricingConfig => {
    const syncedConfig = syncBasePricingConfig(currentConfig, basePrice, priceText);
    if (sections.length === 0) {
        return syncedConfig;
    }

    const baseGroup = syncedConfig.groups[0];
    const aiGroups: ProcedurePriceGroup[] = sections.map((section, sectionIndex) => {
        const groupId = buildAiPricingId('ai-group');

        return {
            id: groupId,
            key: `ai-price-group-${groupId}`,
            label: { pl: section.name, en: section.name, de: section.name },
            selectionMode: section.selectionMode,
            isCollapsible: true,
            sortOrder: sectionIndex + 1,
            components: section.components.map((component, componentIndex) => {
                const componentId = buildAiPricingId('ai-component');
                return {
                    id: componentId,
                    key: componentId,
                    type: component.type,
                    label: {
                        pl: component.name,
                        en: component.name,
                        de: component.name,
                    },
                    amountPln: component.amountPln,
                    chargeType: component.chargeType,
                    recurrence: component.recurrence,
                    defaultSelected: false,
                    required: false,
                    sortOrder: componentIndex,
                };
            }),
        };
    });

    return {
        ...syncedConfig,
        groups: baseGroup ? [baseGroup, ...aiGroups] : aiGroups,
    };
};

const buildEditorPricingState = (
    price: number,
    priceText: string | null | undefined,
    pricingConfig: ProcedurePricingConfig | null | undefined,
    isActive = true
) => ({
    price,
    price_text: priceText ?? '',
    pricing_config: syncBasePricingConfig(
        pricingConfig ?? createDefaultPricingConfig(price, priceText ?? ''),
        price,
        priceText ?? ''
    ),
    dont_show: !isActive,
});

const sanitizePricingConfigForRequest = (
    pricingConfig: ProcedurePricingConfig | null | undefined
): ProcedurePricingConfig | null => {
    if (!pricingConfig || !Array.isArray(pricingConfig.groups)) {
        return null;
    }

    const groupsWithComponents = pricingConfig.groups.filter(
        (group) => Array.isArray(group.components) && group.components.length > 0
    );

    if (groupsWithComponents.length === 0) {
        return null;
    }

    return {
        ...pricingConfig,
        groups: groupsWithComponents,
    };
};

// ─── Component ─────────────

type PriceManagerUnifiedProps = {
    userRole?: string | null;
};

export default function PriceManagerUnified({ userRole }: PriceManagerUnifiedProps) {
    const BULK_ROW_HEIGHT = 64;
    const BULK_OVERSCAN = 8;
    const BULK_CONTAINER_HEIGHT = 560;

    const [activeTab, setActiveTab] = useState<PriceTab>('dashboard');
    const [loading, setLoading] = useState(true);
    const [entries, setEntries] = useState<PriceManagerEntry[]>([]);
    const [entriesTotal, setEntriesTotal] = useState(0);
    const [entriesPage, setEntriesPage] = useState(1);
    const [entriesLimit, setEntriesLimit] = useState(50);
    const [entriesTotalPages, setEntriesTotalPages] = useState(1);
    const [stats, setStats] = useState<PriceManagerStatsData | null>(null);
    const [categories, setCategories] = useState<PriceCategoryInfo[]>([]);
    const [auditLog, setAuditLog] = useState<PriceAuditLogEntry[]>([]);
    const [auditTotal, setAuditTotal] = useState(0);
    const [auditPage, setAuditPage] = useState(1);
    const [procedures, setProcedures] = useState<Procedure[]>([]);
    const [pricingDoctors, setPricingDoctors] = useState<Staff[]>([]);
    const [prerequisitesCheck, setPrerequisitesCheck] = useState<PrerequisitesCheckState>({
        loading: true,
        ready: null,
        missing: [],
        error: null,
    });

    // Filters
    const [searchQuery, setSearchQuery] = useState('');
    const deferredSearch = useDeferredValue(searchQuery);
    const [categoryFilter, setCategoryFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState<'active' | 'inactive' | 'archived' | ''>('');
    const [sortBy, setSortBy] = useState<'name' | 'price' | 'category' | 'updated_at'>('name');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

    // Exchange rates
    const [exchangeRatesSnapshot, setExchangeRatesSnapshot] =
        useState<ExchangeRatesSnapshot | null>(null);
    const [rateForm, setRateForm] = useState({ eur: '', usd: '' });
    const [ratesMeta, setRatesMeta] = useState({
        source: 'manual',
        fetchedAt: null as string | null,
        stale: false,
    });
    const [savingRates, setSavingRates] = useState(false);
    const [rateSettingsForm, setRateSettingsForm] = useState({
        eurMarginBps: '0',
        usdMarginBps: '0',
    });
    const [savingRateSettings, setSavingRateSettings] = useState(false);

    // Modals
    const [showEditModal, setShowEditModal] = useState(false);
    const [showCreatePanel, setShowCreatePanel] = useState(false);
    const [editingEntry, setEditingEntry] = useState<PriceManagerEntry | null>(null);
    const [editForm, setEditForm] = useState(() => buildEditorPricingState(0, '', null));
    const [createForm, setCreateForm] = useState({
        name: '',
        category: '',
        subcategory: '',
        description: '',
        duration_minutes: 60,
        price: 0,
        price_text: '',
        pricing_config: createDefaultPricingConfig(0, ''),
        dont_show: false,
    });
    const [createMode, setCreateMode] = useState<'new' | 'existing'>('new');
    const [selectedExistingEntryId, setSelectedExistingEntryId] = useState<number | null>(null);
    const [allPriceEntriesForSelection, setAllPriceEntriesForSelection] = useState<
        PriceManagerEntry[]
    >([]);
    const [selectedCreateDoctorId, setSelectedCreateDoctorId] = useState<number | null>(null);
    const [selectedEditDoctorId, setSelectedEditDoctorId] = useState<number | null>(null);
    const [editingDoctorPrice, setEditingDoctorPrice] =
        useState<ProcedureDoctorPriceOverride | null>(null);
    const [loadingScopedPricing, setLoadingScopedPricing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [syncPriceTextWithRates, setSyncPriceTextWithRates] = useState(true);
    const [showDuplicateModal, setShowDuplicateModal] = useState(false);
    const [duplicateForm, setDuplicateForm] = useState({ name: '', price_multiplier: 1 });
    const [duplicateSource, setDuplicateSource] = useState<PriceManagerEntry | null>(null);
    const [pendingRowAction, setPendingRowAction] = useState<{
        id: number;
        type: 'toggle-active' | 'restore' | 'archive' | 'delete-permanent' | 'translate';
    } | null>(null);

    // Bulk
    const [bulkPrices, setBulkPrices] = useState<{ id: number; price: number; name: string }[]>([]);
    const [bulkReason, setBulkReason] = useState('');
    const [savingBulk, setSavingBulk] = useState(false);
    const [deletingSelected, setDeletingSelected] = useState(false);
    const [bulkScrollTop, setBulkScrollTop] = useState(0);
    const bulkScrollContainerRef = useRef<HTMLDivElement | null>(null);

    // Selection for archive/restore
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

    // Collapsed categories
    const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set());
    const canManagePrices = userRole == null || userRole === 'admin' || userRole === 'superadmin';

    const selectedExistingEntry = useMemo(
        () =>
            selectedExistingEntryId != null
                ? allPriceEntriesForSelection.find((entry) => entry.id === selectedExistingEntryId)
                : null,
        [allPriceEntriesForSelection, selectedExistingEntryId]
    );

    // ─── Data Loading ─────────────

    const loadData = useCallback(async () => {
        if (!canManagePrices) {
            setLoading(false);
            setEntries([]);
            setEntriesTotal(0);
            setEntriesTotalPages(1);
            setStats(null);
            setCategories([]);
            setProcedures([]);
            setPricingDoctors([]);
            return;
        }

        setLoading(true);
        try {
            const results = await Promise.allSettled([
                adminApi.getPriceEntries({
                    search: deferredSearch || undefined,
                    category: categoryFilter || undefined,
                    status: statusFilter || undefined,
                    sortBy,
                    sortOrder,
                    page: entriesPage,
                    limit: entriesLimit,
                }),
                adminApi.getPriceManagerStats(),
                adminApi.getPriceCategories(),
                adminApi.getExchangeRates(),
                adminApi.getExchangeRateSettings(),
                adminApi.getProcedures(),
                adminApi.getPricingDoctors(),
            ]);

            const [
                entriesRes,
                statsRes,
                categoriesRes,
                ratesRes,
                rateSettingsRes,
                proceduresRes,
                pricingDoctorsRes,
            ] = results;

            if (entriesRes.status === 'fulfilled') {
                setEntries(entriesRes.value.data || []);
                setEntriesTotal(
                    entriesRes.value.pagination?.total ?? entriesRes.value.data?.length ?? 0
                );
                setEntriesPage(entriesRes.value.pagination?.page ?? entriesPage);
                setEntriesLimit(entriesRes.value.pagination?.limit ?? entriesLimit);
                setEntriesTotalPages(entriesRes.value.pagination?.totalPages ?? 1);
            } else {
                logger.error('Failed to load price entries:', { error: entriesRes.reason });
                setEntries([]);
                setEntriesTotal(0);
                setEntriesTotalPages(1);
            }

            if (proceduresRes.status === 'fulfilled') {
                setProcedures(proceduresRes.value.data || []);
            } else {
                logger.error('Failed to load procedures:', { error: proceduresRes.reason });
                setProcedures([]);
            }

            if (pricingDoctorsRes.status === 'fulfilled') {
                setPricingDoctors(pricingDoctorsRes.value.data || []);
            } else {
                logger.error('Failed to load pricing doctors:', { error: pricingDoctorsRes.reason });
                setPricingDoctors([]);
            }

            if (statsRes.status === 'fulfilled') {
                setStats(statsRes.value.data || null);
            } else {
                logger.error('Failed to load price stats:', { error: statsRes.reason });
                setStats(null);
            }

            if (categoriesRes.status === 'fulfilled') {
                setCategories(categoriesRes.value.data || []);
            } else {
                logger.error('Failed to load price categories:', { error: categoriesRes.reason });
                setCategories([]);
            }

            if (ratesRes.status === 'fulfilled') {
                const ratesData = ratesRes.value.data as ExchangeRatesSnapshot | undefined;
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
            } else {
                logger.error('Failed to load exchange rates:', { error: ratesRes.reason });
            }

            if (rateSettingsRes.status === 'fulfilled') {
                const rateSettingsData = rateSettingsRes.value.data as
                    | ExchangeRateSettingsSnapshot
                    | undefined;
                if (rateSettingsData) {
                    setRateSettingsForm({
                        eurMarginBps: String(rateSettingsData.settings.EUR.marginBps),
                        usdMarginBps: String(rateSettingsData.settings.USD.marginBps),
                    });
                }
            } else {
                logger.error('Failed to load exchange rate settings:', { error: rateSettingsRes.reason });
            }
        } catch (error) {
            logger.error('Failed to load price data:', { error: error });
        } finally {
            setLoading(false);
        }
    }, [
        deferredSearch,
        categoryFilter,
        canManagePrices,
        statusFilter,
        sortBy,
        sortOrder,
        entriesPage,
        entriesLimit,
    ]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const loadAllPriceEntriesForSelection = useCallback(async () => {
        if (!canManagePrices) {
            setAllPriceEntriesForSelection([]);
            return;
        }

        const collected: PriceManagerEntry[] = [];
        let page = 1;
        let totalPages = 1;

        do {
            const response = await adminApi.getPriceEntries({
                page,
                limit: 200,
                sortBy: 'name',
                sortOrder: 'asc',
            });

            const pageEntries = response.data || [];
            collected.push(...pageEntries);
            totalPages = response.pagination?.totalPages ?? 1;
            page += 1;
        } while (page <= totalPages);

        setAllPriceEntriesForSelection(collected.filter((entry) => !entry.is_archived));
    }, [canManagePrices]);

    const loadPrerequisites = useCallback(async () => {
        if (!canManagePrices) {
            setPrerequisitesCheck({
                loading: false,
                ready: false,
                missing: [],
                error: 'Brak uprawnień do modułu zarządzania cenami.',
            });
            return;
        }

        setPrerequisitesCheck((prev) => ({ ...prev, loading: true, error: null }));
        try {
            const response = await fetch('/api/dashboard/prerequisites', {
                method: 'GET',
                credentials: 'include',
                headers: {
                    Accept: 'application/json',
                },
            });

            const payload = (await response.json()) as {
                success?: boolean;
                error?: string;
                data?: {
                    ready?: boolean;
                    missingPrerequisites?: string[];
                };
            };

            const missing = Array.isArray(payload.data?.missingPrerequisites)
                ? payload.data?.missingPrerequisites
                : [];

            setPrerequisitesCheck({
                loading: false,
                ready: Boolean(payload.data?.ready),
                missing,
                error: response.ok ? null : (payload.error ?? 'Failed to verify prerequisites'),
            });
        } catch (error) {
            const message =
                error instanceof Error ? error.message : 'Failed to verify prerequisites';
            setPrerequisitesCheck({
                loading: false,
                ready: false,
                missing: [],
                error: message,
            });
        }
    }, [canManagePrices]);

    useEffect(() => {
        loadPrerequisites();
    }, [loadPrerequisites]);

    const loadAuditLog = useCallback(
        async (page = 1) => {
            if (!canManagePrices) {
                setAuditLog([]);
                setAuditTotal(0);
                setAuditPage(1);
                return;
            }

            try {
                const res = await adminApi.getPriceAuditLog({ page, limit: 25 });
                setAuditLog(res.data || []);
                setAuditTotal(res.pagination?.total ?? res.data?.length ?? 0);
                setAuditPage(res.pagination?.page ?? page);
            } catch {
                // silent
            }
        },
        [canManagePrices]
    );

    useEffect(() => {
        if (activeTab === 'audit') loadAuditLog(1);
    }, [activeTab, loadAuditLog]);

    useEffect(() => {
        setEntriesPage(1);
        setSelectedIds(new Set());
    }, [deferredSearch, categoryFilter, statusFilter, sortBy, sortOrder, entriesLimit]);

    // ─── Edit Price ─────────────

    const handleEditPrice = (entry: PriceManagerEntry) => {
        setSyncPriceTextWithRates(false);
        setShowCreatePanel(false);
        setEditingEntry(entry);
        setSelectedEditDoctorId(pricingDoctors[0]?.id ?? null);
        setEditingDoctorPrice(null);
        setEditForm(
            buildEditorPricingState(
                entry.price,
                entry.price_text,
                entry.pricing_config,
                entry.is_active
            )
        );
        setActiveTab('list');
        setShowEditModal(true);
    };

    const handleOpenCreateEntry = () => {
        setSyncPriceTextWithRates(true);
        setEditingEntry(null);
        setShowEditModal(false);
        setCreateMode('new');
        setSelectedExistingEntryId(null);
        setSelectedCreateDoctorId(pricingDoctors[0]?.id ?? null);
        setCreateForm({
            name: '',
            category: categoryFilter || '',
            subcategory: '',
            description: '',
            duration_minutes: 60,
            price: 0,
            price_text: '',
            pricing_config: createDefaultPricingConfig(0, ''),
            dont_show: false,
        });
        setActiveTab('list');
        setShowCreatePanel(true);
        void loadAllPriceEntriesForSelection();
    };

    const handleClosePriceEditor = () => {
        setShowEditModal(false);
        setShowCreatePanel(false);
        setEditingEntry(null);
        setCreateMode('new');
        setSelectedExistingEntryId(null);
        setSelectedCreateDoctorId(null);
        setSelectedEditDoctorId(null);
        setEditingDoctorPrice(null);
        setLoadingScopedPricing(false);
    };

    useEffect(() => {
        if (!showCreatePanel || createMode !== 'existing') {
            return;
        }

        if (!selectedExistingEntry) {
            return;
        }

        setSyncPriceTextWithRates(!(selectedExistingEntry.price_text || '').trim());
        setCreateForm((prev) => ({
            ...prev,
            name: selectedExistingEntry.name,
            category: selectedExistingEntry.category || '',
            subcategory: selectedExistingEntry.subcategory || '',
            description: selectedExistingEntry.description || '',
            duration_minutes: selectedExistingEntry.duration_minutes || 60,
            price: selectedExistingEntry.price,
            price_text: selectedExistingEntry.price_text || '',
            pricing_config: syncBasePricingConfig(
                selectedExistingEntry.pricing_config ||
                    createDefaultPricingConfig(
                        selectedExistingEntry.price,
                        selectedExistingEntry.price_text || ''
                    ),
                selectedExistingEntry.price,
                selectedExistingEntry.price_text || ''
            ),
            dont_show: !selectedExistingEntry.is_active,
        }));
    }, [createMode, selectedExistingEntry, showCreatePanel]);

    useEffect(() => {
        if (!showEditModal || !editingEntry) {
            return;
        }

        if (selectedEditDoctorId == null) {
            setEditingDoctorPrice(null);
            setLoadingScopedPricing(false);
            setSyncPriceTextWithRates(!(editingEntry.price_text || '').trim());
            setEditForm(
                buildEditorPricingState(
                    editingEntry.price,
                    editingEntry.price_text,
                    editingEntry.pricing_config,
                    editingEntry.is_active
                )
            );
            return;
        }

        let cancelled = false;

        const loadScopedPricing = async () => {
            setLoadingScopedPricing(true);

            try {
                const response = await adminApi.getProcedureDoctorPrices({
                    staffId: selectedEditDoctorId,
                    procedureId: editingEntry.id,
                });

                if (cancelled) {
                    return;
                }

                const doctorPrice = response.data?.[0] ?? null;
                setEditingDoctorPrice(doctorPrice);
                setSyncPriceTextWithRates(
                    !(doctorPrice?.price_text ?? editingEntry.price_text ?? '').trim()
                );
                setEditForm(
                    buildEditorPricingState(
                        doctorPrice?.price ?? editingEntry.price,
                        doctorPrice?.price_text ?? editingEntry.price_text,
                        doctorPrice?.pricing_config ?? editingEntry.pricing_config,
                        editingEntry.is_active
                    )
                );
            } catch (error) {
                if (cancelled) {
                    return;
                }

                logger.error('Failed to load doctor-specific pricing:', { error: error });
                setEditingDoctorPrice(null);
                setEditForm(
                    buildEditorPricingState(
                        editingEntry.price,
                        editingEntry.price_text,
                        editingEntry.pricing_config,
                        editingEntry.is_active
                    )
                );
            } finally {
                if (!cancelled) {
                    setLoadingScopedPricing(false);
                }
            }
        };

        void loadScopedPricing();

        return () => {
            cancelled = true;
        };
    }, [editingEntry, selectedEditDoctorId, showEditModal]);

    const handleAiFillCreateForm = (data: Record<string, string | number>) => {
        const aiPriceTextRaw = typeof data.price_text === 'string' ? data.price_text.trim() : '';
        const shouldSyncWithRates = aiPriceTextRaw.length === 0;
        const sectionBlueprint = parseAiSectionBlueprint(data.section_blueprint_json);
        const subcategorySuggestions = parseCsvSuggestions(data.subcategory_candidates);
        setSyncPriceTextWithRates(shouldSyncWithRates);

        setCreateForm((prev) => {
            const nextPrice =
                typeof data.price === 'number'
                    ? data.price
                    : Number.parseFloat(String(data.price ?? '')) || prev.price;
            const nextDurationRaw =
                typeof data.duration_minutes === 'number'
                    ? data.duration_minutes
                    : Number.parseInt(String(data.duration_minutes ?? ''), 10) ||
                      prev.duration_minutes;
            const nextDuration = Number.isFinite(nextDurationRaw)
                ? Math.max(15, Math.round(nextDurationRaw))
                : prev.duration_minutes;

            const nextPriceText = shouldSyncWithRates
                ? buildDisplayPriceText(nextPrice, exchangeRatesSnapshot)
                : aiPriceTextRaw;

            return {
                ...prev,
                name:
                    typeof data.name === 'string' && data.name.trim().length > 0
                        ? data.name
                        : prev.name,
                category:
                    typeof data.category === 'string' && data.category.trim().length > 0
                        ? data.category
                        : prev.category,
                subcategory:
                    typeof data.subcategory === 'string' && data.subcategory.trim().length > 0
                        ? data.subcategory
                        : subcategorySuggestions[0] || prev.subcategory,
                description:
                    typeof data.description === 'string' && data.description.trim().length > 0
                        ? data.description
                        : prev.description,
                duration_minutes: nextDuration,
                price: nextPrice,
                price_text: nextPriceText,
                pricing_config: buildPricingConfigFromAiSections(
                    prev.pricing_config,
                    sectionBlueprint,
                    nextPrice,
                    nextPriceText
                ),
            };
        });
    };

    const handleAiFillEditForm = (data: Record<string, string | number>) => {
        const aiPriceTextRaw = typeof data.price_text === 'string' ? data.price_text.trim() : '';
        const shouldSyncWithRates = aiPriceTextRaw.length === 0;
        const sectionBlueprint = parseAiSectionBlueprint(data.section_blueprint_json);
        setSyncPriceTextWithRates(shouldSyncWithRates);

        setEditForm((prev) => {
            const nextPrice =
                typeof data.price === 'number'
                    ? data.price
                    : Number.parseFloat(String(data.price ?? '')) || prev.price;

            const nextPriceText = shouldSyncWithRates
                ? buildDisplayPriceText(nextPrice, exchangeRatesSnapshot)
                : aiPriceTextRaw;

            return {
                ...prev,
                price: nextPrice,
                price_text: nextPriceText,
                pricing_config: buildPricingConfigFromAiSections(
                    prev.pricing_config,
                    sectionBlueprint,
                    nextPrice,
                    nextPriceText
                ),
            };
        });
    };

    const handleSavePrice = async () => {
        if (!editingEntry) return;
        if (selectedEditDoctorId == null) {
            alert('Wybierz lekarza, aby zapisać cenę.');
            return;
        }
        setSaving(true);
        try {
            const sanitizedPricingConfig = sanitizePricingConfigForRequest(editForm.pricing_config);

            if (editingDoctorPrice) {
                await adminApi.updateProcedureDoctorPrice(editingDoctorPrice.id, {
                    procedure_id: editingEntry.id,
                    staff_id: selectedEditDoctorId,
                    price: editForm.price,
                    price_text: editForm.price_text || null,
                    pricing_config: sanitizedPricingConfig,
                });
            } else {
                await adminApi.createProcedureDoctorPrice({
                    procedure_id: editingEntry.id,
                    staff_id: selectedEditDoctorId,
                    price: editForm.price,
                    price_text: editForm.price_text || null,
                    pricing_config: sanitizedPricingConfig,
                });
            }

            await adminApi.updatePriceEntry(editingEntry.id, {
                price: editForm.price,
                price_text: editForm.price_text || null,
                pricing_config: sanitizedPricingConfig,
                is_active: !editForm.dont_show,
            });

            setShowEditModal(false);
            setEditingEntry(null);
            setSelectedEditDoctorId(null);
            setEditingDoctorPrice(null);
            loadData();
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Nie udało się zapisać';
            alert(message);
        } finally {
            setSaving(false);
        }
    };

    const handleCreatePriceEntry = async () => {
        if (selectedCreateDoctorId == null) {
            alert('Wybierz lekarza, aby dodać cenę.');
            return;
        }

        if (createMode === 'existing' && selectedExistingEntryId == null) {
            alert('Wybierz istniejącą pozycję cennika.');
            return;
        }

        if (createMode === 'new' && !createForm.name.trim()) {
            alert('Nazwa pozycji cennika jest wymagana');
            return;
        }

        setSaving(true);
        try {
            const sanitizedPricingConfig = sanitizePricingConfigForRequest(
                createForm.pricing_config
            );

            const procedureId =
                createMode === 'existing'
                    ? selectedExistingEntryId!
                    : (
                          await adminApi.createPriceEntry({
                              name: createForm.name.trim(),
                              category: createForm.category.trim() || null,
                              subcategory: createForm.subcategory.trim() || null,
                              description: createForm.description.trim() || null,
                              duration_minutes: createForm.duration_minutes,
                              price: createForm.price,
                              price_text: createForm.price_text.trim() || null,
                              pricing_config: sanitizedPricingConfig,
                              is_active: !createForm.dont_show,
                          })
                      ).data?.id;

            if (!procedureId) {
                throw new Error('Nie udało się ustalić pozycji cennika do zapisu ceny lekarza.');
            }

            const existingDoctorPrice = await adminApi.getProcedureDoctorPrices({
                staffId: selectedCreateDoctorId,
                procedureId,
            });

            const existingDoctorPriceRecord = existingDoctorPrice.data?.[0] ?? null;
            if (existingDoctorPriceRecord) {
                await adminApi.updateProcedureDoctorPrice(existingDoctorPriceRecord.id, {
                    procedure_id: procedureId,
                    staff_id: selectedCreateDoctorId,
                    price: createForm.price,
                    price_text: createForm.price_text.trim() || null,
                    pricing_config: sanitizedPricingConfig,
                });
            } else {
                await adminApi.createProcedureDoctorPrice({
                    procedure_id: procedureId,
                    staff_id: selectedCreateDoctorId,
                    price: createForm.price,
                    price_text: createForm.price_text.trim() || null,
                    pricing_config: sanitizedPricingConfig,
                });
            }

            handleClosePriceEditor();
            await loadData();
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Nie udało się utworzyć';
            alert(message);
        } finally {
            setSaving(false);
        }
    };

    // ─── Bulk Update ─────────────

    const handleOpenBulk = () => {
        setBulkPrices(
            entries
                .filter((e) => !e.is_archived)
                .map((e) => ({ id: e.id, price: e.price, name: e.name }))
        );
        setBulkScrollTop(0);
        setBulkReason('');
        setActiveTab('bulk');
    };

    const handleBulkPriceChange = (id: number, newPrice: number) => {
        setBulkPrices((prev) => prev.map((p) => (p.id === id ? { ...p, price: newPrice } : p)));
    };

    const handleSaveBulk = async () => {
        const updates = bulkPrices
            .filter((bp) => {
                const original = entries.find((e) => e.id === bp.id);
                return original && original.price !== bp.price;
            })
            .map((bp) => ({ id: bp.id, price: bp.price }));

        if (updates.length === 0) {
            alert('Brak zmian do zapisania');
            return;
        }

        setSavingBulk(true);
        try {
            await adminApi.bulkUpdatePriceEntries({ updates, reason: bulkReason || undefined });
            setActiveTab('list');
            loadData();
        } catch {
            alert('Nie udało się zaktualizować cen');
        } finally {
            setSavingBulk(false);
        }
    };

    // ─── Archive / Restore ─────────────

    const handleArchiveSelected = async () => {
        if (selectedIds.size === 0) return;
        if (!confirm(`Czy na pewno chcesz zarchiwizować ${selectedIds.size} pozycji?`)) return;

        setDeletingSelected(true);
        try {
            await adminApi.archivePriceEntries({ ids: [...selectedIds] });
            setSelectedIds(new Set());
            await loadData();
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : 'Nie udało się zarchiwizować wybranych pozycji';
            alert(message);
        } finally {
            setDeletingSelected(false);
        }
    };

    const handleRestoreSelected = async () => {
        if (selectedIds.size === 0) return;
        try {
            await adminApi.archivePriceEntries({ ids: [...selectedIds], action: 'restore' });
            setSelectedIds(new Set());
            loadData();
        } catch {
            alert('Nie udało się przywrócić');
        }
    };

    const handlePermanentDeleteSelected = async () => {
        if (selectedIds.size === 0) return;
        if (
            !confirm(
                `Czy na pewno chcesz trwale usunąć ${selectedIds.size} pozycji? Tej operacji nie można cofnąć.`
            )
        ) {
            return;
        }

        setDeletingSelected(true);
        try {
            await adminApi.permanentlyDeletePriceEntries({ ids: [...selectedIds] });
            setSelectedIds(new Set());
            await loadData();
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : 'Nie udało się trwale usunąć wybranych pozycji';
            alert(message);
        } finally {
            setDeletingSelected(false);
        }
    };

    const handleToggleActive = async (entry: PriceManagerEntry) => {
        if (entry.is_archived) {
            alert('Aby zmienić aktywność, najpierw przywróć pozycję z archiwum.');
            return;
        }

        const nextState = !entry.is_active;
        const actionLabel = nextState ? 'aktywować' : 'dezaktywować';
        if (!confirm(`Czy na pewno chcesz ${actionLabel} pozycję "${entry.name}"?`)) return;

        setPendingRowAction({ id: entry.id, type: 'toggle-active' });
        try {
            await adminApi.setProcedureActiveState(entry.id, nextState);
            await loadData();
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : 'Nie udało się zaktualizować statusu aktywności';
            alert(message);
        } finally {
            setPendingRowAction(null);
        }
    };

    const handleRestoreEntry = async (entry: PriceManagerEntry) => {
        setPendingRowAction({ id: entry.id, type: 'restore' });
        try {
            await adminApi.archivePriceEntries({ ids: [entry.id], action: 'restore' });
            await loadData();
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Nie udało się przywrócić';
            alert(message);
        } finally {
            setPendingRowAction(null);
        }
    };

    const handleArchiveEntry = async (entry: PriceManagerEntry) => {
        if (!confirm(`Czy na pewno chcesz przenieść pozycję "${entry.name}" do archiwum?`)) return;

        setPendingRowAction({ id: entry.id, type: 'archive' });
        try {
            await adminApi.archivePriceEntries({ ids: [entry.id] });
            await loadData();
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : 'Nie udało się przenieść pozycji do archiwum';
            alert(message);
        } finally {
            setPendingRowAction(null);
        }
    };

    const handleDeleteEntry = async (entry: PriceManagerEntry) => {
        if (
            !confirm(
                `Czy na pewno chcesz TRWALE usunąć pozycję "${entry.name}"? Tej operacji nie można cofnąć.`
            )
        ) {
            return;
        }

        setPendingRowAction({ id: entry.id, type: 'delete-permanent' });
        try {
            if (!entry.is_archived) {
                await adminApi.archivePriceEntries({ ids: [entry.id] });
            }
            await adminApi.permanentlyDeletePriceEntries({ ids: [entry.id] });
            await loadData();
        } catch (error) {
            const message =
                error instanceof Error ? error.message : 'Nie udało się trwale usunąć pozycji';
            alert(message);
        } finally {
            setPendingRowAction(null);
        }
    };

    const handleAutoTranslateEntry = async (entry: PriceManagerEntry) => {
        const fieldsToTranslate: Record<string, string> = {};

        if (entry.name.trim()) fieldsToTranslate.name = entry.name.trim();
        if (entry.category?.trim()) fieldsToTranslate.category = entry.category.trim();
        if (entry.subcategory?.trim()) fieldsToTranslate.subcategory = entry.subcategory.trim();
        if (entry.description?.trim()) fieldsToTranslate.description = entry.description.trim();
        if (entry.price_text?.trim()) fieldsToTranslate.price_text = entry.price_text.trim();

        if (Object.keys(fieldsToTranslate).length === 0) {
            alert('Brak pól tekstowych do przetłumaczenia dla tej pozycji.');
            return;
        }

        setPendingRowAction({ id: entry.id, type: 'translate' });
        try {
            const response = await adminApi.autoTranslate(
                'procedures',
                entry.id,
                'pl',
                fieldsToTranslate
            );

            if (!response.success || !response.data) {
                throw new Error(response.error || 'Automatyczne tłumaczenie nie powiodło się');
            }

            const errors: string[] = [];
            let translatedCount = 0;

            for (const [lang, fieldMap] of Object.entries(response.data)) {
                const errorMessage = fieldMap._error;
                if (errorMessage) {
                    errors.push(`${lang.toUpperCase()}: ${errorMessage}`);
                    continue;
                }

                translatedCount += Object.keys(fieldMap).filter((key) => key !== '_error').length;
            }

            if (translatedCount === 0) {
                throw new Error(
                    errors.length > 0
                        ? errors.join('\n')
                        : 'Nie wygenerowano tłumaczeń dla wybranych pól'
                );
            }

            if (errors.length > 0) {
                alert(
                    `Przetłumaczono ${translatedCount} pól, ale część języków zwróciła błąd:\n\n${errors.join('\n')}`
                );
                return;
            }

            alert(`Automatycznie przetłumaczono ${translatedCount} pól.`);
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : 'Automatyczne tłumaczenie nie powiodło się';
            alert(`Automatyczne tłumaczenie nie powiodło się.\n\n${message}`);
        } finally {
            setPendingRowAction(null);
        }
    };

    // ─── Duplicate ─────────────

    const handleOpenDuplicate = (entry: PriceManagerEntry) => {
        setDuplicateSource(entry);
        setDuplicateForm({ name: `${entry.name} (kopia)`, price_multiplier: 1 });
        setShowDuplicateModal(true);
    };

    const handleSaveDuplicate = async () => {
        if (!duplicateSource) return;
        setSaving(true);
        try {
            await adminApi.duplicatePriceEntry({
                source_id: duplicateSource.id,
                name: duplicateForm.name,
                price_multiplier: duplicateForm.price_multiplier,
            });
            setShowDuplicateModal(false);
            setDuplicateSource(null);
            loadData();
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Nie udało się zduplikować';
            alert(message);
        } finally {
            setSaving(false);
        }
    };

    // ─── Export ─────────────

    const handleExport = async (format: 'csv' | 'json') => {
        try {
            const res = await adminApi.exportPriceData({ format: 'json' });
            const rows = (res.data || []) as unknown as Record<string, unknown>[];
            if (rows.length === 0) {
                alert('Brak danych do eksportu');
                return;
            }
            if (format === 'csv') {
                const headers = Object.keys(rows[0]);
                const csvRows = [
                    headers.join(','),
                    ...rows.map((row) =>
                        headers
                            .map((h) => {
                                const val = row[h];
                                const str = val == null ? '' : String(val);
                                return str.includes(',') || str.includes('"')
                                    ? `"${str.replace(/"/g, '""')}"`
                                    : str;
                            })
                            .join(',')
                    ),
                ];
                const blob = new Blob([csvRows.join('\n')], {
                    type: 'text/csv;charset=utf-8;',
                });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = `price-export-${new Date().toISOString().split('T')[0]}.csv`;
                link.click();
                return;
            }
            const blob = new Blob([JSON.stringify(rows, null, 2)], {
                type: 'application/json',
            });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `price-export-${new Date().toISOString().split('T')[0]}.json`;
            link.click();
        } catch {
            alert('Nie udało się wyeksportować danych');
        }
    };

    // ─── Exchange Rates ─────────────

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
            if (response.data) {
                setExchangeRatesSnapshot(response.data);
                setRatesMeta({
                    source: response.data.source,
                    fetchedAt: response.data.fetchedAt,
                    stale: response.data.stale,
                });
            }
        } catch {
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
                eur: { marginBps: eurMarginBps, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
                usd: { marginBps: usdMarginBps, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
                source: 'admin-manual',
                reason: 'price-manager-update',
            });
            const ratesResponse = await adminApi.getExchangeRates();
            if (ratesResponse.data) setExchangeRatesSnapshot(ratesResponse.data);
        } catch {
            alert('Nie udało się zapisać ustawień marży kursowej');
        } finally {
            setSavingRateSettings(false);
        }
    };

    // ─── Selection helpers ─────────────

    const toggleSelection = (id: number) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const toggleCategory = (cat: string) => {
        setCollapsedCategories((prev) => {
            const next = new Set(prev);
            if (next.has(cat)) next.delete(cat);
            else next.add(cat);
            return next;
        });
    };

    // ─── Grouped entries ─────────────

    const groupedEntries = useMemo(
        () =>
            entries.reduce(
                (acc, entry) => {
                    const cat = entry.category || 'Inne';
                    if (!acc[cat]) acc[cat] = [];
                    acc[cat].push(entry);
                    return acc;
                },
                {} as Record<string, PriceManagerEntry[]>
            ),
        [entries]
    );

    const pricingHealth = useMemo(() => {
        const total = procedures.length;
        if (total === 0) {
            return {
                total: 0,
                missingConfig: 0,
                missingTax: 0,
                missingCost: 0,
                missingPromotions: 0,
                fullyConfigured: 0,
                coveragePercent: 0,
            };
        }

        let missingConfig = 0;
        let missingTax = 0;
        let missingCost = 0;
        let missingPromotions = 0;
        let fullyConfigured = 0;

        for (const procedure of procedures) {
            const config = procedure.pricing_config;
            if (!config) {
                missingConfig += 1;
                missingTax += 1;
                missingCost += 1;
                missingPromotions += 1;
                continue;
            }

            const taxEnabled = config.advanced?.tax?.enabled === true;
            const hasCost =
                (config.advanced?.cost?.baseCostPln ?? 0) > 0 ||
                (config.advanced?.cost?.overheadCostPln ?? 0) > 0;
            const hasPromotions = (config.advanced?.promotions?.length ?? 0) > 0;

            if (!taxEnabled) missingTax += 1;
            if (!hasCost) missingCost += 1;
            if (!hasPromotions) missingPromotions += 1;

            if (taxEnabled && hasCost && hasPromotions) {
                fullyConfigured += 1;
            }
        }

        return {
            total,
            missingConfig,
            missingTax,
            missingCost,
            missingPromotions,
            fullyConfigured,
            coveragePercent: Math.round((fullyConfigured / total) * 100),
        };
    }, [procedures]);

    const bulkVirtualWindow = useMemo(() => {
        const startIndex = Math.max(0, Math.floor(bulkScrollTop / BULK_ROW_HEIGHT) - BULK_OVERSCAN);
        const visibleCount = Math.ceil(BULK_CONTAINER_HEIGHT / BULK_ROW_HEIGHT) + BULK_OVERSCAN * 2;
        const endIndex = Math.min(bulkPrices.length, startIndex + visibleCount);
        return {
            startIndex,
            endIndex,
            items: bulkPrices.slice(startIndex, endIndex),
            topSpacerHeight: startIndex * BULK_ROW_HEIGHT,
            bottomSpacerHeight: Math.max(0, (bulkPrices.length - endIndex) * BULK_ROW_HEIGHT),
        };
    }, [bulkPrices, bulkScrollTop]);

    // ─── Render ─────────────

    if (loading && !entries.length) {
        return (
            <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]" />
            </div>
        );
    }

    return (
        <div>
            {/* Header */}
            <div className="flex flex-col gap-4 mb-6">
                <div className="flex justify-between items-center">
                    <div>
                        <h2 className="text-2xl font-bold text-[#1A2332]">Zarządzanie cenami</h2>
                        <p className="text-sm text-[#5A6A7E] mt-1">
                            Centralny moduł zarządzania cenami zabiegów, lekarzy i kursów walut
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                            <span
                                className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
                                    prerequisitesCheck.loading
                                        ? 'bg-[#F0F4F8] text-[#5A6A7E]'
                                        : prerequisitesCheck.ready
                                          ? 'bg-green-100 text-green-700'
                                          : 'bg-amber-100 text-amber-700'
                                }`}
                            >
                                {prerequisitesCheck.loading
                                    ? 'Sprawdzanie prerequisites...'
                                    : prerequisitesCheck.ready
                                      ? 'Prerequisites OK'
                                      : 'Brak wymaganych prerequisites'}
                            </span>
                            {!prerequisitesCheck.loading && !prerequisitesCheck.ready && (
                                <button
                                    onClick={loadPrerequisites}
                                    className="text-xs text-[#1D5394] hover:underline"
                                >
                                    Odśwież check
                                </button>
                            )}
                        </div>
                        {!prerequisitesCheck.loading && !prerequisitesCheck.ready && (
                            <p className="text-xs text-amber-700 mt-1">
                                {prerequisitesCheck.missing.length > 0
                                    ? `Braki: ${prerequisitesCheck.missing.join(', ')}`
                                    : prerequisitesCheck.error ||
                                      'Nie udało się zweryfikować wymagań środowiska.'}
                            </p>
                        )}
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={handleOpenCreateEntry}
                            className="flex items-center gap-2 px-3 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors text-sm"
                        >
                            <Plus size={16} /> Dodaj pozycję cennika
                        </button>
                        <button
                            onClick={() => handleExport('csv')}
                            className="flex items-center gap-2 px-3 py-2 bg-[#F0F4F8] text-[#5A6A7E] rounded-lg hover:bg-[#E8ECF0] transition-colors text-sm"
                        >
                            <Download size={16} /> CSV
                        </button>
                        <button
                            onClick={() => handleExport('json')}
                            className="flex items-center gap-2 px-3 py-2 bg-[#F0F4F8] text-[#5A6A7E] rounded-lg hover:bg-[#E8ECF0] transition-colors text-sm"
                        >
                            <FileText size={16} /> JSON
                        </button>
                    </div>
                </div>

                {/* Tab Navigation */}
                <div className="flex gap-1 bg-[#F0F4F8] rounded-xl p-1">
                    {(Object.keys(TAB_LABELS) as PriceTab[]).map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                                activeTab === tab
                                    ? 'bg-white text-[#1D5394] shadow-sm'
                                    : 'text-[#5A6A7E] hover:text-[#1A2332]'
                            }`}
                        >
                            {TAB_LABELS[tab]}
                        </button>
                    ))}
                </div>
            </div>

            {/* Dashboard Tab */}
            {activeTab === 'dashboard' && stats && (
                <div className="space-y-6">
                    {/* Stats Cards */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <StatCard
                            icon={BarChart3}
                            label="Łącznie zabiegów"
                            value={stats.total_procedures}
                            color="blue"
                        />
                        <StatCard
                            icon={TrendingUp}
                            label="Aktywne"
                            value={stats.active_procedures}
                            color="green"
                        />
                        <StatCard
                            icon={Archive}
                            label="Zarchiwizowane"
                            value={stats.archived_procedures}
                            color="amber"
                        />
                        <StatCard
                            icon={Users}
                            label="Ceny lekarzy"
                            value={stats.doctor_overrides_count}
                            color="purple"
                        />
                    </div>

                    {/* Price Stats */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        <div className="bg-white border border-[#E8ECF0] rounded-xl p-5">
                            <p className="text-xs text-[#5A6A7E] uppercase tracking-wider mb-1">
                                Średnia cena
                            </p>
                            <p className="text-2xl font-bold text-[#1A2332]">
                                {formatCurrencyValue(stats.average_price, 'PLN')}
                            </p>
                        </div>
                        <div className="bg-white border border-[#E8ECF0] rounded-xl p-5">
                            <p className="text-xs text-[#5A6A7E] uppercase tracking-wider mb-1">
                                Min / Max
                            </p>
                            <p className="text-2xl font-bold text-[#1A2332]">
                                {formatCurrencyValue(stats.min_price, 'PLN')} —{' '}
                                {formatCurrencyValue(stats.max_price, 'PLN')}
                            </p>
                        </div>
                        <div className="bg-white border border-[#E8ECF0] rounded-xl p-5">
                            <p className="text-xs text-[#5A6A7E] uppercase tracking-wider mb-1">
                                Ostatnie 30 dni (zmiany)
                            </p>
                            <p className="text-2xl font-bold text-[#1A2332]">
                                {stats.recent_changes_count}
                            </p>
                        </div>
                    </div>

                    <div className="bg-white border border-[#E8ECF0] rounded-xl p-5">
                        <div className="flex items-center justify-between gap-3 mb-4">
                            <div>
                                <p className="text-xs text-[#5A6A7E] uppercase tracking-wider mb-1">
                                    Pricing Health
                                </p>
                                <p className="text-lg font-semibold text-[#1A2332]">
                                    Pokrycie rozszerzonych opcji: {pricingHealth.coveragePercent}%
                                </p>
                            </div>
                            <span className="inline-flex items-center justify-center rounded-lg bg-[#EAF6EF] p-2 text-[#0F7A52]">
                                <Shield size={18} />
                            </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                            <div className="rounded-lg bg-[#F7F9FB] p-3">
                                <p className="text-xs text-[#5A6A7E]">Zabiegi ogółem</p>
                                <p className="text-xl font-bold text-[#1A2332]">
                                    {pricingHealth.total}
                                </p>
                            </div>
                            <div className="rounded-lg bg-[#FFF7ED] p-3">
                                <p className="text-xs text-[#9A5B13]">Brak konfiguracji</p>
                                <p className="text-xl font-bold text-[#B45309]">
                                    {pricingHealth.missingConfig}
                                </p>
                            </div>
                            <div className="rounded-lg bg-[#FFF7ED] p-3">
                                <p className="text-xs text-[#9A5B13]">Brak podatku</p>
                                <p className="text-xl font-bold text-[#B45309]">
                                    {pricingHealth.missingTax}
                                </p>
                            </div>
                            <div className="rounded-lg bg-[#FFF7ED] p-3">
                                <p className="text-xs text-[#9A5B13]">Brak kosztu/marży</p>
                                <p className="text-xl font-bold text-[#B45309]">
                                    {pricingHealth.missingCost}
                                </p>
                            </div>
                            <div className="rounded-lg bg-[#EFF6FF] p-3">
                                <p className="text-xs text-[#1D4ED8]">Pełna konfiguracja</p>
                                <p className="text-xl font-bold text-[#1E40AF]">
                                    {pricingHealth.fullyConfigured}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Categories Overview */}
                    <div className="bg-white border border-[#E8ECF0] rounded-xl p-5">
                        <h3 className="text-lg font-semibold text-[#1A2332] mb-4">Kategorie</h3>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                            {categories.map((cat) => (
                                <div
                                    key={cat.category}
                                    className="flex items-center justify-between p-3 bg-[#F7F9FB] rounded-lg"
                                >
                                    <div>
                                        <span className="font-medium text-[#1A2332]">
                                            {cat.category}
                                        </span>
                                        <span className="ml-2 text-sm text-[#5A6A7E]">
                                            ({cat.count} zabiegów)
                                        </span>
                                    </div>
                                    <span className="text-sm font-semibold text-[#1D5394]">
                                        Śr. {formatCurrencyValue(cat.avgPrice, 'PLN')}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="flex gap-3">
                        <button
                            onClick={() => setActiveTab('list')}
                            className="flex items-center gap-2 px-4 py-3 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors"
                        >
                            <DollarSign size={18} /> Przeglądaj cennik
                        </button>
                        <button
                            onClick={handleOpenCreateEntry}
                            className="flex items-center gap-2 px-4 py-3 bg-[#EAF1FB] text-[#1D5394] rounded-lg hover:bg-[#D6E5F8] transition-colors"
                        >
                            <Plus size={18} /> Dodaj pozycję cennika
                        </button>
                        <button
                            onClick={handleOpenBulk}
                            className="flex items-center gap-2 px-4 py-3 bg-[#F0F4F8] text-[#5A6A7E] rounded-lg hover:bg-[#E8ECF0] transition-colors"
                        >
                            <RefreshCw size={18} /> Zbiorcza aktualizacja
                        </button>
                        <button
                            onClick={() => setActiveTab('audit')}
                            className="flex items-center gap-2 px-4 py-3 bg-[#F0F4F8] text-[#5A6A7E] rounded-lg hover:bg-[#E8ECF0] transition-colors"
                        >
                            <History size={18} /> Historia zmian
                        </button>
                    </div>
                </div>
            )}

            {/* Price List Tab */}
            {activeTab === 'list' && (
                <div className="space-y-4">
                    <div className="bg-white border border-[#E8ECF0] rounded-xl p-4">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                            <div>
                                <h3 className="text-lg font-semibold text-[#1A2332]">
                                    Szczegółowy edytor cen
                                </h3>
                                <p className="text-sm text-[#5A6A7E] mt-1">
                                    Zaawansowana konfiguracja cenowa jest dostępna wyłącznie w
                                    zakładce Cennik, aby oddzielić cennik od listy zabiegów.
                                </p>
                            </div>
                            {showEditModal && editingEntry ? (
                                <button
                                    onClick={handleClosePriceEditor}
                                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#F0F4F8] text-[#5A6A7E] rounded-lg hover:bg-[#E8ECF0] transition-colors text-sm"
                                >
                                    <X size={16} /> Zamknij edytor
                                </button>
                            ) : showCreatePanel ? (
                                <button
                                    onClick={handleClosePriceEditor}
                                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#F0F4F8] text-[#5A6A7E] rounded-lg hover:bg-[#E8ECF0] transition-colors text-sm"
                                >
                                    <X size={16} /> Zamknij formularz
                                </button>
                            ) : (
                                <div className="flex items-center gap-3">
                                    <span className="text-sm text-[#1D5394] font-medium">
                                        Wybierz „Edytuj cenę” przy pozycji z listy lub dodaj nową
                                        pozycję tylko do cennika.
                                    </span>
                                    <button
                                        onClick={handleOpenCreateEntry}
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
                                            onFill={
                                                showCreatePanel
                                                    ? handleAiFillCreateForm
                                                    : handleAiFillEditForm
                                            }
                                            disabled={saving}
                                        />
                                        <button
                                            onClick={handleClosePriceEditor}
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
                                                <>
                                                    Tworzysz pozycję i dodajesz cenę dla wybranego
                                                    lekarza.
                                                </>
                                            ) : (
                                                <>Wybierz lekarza, aby kontynuować.</>
                                            )
                                        ) : loadingScopedPricing ? (
                                            <>Ładowanie ceny lekarza...</>
                                        ) : selectedEditDoctorId != null ? (
                                            editingDoctorPrice ? (
                                                <>
                                                    Edytujesz istniejącą cenę lekarza dla wybranego
                                                    lekarza.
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
                                                        const mode = event.target.value as
                                                            | 'new'
                                                            | 'existing';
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
                                                                pricing_config:
                                                                    createDefaultPricingConfig(
                                                                        0,
                                                                        ''
                                                                    ),
                                                                dont_show: false,
                                                            });
                                                            setSyncPriceTextWithRates(true);
                                                            return;
                                                        }

                                                        if (
                                                            allPriceEntriesForSelection.length > 0
                                                        ) {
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
                                                                value
                                                                    ? Number.parseInt(value, 10)
                                                                    : null
                                                            );
                                                        }}
                                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent bg-white"
                                                    >
                                                        <option value="">
                                                            Wybierz pozycję z istniejących cen
                                                        </option>
                                                        {allPriceEntriesForSelection.map(
                                                            (entry) => (
                                                                <option
                                                                    key={entry.id}
                                                                    value={entry.id}
                                                                >
                                                                    {entry.name} —{' '}
                                                                    {formatCurrencyValue(
                                                                        entry.price,
                                                                        'PLN'
                                                                    )}
                                                                </option>
                                                            )
                                                        )}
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
                                                    onChange={(e) =>
                                                        setCreateForm((prev) => ({
                                                            ...prev,
                                                            name: e.target.value,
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
                                                    onChange={(e) =>
                                                        setCreateForm((prev) => ({
                                                            ...prev,
                                                            duration_minutes:
                                                                parseInt(e.target.value, 10) || 60,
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
                                                    onChange={(e) =>
                                                        setCreateForm((prev) => ({
                                                            ...prev,
                                                            category: e.target.value,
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
                                                    onChange={(e) =>
                                                        setCreateForm((prev) => ({
                                                            ...prev,
                                                            subcategory: e.target.value,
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
                                                onChange={(e) =>
                                                    setCreateForm((prev) => ({
                                                        ...prev,
                                                        description: e.target.value,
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
                                                onChange={(e) =>
                                                    setCreateForm((prev) => ({
                                                        ...prev,
                                                        dont_show: e.target.checked,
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
                                            onChange={(e) =>
                                                setEditForm((prev) => ({
                                                    ...prev,
                                                    dont_show: e.target.checked,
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
                                            value={
                                                showCreatePanel ? createForm.price : editForm.price
                                            }
                                            aria-label="Cena (PLN)"
                                            onChange={(e) => {
                                                const nextPrice = parseFloat(e.target.value) || 0;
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
                                            onChange={(e) => {
                                                const nextValue = e.target.value;
                                                setSyncPriceTextWithRates(
                                                    nextValue.trim().length === 0
                                                );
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

                                <ProcedurePricingConfigEditor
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
                                        onClick={handleClosePriceEditor}
                                        className="px-4 py-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg transition-colors"
                                    >
                                        Anuluj
                                    </button>
                                    <button
                                        onClick={
                                            showCreatePanel
                                                ? handleCreatePriceEntry
                                                : handleSavePrice
                                        }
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

                    {/* Filters */}
                    <div className="bg-white border border-[#E8ECF0] rounded-xl p-4 flex flex-col lg:flex-row gap-4">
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
                                    <option key={cat.category} value={cat.category}>
                                        {cat.category}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                            className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent appearance-none bg-white"
                        >
                            <option value="">Wszystkie statusy</option>
                            <option value="active">Aktywne</option>
                            <option value="inactive">Nieaktywne</option>
                            <option value="archived">Zarchiwizowane</option>
                        </select>
                        <select
                            value={`${sortBy}:${sortOrder}`}
                            onChange={(e) => {
                                const [newSortBy, newSortOrder] = e.target.value.split(':') as [
                                    typeof sortBy,
                                    typeof sortOrder,
                                ];
                                setSortBy(newSortBy);
                                setSortOrder(newSortOrder);
                            }}
                            className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent appearance-none bg-white"
                        >
                            <option value="name:asc">Nazwa A-Z</option>
                            <option value="name:desc">Nazwa Z-A</option>
                            <option value="price:asc">Cena rosnąco</option>
                            <option value="price:desc">Cena malejąco</option>
                            <option value="updated_at:desc">Ostatnio zmienione</option>
                            <option value="category:asc">Kategoria A-Z</option>
                        </select>
                        <select
                            value={entriesLimit}
                            onChange={(e) => {
                                setEntriesLimit(Number(e.target.value));
                                setEntriesPage(1);
                            }}
                            className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent appearance-none bg-white"
                        >
                            <option value={25}>25 / strona</option>
                            <option value={50}>50 / strona</option>
                            <option value={100}>100 / strona</option>
                            <option value={200}>200 / strona</option>
                        </select>
                    </div>

                    {/* Bulk Actions Bar */}
                    {selectedIds.size > 0 && (
                        <div className="bg-[#EAF1FB] border border-[#1D5394]/20 rounded-xl p-3 flex items-center gap-3">
                            <span className="text-sm font-medium text-[#1D5394]">
                                Zaznaczono: {selectedIds.size}
                            </span>
                            {statusFilter !== 'archived' && (
                                <button
                                    onClick={handleArchiveSelected}
                                    disabled={deletingSelected}
                                    className="flex items-center gap-1 px-3 py-1.5 bg-amber-100 text-amber-700 rounded-lg text-sm hover:bg-amber-200 transition-colors"
                                >
                                    <Archive size={14} />{' '}
                                    {deletingSelected ? 'Archiwizowanie...' : 'Do archiwum'}
                                </button>
                            )}
                            {statusFilter === 'archived' && (
                                <button
                                    onClick={handleRestoreSelected}
                                    disabled={deletingSelected}
                                    className="flex items-center gap-1 px-3 py-1.5 bg-green-100 text-green-700 rounded-lg text-sm hover:bg-green-200 transition-colors"
                                >
                                    <ArchiveRestore size={14} /> Przywróć
                                </button>
                            )}
                            {statusFilter === 'archived' && (
                                <button
                                    onClick={handlePermanentDeleteSelected}
                                    disabled={deletingSelected}
                                    aria-label="Usuń trwale zaznaczone"
                                    className="flex items-center gap-1 px-3 py-1.5 bg-rose-600 text-white rounded-lg text-sm hover:bg-rose-700 transition-colors disabled:opacity-60"
                                >
                                    <Trash2 size={14} />{' '}
                                    {deletingSelected ? 'Usuwanie...' : 'Usuń trwale'}
                                </button>
                            )}
                            <button
                                onClick={() => setSelectedIds(new Set())}
                                disabled={deletingSelected}
                                className="ml-auto text-sm text-[#5A6A7E] hover:text-[#1A2332]"
                            >
                                Odznacz wszystko
                            </button>
                        </div>
                    )}

                    {/* Price List by Category */}
                    {Object.entries(groupedEntries).map(([category, categoryEntries]) => (
                        <div key={category} className="mb-4">
                            <button
                                onClick={() => toggleCategory(category)}
                                className="flex items-center gap-2 text-lg font-semibold text-[#5A6A7E] mb-3 hover:text-[#1A2332] transition-colors"
                            >
                                {collapsedCategories.has(category) ? (
                                    <ChevronRight size={20} />
                                ) : (
                                    <ChevronDown size={20} />
                                )}
                                {category}
                                <span className="text-xs font-normal bg-[#F0F4F8] px-2 py-0.5 rounded-full">
                                    {categoryEntries.length}
                                </span>
                            </button>

                            {!collapsedCategories.has(category) && (
                                <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] overflow-hidden">
                                    <table className="w-full">
                                        <thead className="bg-[#F7F9FB]">
                                            <tr>
                                                <th className="w-10 px-3 py-3">
                                                    <input
                                                        type="checkbox"
                                                        onChange={(e) => {
                                                            if (e.target.checked) {
                                                                setSelectedIds((prev) => {
                                                                    const next = new Set(prev);
                                                                    categoryEntries.forEach((en) =>
                                                                        next.add(en.id)
                                                                    );
                                                                    return next;
                                                                });
                                                            } else {
                                                                setSelectedIds((prev) => {
                                                                    const next = new Set(prev);
                                                                    categoryEntries.forEach((en) =>
                                                                        next.delete(en.id)
                                                                    );
                                                                    return next;
                                                                });
                                                            }
                                                        }}
                                                        checked={categoryEntries.every((en) =>
                                                            selectedIds.has(en.id)
                                                        )}
                                                        className="w-4 h-4 rounded text-[#1D5394]"
                                                    />
                                                </th>
                                                <th className="px-4 py-3 text-left text-sm font-medium text-[#5A6A7E]">
                                                    Nazwa
                                                </th>
                                                <th className="px-4 py-3 text-center text-sm font-medium text-[#5A6A7E]">
                                                    Czas
                                                </th>
                                                <th className="px-4 py-3 text-right text-sm font-medium text-[#5A6A7E]">
                                                    Cena (PLN)
                                                </th>
                                                <th className="px-4 py-3 text-center text-sm font-medium text-[#5A6A7E]">
                                                    Lekarze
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
                                            {categoryEntries.map((entry) => (
                                                <tr
                                                    key={entry.id}
                                                    className={`hover:bg-[#F7F9FB] ${entry.is_archived ? 'opacity-60' : ''}`}
                                                >
                                                    <td className="px-3 py-3">
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedIds.has(entry.id)}
                                                            onChange={() =>
                                                                toggleSelection(entry.id)
                                                            }
                                                            className="w-4 h-4 rounded text-[#1D5394]"
                                                        />
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-8 h-8 rounded-lg bg-[#EAF1FB] flex items-center justify-center text-[#1D5394] font-bold text-xs flex-shrink-0">
                                                                {entry.name.charAt(0)}
                                                            </div>
                                                            <div>
                                                                <span className="font-medium text-[#1A2332] text-sm">
                                                                    {entry.name}
                                                                </span>
                                                                {entry.is_price_list_only && (
                                                                    <span className="ml-2 inline-flex rounded-full bg-[#EAF1FB] px-2 py-0.5 text-[11px] font-medium text-[#1D5394]">
                                                                        Tylko cennik
                                                                    </span>
                                                                )}
                                                                {!entry.is_active &&
                                                                    !entry.is_archived && (
                                                                        <span className="ml-2 inline-flex rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-medium text-rose-700">
                                                                            DON'T SHOW
                                                                        </span>
                                                                    )}
                                                                {entry.subcategory && (
                                                                    <span className="block text-xs text-[#8FA0B4]">
                                                                        {entry.subcategory}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3 text-center">
                                                        <span className="flex items-center justify-center gap-1 text-sm text-[#5A6A7E]">
                                                            <Clock size={14} />{' '}
                                                            {entry.duration_minutes} min
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        <span className="text-[#1D5394] font-semibold text-sm">
                                                            {entry.price_text ||
                                                                formatCurrencyValue(
                                                                    entry.price,
                                                                    'PLN'
                                                                )}
                                                        </span>
                                                        {exchangeRatesSnapshot &&
                                                            entry.price > 0 && (
                                                                <span className="block text-xs text-[#8FA0B4]">
                                                                    {buildDisplayPriceText(
                                                                        entry.price,
                                                                        exchangeRatesSnapshot
                                                                    )}
                                                                </span>
                                                            )}
                                                    </td>
                                                    <td className="px-4 py-3 text-center">
                                                        <span className="text-sm text-[#5A6A7E]">
                                                            {entry.assigned_staff_count}
                                                            {entry.doctor_override_count > 0 && (
                                                                <span
                                                                    className="ml-1 text-amber-600"
                                                                    title="Ceny lekarzy"
                                                                >
                                                                    +{entry.doctor_override_count}
                                                                </span>
                                                            )}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-center">
                                                        {entry.is_archived ? (
                                                            <span className="px-2 py-1 text-xs rounded-full bg-amber-100 text-amber-700">
                                                                Archiwum
                                                            </span>
                                                        ) : entry.is_active ? (
                                                            <span className="px-2 py-1 text-xs rounded-full bg-[#EAF6EF] text-[#0F7A52]">
                                                                Aktywny
                                                            </span>
                                                        ) : (
                                                            <div className="inline-flex flex-col items-center gap-1">
                                                                <span className="px-2 py-1 text-xs rounded-full bg-[#F0F4F8] text-[#5A6A7E]">
                                                                    Nieaktywny
                                                                </span>
                                                                <span className="px-2 py-1 text-xs rounded-full bg-rose-100 text-rose-700">
                                                                    DON'T SHOW
                                                                </span>
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center justify-end gap-1">
                                                            {entry.is_archived ? (
                                                                <button
                                                                    onClick={() =>
                                                                        handleRestoreEntry(entry)
                                                                    }
                                                                    disabled={
                                                                        pendingRowAction?.id ===
                                                                        entry.id
                                                                    }
                                                                    className="p-2 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors disabled:opacity-50"
                                                                    title="Przywróć"
                                                                >
                                                                    <ArchiveRestore size={16} />
                                                                </button>
                                                            ) : (
                                                                <button
                                                                    onClick={() =>
                                                                        handleToggleActive(entry)
                                                                    }
                                                                    disabled={
                                                                        pendingRowAction?.id ===
                                                                        entry.id
                                                                    }
                                                                    className={`p-2 rounded-lg transition-colors disabled:opacity-50 ${entry.is_active ? 'text-amber-600 hover:text-amber-700 hover:bg-amber-50' : 'text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50'}`}
                                                                    title={
                                                                        entry.is_active
                                                                            ? 'Dezaktywuj'
                                                                            : 'Aktywuj'
                                                                    }
                                                                >
                                                                    <Power size={16} />
                                                                </button>
                                                            )}
                                                            <button
                                                                onClick={() =>
                                                                    handleEditPrice(entry)
                                                                }
                                                                disabled={
                                                                    pendingRowAction?.id ===
                                                                    entry.id
                                                                }
                                                                className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors"
                                                                title="Edytuj cenę"
                                                            >
                                                                <Edit2 size={16} />
                                                            </button>
                                                            <button
                                                                onClick={() =>
                                                                    handleOpenDuplicate(entry)
                                                                }
                                                                disabled={
                                                                    pendingRowAction?.id ===
                                                                    entry.id
                                                                }
                                                                className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors"
                                                                title="Duplikuj"
                                                            >
                                                                <Copy size={16} />
                                                            </button>
                                                            <button
                                                                onClick={() =>
                                                                    handleAutoTranslateEntry(entry)
                                                                }
                                                                disabled={
                                                                    pendingRowAction?.id ===
                                                                    entry.id
                                                                }
                                                                className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors disabled:opacity-50"
                                                                title="Auto-tłumacz"
                                                            >
                                                                <Languages size={16} />
                                                            </button>
                                                            {!entry.is_archived && (
                                                                <button
                                                                    onClick={() =>
                                                                        handleArchiveEntry(entry)
                                                                    }
                                                                    disabled={
                                                                        pendingRowAction?.id ===
                                                                        entry.id
                                                                    }
                                                                    className="p-2 text-amber-600 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition-colors disabled:opacity-50"
                                                                    title="Archiwizuj"
                                                                >
                                                                    <Archive size={16} />
                                                                </button>
                                                            )}
                                                            <button
                                                                onClick={() =>
                                                                    handleDeleteEntry(entry)
                                                                }
                                                                disabled={
                                                                    pendingRowAction?.id ===
                                                                    entry.id
                                                                }
                                                                className="p-2 text-rose-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-50"
                                                                title="Usuń trwale"
                                                            >
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    ))}

                    {entries.length === 0 && (
                        <div className="text-center py-12 text-[#5A6A7E]">
                            {searchQuery || categoryFilter || statusFilter
                                ? 'Brak wyników dla podanych filtrów'
                                : 'Brak zabiegów w systemie'}
                        </div>
                    )}

                    {entriesTotal > 0 && (
                        <div className="bg-white border border-[#E8ECF0] rounded-xl p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                            <span className="text-sm text-[#5A6A7E]">
                                Wyniki {(entriesPage - 1) * entriesLimit + 1}–
                                {Math.min(entriesPage * entriesLimit, entriesTotal)} z{' '}
                                {entriesTotal}
                            </span>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setEntriesPage((prev) => Math.max(1, prev - 1))}
                                    disabled={entriesPage <= 1 || loading}
                                    className="px-3 py-1.5 text-sm rounded-lg bg-[#F0F4F8] hover:bg-[#E8ECF0] disabled:opacity-40 transition-colors"
                                >
                                    Poprzednia
                                </button>
                                <span className="px-2 text-sm text-[#5A6A7E]">
                                    Strona {entriesPage} / {Math.max(entriesTotalPages, 1)}
                                </span>
                                <button
                                    onClick={() =>
                                        setEntriesPage((prev) =>
                                            Math.min(Math.max(entriesTotalPages, 1), prev + 1)
                                        )
                                    }
                                    disabled={entriesPage >= entriesTotalPages || loading}
                                    className="px-3 py-1.5 text-sm rounded-lg bg-[#F0F4F8] hover:bg-[#E8ECF0] disabled:opacity-40 transition-colors"
                                >
                                    Następna
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Bulk Update Tab */}
            {activeTab === 'bulk' && (
                <div className="space-y-4">
                    <div className="bg-white border border-[#E8ECF0] rounded-xl p-5">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-[#1A2332]">
                                Zbiorcza aktualizacja cen
                            </h3>
                            <div className="flex items-center gap-3">
                                <input
                                    type="text"
                                    placeholder="Powód zmian (opcjonalnie)"
                                    value={bulkReason}
                                    onChange={(e) => setBulkReason(e.target.value)}
                                    className="px-3 py-2 border rounded-lg text-sm w-64"
                                />
                            </div>
                        </div>
                        <div className="text-xs text-[#8FA0B4] mb-2">
                            Wirtualizacja aktywna: renderowanych {bulkVirtualWindow.items.length} z{' '}
                            {bulkPrices.length} pozycji
                        </div>
                        <div
                            ref={bulkScrollContainerRef}
                            onScroll={(event) => setBulkScrollTop(event.currentTarget.scrollTop)}
                            className="overflow-y-auto"
                            style={{ height: `${BULK_CONTAINER_HEIGHT}px` }}
                        >
                            <div style={{ height: `${bulkVirtualWindow.topSpacerHeight}px` }} />
                            <div className="space-y-2">
                                {bulkVirtualWindow.items.map((bp) => {
                                    const original = entries.find((e) => e.id === bp.id);
                                    const hasChanged = original && original.price !== bp.price;
                                    return (
                                        <div
                                            key={bp.id}
                                            className={`flex items-center justify-between p-3 rounded-lg ${hasChanged ? 'bg-yellow-50 border border-yellow-200' : 'bg-[#F7F9FB]'}`}
                                        >
                                            <span className="font-medium text-sm">{bp.name}</span>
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
                                                    className="w-32 px-3 py-1 border rounded-lg text-right focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                                                />
                                                <span className="text-sm text-[#5A6A7E]">PLN</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                            <div style={{ height: `${bulkVirtualWindow.bottomSpacerHeight}px` }} />
                        </div>
                        <div className="flex justify-end gap-3 mt-4 pt-4 border-t">
                            <button
                                onClick={() => setActiveTab('list')}
                                className="px-4 py-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg transition-colors"
                            >
                                Anuluj
                            </button>
                            <button
                                onClick={handleSaveBulk}
                                disabled={savingBulk}
                                className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50"
                            >
                                <Save size={18} /> {savingBulk ? 'Zapisywanie...' : 'Zapisz zmiany'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Audit Trail Tab */}
            {activeTab === 'audit' && (
                <div className="space-y-4">
                    <div className="bg-white border border-[#E8ECF0] rounded-xl p-5">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-[#1A2332]">
                                Historia zmian cen
                            </h3>
                            <span className="text-sm text-[#5A6A7E]">
                                {auditTotal} wpisów łącznie
                            </span>
                        </div>

                        {auditLog.length === 0 ? (
                            <p className="text-center text-[#5A6A7E] py-8">Brak historii zmian</p>
                        ) : (
                            <div className="space-y-3">
                                {auditLog.map((entry) => (
                                    <div
                                        key={entry.id}
                                        className="flex items-start justify-between p-3 bg-[#F7F9FB] rounded-lg"
                                    >
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <AuditBadge type={entry.change_type} />
                                                <span className="font-medium text-sm text-[#1A2332]">
                                                    {entry.procedure_name ||
                                                        `#${entry.procedure_id}`}
                                                </span>
                                                {entry.staff_name && (
                                                    <span className="text-xs text-[#5A6A7E] bg-[#EAF1FB] px-2 py-0.5 rounded-full">
                                                        Dr. {entry.staff_name}
                                                    </span>
                                                )}
                                            </div>
                                            {(entry.old_price != null ||
                                                entry.new_price != null) && (
                                                <div className="flex items-center gap-2 mt-1">
                                                    {entry.old_price != null && (
                                                        <span className="text-red-500 line-through text-sm">
                                                            {formatCurrencyValue(
                                                                entry.old_price,
                                                                'PLN'
                                                            )}
                                                        </span>
                                                    )}
                                                    {entry.old_price != null &&
                                                        entry.new_price != null && (
                                                            <span className="text-[#8FA0B4]">
                                                                →
                                                            </span>
                                                        )}
                                                    {entry.new_price != null && (
                                                        <span className="text-green-600 font-semibold text-sm">
                                                            {formatCurrencyValue(
                                                                entry.new_price,
                                                                'PLN'
                                                            )}
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                            <p className="text-xs text-[#8FA0B4] mt-1">
                                                {entry.changed_by_name || 'System'} •{' '}
                                                {new Date(entry.created_at).toLocaleDateString(
                                                    'pl-PL',
                                                    {
                                                        day: 'numeric',
                                                        month: 'short',
                                                        year: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit',
                                                    }
                                                )}
                                            </p>
                                        </div>
                                        {entry.old_price != null &&
                                            entry.new_price != null &&
                                            entry.old_price > 0 && (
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
                                            )}
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Pagination */}
                        {auditTotal > 25 && (
                            <div className="flex justify-center gap-2 mt-4 pt-4 border-t">
                                <button
                                    onClick={() => loadAuditLog(auditPage - 1)}
                                    disabled={auditPage <= 1}
                                    className="px-3 py-1 text-sm rounded-lg bg-[#F0F4F8] hover:bg-[#E8ECF0] disabled:opacity-40 transition-colors"
                                >
                                    Poprzednia
                                </button>
                                <span className="px-3 py-1 text-sm text-[#5A6A7E]">
                                    Strona {auditPage} / {Math.ceil(auditTotal / 25)}
                                </span>
                                <button
                                    onClick={() => loadAuditLog(auditPage + 1)}
                                    disabled={auditPage >= Math.ceil(auditTotal / 25)}
                                    className="px-3 py-1 text-sm rounded-lg bg-[#F0F4F8] hover:bg-[#E8ECF0] disabled:opacity-40 transition-colors"
                                >
                                    Następna
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Exchange Rates Tab */}
            {activeTab === 'exchange-rates' && (
                <div className="space-y-4">
                    <div className="bg-white border border-[#E8ECF0] rounded-xl p-5">
                        <h3 className="text-lg font-semibold text-[#1A2332] mb-2">
                            Kursy walut (1 PLN)
                        </h3>
                        <p className="text-sm text-[#5A6A7E] mb-4">
                            Źródło: {ratesMeta.source} •{' '}
                            {ratesMeta.fetchedAt
                                ? new Date(ratesMeta.fetchedAt).toLocaleString('pl-PL')
                                : 'brak danych'}
                            {ratesMeta.stale ? ' • dane mogą być nieaktualne' : ''}
                        </p>
                        <div className="flex flex-wrap items-end gap-4">
                            <label className="text-sm text-[#5A6A7E]">
                                EUR
                                <input
                                    type="number"
                                    min="0"
                                    step="0.000001"
                                    value={rateForm.eur}
                                    onChange={(e) =>
                                        setRateForm((prev) => ({ ...prev, eur: e.target.value }))
                                    }
                                    className="mt-1 block w-40 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                                />
                            </label>
                            <label className="text-sm text-[#5A6A7E]">
                                USD
                                <input
                                    type="number"
                                    min="0"
                                    step="0.000001"
                                    value={rateForm.usd}
                                    onChange={(e) =>
                                        setRateForm((prev) => ({ ...prev, usd: e.target.value }))
                                    }
                                    className="mt-1 block w-40 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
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
                    </div>

                    <div className="bg-white border border-[#E8ECF0] rounded-xl p-5">
                        <h3 className="text-lg font-semibold text-[#1A2332] mb-4">Marże kursowe</h3>
                        <div className="flex flex-wrap items-end gap-4">
                            <label className="text-sm text-[#5A6A7E]">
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
                                    className="mt-1 block w-40 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                                />
                            </label>
                            <label className="text-sm text-[#5A6A7E]">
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
                                    className="mt-1 block w-40 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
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

                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
                        <Shield size={20} className="text-amber-600 flex-shrink-0 mt-0.5" />
                        <div>
                            <p className="text-sm font-medium text-amber-800">
                                Oddzielenie od systemu płatności
                            </p>
                            <p className="text-xs text-amber-700 mt-1">
                                Moduł zarządzania cenami jest oddzielony od konfiguracji płatności
                                za konsultacje. Zmiany kursów walut wpływają wyłącznie na
                                wyświetlanie cennika, nie na przetwarzanie płatności.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Duplicate Modal */}
            {showDuplicateModal && duplicateSource && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] w-full max-w-md">
                        <div className="p-6 border-b flex justify-between items-center">
                            <h3 className="text-xl font-bold">Duplikuj zabieg</h3>
                            <button
                                onClick={() => setShowDuplicateModal(false)}
                                className="p-2 hover:bg-[#F0F4F8] rounded-lg"
                            >
                                <X size={20} />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <p className="text-sm text-[#5A6A7E]">
                                Źródło: <strong>{duplicateSource.name}</strong> (
                                {formatCurrencyValue(duplicateSource.price, 'PLN')})
                            </p>
                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Nazwa nowego zabiegu
                                </label>
                                <input
                                    type="text"
                                    value={duplicateForm.name}
                                    onChange={(e) =>
                                        setDuplicateForm((prev) => ({
                                            ...prev,
                                            name: e.target.value,
                                        }))
                                    }
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Mnożnik ceny
                                </label>
                                <input
                                    type="number"
                                    value={duplicateForm.price_multiplier}
                                    onChange={(e) =>
                                        setDuplicateForm((prev) => ({
                                            ...prev,
                                            price_multiplier: parseFloat(e.target.value) || 1,
                                        }))
                                    }
                                    min="0.01"
                                    step="0.01"
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                />
                                <p className="text-xs text-[#8FA0B4] mt-1">
                                    Wynikowa cena:{' '}
                                    {formatCurrencyValue(
                                        Math.round(
                                            duplicateSource.price *
                                                duplicateForm.price_multiplier *
                                                100
                                        ) / 100,
                                        'PLN'
                                    )}
                                </p>
                            </div>
                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    onClick={() => setShowDuplicateModal(false)}
                                    className="px-4 py-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg transition-colors"
                                >
                                    Anuluj
                                </button>
                                <button
                                    onClick={handleSaveDuplicate}
                                    disabled={saving || !duplicateForm.name.trim()}
                                    className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50"
                                >
                                    <Copy size={18} /> {saving ? 'Tworzenie...' : 'Duplikuj'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── Sub-components ─────────────

function StatCard({
    icon: Icon,
    label,
    value,
    color,
}: {
    icon: React.ComponentType<{ size?: number }>;
    label: string;
    value: number;
    color: 'blue' | 'green' | 'amber' | 'purple';
}) {
    const colorClasses = {
        blue: 'bg-[#EAF1FB] text-[#1D5394]',
        green: 'bg-[#EAF6EF] text-[#0F7A52]',
        amber: 'bg-amber-50 text-amber-600',
        purple: 'bg-purple-50 text-purple-600',
    };

    return (
        <div className="bg-white border border-[#E8ECF0] rounded-xl p-5">
            <div className="flex items-center gap-3">
                <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center ${colorClasses[color]}`}
                >
                    <Icon size={20} />
                </div>
                <div>
                    <p className="text-xs text-[#5A6A7E] uppercase tracking-wider">{label}</p>
                    <p className="text-xl font-bold text-[#1A2332]">{value}</p>
                </div>
            </div>
        </div>
    );
}

function AuditBadge({ type }: { type: string }) {
    const config: Record<string, { label: string; className: string }> = {
        create: { label: 'Utworzenie', className: 'bg-green-100 text-green-700' },
        update: { label: 'Aktualizacja', className: 'bg-blue-100 text-blue-700' },
        bulk_update: { label: 'Zbiorcza', className: 'bg-purple-100 text-purple-700' },
        archive: { label: 'Archiwizacja', className: 'bg-amber-100 text-amber-700' },
        restore: { label: 'Przywrócenie', className: 'bg-teal-100 text-teal-700' },
        duplicate: { label: 'Duplikacja', className: 'bg-indigo-100 text-indigo-700' },
        doctor_override_create: {
            label: 'Nadpisanie (nowe)',
            className: 'bg-cyan-100 text-cyan-700',
        },
        doctor_override_update: {
            label: 'Nadpisanie (zmiana)',
            className: 'bg-cyan-100 text-cyan-700',
        },
        doctor_override_delete: {
            label: 'Nadpisanie (usunięcie)',
            className: 'bg-red-100 text-red-700',
        },
    };

    const entry = config[type] || { label: type, className: 'bg-gray-100 text-gray-700' };

    return (
        <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${entry.className}`}>
            {entry.label}
        </span>
    );
}
