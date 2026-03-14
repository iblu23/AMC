import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
    adminApi,
    type ContentLocationItem,
    type ContentLocationRevision,
    type ContentLocationUpdatePayload,
    type LocationAdminItem,
    type LocationAdminPayload,
    type LocationEntityType,
    type LocalSeoAiAssistPayload,
    type LocalSeoAiInsights,
    type LocalSeoGenerationReport,
    type SeoQaData,
} from '../../services/adminApi';
import {
    Search,
    Filter,
    RefreshCw,
    Edit3,
    Trash2,
    Eye,
    EyeOff,
    RotateCcw,
    CheckSquare,
    Square,
    Globe,
    MapPin,
    X,
    AlertCircle,
    CheckCircle,
    Monitor,
    Tablet,
    Smartphone,
    History,
    Archive,
    ArchiveRestore,
    Sparkles,
    Languages,
} from 'lucide-react';
import SeoSentinel from './SeoSentinel';
import {
    buildSeoSentinelReport,
    type SeoSentinelReport,
    validateSchemaIdentityGeo,
} from '../../lib/seoSentinel';
import { buildProcedureJsonLd } from '../../lib/procedureSeo';
import { buildStaffPersonSchema } from '../../lib/staffSeo';
import { SEO_CONFIG } from '../../lib/seoConfig';

type ViewMode = 'grid' | 'trash';
type DevicePreview = 'desktop' | 'tablet' | 'mobile';

const ENTITY_TYPES = [
    { value: '', label: 'All types' },
    { value: 'procedure', label: 'Procedures' },
    { value: 'staff', label: 'Team' },
    { value: 'news', label: 'News' },
    { value: 'patient_content', label: 'Patient Content' },
];

const AI_STATUSES = [
    { value: '', label: 'All statuses' },
    { value: 'pending', label: 'Pending' },
    { value: 'generating', label: 'Generating' },
    { value: 'review_required', label: 'Review Required' },
    { value: 'approved', label: 'Approved' },
    { value: 'published', label: 'Published' },
    { value: 'rejected', label: 'Rejected' },
];

const ITEMS_PER_PAGE = 50;

const LOCATION_TYPES: Array<{ value: LocationEntityType; label: string }> = [
    { value: 'city', label: 'City' },
    { value: 'region', label: 'Region' },
    { value: 'country', label: 'Country' },
    { value: 'metro_area', label: 'Metro Area' },
    { value: 'district', label: 'District' },
];

const INITIAL_LOCATION_FORM: LocationAdminPayload = {
    name: '',
    slug: '',
    type: 'city',
    country: '',
    countryCode: 'PL',
    region: '',
    regionCode: '',
    postalCode: '',
    latitude: undefined,
    longitude: undefined,
    population: undefined,
    distanceFromClinicKm: undefined,
    isActive: true,
    isPrimary: false,
    orderIndex: 0,
    metaTitle: '',
    metaDescription: '',
    seoKeywords: '',
    parkingInfo: '',
    publicTransportInfo: '',
    accommodationInfo: '',
};

function statusColor(status: string): string {
    switch (status) {
        case 'published':
        case 'approved':
            return 'bg-emerald-100 text-emerald-700';
        case 'review_required':
            return 'bg-amber-100 text-amber-700';
        case 'pending':
        case 'generating':
            return 'bg-blue-100 text-blue-700';
        case 'rejected':
            return 'bg-red-100 text-red-700';
        default:
            return 'bg-gray-100 text-gray-600';
    }
}

