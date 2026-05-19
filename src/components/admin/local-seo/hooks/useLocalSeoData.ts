import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    adminApi,
    type ContentLocationItem,
    type ContentLocationRevision,
    type ContentLocationUpdatePayload,
    type DoctorProcedureLandingPagesReport,
    type LocationAdminItem,
    type LocationAdminPayload,
    type LocalSeoAiInsights,
    type LocalSeoGenerationReport,
    type SeoQaData,
} from '@/services/adminApi';
import type { SeoSentinelReport } from '@/lib/seoSentinel';
import { validateLocalSeoSchema } from '../seoScoringAdapter';
import { INITIAL_LOCATION_FORM, ITEMS_PER_PAGE, type DevicePreview } from '../types';
import { useLocalSeoFiltersState } from './useLocalSeoFiltersState';
import { useLocalSeoDerivedMetrics } from './useLocalSeoDerivedMetrics';

export function useLocalSeoData() {
    const [items, setItems] = useState<ContentLocationItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [total, setTotal] = useState(0);
    const {
        page,
        setPage,
        searchQuery,
        setSearchQuery,
        filterEntityType,
        setFilterEntityType,
        filterAiStatus,
        setFilterAiStatus,
        filterPublished,
        setFilterPublished,
        viewMode,
        setViewMode,
    } = useLocalSeoFiltersState();

    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [bulkLoading, setBulkLoading] = useState(false);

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

    const [revisionsItemId, setRevisionsItemId] = useState<number | null>(null);
    const [revisions, setRevisions] = useState<ContentLocationRevision[]>([]);
    const [revisionsLoading, setRevisionsLoading] = useState(false);

    const [previewItem, setPreviewItem] = useState<ContentLocationItem | null>(null);
    const [previewDevice, setPreviewDevice] = useState<DevicePreview>('desktop');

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
    const [dplpGenerating, setDplpGenerating] = useState(false);
    const [dplpReport, setDplpReport] = useState<DoctorProcedureLandingPagesReport | null>(null);
    const [dplpError, setDplpError] = useState<string | null>(null);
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
        () => validateLocalSeoSchema(editForm.schemaMarkup),
        [editForm.schemaMarkup]
    );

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

    const loadSeoQa = useCallback(
        async (isBackgroundRefresh = false) => {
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
                    loadError instanceof Error
                        ? loadError.message
                        : 'Failed to load SEO QA dashboard';
                setSeoQaError(message);
            } finally {
                setSeoQaLoading(false);
                setSeoQaRefreshing(false);
            }
        },
        [seoQaIncludeSsr]
    );

    const refreshSeoQa = useCallback(async () => {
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
    }, [seoQaIncludeSsr]);

    useEffect(() => {
        void loadItems();
    }, [loadItems]);

    useEffect(() => {
        void loadLocations();
    }, [loadLocations]);

    useEffect(() => {
        void loadSeoQa();
    }, [loadSeoQa]);

    useEffect(() => {
        const timer = window.setInterval(() => {
            void loadSeoQa(true);
        }, 45_000);

        return () => window.clearInterval(timer);
    }, [loadSeoQa]);

    useEffect(() => {
        if (!saveStatus) return;
        const timer = setTimeout(() => setSaveStatus(null), 5000);
        return () => clearTimeout(timer);
    }, [saveStatus]);

    const { allSelected, totalPages, publishedCount, pendingReviewCount, totalPageViews } =
        useLocalSeoDerivedMetrics(items, total, selectedIds);

    return {
        items,
        setItems,
        loading,
        setLoading,
        total,
        setTotal,
        page,
        setPage,
        searchQuery,
        setSearchQuery,
        filterEntityType,
        setFilterEntityType,
        filterAiStatus,
        setFilterAiStatus,
        filterPublished,
        setFilterPublished,
        viewMode,
        setViewMode,
        selectedIds,
        setSelectedIds,
        bulkLoading,
        setBulkLoading,
        editingItem,
        setEditingItem,
        editForm,
        setEditForm,
        saving,
        setSaving,
        aiDraftGenerating,
        setAiDraftGenerating,
        aiInsightsGenerating,
        setAiInsightsGenerating,
        aiInsights,
        setAiInsights,
        aiInsightsGeneratedAt,
        setAiInsightsGeneratedAt,
        translationsItem,
        setTranslationsItem,
        translationsLoading,
        setTranslationsLoading,
        translationsData,
        setTranslationsData,
        revisionsItemId,
        setRevisionsItemId,
        revisions,
        setRevisions,
        revisionsLoading,
        setRevisionsLoading,
        previewItem,
        setPreviewItem,
        previewDevice,
        setPreviewDevice,
        saveStatus,
        setSaveStatus,
        localSeoGenerating,
        setLocalSeoGenerating,
        localSeoDeletingAll,
        setLocalSeoDeletingAll,
        localSeoDeletingAllPermanent,
        setLocalSeoDeletingAllPermanent,
        localSeoGenerationReport,
        setLocalSeoGenerationReport,
        localSeoGenerationError,
        setLocalSeoGenerationError,
        dplpGenerating,
        setDplpGenerating,
        dplpReport,
        setDplpReport,
        dplpError,
        setDplpError,
        seoQa,
        setSeoQa,
        seoQaLoading,
        setSeoQaLoading,
        seoQaRefreshing,
        setSeoQaRefreshing,
        seoQaError,
        setSeoQaError,
        seoQaIncludeSsr,
        setSeoQaIncludeSsr,
        translatingItemId,
        setTranslatingItemId,
        seoSentinelReport,
        setSeoSentinelReport,
        hreflangInjected,
        setHreflangInjected,
        schemaInjected,
        setSchemaInjected,
        locations,
        setLocations,
        locationsLoading,
        setLocationsLoading,
        locationSaving,
        setLocationSaving,
        locationDeletingSlug,
        setLocationDeletingSlug,
        editingLocationSlug,
        setEditingLocationSlug,
        locationForm,
        setLocationForm,
        liveSchemaQa,
        loadItems,
        loadLocations,
        loadSeoQa,
        refreshSeoQa,
        allSelected,
        totalPages,
        publishedCount,
        pendingReviewCount,
        totalPageViews,
    };
}

export type LocalSeoDataState = ReturnType<typeof useLocalSeoData>;