function formatDate(date: string | null): string {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('pl-PL', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatEntityTypeLabel(entityType: string): string {
    const normalized = entityType.toLowerCase();
    if (normalized === 'staff') return 'Team';
    if (normalized === 'patient_content') return 'Patient Content';
    return normalized.replace('_', ' ');
}

function getSchemaTypesForEntity(entityType: string): string[] {
    const normalized = entityType.toLowerCase();
    if (normalized === 'procedure') return ['MedicalProcedure'];
    if (normalized === 'staff') return ['Person'];
    if (normalized === 'news') return ['NewsArticle'];
    return ['MedicalBusiness'];
}

interface LocalSeoManagerProps {
    userRole?: string | null;
}

export default function LocalSeoManager({ userRole = null }: LocalSeoManagerProps) {
    const schemaMarkupSectionRef = useRef<HTMLDivElement | null>(null);

    // Data
    const [items, setItems] = useState<ContentLocationItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(0);

    // Filters
    const [searchQuery, setSearchQuery] = useState('');
    const [filterEntityType, setFilterEntityType] = useState('');
    const [filterAiStatus, setFilterAiStatus] = useState('');
    const [filterPublished, setFilterPublished] = useState<boolean | null>(null);
    const [viewMode, setViewMode] = useState<ViewMode>('grid');

    // Selection & bulk
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [bulkLoading, setBulkLoading] = useState(false);

    // Edit modal
    const [editingItem, setEditingItem] = useState<ContentLocationItem | null>(null);
    const [editForm, setEditForm] = useState<Partial<ContentLocationUpdatePayload>>({});
    const [saving, setSaving] = useState(false);
    const [aiDraftGenerating, setAiDraftGenerating] = useState(false);
    const [aiInsightsGenerating, setAiInsightsGenerating] = useState(false);
    const [aiInsights, setAiInsights] = useState<LocalSeoAiInsights | null>(null);
    const [aiInsightsGeneratedAt, setAiInsightsGeneratedAt] = useState<string | null>(null);
    const [translationsItem, setTranslationsItem] = useState<ContentLocationItem | null>(null);
    const [translationsLoading, setTranslationsLoading] = useState(false);
    const [translationsData, setTranslationsData] = useState<
        Record<string, Record<string, { value: string; auto_translated: boolean }>>
    >({});

    // Revision history
    const [revisionsItemId, setRevisionsItemId] = useState<number | null>(null);
    const [revisions, setRevisions] = useState<ContentLocationRevision[]>([]);
    const [revisionsLoading, setRevisionsLoading] = useState(false);

    // Preview
    const [previewItem, setPreviewItem] = useState<ContentLocationItem | null>(null);
    const [previewDevice, setPreviewDevice] = useState<DevicePreview>('desktop');

    // Status
    const [saveStatus, setSaveStatus] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);
    const [localSeoGenerating, setLocalSeoGenerating] = useState(false);
    const [localSeoDeletingAll, setLocalSeoDeletingAll] = useState(false);
    const [localSeoDeletingAllPermanent, setLocalSeoDeletingAllPermanent] = useState(false);
    const [localSeoGenerationReport, setLocalSeoGenerationReport] =
        useState<LocalSeoGenerationReport | null>(null);
    const [localSeoGenerationError, setLocalSeoGenerationError] = useState<string | null>(null);
    const [seoQa, setSeoQa] = useState<SeoQaData | null>(null);
    const [seoQaLoading, setSeoQaLoading] = useState(false);
    const [seoQaRefreshing, setSeoQaRefreshing] = useState(false);
    const [seoQaError, setSeoQaError] = useState<string | null>(null);
    const [seoQaIncludeSsr, setSeoQaIncludeSsr] = useState(false);
    const [translatingItemId, setTranslatingItemId] = useState<number | null>(null);
    const [seoSentinelReport, setSeoSentinelReport] = useState<SeoSentinelReport | null>(null);
    const [hreflangInjected, setHreflangInjected] = useState(false);
    const [schemaInjected, setSchemaInjected] = useState(false);
    const [locations, setLocations] = useState<LocationAdminItem[]>([]);
    const [locationsLoading, setLocationsLoading] = useState(false);
    const [locationSaving, setLocationSaving] = useState(false);
    const [locationDeletingSlug, setLocationDeletingSlug] = useState<string | null>(null);
    const [editingLocationSlug, setEditingLocationSlug] = useState<string | null>(null);
    const [locationForm, setLocationForm] = useState<LocationAdminPayload>(INITIAL_LOCATION_FORM);

    const liveSchemaQa = useMemo(
        () => validateSchemaIdentityGeo(editForm.schemaMarkup),
        [editForm.schemaMarkup]
    );

    // Load data
    const loadItems = useCallback(async () => {
        try {
            setLoading(true);
            const response = await adminApi.getContentLocations({
                entityType: filterEntityType || undefined,
                aiStatus: filterAiStatus || undefined,
                search: searchQuery || undefined,
                showDeleted: viewMode === 'trash',
                published: filterPublished ?? undefined,
                limit: ITEMS_PER_PAGE,
                offset: page * ITEMS_PER_PAGE,
            });
            if (response.data) {
                setItems(response.data);
                const meta = (response as unknown as { meta?: { total?: number } }).meta;
                setTotal(meta?.total ?? response.data.length);
            }
        } catch {
            setSaveStatus({ type: 'error', message: 'Failed to load content locations' });
        } finally {
            setLoading(false);
        }
    }, [filterEntityType, filterAiStatus, searchQuery, viewMode, filterPublished, page]);

    const loadLocations = useCallback(async () => {
        try {
            setLocationsLoading(true);
            const response = await adminApi.getLocations({ limit: 250, offset: 0 });
            if (response.data) {
                setLocations(response.data);
            }
        } catch {
            setSaveStatus({ type: 'error', message: 'Failed to load locations' });
        } finally {
            setLocationsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadItems();
    }, [loadItems]);

    useEffect(() => {
        void loadLocations();
    }, [loadLocations]);

    const resetLocationForm = () => {
        setLocationForm(INITIAL_LOCATION_FORM);
        setEditingLocationSlug(null);
    };

    const openEditLocation = (location: LocationAdminItem) => {
        setEditingLocationSlug(location.slug);
        setLocationForm({
            name: location.name,
            slug: location.slug,
            type: location.type,
            country: location.country,
            countryCode: location.countryCode,
            region: location.region || '',
            regionCode: location.regionCode || '',
            postalCode: location.postalCode || '',
            latitude: location.latitude ?? undefined,
            longitude: location.longitude ?? undefined,
            population: location.population ?? undefined,
            distanceFromClinicKm: location.distanceFromClinicKm ?? undefined,
            isActive: location.isActive,
            isPrimary: location.isPrimary,
            orderIndex: location.orderIndex,
            metaTitle: location.metaTitle || '',
            metaDescription: location.metaDescription || '',
            seoKeywords: location.seoKeywords || '',
            parkingInfo: location.parkingInfo || '',
            publicTransportInfo: location.publicTransportInfo || '',
            accommodationInfo: location.accommodationInfo || '',
        });
    };

    const toOptionalNumber = (value: number | undefined): number | undefined => {
        if (value === undefined || Number.isNaN(value)) {
            return undefined;
        }
        return value;
    };

    const handleSaveLocation = async () => {
        const name = locationForm.name.trim();
        const country = locationForm.country.trim();
        const countryCode = locationForm.countryCode.trim().toUpperCase();

        if (!name || !country || !countryCode) {
            setSaveStatus({
                type: 'error',
                message: 'Location requires name, country and country code',
            });
            return;
        }

        const payload: LocationAdminPayload = {
            name,
            slug: locationForm.slug?.trim() || undefined,
            type: locationForm.type,
            country,
            countryCode,
            region: locationForm.region?.trim() || undefined,
            regionCode: locationForm.regionCode?.trim() || undefined,
            postalCode: locationForm.postalCode?.trim() || undefined,
            latitude: toOptionalNumber(locationForm.latitude),
            longitude: toOptionalNumber(locationForm.longitude),
            population: toOptionalNumber(locationForm.population),
            distanceFromClinicKm: toOptionalNumber(locationForm.distanceFromClinicKm),
            isActive: locationForm.isActive,
            isPrimary: locationForm.isPrimary,
            orderIndex: locationForm.orderIndex,
            metaTitle: locationForm.metaTitle?.trim() || undefined,
            metaDescription: locationForm.metaDescription?.trim() || undefined,
            seoKeywords: locationForm.seoKeywords?.trim() || undefined,
            parkingInfo: locationForm.parkingInfo?.trim() || undefined,
            publicTransportInfo: locationForm.publicTransportInfo?.trim() || undefined,
            accommodationInfo: locationForm.accommodationInfo?.trim() || undefined,
        };

        try {
            setLocationSaving(true);
            if (editingLocationSlug) {
                await adminApi.updateLocation(editingLocationSlug, payload);
                setSaveStatus({ type: 'success', message: 'Location updated successfully' });
            } else {
                await adminApi.createLocation(payload);
                setSaveStatus({ type: 'success', message: 'Location created successfully' });
            }

            resetLocationForm();
            await loadLocations();
        } catch (error) {
            setSaveStatus({
                type: 'error',
                message: error instanceof Error ? error.message : 'Failed to save location',
            });
        } finally {
            setLocationSaving(false);
        }
    };

    const handleDeleteLocation = async (slug: string) => {
        if (!confirm('Delete this location and its linked local SEO pages?')) {
            return;
        }

        try {
            setLocationDeletingSlug(slug);
            await adminApi.deleteLocation(slug);
            setSaveStatus({ type: 'success', message: 'Location deleted successfully' });
            await Promise.all([loadLocations(), loadItems()]);
            if (editingLocationSlug === slug) {
                resetLocationForm();
            }
        } catch (error) {
            setSaveStatus({
                type: 'error',
                message: error instanceof Error ? error.message : 'Failed to delete location',
            });
        } finally {
            setLocationDeletingSlug(null);
        }
    };

    const loadSeoQa = async (isBackgroundRefresh = false) => {
        try {
            setSeoQaError(null);
            if (isBackgroundRefresh) {
                setSeoQaRefreshing(true);
            } else {
                setSeoQaLoading(true);
            }

            const response = await adminApi.getSeoQaDashboard({
                limit: 60,
                includeSsr: seoQaIncludeSsr,
                bypassCache: isBackgroundRefresh,
            });

            if (response.data) {
                setSeoQa(response.data);
            }
        } catch (loadError) {
            const message =
                loadError instanceof Error ? loadError.message : 'Failed to load SEO QA dashboard';
            setSeoQaError(message);
        } finally {
            setSeoQaLoading(false);
            setSeoQaRefreshing(false);
        }
    };

    const refreshSeoQa = async () => {
        try {
            setSeoQaRefreshing(true);
            setSeoQaError(null);

            const response = await adminApi.refreshSeoQaDashboard({
                limit: 60,
                includeSsr: seoQaIncludeSsr,
            });

            if (response.data) {
                setSeoQa(response.data);
            }
        } catch (refreshError) {
            const message =
                refreshError instanceof Error
                    ? refreshError.message
                    : 'Failed to refresh SEO QA dashboard';
            setSeoQaError(message);
        } finally {
            setSeoQaRefreshing(false);
        }
    };

    useEffect(() => {
        void loadSeoQa();
    }, [seoQaIncludeSsr]);

    useEffect(() => {
        const timer = window.setInterval(() => {
            void loadSeoQa(true);
        }, 45_000);

        return () => window.clearInterval(timer);
    }, [seoQaIncludeSsr]);

    // Clear status after 5s
    useEffect(() => {
        if (!saveStatus) return;
        const timer = setTimeout(() => setSaveStatus(null), 5000);
        return () => clearTimeout(timer);
    }, [saveStatus]);

    // Selection helpers
    const allSelected = useMemo(
        () => items.length > 0 && items.every((i) => selectedIds.has(i.id)),
        [items, selectedIds]
    );

    const toggleSelect = (id: number) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const toggleSelectAll = () => {
        if (allSelected) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(items.map((i) => i.id)));
        }
    };

    // Bulk operations
    const handleBulkAction = async (action: string) => {
        if (selectedIds.size === 0) return;
        try {
            setBulkLoading(true);
            const result = await adminApi.bulkContentLocationAction(
                action,
                Array.from(selectedIds)
            );
            if (result.data) {
                setSaveStatus({
                    type: 'success',
                    message: `${action}: ${result.data.affected} of ${result.data.requested} items updated`,
                });
            }
            setSelectedIds(new Set());
            await loadItems();
        } catch (err) {
            setSaveStatus({
                type: 'error',
                message: err instanceof Error ? err.message : 'Bulk operation failed',
            });
        } finally {
            setBulkLoading(false);
        }
    };

    // Edit
    const openEdit = (item: ContentLocationItem) => {
        setEditingItem(item);
        setHreflangInjected(false);
        setSchemaInjected(false);
        setEditForm({
            titleVariant: item.titleVariant ?? '',
            descriptionVariant: item.descriptionVariant ?? '',
            contentVariant: item.contentVariant ?? '',
            canonicalUrl: item.canonicalUrl ?? '',
            isCanonical: item.isCanonical,
            isPublished: item.isPublished,
            schemaMarkup: item.schemaMarkup ?? '',
            hreflangOverrides: item.hreflangOverrides ?? '',
            changeSummary: '',
        });
    };

    const buildAiPayload = useCallback((): LocalSeoAiAssistPayload | null => {
        if (!editingItem) return null;

        const normalizeJsonField = (value: unknown): unknown => {
            if (typeof value !== 'string') return value ?? null;
            const trimmed = value.trim();
            if (!trimmed) return null;
            try {
                return JSON.parse(trimmed);
            } catch {
                return trimmed;
            }
        };

        return {
            lang: 'pl',
            context: {
                entityType: editingItem.entityType,
                entityName: editingItem.entity?.name,
                entitySlug: editingItem.entity?.slug,
                locationName: editingItem.location?.name,
                locationSlug: editingItem.location?.slug,
                country: editingItem.location?.country,
            },
            data: {
                titleVariant: (editForm.titleVariant as string) ?? '',
                descriptionVariant: (editForm.descriptionVariant as string) ?? '',
                contentVariant: (editForm.contentVariant as string) ?? '',
                canonicalUrl: (editForm.canonicalUrl as string) ?? '',
                isCanonical: Boolean(editForm.isCanonical),
                isPublished: Boolean(editForm.isPublished),
                schemaMarkup: normalizeJsonField(editForm.schemaMarkup),
                hreflangOverrides: normalizeJsonField(editForm.hreflangOverrides),
            },
        };
    }, [editingItem, editForm]);

    const handleGenerateWithAi = async () => {
        const payload = buildAiPayload();
        if (!payload) return;

        try {
            setAiDraftGenerating(true);
            const response = await adminApi.generateLocalSeoWithAi(payload);
            if (response.data?.generated) {
                setEditForm((prev) => ({
                    ...prev,
                    titleVariant: response.data?.generated.titleVariant ?? prev.titleVariant,
                    descriptionVariant:
                        response.data?.generated.descriptionVariant ?? prev.descriptionVariant,
                    contentVariant: response.data?.generated.contentVariant ?? prev.contentVariant,
                    changeSummary:
                        (prev.changeSummary as string) || 'AI-generated Local SEO content update',
                }));
                setSaveStatus({ type: 'success', message: 'AI content generated for this page' });
            }
        } catch (error) {
            setSaveStatus({
                type: 'error',
                message: error instanceof Error ? error.message : 'AI generation failed',
            });
        } finally {
            setAiDraftGenerating(false);
        }
    };

    const handleInjectHreflangEverywhere = () => {
        if (!editingItem) return;

        const report = buildSeoSentinelReport({
            profile: 'local-seo',
            isDraft: !(editForm.isPublished ?? false),
            metaTitle: String(editForm.titleVariant ?? ''),
            metaDescription: String(editForm.descriptionVariant ?? ''),
            h1: String(editForm.titleVariant ?? '').trim() || editingItem.entity?.name || '',
            slug: editingItem.entity?.slug || '',
            canonicalUrl: String(editForm.canonicalUrl ?? ''),
            schemaMarkup: editForm.schemaMarkup,
            schemaExpectedTypes: getSchemaTypesForEntity(editingItem.entityType),
            requireSchema: true,
            locales: ['pl', 'en', 'de'],
        });

        setEditForm((prev) => ({
            ...prev,
            hreflangOverrides: report.hreflangSnippet,
        }));
        setHreflangInjected(true);
        window.setTimeout(() => setHreflangInjected(false), 1800);
    };

    const handleInjectSchemaOrgJson = () => {
        if (!editingItem) return;

        const siteUrl = SEO_CONFIG.siteUrl.replace(/\/$/, '');
        const entityType = editingItem.entityType.toLowerCase();
        const entityId = editingItem.entityId;
        const locationId = editingItem.locationId;
        const entitySlug = editingItem.entity?.slug || '';
        const entityName = editingItem.entity?.name || 'Art Medical Center';
        const locationSlug = editingItem.location?.slug || '';
        const locationName = editingItem.location?.name || '';
        const locationCountry = editingItem.location?.country || 'PL';

        const toAbsoluteUrl = (value: string): string => {
            if (!value) return siteUrl;
            if (value.startsWith('http://') || value.startsWith('https://')) {
                return value;
            }
            return `${siteUrl}${value.startsWith('/') ? value : `/${value}`}`;
        };

        const defaultPathByEntityType = (() => {
            if (entityType === 'procedure') return `/zabiegi/${entitySlug}/${locationSlug}`;
            if (entityType === 'staff') return `/zespol/${entitySlug}/${locationSlug}`;
            if (entityType === 'news') return `/aktualnosci/${entitySlug}/${locationSlug}`;
            if (entityType === 'patient_content') {
                return `/dla-pacjentow/${entitySlug}/${locationSlug}`;
            }
            return `/${entitySlug}/${locationSlug}`;
        })();

        const canonicalCandidate = String(editForm.canonicalUrl ?? '').trim();
        const canonicalUrl = toAbsoluteUrl(canonicalCandidate || defaultPathByEntityType);
        const schemaIdSuffix = `${entityType}-${entityId}-${locationId}`;
        const schemaId = `${canonicalUrl}#${schemaIdSuffix}`;
        const locationPlaceId = `${siteUrl}/locations/${locationSlug || locationId}#place`;
        const locationClinicId = `${siteUrl}/locations/${locationSlug || locationId}#medical-clinic`;
        const locationPlace = {
            '@type': 'Place',
            '@id': locationPlaceId,
            name: locationName || 'Primary service area',
            address: {
                '@type': 'PostalAddress',
                addressLocality: locationName || SEO_CONFIG.clinic.address.addressLocality,
                addressRegion: SEO_CONFIG.clinic.address.addressRegion,
                addressCountry: locationCountry,
            },
        };
        const titleVariant = String(editForm.titleVariant ?? '').trim() || entityName;
        const descriptionVariant = String(editForm.descriptionVariant ?? '').trim();
        const contentVariant = String(editForm.contentVariant ?? '').trim();

        let schema: Record<string, unknown>;

        if (entityType === 'procedure') {
            schema = buildProcedureJsonLd(
                {
                    name: titleVariant,
                    slug: entitySlug || 'zabieg',
                    description: contentVariant,
                    seoDescription: descriptionVariant,
                },
                siteUrl,
                SEO_CONFIG.clinic.name
            );
            schema.url = canonicalUrl;
            schema['@id'] = schemaId;
            schema.identifier = schemaIdSuffix;
            schema.howPerformed = {
                '@type': 'MedicalClinic',
                '@id': locationClinicId,
                name: `${SEO_CONFIG.clinic.name}${locationName ? ` — ${locationName}` : ''}`,
                areaServed: locationPlace,
            };
            schema.areaServed = locationPlace;
        } else if (entityType === 'staff') {
            schema = buildStaffPersonSchema(
                {
                    name: entityName,
                    slug: entitySlug || 'specjalista',
                    canonicalUrl,
                    bio: contentVariant,
                    seoDescription: descriptionVariant,
                },
                siteUrl,
                SEO_CONFIG.clinic.name
            );
            schema['@id'] = schemaId;
            schema.identifier = schemaIdSuffix;
            schema.mainEntityOfPage = canonicalUrl;
            schema.worksFor = {
                '@type': 'MedicalClinic',
                '@id': locationClinicId,
                name: `${SEO_CONFIG.clinic.name}${locationName ? ` — ${locationName}` : ''}`,
                areaServed: locationPlace,
            };
            schema.areaServed = locationPlace;
        } else if (entityType === 'news') {
            schema = {
                '@context': 'https://schema.org',
                '@type': 'NewsArticle',
                '@id': schemaId,
                identifier: schemaIdSuffix,
                headline: titleVariant,
                description: descriptionVariant,
                articleBody: contentVariant,
                url: canonicalUrl,
                mainEntityOfPage: canonicalUrl,
                contentLocation: locationPlace,
                spatialCoverage: locationPlace,
                datePublished: new Date(editingItem.createdAt).toISOString(),
                dateModified: new Date(editingItem.updatedAt).toISOString(),
                author: {
                    '@type': 'Organization',
                    name: SEO_CONFIG.clinic.name,
                },
                publisher: {
                    '@type': 'Organization',
                    name: SEO_CONFIG.clinic.name,
                    logo: {
                        '@type': 'ImageObject',
                        url: SEO_CONFIG.clinic.logo,
                    },
                },
            };
        } else {
            schema = {
                '@context': 'https://schema.org',
                '@type': 'MedicalBusiness',
                '@id': schemaId,
                identifier: schemaIdSuffix,
                name: titleVariant,
                description: descriptionVariant,
                url: canonicalUrl,
                telephone: SEO_CONFIG.clinic.phone,
                priceRange: SEO_CONFIG.clinic.priceRange,
                address: {
                    '@type': 'PostalAddress',
                    streetAddress: SEO_CONFIG.clinic.address.streetAddress,
                    addressLocality: locationName || SEO_CONFIG.clinic.address.addressLocality,
                    addressRegion: SEO_CONFIG.clinic.address.addressRegion,
                    postalCode: SEO_CONFIG.clinic.address.postalCode,
                    addressCountry: locationCountry,
                },
                areaServed: locationPlace,
            };
        }

        setEditForm((prev) => ({
            ...prev,
            schemaMarkup: JSON.stringify(schema, null, 2),
        }));
        setSchemaInjected(true);
        window.setTimeout(() => setSchemaInjected(false), 1800);
    };

    const handleFormatSchemaMarkup = () => {
        const rawValue = editForm.schemaMarkup;
        if (rawValue == null) return;

        try {
            const parsed = typeof rawValue === 'string' ? JSON.parse(rawValue || '{}') : rawValue;

            setEditForm((prev) => ({
                ...prev,
                schemaMarkup: JSON.stringify(parsed, null, 2),
            }));
            setSaveStatus({ type: 'success', message: 'Schema JSON formatted' });
        } catch {
            setSaveStatus({ type: 'error', message: 'Invalid Schema JSON: cannot format' });
        }
    };

    const handleGenerateDashboardAiInsights = async () => {
        const dashboardSnapshot = {
            totals: {
                total,
                publishedCount,
                pendingReviewCount,
                totalPageViews,
            },
            seoQa: seoQa
                ? {
                      generatedAt: seoQa.generatedAt,
                      totals: seoQa.totals,
                      crawlStatus: seoQa.monitors.crawlStatus,
                  }
                : null,
            pagesSample: items.slice(0, 40).map((item) => ({
                id: item.id,
                entityType: item.entityType,
                entityName: item.entity?.name ?? null,
                locationName: item.location?.name ?? null,
                aiContentStatus: item.aiContentStatus,
                isPublished: item.isPublished,
                titleVariant: item.titleVariant,
                descriptionVariant: item.descriptionVariant,
                canonicalUrl: item.canonicalUrl,
                pageViews: item.pageViews,
                updatedAt: item.updatedAt,
            })),
        };

        const payload: LocalSeoAiAssistPayload = {
            lang: 'pl',
            context: {
                entityType: 'local_seo_dashboard',
                entityName: 'Local SEO Dashboard',
                locationName: 'All locations',
            },
            data: {
                titleVariant: 'Local SEO Dashboard insights',
                descriptionVariant:
                    'Generate optimization insights from all Local SEO dashboard data.',
                contentVariant: JSON.stringify(dashboardSnapshot),
                canonicalUrl: '',
                isCanonical: true,
                isPublished: true,
                schemaMarkup: seoQa?.totals ?? null,
                hreflangOverrides: null,
            },
        };

        try {
            setAiInsightsGenerating(true);
            const response = await adminApi.generateLocalSeoInsights(payload);
            if (response.data?.insights) {
                setAiInsights(response.data.insights);
                setAiInsightsGeneratedAt(
                    response.data.generatedAt
                        ? new Date(response.data.generatedAt).toLocaleString('pl-PL')
                        : null
                );
                setSaveStatus({ type: 'success', message: 'AI insights generated successfully' });
            }
        } catch (error) {
            setSaveStatus({
                type: 'error',
                message: error instanceof Error ? error.message : 'AI insights generation failed',
            });
        } finally {
            setAiInsightsGenerating(false);
        }
    };

    const loadTranslationsForItem = async (item: ContentLocationItem) => {
        try {
            setTranslationsItem(item);
            setTranslationsLoading(true);
            setTranslationsData({});
            const response = await adminApi.getTranslations('content_locations', item.id);
            setTranslationsData(response.data ?? {});
        } catch (error) {
            setSaveStatus({
                type: 'error',
                message: error instanceof Error ? error.message : 'Failed to load translations',
            });
            setTranslationsItem(null);
        } finally {
            setTranslationsLoading(false);
        }
    };

    const handleSave = async () => {
        if (!editingItem) return;

        if (Boolean(editForm.isPublished) && seoSentinelReport && !seoSentinelReport.canPublish) {
            setSaveStatus({
                type: 'error',
                message: 'Publish blocked: fix SEO Sentinel critical issues first.',
            });
            return;
        }

        try {
            setSaving(true);
            // Parse schema markup if string
            const payload = { ...editForm };
            if (typeof payload.schemaMarkup === 'string' && payload.schemaMarkup) {
                try {
                    payload.schemaMarkup = JSON.parse(payload.schemaMarkup as string);
                } catch {
                    setSaveStatus({ type: 'error', message: 'Invalid JSON in schema markup' });
                    setSaving(false);
                    return;
                }
            }

            const schemaQa = validateSchemaIdentityGeo(payload.schemaMarkup);
            if (schemaQa.errors.length > 0) {
                setSaveStatus({
                    type: 'error',
                    message: `Schema QA failed: ${schemaQa.errors[0]}`,
                });
                setSaving(false);
                return;
            }

            if (Boolean(editForm.isPublished) && schemaQa.warnings.length > 0) {
                setSaveStatus({
                    type: 'error',
                    message: `Publish blocked by Schema QA: ${schemaQa.warnings[0]}`,
                });
                setSaving(false);
                return;
            }

            if (typeof payload.hreflangOverrides === 'string' && payload.hreflangOverrides) {
                try {
                    payload.hreflangOverrides = JSON.parse(payload.hreflangOverrides as string);
                } catch {
                    setSaveStatus({
                        type: 'error',
                        message: 'Invalid JSON in hreflang overrides',
                    });
                    setSaving(false);
                    return;
                }
            }

            await adminApi.updateContentLocation(editingItem.id, payload);
            setSaveStatus({ type: 'success', message: 'Saved successfully' });
            setEditingItem(null);
            await loadItems();
        } catch (err) {
            setSaveStatus({
                type: 'error',
                message: err instanceof Error ? err.message : 'Save failed',
            });
        } finally {
            setSaving(false);
        }
    };

    // Toggle publish
    const handleTogglePublish = async (item: ContentLocationItem) => {
        try {
            await adminApi.updateContentLocation(item.id, {
                isPublished: !item.isPublished,
                changeSummary: item.isPublished ? 'Unpublished' : 'Published',
            });
            setSaveStatus({
                type: 'success',
                message: item.isPublished ? 'Unpublished' : 'Published',
            });
            await loadItems();
        } catch (err) {
            setSaveStatus({
                type: 'error',
                message: err instanceof Error ? err.message : 'Toggle failed',
            });
        }
    };

    // Soft delete
    const handleDelete = async (id: number) => {
        if (!confirm('Move this item to trash?')) return;
        try {
            await adminApi.deleteContentLocation(id);
            setSaveStatus({ type: 'success', message: 'Moved to trash' });
            await loadItems();
        } catch (err) {
            setSaveStatus({
                type: 'error',
                message: err instanceof Error ? err.message : 'Delete failed',
            });
        }
    };

    // Restore
    const handleRestore = async (ids: number[]) => {
        try {
            await adminApi.bulkContentLocationAction('restore', ids);
            setSaveStatus({ type: 'success', message: 'Restored successfully' });
            await loadItems();
        } catch (err) {
            setSaveStatus({
                type: 'error',
                message: err instanceof Error ? err.message : 'Restore failed',
            });
        }
    };

    // Revisions
    const loadRevisions = async (id: number) => {
        try {
            setRevisionsItemId(id);
            setRevisionsLoading(true);
            const result = await adminApi.getContentLocationRevisions(id);
            setRevisions(result.data ?? []);
        } catch {
            setSaveStatus({ type: 'error', message: 'Failed to load revisions' });
        } finally {
            setRevisionsLoading(false);
        }
    };

    const handleRollback = async (revisionNumber: number) => {
        if (!revisionsItemId) return;
        if (
            !confirm(
                `Rollback to revision #${revisionNumber}? Current state will be saved as a new revision.`
            )
        )
            return;
        try {
            await adminApi.rollbackContentLocation(revisionsItemId, revisionNumber);
            setSaveStatus({
                type: 'success',
                message: `Rolled back to revision #${revisionNumber}`,
            });
            setRevisionsItemId(null);
            await loadItems();
        } catch (err) {
            setSaveStatus({
                type: 'error',
                message: err instanceof Error ? err.message : 'Rollback failed',
            });
        }
    };

    const handleAiTranslate = async (item: ContentLocationItem) => {
        const fields: Record<string, string> = {
            title_variant: item.titleVariant ?? '',
            description_variant: item.descriptionVariant ?? '',
            content_variant: item.contentVariant ?? '',
        };

        const hasAnyContent = Object.values(fields).some((value) => value.trim().length > 0);
        if (!hasAnyContent) {
            setSaveStatus({
                type: 'error',
                message: 'No Local SEO content to translate for this page',
            });
            return;
        }

        try {
            setTranslatingItemId(item.id);
            await adminApi.autoTranslate('content_locations', item.id, 'pl', fields);
            setSaveStatus({
                type: 'success',
                message: 'AI translations generated for EN and DE',
            });
        } catch (error) {
            setSaveStatus({
                type: 'error',
                message: error instanceof Error ? error.message : 'AI translation failed',
            });
        } finally {
            setTranslatingItemId(null);
        }
    };

    const generateAllLocalSeoPages = async () => {
        try {
            setLocalSeoGenerating(true);
            setLocalSeoGenerationError(null);

            const response = await adminApi.generateAllLocalSeoPages();
            if (response.data) {
                setLocalSeoGenerationReport(response.data);
                await loadItems();
                await loadSeoQa(true);
            }
        } catch (generationError) {
            const message =
                generationError instanceof Error
                    ? generationError.message
                    : 'Failed to generate local SEO pages';
            setLocalSeoGenerationError(message);
        } finally {
            setLocalSeoGenerating(false);
        }
    };

    const deleteAllLocalSeoPages = async () => {
        if (!confirm('Move all generated Local SEO pages to trash?')) {
            return;
        }

        try {
            setLocalSeoDeletingAll(true);
            setLocalSeoGenerationError(null);

            const response = await adminApi.deleteAllLocalSeoPages();
            const deleted = response.data?.deleted ?? 0;

            setSaveStatus({
                type: 'success',
                message: `Moved ${deleted} generated Local SEO pages to trash`,
            });
            setLocalSeoGenerationReport(null);

            await Promise.all([loadItems(), loadSeoQa(true)]);
        } catch (deleteError) {
            const message =
                deleteError instanceof Error
                    ? deleteError.message
                    : 'Failed to delete generated local SEO pages';
            setLocalSeoGenerationError(message);
        } finally {
            setLocalSeoDeletingAll(false);
        }
    };

    const permanentlyDeleteAllLocalSeoPages = async () => {
        if (!confirm('Permanently delete ALL generated Local SEO pages? This cannot be undone.')) {
            return;
        }

        try {
            setLocalSeoDeletingAllPermanent(true);
            setLocalSeoGenerationError(null);

            const response = await adminApi.deleteAllLocalSeoPages({ permanent: true });
            const deleted = response.data?.deleted ?? 0;

            setSaveStatus({
                type: 'success',
                message: `Permanently deleted ${deleted} generated Local SEO pages`,
            });
            setLocalSeoGenerationReport(null);

            await Promise.all([loadItems(), loadSeoQa(true)]);
        } catch (deleteError) {
            const message =
                deleteError instanceof Error
                    ? deleteError.message
                    : 'Failed to permanently delete generated local SEO pages';
            setLocalSeoGenerationError(message);
        } finally {
            setLocalSeoDeletingAllPermanent(false);
        }
    };

    const totalPages = Math.ceil(total / ITEMS_PER_PAGE);

    // KPIs
    const publishedCount = items.filter((i) => i.isPublished).length;
    const pendingReviewCount = items.filter((i) => i.aiContentStatus === 'review_required').length;
    const totalPageViews = items.reduce((sum, i) => sum + (i.pageViews ?? 0), 0);

    return (
        <div className="space-y-6">
            {/* Status Alert */}
            {saveStatus && (
                <div
                    className={`rounded-xl p-4 flex items-start gap-3 ${
                        saveStatus.type === 'success'
                            ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                            : 'bg-red-50 border border-red-200 text-red-700'
                    }`}
                >
                    {saveStatus.type === 'success' ? (
                        <CheckCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                    ) : (
                        <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                    )}
                    <p className="text-sm">{saveStatus.message}</p>
                    <button
                        onClick={() => setSaveStatus(null)}
                        className="ml-auto text-current opacity-60 hover:opacity-100"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-[#2D202C] tracking-tight">
                        Local SEO Pages
                    </h2>
                    <p className="text-sm text-[#8FA0B4] mt-1">
                        Manage dynamically generated location landing pages, metadata, and schema
                        markup
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => void handleGenerateDashboardAiInsights()}
                        disabled={loading || aiInsightsGenerating}
                        className="px-3.5 py-2 rounded-full border border-[#CEA277]/30 bg-gradient-to-r from-[#CEA277]/5 to-[#CEA277]/10 text-sm text-[#2D202C] inline-flex items-center gap-2 disabled:opacity-60 hover:from-[#CEA277]/10 hover:to-[#CEA277]/20 transition-all"
                    >
                        <Sparkles
                            className={`w-4 h-4 text-[#CEA277] ${aiInsightsGenerating ? 'animate-pulse' : ''}`}
                        />
                        {aiInsightsGenerating ? 'Generating…' : 'AI Insights'}
                    </button>
                    <button
                        onClick={() => void generateAllLocalSeoPages()}
                        disabled={
                            loading ||
                            localSeoGenerating ||
                            localSeoDeletingAll ||
                            localSeoDeletingAllPermanent
                        }
                        className="px-3.5 py-2 rounded-full border border-[#1D5394]/20 bg-[#1D5394]/5 text-sm text-[#1D5394] inline-flex items-center gap-2 disabled:opacity-60 hover:bg-[#1D5394]/10 transition-colors"
                    >
                        <Globe className={`w-4 h-4 ${localSeoGenerating ? 'animate-spin' : ''}`} />
                        Generate all local SEO pages
                    </button>
                    <button
                        onClick={() => void deleteAllLocalSeoPages()}
                        disabled={
                            loading ||
                            localSeoGenerating ||
                            localSeoDeletingAll ||
                            localSeoDeletingAllPermanent
                        }
                        className="px-3.5 py-2 rounded-full border border-red-200 bg-red-50 text-sm text-red-700 inline-flex items-center gap-2 disabled:opacity-60 hover:bg-red-100 transition-colors"
                    >
                        <Trash2
                            className={`w-4 h-4 ${localSeoDeletingAll ? 'animate-pulse' : ''}`}
                        />
                        {localSeoDeletingAll ? 'Deleting all pages…' : 'Delete all generated pages'}
                    </button>
                    {userRole === 'superadmin' ? (
                        <button
                            onClick={() => void permanentlyDeleteAllLocalSeoPages()}
                            disabled={
                                loading ||
                                localSeoGenerating ||
                                localSeoDeletingAll ||
                                localSeoDeletingAllPermanent
                            }
                            className="px-3.5 py-2 rounded-full border border-red-300 bg-red-100 text-sm text-red-800 inline-flex items-center gap-2 disabled:opacity-60 hover:bg-red-200 transition-colors"
                        >
                            <Trash2
                                className={`w-4 h-4 ${localSeoDeletingAllPermanent ? 'animate-pulse' : ''}`}
                            />
                            {localSeoDeletingAllPermanent
                                ? 'Permanently deleting…'
                                : 'Permanent delete all'}
                        </button>
                    ) : null}
                    <button
                        onClick={() => {
                            setViewMode('grid');
                            setPage(0);
                        }}
                        className={`px-3.5 py-2 rounded-full text-sm font-medium transition-colors ${
                            viewMode === 'grid'
                                ? 'bg-[#2D202C] text-white'
                                : 'border border-[#E8E3E1] text-[#5A6A7E] hover:bg-[#F0E8EF]/40'
                        }`}
                    >
                        <Globe className="w-4 h-4 inline mr-1.5" />
                        Active Pages
                    </button>
                    <button
                        onClick={() => {
                            setViewMode('trash');
                            setPage(0);
                        }}
                        className={`px-3.5 py-2 rounded-full text-sm font-medium transition-colors ${
                            viewMode === 'trash'
                                ? 'bg-[#2D202C] text-white'
                                : 'border border-[#E8E3E1] text-[#5A6A7E] hover:bg-[#F0E8EF]/40'
                        }`}
                    >
                        <Archive className="w-4 h-4 inline mr-1.5" />
                        Trash
                    </button>
                    <button
                        onClick={() => void loadItems()}
                        disabled={loading}
                        className="px-3.5 py-2 rounded-full border border-[#E8E3E1] bg-white text-sm text-[#5A6A7E] inline-flex items-center gap-2 disabled:opacity-60 hover:bg-[#F0E8EF]/40 transition-colors"
                    >
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        Refresh
                    </button>
                </div>
            </div>

            {localSeoGenerationError ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {localSeoGenerationError}
                </div>
            ) : null}

            {localSeoGenerationReport ? (
                <div className="rounded-xl border border-[#E8E3E1] bg-white/80 px-4 py-3 text-sm text-[#5A6A7E]">
                    <span className="font-medium text-[#2D202C] mr-2">Generation summary:</span>
                    {localSeoGenerationReport.totals.created} new pages,{' '}
                    {localSeoGenerationReport.totals.existing} already existed,{' '}
                    {localSeoGenerationReport.totals.skipped} skipped by gating rules across{' '}
                    {localSeoGenerationReport.targetCities.total} cities.
                </div>
            ) : null}

            {aiInsights ? (
                <div className="rounded-xl border border-[#CEA277]/20 bg-gradient-to-br from-[#CEA277]/[0.03] via-white to-white p-4">
                    <div className="flex items-center justify-between gap-2 mb-2">
                        <h4 className="text-sm font-semibold text-[#2D202C]">AI Insights</h4>
                        {aiInsightsGeneratedAt ? (
                            <span className="text-xs text-[#8FA0B4]">{aiInsightsGeneratedAt}</span>
                        ) : null}
                    </div>
                    <p className="text-sm text-[#2D202C]">{aiInsights.summary}</p>
                    {aiInsights.highlights.length > 0 ? (
                        <ul className="mt-2 list-disc list-inside text-sm text-[#5A6A7E] space-y-1">
                            {aiInsights.highlights.map((item) => (
                                <li key={item}>{item}</li>
                            ))}
                        </ul>
                    ) : null}
                </div>
            ) : null}

            <div className="rounded-2xl border border-[#E8E3E1]/60 bg-white p-5 shadow-[0_2px_12px_rgba(45,32,44,0.06)] space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h3 className="text-sm font-semibold text-[#2D202C] tracking-wide">
                            Geographic Targeting (Cities & Regions)
                        </h3>
                        <p className="text-xs text-[#8FA0B4] mt-1">
                            Manage location pages, slug routing, metadata, and geotargeting
                            parameters used to generate local landing pages.
                        </p>
                    </div>
                    <button
                        onClick={() => void loadLocations()}
                        disabled={locationsLoading}
                        className="px-3.5 py-2 rounded-full border border-[#E8E3E1] bg-white text-sm text-[#5A6A7E] inline-flex items-center gap-2 disabled:opacity-60 hover:bg-[#F0E8EF]/40 transition-colors"
                    >
                        <RefreshCw
                            className={`w-4 h-4 ${locationsLoading ? 'animate-spin' : ''}`}
                        />
                        Refresh Locations
                    </button>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    <div className="rounded-xl border border-[#E8E3E1] bg-[#FAFBFD] p-4 space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                    Location Name
                                </label>
                                <input
                                    type="text"
                                    value={locationForm.name}
                                    onChange={(event) =>
                                        setLocationForm((prev) => ({
                                            ...prev,
                                            name: event.target.value,
                                        }))
                                    }
                                    className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                    placeholder="Berlin"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                    URL Slug (optional)
                                </label>
                                <input
                                    type="text"
                                    value={locationForm.slug || ''}
                                    onChange={(event) =>
                                        setLocationForm((prev) => ({
                                            ...prev,
                                            slug: event.target.value,
                                        }))
                                    }
                                    className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                    placeholder="auto-generated"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div>
                                <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                    Type
                                </label>
                                <select
                                    value={locationForm.type}
                                    onChange={(event) =>
                                        setLocationForm((prev) => ({
                                            ...prev,
                                            type: event.target.value as LocationEntityType,
                                        }))
                                    }
                                    className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                >
                                    {LOCATION_TYPES.map((item) => (
                                        <option key={item.value} value={item.value}>
                                            {item.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                    Country
                                </label>
                                <input
                                    type="text"
                                    value={locationForm.country}
                                    onChange={(event) =>
                                        setLocationForm((prev) => ({
                                            ...prev,
                                            country: event.target.value,
                                        }))
                                    }
                                    className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                    placeholder="Germany"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                    Country Code
                                </label>
                                <input
                                    type="text"
                                    maxLength={2}
                                    value={locationForm.countryCode}
                                    onChange={(event) =>
                                        setLocationForm((prev) => ({
                                            ...prev,
                                            countryCode: event.target.value.toUpperCase(),
                                        }))
                                    }
                                    className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm uppercase focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                    placeholder="DE"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div>
                                <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                    Region
                                </label>
                                <input
                                    type="text"
                                    value={locationForm.region || ''}
                                    onChange={(event) =>
                                        setLocationForm((prev) => ({
                                            ...prev,
                                            region: event.target.value,
                                        }))
                                    }
                                    className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                    Region Code
                                </label>
                                <input
                                    type="text"
                                    value={locationForm.regionCode || ''}
                                    onChange={(event) =>
                                        setLocationForm((prev) => ({
                                            ...prev,
                                            regionCode: event.target.value,
                                        }))
                                    }
                                    className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                    Distance (km)
                                </label>
                                <input
                                    type="number"
                                    value={locationForm.distanceFromClinicKm ?? ''}
                                    onChange={(event) =>
                                        setLocationForm((prev) => ({
                                            ...prev,
                                            distanceFromClinicKm:
                                                event.target.value === ''
                                                    ? undefined
                                                    : Number(event.target.value),
                                        }))
                                    }
                                    className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                    Meta Title
                                </label>
                                <input
                                    type="text"
                                    value={locationForm.metaTitle || ''}
                                    onChange={(event) =>
                                        setLocationForm((prev) => ({
                                            ...prev,
                                            metaTitle: event.target.value,
                                        }))
                                    }
                                    className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                    SEO Keywords
                                </label>
                                <input
                                    type="text"
                                    value={locationForm.seoKeywords || ''}
                                    onChange={(event) =>
                                        setLocationForm((prev) => ({
                                            ...prev,
                                            seoKeywords: event.target.value,
                                        }))
                                    }
                                    className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                    placeholder="medical travel, berlin, plastic surgery"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                Meta Description
                            </label>
                            <textarea
                                rows={3}
                                value={locationForm.metaDescription || ''}
                                onChange={(event) =>
                                    setLocationForm((prev) => ({
                                        ...prev,
                                        metaDescription: event.target.value,
                                    }))
                                }
                                className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm resize-y focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                            />
                        </div>

                        <div className="flex items-center gap-4 text-sm text-[#5A6A7E]">
                            <label className="inline-flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={Boolean(locationForm.isActive)}
                                    onChange={(event) =>
                                        setLocationForm((prev) => ({
                                            ...prev,
                                            isActive: event.target.checked,
                                        }))
                                    }
                                />
                                Active
                            </label>
                            <label className="inline-flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={Boolean(locationForm.isPrimary)}
                                    onChange={(event) =>
                                        setLocationForm((prev) => ({
                                            ...prev,
                                            isPrimary: event.target.checked,
                                        }))
                                    }
                                />
                                Primary target
                            </label>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => void handleSaveLocation()}
                                disabled={locationSaving}
                                className="px-3.5 py-2 rounded-full border border-[#1D5394]/20 bg-[#1D5394]/5 text-sm text-[#1D5394] inline-flex items-center gap-2 disabled:opacity-60 hover:bg-[#1D5394]/10 transition-colors"
                            >
                                {locationSaving
                                    ? 'Saving…'
                                    : editingLocationSlug
                                      ? 'Update Location'
                                      : 'Create Location'}
                            </button>
                            {editingLocationSlug ? (
                                <button
                                    onClick={resetLocationForm}
                                    className="px-3.5 py-2 rounded-full border border-[#E8E3E1] bg-white text-sm text-[#5A6A7E] inline-flex items-center gap-2 hover:bg-[#F0E8EF]/40 transition-colors"
                                >
                                    Cancel Edit
                                </button>
                            ) : null}
                        </div>
                    </div>

                    <div className="rounded-xl border border-[#E8E3E1] bg-white overflow-hidden">
                        <div className="max-h-[560px] overflow-auto">
                            <table className="w-full text-sm">
                                <thead className="sticky top-0 bg-[#FAFBFD] border-b border-[#E8ECF0] text-left text-[#5A6A7E]">
                                    <tr>
                                        <th className="py-2.5 px-3 font-medium">Location</th>
                                        <th className="py-2.5 px-3 font-medium">Type</th>
                                        <th className="py-2.5 px-3 font-medium">Country</th>
                                        <th className="py-2.5 px-3 font-medium text-right">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {locations.map((location) => (
                                        <tr
                                            key={location.id}
                                            className="border-b border-[#F0F3F6] hover:bg-[#F7F5F4]/50"
                                        >
                                            <td className="py-2.5 px-3">
                                                <div className="font-medium text-[#2D202C]">
                                                    {location.name}
                                                </div>
                                                <div className="text-xs text-[#8FA0B4]">
                                                    /{location.slug}
                                                </div>
                                            </td>
                                            <td className="py-2.5 px-3 text-[#5A6A7E] capitalize">
                                                {location.type.replace('_', ' ')}
                                            </td>
                                            <td className="py-2.5 px-3 text-[#5A6A7E]">
                                                {location.country} ({location.countryCode})
                                            </td>
                                            <td className="py-2.5 px-3">
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        onClick={() => openEditLocation(location)}
                                                        className="p-1.5 rounded-lg text-[#5A6A7E] hover:bg-[#F0E8EF]/60 transition-colors"
                                                        title="Edit location"
                                                    >
                                                        <Edit3 className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() =>
                                                            void handleDeleteLocation(location.slug)
                                                        }
                                                        disabled={
                                                            locationDeletingSlug === location.slug
                                                        }
                                                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors disabled:opacity-40"
                                                        title="Delete location"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {locations.length === 0 && !locationsLoading ? (
                            <div className="px-4 py-6 text-sm text-[#8FA0B4] text-center">
                                No locations configured yet.
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>

            <div className="rounded-2xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white via-white to-[#FAFBFD] p-5 shadow-[0_2px_12px_rgba(45,32,44,0.06)]">
                <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                    <div>
                        <h3 className="text-sm font-semibold text-[#2D202C] tracking-wide">
                            Location-Based SEO QA Dashboard
                        </h3>
                        <p className="text-xs text-[#8FA0B4] mt-1">
                            Validation for location landing pages: SSR metadata, crawl/index status,
                            rankings, duplicate risk, and AI traffic insights.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <label className="inline-flex items-center gap-2 text-xs text-[#5A6A7E] px-3 py-2 border border-[#E8E3E1] rounded-full bg-white">
                            <input
                                type="checkbox"
                                checked={seoQaIncludeSsr}
                                onChange={(event) => setSeoQaIncludeSsr(event.target.checked)}
                            />
                            SSR checks
                        </label>
                        <button
                            onClick={() => void loadSeoQa(true)}
                            disabled={seoQaLoading || seoQaRefreshing}
                            className="px-3.5 py-2 rounded-full border border-[#E8E3E1] bg-white text-sm text-[#5A6A7E] inline-flex items-center gap-2 disabled:opacity-60 hover:bg-[#F0E8EF]/40 transition-colors"
                        >
                            <RefreshCw
                                className={`w-4 h-4 ${seoQaRefreshing ? 'animate-spin' : ''}`}
                            />
                            Sync
                        </button>
                        <button
                            onClick={() => void refreshSeoQa()}
                            disabled={seoQaLoading || seoQaRefreshing}
                            className="px-3.5 py-2 rounded-full border border-[#CEA277]/30 bg-gradient-to-r from-[#CEA277]/5 to-[#CEA277]/10 text-sm text-[#2D202C] inline-flex items-center gap-2 disabled:opacity-60 hover:from-[#CEA277]/10 hover:to-[#CEA277]/20 transition-all"
                        >
                            <Sparkles className="w-4 h-4 text-[#CEA277]" />
                            Full Refresh
                        </button>
                    </div>
                </div>

                {seoQaLoading && !seoQa ? (
                    <div className="py-8 flex items-center justify-center gap-2 text-sm text-[#8FA0B4]">
                        <RefreshCw className="w-4 h-4 animate-spin" /> Loading SEO QA metrics…
                    </div>
                ) : null}

                {seoQaError ? <p className="text-sm text-red-600 mb-3">{seoQaError}</p> : null}

                {seoQa ? (
                    <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
                            <div className="rounded-xl border border-[#E8E3E1] bg-white/70 p-4">
                                <p className="text-xs uppercase tracking-wide text-[#8FA0B4]">
                                    Tracked Pages
                                </p>
                                <p className="text-2xl font-bold text-[#2D202C] mt-1">
                                    {Number(seoQa.totals.trackedPages ?? 0).toLocaleString()}
                                </p>
                            </div>
                            <div className="rounded-xl border border-[#E8E3E1] bg-white/70 p-4">
                                <p className="text-xs uppercase tracking-wide text-[#8FA0B4]">
                                    Indexed Pages
                                </p>
                                <p className="text-2xl font-bold text-[#2D202C] mt-1">
                                    {Number(seoQa.totals.indexedPages ?? 0).toLocaleString()}
                                </p>
                            </div>
                            <div className="rounded-xl border border-[#E8E3E1] bg-white/70 p-4">
                                <p className="text-xs uppercase tracking-wide text-[#8FA0B4]">
                                    SSR Metadata Pass
                                </p>
                                <p className="text-2xl font-bold text-[#2D202C] mt-1">
                                    {seoQa.totals.ssrPassRate}%
                                </p>
                            </div>
                            <div className="rounded-xl border border-[#E8E3E1] bg-white/70 p-4">
                                <p className="text-xs uppercase tracking-wide text-[#8FA0B4]">
                                    Avg Position
                                </p>
                                <p className="text-2xl font-bold text-[#2D202C] mt-1">
                                    {seoQa.totals.averagePosition.toFixed(2)}
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mb-5">
                            <div className="rounded-xl border border-[#E8E3E1] bg-white/70 p-4">
                                <h4 className="text-sm font-semibold text-[#2D202C] mb-2">
                                    Crawl & Indexation Monitor
                                </h4>
                                <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                                    {Object.entries(seoQa.monitors.crawlStatus).map(
                                        ([status, count]) => (
                                            <div
                                                key={status}
                                                className="rounded-lg bg-[#F7F5F4] px-3 py-2 flex items-center justify-between"
                                            >
                                                <span className="text-[#5A6A7E] capitalize">
                                                    {status}
                                                </span>
                                                <span className="font-semibold text-[#2D202C]">
                                                    {count}
                                                </span>
                                            </div>
                                        )
                                    )}
                                </div>
                                <p className="text-xs text-[#8FA0B4]">
                                    Crawl errors detected: {seoQa.totals.crawlErrors}
                                </p>
                            </div>

                            <div className="rounded-xl border border-[#E8E3E1] bg-white/70 p-4">
                                <h4 className="text-sm font-semibold text-[#2D202C] mb-2">
                                    AI Traffic Analytics Insights
                                </h4>
                                <p className="text-sm text-[#5A6A7E] mb-2">
                                    {seoQa.aiInsights.summary}
                                </p>
                                <p className="text-xs text-[#8FA0B4] mb-1 uppercase tracking-wide">
                                    Risk level: {seoQa.aiInsights.riskLevel}
                                </p>
                                <ul className="list-disc list-inside text-sm text-[#5A6A7E] space-y-1">
                                    {seoQa.aiInsights.findings.slice(0, 3).map((item) => (
                                        <li key={item}>{item}</li>
                                    ))}
                                </ul>
                            </div>
                        </div>

                        <div className="rounded-xl border border-[#E8E3E1] bg-white/70 p-4">
                            <h4 className="text-sm font-semibold text-[#2D202C] mb-2">
                                Location Variant QA Matrix
                            </h4>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="text-left text-[#5A6A7E] border-b border-[#E8ECF0]">
                                            <th className="py-2 pr-3">Variant</th>
                                            <th className="py-2 pr-3">Schema</th>
                                            <th className="py-2 pr-3">OpenGraph</th>
                                            <th className="py-2 pr-3">hreflang</th>
                                            <th className="py-2 pr-3">Indexed</th>
                                            <th className="py-2 pr-3">Pos.</th>
                                            <th className="py-2 pr-3">Sessions 24h</th>
                                            <th className="py-2">Duplicate</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {seoQa.variants.slice(0, 18).map((item) => (
                                            <tr
                                                key={`${item.entityId}-${item.locationId}`}
                                                className="border-b border-[#F0F3F6]"
                                            >
                                                <td className="py-2 pr-3 text-[#2D202C] font-medium">
                                                    {item.procedureName} · {item.locationName}
                                                </td>
                                                <td className="py-2 pr-3 text-[#5A6A7E]">
                                                    {item.metadataValidation.schemaMedicalClinic ===
                                                    null
                                                        ? 'n/a'
                                                        : item.metadataValidation
                                                                .schemaMedicalClinic
                                                          ? 'pass'
                                                          : 'fail'}
                                                </td>
                                                <td className="py-2 pr-3 text-[#5A6A7E]">
                                                    {item.metadataValidation.openGraph === null
                                                        ? 'n/a'
                                                        : item.metadataValidation.openGraph
                                                          ? 'pass'
                                                          : 'fail'}
                                                </td>
                                                <td className="py-2 pr-3 text-[#5A6A7E]">
                                                    {item.metadataValidation.hreflang === null
                                                        ? 'n/a'
                                                        : item.metadataValidation.hreflang
                                                          ? 'pass'
                                                          : 'fail'}
                                                </td>
                                                <td className="py-2 pr-3 text-[#5A6A7E]">
                                                    {item.indexation.isIndexed === 1
                                                        ? 'yes'
                                                        : item.indexation.isIndexed === 0
                                                          ? 'no'
                                                          : 'unknown'}
                                                </td>
                                                <td className="py-2 pr-3 text-[#5A6A7E]">
                                                    {item.rankings.averagePosition > 0
                                                        ? item.rankings.averagePosition.toFixed(1)
                                                        : '—'}
                                                </td>
                                                <td className="py-2 pr-3 text-[#5A6A7E]">
                                                    {item.performance.sessions24h}
                                                </td>
                                                <td className="py-2 text-[#5A6A7E]">
                                                    {item.seoQuality.duplicateRisk ? 'risk' : 'ok'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                ) : null}
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="rounded-xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white to-[#FAFBFD] p-4 shadow-sm">
                    <p className="text-xs font-medium uppercase tracking-wide text-[#8FA0B4]">
                        Total Pages
                    </p>
                    <p className="text-2xl font-bold text-[#2D202C] mt-1">{total}</p>
                </div>
                <div className="rounded-xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white to-[#FAFBFD] p-4 shadow-sm">
                    <p className="text-xs font-medium uppercase tracking-wide text-[#8FA0B4]">
                        Published
                    </p>
                    <p className="text-2xl font-bold text-emerald-600 mt-1">{publishedCount}</p>
                </div>
                <div className="rounded-xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white to-[#FAFBFD] p-4 shadow-sm">
                    <p className="text-xs font-medium uppercase tracking-wide text-[#8FA0B4]">
                        Needs Review
                    </p>
                    <p className="text-2xl font-bold text-amber-600 mt-1">{pendingReviewCount}</p>
                </div>
                <div className="rounded-xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white to-[#FAFBFD] p-4 shadow-sm">
                    <p className="text-xs font-medium uppercase tracking-wide text-[#8FA0B4]">
                        Page Views
                    </p>
                    <p className="text-2xl font-bold text-[#1D5394] mt-1">
                        {totalPageViews.toLocaleString()}
                    </p>
                </div>
            </div>

            {/* Filters Bar */}
            <div className="rounded-xl border border-[#E8E3E1]/60 bg-white p-4 flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8FA0B4]" />
                    <input
                        type="text"
                        placeholder="Search by title, location, entity..."
                        value={searchQuery}
                        onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setPage(0);
                        }}
                        className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30 focus:border-[#CEA277]"
                    />
                </div>
                <select
                    value={filterEntityType}
                    onChange={(e) => {
                        setFilterEntityType(e.target.value);
                        setPage(0);
                    }}
                    className="px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm text-[#2D202C] bg-white focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                >
                    {ENTITY_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                            {t.label}
                        </option>
                    ))}
                </select>
                <select
                    value={filterAiStatus}
                    onChange={(e) => {
                        setFilterAiStatus(e.target.value);
                        setPage(0);
                    }}
                    className="px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm text-[#2D202C] bg-white focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                >
                    {AI_STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                            {s.label}
                        </option>
                    ))}
                </select>
                <select
                    value={filterPublished === null ? '' : filterPublished ? 'true' : 'false'}
                    onChange={(e) => {
                        const v = e.target.value;
                        setFilterPublished(v === '' ? null : v === 'true');
                        setPage(0);
                    }}
                    className="px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm text-[#2D202C] bg-white focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                >
                    <option value="">All publish states</option>
                    <option value="true">Published</option>
                    <option value="false">Unpublished</option>
                </select>
                <Filter className="w-4 h-4 text-[#8FA0B4]" />
            </div>

            {/* Bulk Actions (when selected) */}
            {selectedIds.size > 0 && (
                <div className="rounded-xl border border-[#CEA277]/30 bg-[#CEA277]/5 p-3 flex flex-wrap items-center gap-3">
                    <span className="text-sm font-medium text-[#2D202C]">
                        {selectedIds.size} selected
                    </span>
                    {viewMode === 'grid' ? (
                        <>
                            <button
                                onClick={() => void handleBulkAction('publish')}
                                disabled={bulkLoading}
                                className="px-3 py-1.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 hover:bg-emerald-200 disabled:opacity-50 transition-colors"
                            >
                                Publish
                            </button>
                            <button
                                onClick={() => void handleBulkAction('unpublish')}
                                disabled={bulkLoading}
                                className="px-3 py-1.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700 hover:bg-amber-200 disabled:opacity-50 transition-colors"
                            >
                                Unpublish
                            </button>
                            <button
                                onClick={() => void handleBulkAction('delete')}
                                disabled={bulkLoading}
                                className="px-3 py-1.5 rounded-full text-xs font-medium bg-red-100 text-red-700 hover:bg-red-200 disabled:opacity-50 transition-colors"
                            >
                                Move to Trash
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                onClick={() => void handleBulkAction('restore')}
                                disabled={bulkLoading}
                                className="px-3 py-1.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 hover:bg-blue-200 disabled:opacity-50 transition-colors"
                            >
                                Restore All
                            </button>
                            <button
                                onClick={() => {
                                    if (
                                        confirm(
                                            'Permanently delete selected items? This cannot be undone.'
                                        )
                                    )
                                        void handleBulkAction('permanent_delete');
                                }}
                                disabled={bulkLoading}
                                className="px-3 py-1.5 rounded-full text-xs font-medium bg-red-100 text-red-700 hover:bg-red-200 disabled:opacity-50 transition-colors"
                            >
                                Permanently Delete
                            </button>
                        </>
                    )}
                    <button
                        onClick={() => setSelectedIds(new Set())}
                        className="ml-auto text-xs text-[#5A6A7E] hover:text-[#2D202C]"
                    >
                        Clear
                    </button>
                </div>
            )}

            {/* Loading State */}
            {loading && (
                <div className="py-12 flex flex-col items-center justify-center gap-3">
                    <div className="animate-spin rounded-full h-10 w-10 border-2 border-[#F0E8EF] border-t-[#CEA277]" />
                    <p className="text-sm text-[#8FA0B4]">Loading local SEO pages…</p>
                </div>
            )}

            {/* Grid */}
            {!loading && items.length === 0 && (
                <div className="py-16 text-center text-[#8FA0B4]">
                    <Globe className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p className="text-lg font-medium text-[#2D202C]">
                        {viewMode === 'trash' ? 'Trash is empty' : 'No local SEO pages found'}
                    </p>
                    <p className="text-sm mt-1">
                        {viewMode === 'trash'
                            ? 'Deleted pages will appear here for recovery'
                            : 'Generate pages from this Local SEO dashboard or adjust your filters'}
                    </p>
                </div>
            )}

            {!loading && items.length > 0 && (
                <div className="rounded-xl border border-[#E8E3E1]/60 bg-white overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-[#5A6A7E] border-b border-[#E8ECF0] bg-[#FAFBFD]">
                                    <th className="py-3 pl-4 pr-2 w-10">
                                        <button
                                            onClick={toggleSelectAll}
                                            className="text-[#8FA0B4] hover:text-[#2D202C]"
                                        >
                                            {allSelected ? (
                                                <CheckSquare className="w-4 h-4" />
                                            ) : (
                                                <Square className="w-4 h-4" />
                                            )}
                                        </button>
                                    </th>
                                    <th className="py-3 px-3 font-medium">Entity / Location</th>
                                    <th className="py-3 px-3 font-medium">Type</th>
                                    <th className="py-3 px-3 font-medium">AI Status</th>
                                    <th className="py-3 px-3 font-medium">Published</th>
                                    <th className="py-3 px-3 font-medium text-right">Views</th>
                                    <th className="py-3 px-3 font-medium">Updated</th>
                                    <th className="py-3 px-3 font-medium text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((item) => (
                                    <tr
                                        key={item.id}
                                        className={`border-b border-[#F0F3F6] transition-colors hover:bg-[#F7F5F4]/50 ${
                                            selectedIds.has(item.id) ? 'bg-[#CEA277]/5' : ''
                                        }`}
                                    >
                                        <td className="py-3 pl-4 pr-2">
                                            <button
                                                onClick={() => toggleSelect(item.id)}
                                                className="text-[#8FA0B4] hover:text-[#2D202C]"
                                            >
                                                {selectedIds.has(item.id) ? (
                                                    <CheckSquare className="w-4 h-4 text-[#CEA277]" />
                                                ) : (
                                                    <Square className="w-4 h-4" />
                                                )}
                                            </button>
                                        </td>
                                        <td className="py-3 px-3">
                                            <div className="font-medium text-[#2D202C] truncate max-w-[300px]">
                                                {item.entity?.name ?? `Entity #${item.entityId}`}
                                            </div>
                                            <div className="text-xs text-[#8FA0B4] flex items-center gap-1 mt-0.5">
                                                <MapPin className="w-3 h-3" />
                                                {item.location?.name ??
                                                    `Location #${item.locationId}`}
                                                {item.location?.country
                                                    ? `, ${item.location.country}`
                                                    : ''}
                                            </div>
                                        </td>
                                        <td className="py-3 px-3">
                                            <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-[#F0E8EF] text-[#2D202C] capitalize">
                                                {formatEntityTypeLabel(item.entityType)}
                                            </span>
                                        </td>
                                        <td className="py-3 px-3">
                                            <span
                                                className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(item.aiContentStatus)}`}
                                            >
                                                {item.aiContentStatus.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td className="py-3 px-3">
                                            <button
                                                onClick={() => void handleTogglePublish(item)}
                                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium transition-colors ${
                                                    item.isPublished
                                                        ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                                                        : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                                                }`}
                                            >
                                                {item.isPublished ? (
                                                    <Eye className="w-3 h-3" />
                                                ) : (
                                                    <EyeOff className="w-3 h-3" />
                                                )}
                                                {item.isPublished ? 'Live' : 'Draft'}
                                            </button>
                                        </td>
                                        <td className="py-3 px-3 text-right font-medium text-[#2D202C]">
                                            {(item.pageViews ?? 0).toLocaleString()}
                                        </td>
                                        <td className="py-3 px-3 text-xs text-[#8FA0B4]">
                                            {formatDate(item.updatedAt)}
                                        </td>
                                        <td className="py-3 px-3">
                                            <div className="flex items-center justify-end gap-1">
                                                {viewMode === 'trash' ? (
                                                    <button
                                                        onClick={() =>
                                                            void handleRestore([item.id])
                                                        }
                                                        className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors"
                                                        title="Restore"
                                                    >
                                                        <ArchiveRestore className="w-4 h-4" />
                                                    </button>
                                                ) : (
                                                    <>
                                                        <button
                                                            onClick={() => setPreviewItem(item)}
                                                            className="p-1.5 rounded-lg text-[#5A6A7E] hover:bg-[#F0E8EF]/60 transition-colors"
                                                            title="Preview"
                                                        >
                                                            <Eye className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() =>
                                                                void handleAiTranslate(item)
                                                            }
                                                            disabled={translatingItemId === item.id}
                                                            className="p-1.5 rounded-lg text-[#CEA277] hover:bg-[#F0E8EF]/60 transition-colors disabled:opacity-50"
                                                            title="AI Translate"
                                                        >
                                                            <Sparkles
                                                                className={`w-4 h-4 ${translatingItemId === item.id ? 'animate-pulse' : ''}`}
                                                            />
                                                        </button>
                                                        <button
                                                            onClick={() =>
                                                                void loadTranslationsForItem(item)
                                                            }
                                                            className="p-1.5 rounded-lg text-[#5A6A7E] hover:bg-[#F0E8EF]/60 transition-colors"
                                                            title="View translations"
                                                        >
                                                            <Languages className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => openEdit(item)}
                                                            className="p-1.5 rounded-lg text-[#5A6A7E] hover:bg-[#F0E8EF]/60 transition-colors"
                                                            title="Edit"
                                                        >
                                                            <Edit3 className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() =>
                                                                void loadRevisions(item.id)
                                                            }
                                                            className="p-1.5 rounded-lg text-[#5A6A7E] hover:bg-[#F0E8EF]/60 transition-colors"
                                                            title="History"
                                                        >
                                                            <History className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() =>
                                                                void handleDelete(item.id)
                                                            }
                                                            className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 transition-colors"
                                                            title="Delete"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-between px-4 py-3 border-t border-[#E8ECF0]">
                            <p className="text-xs text-[#8FA0B4]">
                                Showing {page * ITEMS_PER_PAGE + 1}-
                                {Math.min((page + 1) * ITEMS_PER_PAGE, total)} of {total}
                            </p>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => setPage(Math.max(0, page - 1))}
                                    disabled={page === 0}
                                    className="px-3 py-1.5 rounded-lg border border-[#E8E3E1] text-xs text-[#5A6A7E] disabled:opacity-40 hover:bg-[#F0E8EF]/40 transition-colors"
                                >
                                    Previous
                                </button>
                                <span className="text-xs text-[#5A6A7E] px-2">
                                    {page + 1} / {totalPages}
                                </span>
                                <button
                                    onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                                    disabled={page >= totalPages - 1}
                                    className="px-3 py-1.5 rounded-lg border border-[#E8E3E1] text-xs text-[#5A6A7E] disabled:opacity-40 hover:bg-[#F0E8EF]/40 transition-colors"
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Edit Modal */}
            {editingItem && (
                <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/40 backdrop-blur-sm overflow-y-auto p-4 pt-8">
                    <div className="w-full max-w-6xl bg-white rounded-2xl shadow-2xl">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8E3E1]">
                            <div>
                                <h3 className="text-lg font-semibold text-[#2D202C]">
                                    Edit Local SEO Page
                                </h3>
                                <p className="text-xs text-[#8FA0B4] mt-0.5">
                                    {editingItem.entity?.name} — {editingItem.location?.name}
                                </p>
                            </div>
                            <button
                                onClick={() => setEditingItem(null)}
                                className="p-2 rounded-lg hover:bg-[#F0F4F8] text-[#6B7C93]"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6 space-y-5 max-h-[85vh] overflow-y-auto">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-xs text-[#8FA0B4]">
                                    Use AI to improve Local SEO fields.
                                </p>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            schemaMarkupSectionRef.current?.scrollIntoView({
                                                behavior: 'smooth',
                                                block: 'center',
                                            })
                                        }
                                        className="px-3.5 py-2 rounded-full border border-[#E8E3E1] bg-white text-sm text-[#5A6A7E] inline-flex items-center gap-2 hover:bg-[#F0E8EF]/40 transition-colors"
                                    >
                                        Schema Markup (JSON-LD)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => void handleGenerateWithAi()}
                                        disabled={aiDraftGenerating}
                                        className="px-3.5 py-2 rounded-full border border-[#CEA277]/30 bg-gradient-to-r from-[#CEA277]/5 to-[#CEA277]/10 text-sm text-[#2D202C] inline-flex items-center gap-2 disabled:opacity-60 hover:from-[#CEA277]/10 hover:to-[#CEA277]/20 transition-all"
                                    >
                                        <Sparkles
                                            className={`w-4 h-4 text-[#CEA277] ${aiDraftGenerating ? 'animate-pulse' : ''}`}
                                        />
                                        {aiDraftGenerating ? 'Generating…' : 'Generate with AI'}
                                    </button>
                                </div>
                            </div>

                            {/* Metadata Group */}
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-xs font-medium uppercase tracking-wide text-[#8FA0B4] mb-1.5">
                                        Title Variant
                                    </label>
                                    <input
                                        type="text"
                                        value={(editForm.titleVariant as string) ?? ''}
                                        onChange={(e) =>
                                            setEditForm((f) => ({
                                                ...f,
                                                titleVariant: e.target.value,
                                            }))
                                        }
                                        className="w-full px-3 py-2.5 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30 focus:border-[#CEA277]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium uppercase tracking-wide text-[#8FA0B4] mb-1.5">
                                        Canonical URL
                                    </label>
                                    <input
                                        type="text"
                                        value={(editForm.canonicalUrl as string) ?? ''}
                                        onChange={(e) =>
                                            setEditForm((f) => ({
                                                ...f,
                                                canonicalUrl: e.target.value,
                                            }))
                                        }
                                        className="w-full px-3 py-2.5 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30 focus:border-[#CEA277]"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-medium uppercase tracking-wide text-[#8FA0B4] mb-1.5">
                                    Description Variant
                                </label>
                                <textarea
                                    rows={6}
                                    value={(editForm.descriptionVariant as string) ?? ''}
                                    onChange={(e) =>
                                        setEditForm((f) => ({
                                            ...f,
                                            descriptionVariant: e.target.value,
                                        }))
                                    }
                                    className="w-full px-3 py-2.5 rounded-lg border border-[#E8E3E1] text-sm resize-y focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30 focus:border-[#CEA277]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium uppercase tracking-wide text-[#8FA0B4] mb-1.5">
                                    Content Variant
                                </label>
                                <textarea
                                    rows={12}
                                    value={(editForm.contentVariant as string) ?? ''}
                                    onChange={(e) =>
                                        setEditForm((f) => ({
                                            ...f,
                                            contentVariant: e.target.value,
                                        }))
                                    }
                                    className="w-full px-3 py-2.5 rounded-lg border border-[#E8E3E1] text-sm resize-y focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30 focus:border-[#CEA277]"
                                />
                            </div>

                            {/* Schema Markup */}
                            <div ref={schemaMarkupSectionRef}>
                                <div className="mb-1.5 flex items-center justify-between gap-2">
                                    <label className="block text-xs font-medium uppercase tracking-wide text-[#8FA0B4]">
                                        Schema Markup (JSON-LD)
                                    </label>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={handleFormatSchemaMarkup}
                                            className="px-3 py-1.5 rounded-full border border-[#E8E3E1] bg-white text-xs text-[#5A6A7E] inline-flex items-center gap-1.5 hover:bg-[#F0E8EF]/40 transition-colors"
                                        >
                                            Format JSON
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleInjectSchemaOrgJson}
                                            className="px-3 py-1.5 rounded-full border border-[#CEA277]/30 bg-gradient-to-r from-[#CEA277]/5 to-[#CEA277]/10 text-xs text-[#2D202C] inline-flex items-center gap-1.5 hover:from-[#CEA277]/10 hover:to-[#CEA277]/20 transition-all"
                                        >
                                            <Sparkles className="w-3.5 h-3.5 text-[#CEA277]" />
                                            {schemaInjected
                                                ? 'Inject Schema.org JSON ✓'
                                                : 'Inject Schema.org JSON'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleInjectHreflangEverywhere}
                                            className="px-3 py-1.5 rounded-full border border-[#CEA277]/30 bg-gradient-to-r from-[#CEA277]/5 to-[#CEA277]/10 text-xs text-[#2D202C] inline-flex items-center gap-1.5 hover:from-[#CEA277]/10 hover:to-[#CEA277]/20 transition-all"
                                        >
                                            <Sparkles className="w-3.5 h-3.5 text-[#CEA277]" />
                                            {hreflangInjected
                                                ? 'Hreflang Injectjon everywhere ✓'
                                                : 'Hreflang Injectjon everywhere'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => void handleGenerateWithAi()}
                                            disabled={aiDraftGenerating}
                                            className="px-3 py-1.5 rounded-full border border-[#CEA277]/30 bg-gradient-to-r from-[#CEA277]/5 to-[#CEA277]/10 text-xs text-[#2D202C] inline-flex items-center gap-1.5 disabled:opacity-60 hover:from-[#CEA277]/10 hover:to-[#CEA277]/20 transition-all"
                                        >
                                            <Sparkles
                                                className={`w-3.5 h-3.5 text-[#CEA277] ${aiDraftGenerating ? 'animate-pulse' : ''}`}
                                            />
                                            {aiDraftGenerating ? 'Generating…' : 'Generate with AI'}
                                        </button>
                                    </div>
                                </div>
                                <textarea
                                    rows={14}
                                    value={
                                        typeof editForm.schemaMarkup === 'string'
                                            ? editForm.schemaMarkup
                                            : editForm.schemaMarkup
                                              ? JSON.stringify(editForm.schemaMarkup, null, 2)
                                              : ''
                                    }
                                    onChange={(e) =>
                                        setEditForm((f) => ({
                                            ...f,
                                            schemaMarkup: e.target.value,
                                        }))
                                    }
                                    className="w-full px-3 py-2.5 rounded-lg border border-[#E8E3E1] text-sm font-mono resize-y focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30 focus:border-[#CEA277]"
                                    placeholder='{"@context": "https://schema.org", ...}'
                                />
                                {(liveSchemaQa.errors.length > 0 ||
                                    liveSchemaQa.warnings.length > 0) && (
                                    <div className="mt-3 rounded-xl border border-[#E8E3E1] bg-[#F8FAFC] p-3">
                                        <p className="text-xs font-medium uppercase tracking-wide text-[#5A6A7E]">
                                            Schema QA (live)
                                        </p>
                                        {liveSchemaQa.errors.length > 0 && (
                                            <div className="mt-2">
                                                <p className="text-xs font-semibold text-red-600">
                                                    Errors ({liveSchemaQa.errors.length})
                                                </p>
                                                <ul className="mt-1 list-disc pl-4 space-y-0.5 text-xs text-red-700">
                                                    {liveSchemaQa.errors.map((issue) => (
                                                        <li key={`schema-qa-error-${issue}`}>
                                                            {issue}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}
                                        {liveSchemaQa.warnings.length > 0 && (
                                            <div className="mt-2">
                                                <p className="text-xs font-semibold text-amber-700">
                                                    Warnings ({liveSchemaQa.warnings.length})
                                                </p>
                                                <ul className="mt-1 list-disc pl-4 space-y-0.5 text-xs text-amber-700">
                                                    {liveSchemaQa.warnings.map((issue) => (
                                                        <li key={`schema-qa-warning-${issue}`}>
                                                            {issue}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Hreflang Overrides */}
                            <div>
                                <div className="mb-1.5 flex items-center justify-between gap-2">
                                    <label className="block text-xs font-medium uppercase tracking-wide text-[#8FA0B4]">
                                        Hreflang Overrides (JSON)
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => void handleGenerateWithAi()}
                                        disabled={aiDraftGenerating}
                                        className="px-3 py-1.5 rounded-full border border-[#CEA277]/30 bg-gradient-to-r from-[#CEA277]/5 to-[#CEA277]/10 text-xs text-[#2D202C] inline-flex items-center gap-1.5 disabled:opacity-60 hover:from-[#CEA277]/10 hover:to-[#CEA277]/20 transition-all"
                                    >
                                        <Sparkles
                                            className={`w-3.5 h-3.5 text-[#CEA277] ${aiDraftGenerating ? 'animate-pulse' : ''}`}
                                        />
                                        {aiDraftGenerating ? 'Generating…' : 'Generate with AI'}
                                    </button>
                                </div>
                                <textarea
                                    rows={8}
                                    value={
                                        typeof editForm.hreflangOverrides === 'string'
                                            ? editForm.hreflangOverrides
                                            : editForm.hreflangOverrides
                                              ? JSON.stringify(editForm.hreflangOverrides, null, 2)
                                              : ''
                                    }
                                    onChange={(e) =>
                                        setEditForm((f) => ({
                                            ...f,
                                            hreflangOverrides: e.target.value,
                                        }))
                                    }
                                    className="w-full px-3 py-2.5 rounded-lg border border-[#E8E3E1] text-sm font-mono resize-y focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30 focus:border-[#CEA277]"
                                    placeholder='{"en": "/en/procedures/...", "de": "/de/procedures/..."}'
                                />
                            </div>

                            <SeoSentinel
                                input={{
                                    profile: 'local-seo',
                                    isDraft: !editForm.isPublished,
                                    metaTitle: String(editForm.titleVariant ?? ''),
                                    metaDescription: String(editForm.descriptionVariant ?? ''),
                                    h1:
                                        String(editForm.titleVariant ?? '').trim() ||
                                        editingItem.entity?.name ||
                                        '',
                                    slug: editingItem.entity?.slug || '',
                                    canonicalUrl: String(editForm.canonicalUrl ?? ''),
                                    schemaMarkup: editForm.schemaMarkup,
                                    schemaExpectedTypes: getSchemaTypesForEntity(
                                        editingItem.entityType
                                    ),
                                    requireSchema: true,
                                    hreflangOverrides: editForm.hreflangOverrides,
                                    requireHreflang: true,
                                    locales: ['pl', 'en', 'de'],
                                }}
                                onReportChange={setSeoSentinelReport}
                            />

                            {/* Toggles */}
                            <div className="flex items-center gap-6">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={editForm.isPublished ?? false}
                                        onChange={(e) =>
                                            setEditForm((f) => ({
                                                ...f,
                                                isPublished: e.target.checked,
                                            }))
                                        }
                                        className="w-4 h-4 rounded border-[#E8E3E1] text-[#CEA277] focus:ring-[#CEA277]"
                                    />
                                    <span className="text-sm text-[#2D202C]">Published</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={editForm.isCanonical ?? false}
                                        onChange={(e) =>
                                            setEditForm((f) => ({
                                                ...f,
                                                isCanonical: e.target.checked,
                                            }))
                                        }
                                        className="w-4 h-4 rounded border-[#E8E3E1] text-[#CEA277] focus:ring-[#CEA277]"
                                    />
                                    <span className="text-sm text-[#2D202C]">Canonical</span>
                                </label>
                            </div>

                            {/* Change summary */}
                            <div>
                                <label className="block text-xs font-medium uppercase tracking-wide text-[#8FA0B4] mb-1.5">
                                    Change Summary (for revision history)
                                </label>
                                <input
                                    type="text"
                                    value={(editForm.changeSummary as string) ?? ''}
                                    onChange={(e) =>
                                        setEditForm((f) => ({
                                            ...f,
                                            changeSummary: e.target.value,
                                        }))
                                    }
                                    placeholder="e.g. Updated meta description for Berlin page"
                                    className="w-full px-3 py-2.5 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30 focus:border-[#CEA277]"
                                />
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E8E3E1]">
                            <button
                                onClick={() => setEditingItem(null)}
                                className="px-4 py-2.5 rounded-lg border border-[#E8E3E1] text-sm text-[#5A6A7E] hover:bg-[#F0F4F8] transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => void handleSave()}
                                disabled={saving}
                                className="px-6 py-2.5 rounded-lg bg-[#2D202C] text-white text-sm font-medium hover:bg-[#2D202C]/90 transition-colors disabled:opacity-50"
                            >
                                {saving ? 'Saving…' : 'Save Changes'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Revision History Modal */}
            {revisionsItemId !== null && (
                <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/40 backdrop-blur-sm overflow-y-auto p-4 pt-8">
                    <div className="w-full max-w-5xl bg-white rounded-2xl shadow-2xl">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8E3E1]">
                            <div className="flex items-center gap-2">
                                <History className="w-5 h-5 text-[#CEA277]" />
                                <h3 className="text-lg font-semibold text-[#2D202C]">
                                    Revision History
                                </h3>
                            </div>
                            <button
                                onClick={() => setRevisionsItemId(null)}
                                className="p-2 rounded-lg hover:bg-[#F0F4F8] text-[#6B7C93]"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 max-h-[82vh] overflow-y-auto">
                            {revisionsLoading ? (
                                <div className="py-8 flex items-center justify-center gap-2 text-sm text-[#8FA0B4]">
                                    <RefreshCw className="w-4 h-4 animate-spin" /> Loading
                                    revisions…
                                </div>
                            ) : revisions.length === 0 ? (
                                <p className="text-sm text-[#8FA0B4] py-8 text-center">
                                    No revisions yet
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    {revisions.map((rev) => (
                                        <div
                                            key={rev.id}
                                            className="rounded-xl border border-[#E8E3E1] p-4 hover:border-[#CEA277]/30 transition-colors"
                                        >
                                            <div className="flex items-start justify-between">
                                                <div>
                                                    <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-[#F0E8EF] text-[#2D202C]">
                                                        Rev #{rev.revisionNumber}
                                                    </span>
                                                    <span className="text-xs text-[#8FA0B4] ml-2">
                                                        {formatDate(rev.createdAt)}
                                                    </span>
                                                    {rev.changedByEmail && (
                                                        <span className="text-xs text-[#8FA0B4] ml-2">
                                                            by {rev.changedByEmail}
                                                        </span>
                                                    )}
                                                </div>
                                                <button
                                                    onClick={() =>
                                                        void handleRollback(rev.revisionNumber)
                                                    }
                                                    className="px-3 py-1 rounded-lg text-xs font-medium text-[#1D5394] border border-[#1D5394]/20 hover:bg-[#1D5394]/5 transition-colors"
                                                >
                                                    <RotateCcw className="w-3 h-3 inline mr-1" />
                                                    Rollback
                                                </button>
                                            </div>
                                            {rev.changeSummary && (
                                                <p className="text-sm text-[#5A6A7E] mt-2">
                                                    {rev.changeSummary}
                                                </p>
                                            )}
                                            <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-[#8FA0B4]">
                                                <div>
                                                    <span className="font-medium">Title:</span>{' '}
                                                    {rev.titleVariant
                                                        ? rev.titleVariant.substring(0, 60) + '…'
                                                        : '—'}
                                                </div>
                                                <div>
                                                    <span className="font-medium">Canonical:</span>{' '}
                                                    {rev.canonicalUrl ?? '—'}
                                                </div>
                                                <div>
                                                    <span className="font-medium">Published:</span>{' '}
                                                    {rev.isPublished ? 'Yes' : 'No'}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {translationsItem && (
                <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/40 backdrop-blur-sm overflow-y-auto p-4 pt-8">
                    <div className="w-full max-w-6xl bg-white rounded-2xl shadow-2xl">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8E3E1]">
                            <div className="flex items-center gap-2">
                                <Languages className="w-5 h-5 text-[#CEA277]" />
                                <h3 className="text-lg font-semibold text-[#2D202C]">
                                    Page Translations
                                </h3>
                            </div>
                            <button
                                onClick={() => setTranslationsItem(null)}
                                className="p-2 rounded-lg hover:bg-[#F0F4F8] text-[#6B7C93]"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6 max-h-[82vh] overflow-y-auto">
                            <p className="text-xs text-[#8FA0B4] mb-4">
                                {translationsItem.entity?.name} — {translationsItem.location?.name}
                            </p>
                            {translationsLoading ? (
                                <div className="py-8 flex items-center justify-center gap-2 text-sm text-[#8FA0B4]">
                                    <RefreshCw className="w-4 h-4 animate-spin" /> Loading
                                    translations…
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {(['pl', 'en', 'de'] as const).map((lang) => {
                                        const langData = translationsData[lang] ?? {};
                                        const titleValue =
                                            langData.title_variant?.value ??
                                            (lang === 'pl'
                                                ? (translationsItem.titleVariant ?? '')
                                                : '');
                                        const descriptionValue =
                                            langData.description_variant?.value ??
                                            (lang === 'pl'
                                                ? (translationsItem.descriptionVariant ?? '')
                                                : '');
                                        const contentValue =
                                            langData.content_variant?.value ??
                                            (lang === 'pl'
                                                ? (translationsItem.contentVariant ?? '')
                                                : '');

                                        return (
                                            <div
                                                key={lang}
                                                className="rounded-xl border border-[#E8E3E1] bg-white/80 p-4"
                                            >
                                                <p className="text-xs uppercase tracking-wide text-[#8FA0B4] mb-2">
                                                    {lang}
                                                </p>
                                                <div className="space-y-3 text-sm">
                                                    <div>
                                                        <p className="text-xs text-[#8FA0B4] mb-1">
                                                            Title
                                                        </p>
                                                        <p className="text-[#2D202C]">
                                                            {titleValue || '—'}
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <p className="text-xs text-[#8FA0B4] mb-1">
                                                            Description
                                                        </p>
                                                        <p className="text-[#5A6A7E]">
                                                            {descriptionValue || '—'}
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <p className="text-xs text-[#8FA0B4] mb-1">
                                                            Content
                                                        </p>
                                                        <p className="text-[#5A6A7E] whitespace-pre-wrap break-words">
                                                            {contentValue || '—'}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Preview Modal */}
            {previewItem && (
                <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/40 backdrop-blur-sm overflow-y-auto p-4 pt-8">
                    <div className="w-full max-w-5xl bg-white rounded-2xl shadow-2xl">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8E3E1]">
                            <div className="flex items-center gap-3">
                                <Eye className="w-5 h-5 text-[#CEA277]" />
                                <h3 className="text-lg font-semibold text-[#2D202C]">
                                    Live Preview
                                </h3>
                                <div className="flex items-center gap-1 ml-4">
                                    {(
                                        [
                                            { device: 'desktop', icon: Monitor, width: '100%' },
                                            { device: 'tablet', icon: Tablet, width: '768px' },
                                            { device: 'mobile', icon: Smartphone, width: '375px' },
                                        ] as const
                                    ).map(({ device, icon: Icon }) => (
                                        <button
                                            key={device}
                                            onClick={() => setPreviewDevice(device)}
                                            className={`p-2 rounded-lg transition-colors ${
                                                previewDevice === device
                                                    ? 'bg-[#2D202C] text-white'
                                                    : 'text-[#5A6A7E] hover:bg-[#F0E8EF]/40'
                                            }`}
                                            title={device}
                                        >
                                            <Icon className="w-4 h-4" />
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <button
                                onClick={() => setPreviewItem(null)}
                                className="p-2 rounded-lg hover:bg-[#F0F4F8] text-[#6B7C93]"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 flex justify-center">
                            <div
                                className="border border-[#E8E3E1] rounded-xl overflow-hidden bg-white transition-all duration-300"
                                style={{
                                    width:
                                        previewDevice === 'desktop'
                                            ? '100%'
                                            : previewDevice === 'tablet'
                                              ? '768px'
                                              : '375px',
                                    maxWidth: '100%',
                                }}
                            >
                                {/* Simulated browser chrome */}
                                <div className="bg-[#F7F5F4] px-4 py-2 flex items-center gap-2 border-b border-[#E8E3E1]">
                                    <div className="flex gap-1.5">
                                        <div className="w-3 h-3 rounded-full bg-red-300" />
                                        <div className="w-3 h-3 rounded-full bg-amber-300" />
                                        <div className="w-3 h-3 rounded-full bg-emerald-300" />
                                    </div>
                                    <div className="flex-1 bg-white rounded px-3 py-1 text-xs text-[#8FA0B4] truncate">
                                        {previewItem.canonicalUrl
                                            ? `https://artmedicalcenter.com/pl${previewItem.canonicalUrl}`
                                            : '—'}
                                    </div>
                                </div>

                                {/* Page preview content */}
                                <div className="p-6 space-y-6">
                                    {/* Title */}
                                    <div>
                                        <h1 className="text-2xl font-bold text-[#2D202C]">
                                            {previewItem.titleVariant ??
                                                previewItem.entity?.name ??
                                                'Untitled'}
                                        </h1>
                                        <div className="flex items-center gap-2 mt-2 text-sm text-[#8FA0B4]">
                                            <MapPin className="w-4 h-4" />
                                            {previewItem.location?.name},{' '}
                                            {previewItem.location?.country}
                                        </div>
                                    </div>

                                    {/* Meta Description */}
                                    <div className="rounded-lg bg-[#F7F5F4] p-4">
                                        <p className="text-xs font-medium uppercase tracking-wide text-[#8FA0B4] mb-1">
                                            Meta Description
                                        </p>
                                        <p className="text-sm text-[#5A6A7E]">
                                            {previewItem.descriptionVariant ?? '—'}
                                        </p>
                                    </div>

                                    {/* Content */}
                                    <div>
                                        <p className="text-xs font-medium uppercase tracking-wide text-[#8FA0B4] mb-1">
                                            Content Variant
                                        </p>
                                        <p className="text-sm text-[#2D202C] leading-relaxed">
                                            {previewItem.contentVariant ?? '—'}
                                        </p>
                                    </div>

                                    {/* AI Content */}
                                    {previewItem.aiGeneratedContent && (
                                        <div className="rounded-lg border border-[#CEA277]/20 bg-[#CEA277]/5 p-4">
                                            <div className="flex items-center gap-2 mb-2">
                                                <Sparkles className="w-4 h-4 text-[#CEA277]" />
                                                <p className="text-xs font-medium uppercase tracking-wide text-[#CEA277]">
                                                    AI Generated Content
                                                </p>
                                            </div>
                                            <p className="text-sm text-[#2D202C] leading-relaxed">
                                                {previewItem.aiGeneratedContent}
                                            </p>
                                        </div>
                                    )}

                                    {/* Schema Preview */}
                                    {previewItem.schemaMarkup ? (
                                        <div className="rounded-lg bg-[#1A2332] p-4 overflow-auto">
                                            <p className="text-xs font-medium text-[#CEA277] mb-2">
                                                Schema Markup (JSON-LD)
                                            </p>
                                            <pre className="text-xs text-green-300 whitespace-pre-wrap">
                                                {typeof previewItem.schemaMarkup === 'string'
                                                    ? previewItem.schemaMarkup
                                                    : (JSON.stringify(
                                                          previewItem.schemaMarkup,
                                                          null,
                                                          2
                                                      ) ?? '')}
                                            </pre>
                                        </div>
                                    ) : null}

                                    {/* Info Bar */}
                                    <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-[#E8E3E1] text-xs text-[#8FA0B4]">
                                        <span>Canonical: {previewItem.canonicalUrl ?? '—'}</span>
                                        <span>Status: {previewItem.aiContentStatus}</span>
                                        <span>
                                            Views: {(previewItem.pageViews ?? 0).toLocaleString()}
                                        </span>
                                        <span>Updated: {formatDate(previewItem.updatedAt)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
