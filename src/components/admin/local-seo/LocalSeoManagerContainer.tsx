import { useRef, useState } from 'react';
import type { LocationEntityType } from '../../../services/adminApi/types';
import {
    RefreshCw,
    Edit3,
    Trash2,
    Eye,
    RotateCcw,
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
    Sparkles,
    Languages,
} from 'lucide-react';
import SeoSentinel from '../SeoSentinel';
import { getSchemaTypesForEntity } from './seoScoringAdapter';
import { LOCATION_TYPES, formatDate } from './types';
import { useLocalSeoData } from './hooks/useLocalSeoData';
import { useLocalSeoActions } from './hooks/useLocalSeoActions';
import GenerationQueuePanel from './GenerationQueuePanel';
import ManualSelectionPanel from './ManualSelectionPanel';
import ContentQualityPanel from './ContentQualityPanel';
import LocationGrid from './LocationGrid';
import ClinicNapManager from './ClinicNapManager';
import CitationManager from './CitationManager';
import GbpIntegrationPanel from './GbpIntegrationPanel';
import ReviewAutomationPanel from './ReviewAutomationPanel';
import KeywordClusterManager from './KeywordClusterManager';
import GeoSchedulingPanel from './GeoSchedulingPanel';
import { ADMIN_STICKY_TOP_CLASS } from '@/components/admin/sharedClasses';

interface LocalSeoManagerContainerProps {
    userRole?: string | null;
}

export default function LocalSeoManagerContainer({
    userRole = null,
}: LocalSeoManagerContainerProps) {
    const schemaMarkupSectionRef = useRef<HTMLDivElement | null>(null);
    const [geoAiFilling, setGeoAiFilling] = useState(false);
    const [localSeoTab, setLocalSeoTab] = useState<'nap' | 'citations' | 'gbp' | 'reviews' | 'keywords' | 'scheduling'>('nap');
    const state = useLocalSeoData();
    const actions = useLocalSeoActions(state);

    const {
        items,
        loading,
        total,
        page,
        searchQuery,
        filterEntityType,
        filterAiStatus,
        filterPublished,
        viewMode,
        selectedIds,
        bulkLoading,
        editingItem,
        editForm,
        saving,
        aiDraftGenerating,
        aiInsightsGenerating,
        aiInsights,
        aiInsightsGeneratedAt,
        translationsItem,
        translationsLoading,
        translationsData,
        revisionsItemId,
        revisions,
        revisionsLoading,
        previewItem,
        previewDevice,
        saveStatus,
        localSeoGenerating,
        localSeoDeletingAll,
        localSeoDeletingAllPermanent,
        localSeoGenerationReport,
        localSeoGenerationError,
        dplpGenerating,
        dplpReport,
        dplpError,
        seoQa,
        seoQaLoading,
        seoQaRefreshing,
        seoQaError,
        seoQaIncludeSsr,
        translatingItemId,
        hreflangInjected,
        schemaInjected,
        locations,
        locationsLoading,
        locationSaving,
        locationDeletingSlug,
        editingLocationSlug,
        locationForm,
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
        setSaveStatus,
        setPage,
        setViewMode,
        setLocationForm,
        setSeoQaIncludeSsr,
        setSearchQuery,
        setFilterEntityType,
        setFilterAiStatus,
        setFilterPublished,
        setSelectedIds,
        setPreviewItem,
        setEditingItem,
        setEditForm,
        setSeoSentinelReport,
        setRevisionsItemId,
        setTranslationsItem,
        setPreviewDevice,
    } = state;

    const {
        resetLocationForm,
        openEditLocation,
        handleSaveLocation,
        handleDeleteLocation,
        toggleSelect,
        toggleSelectAll,
        handleBulkAction,
        openEdit,
        handleGenerateWithAi,
        handleInjectHreflangEverywhere,
        handleInjectSchemaOrgJson,
        handleFormatSchemaMarkup,
        handleGenerateDashboardAiInsights,
        loadTranslationsForItem,
        handleSave,
        handleTogglePublish,
        handleDelete,
        handleRestore,
        loadRevisions,
        handleRollback,
        handleAiTranslate,
        generateAllLocalSeoPages,
        deleteAllLocalSeoPages,
        generateDoctorProcedureLandingPages,
        permanentlyDeleteAllLocalSeoPages,
    } = actions;

    const handleAiFillLocation = async () => {
        const cityName = locationForm.name.trim();
        const countryName = locationForm.country.trim();
        const countryCode = locationForm.countryCode.trim().toUpperCase();
        if (!cityName || !countryName || !countryCode) {
            setSaveStatus({ type: 'error', message: 'Enter Location Name, Country and Country Code before using AI Fill.' });
            return;
        }
        setGeoAiFilling(true);
        try {
            const res = await fetch('/api/ai/location-geo-assist', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ cityName, countryName, countryCode, lang: 'en' }),
            });
            const json = await res.json() as { success: boolean; data?: Record<string, unknown>; error?: string };
            if (!json.success || !json.data) {
                setSaveStatus({ type: 'error', message: json.error ?? 'AI Fill failed' });
                return;
            }
            const d = json.data;
            setLocationForm((prev) => ({
                ...prev,
                region: typeof d.region === 'string' && d.region ? d.region : prev.region,
                regionCode: typeof d.regionCode === 'string' && d.regionCode ? d.regionCode : prev.regionCode,
                postalCode: typeof d.postalCode === 'string' && d.postalCode ? d.postalCode : prev.postalCode,
                latitude: typeof d.latitude === 'number' ? d.latitude : prev.latitude,
                longitude: typeof d.longitude === 'number' ? d.longitude : prev.longitude,
                population: typeof d.population === 'number' ? d.population : prev.population,
                distanceFromClinicKm: typeof d.distanceFromClinicKm === 'number' ? d.distanceFromClinicKm : prev.distanceFromClinicKm,
                metaTitle: typeof d.metaTitle === 'string' && d.metaTitle ? d.metaTitle : prev.metaTitle,
                metaDescription: typeof d.metaDescription === 'string' && d.metaDescription ? d.metaDescription : prev.metaDescription,
                seoKeywords: typeof d.seoKeywords === 'string' && d.seoKeywords ? d.seoKeywords : prev.seoKeywords,
                parkingInfo: typeof d.parkingInfo === 'string' && d.parkingInfo ? d.parkingInfo : prev.parkingInfo,
                publicTransportInfo: typeof d.publicTransportInfo === 'string' && d.publicTransportInfo ? d.publicTransportInfo : prev.publicTransportInfo,
                accommodationInfo: typeof d.accommodationInfo === 'string' && d.accommodationInfo ? d.accommodationInfo : prev.accommodationInfo,
                nearbyLandmarks: Array.isArray(d.nearbyLandmarks) && d.nearbyLandmarks.length > 0 ? d.nearbyLandmarks as string[] : prev.nearbyLandmarks,
            }));
            setSaveStatus({ type: 'success', message: `AI filled geographic data for ${cityName}.` });
        } catch {
            setSaveStatus({ type: 'error', message: 'AI Fill request failed — check connection.' });
        } finally {
            setGeoAiFilling(false);
        }
    };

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
                    <a
                        href="#seo-command-center"
                        className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#1D5394] hover:underline"
                    >
                        Open global SEO Command Center →
                    </a>
                </div>
                <div className="flex items-center gap-2">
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

            <GenerationQueuePanel
                userRole={userRole}
                loading={loading}
                aiInsightsGenerating={aiInsightsGenerating}
                localSeoGenerating={localSeoGenerating}
                localSeoDeletingAll={localSeoDeletingAll}
                localSeoDeletingAllPermanent={localSeoDeletingAllPermanent}
                localSeoGenerationError={localSeoGenerationError}
                localSeoGenerationReport={localSeoGenerationReport}
                aiInsights={aiInsights}
                aiInsightsGeneratedAt={aiInsightsGeneratedAt}
                onGenerateInsights={() => void handleGenerateDashboardAiInsights()}
                onGenerateAllPages={() => void generateAllLocalSeoPages()}
                onDeleteAllPages={() => void deleteAllLocalSeoPages()}
                onPermanentDeleteAllPages={() => void permanentlyDeleteAllLocalSeoPages()}
                dplpGenerating={dplpGenerating}
                dplpReport={dplpReport}
                dplpError={dplpError}
                onGenerateDoctorProcedurePages={() => void generateDoctorProcedureLandingPages()}
                onCombinationGenerationComplete={(report) => {
                    void loadItems();
                    const skipped = report.combinationsSkipped;
                    const existed = report.combinationsAlreadyExisted ?? 0;
                    setSaveStatus({
                        type: skipped > 0 && report.combinationsGenerated === 0 ? 'error' : 'success',
                        message:
                            skipped > 0 && report.combinationsGenerated === 0
                                ? `Generation finished with ${skipped} error(s). Check the wizard report for details.`
                                : `Generated ${report.combinationsGenerated} new local SEO page(s)${
                                      existed > 0 ? `; ${existed} already existed` : ''
                                  }${skipped > 0 ? `; ${skipped} skipped due to errors` : ''}.`,
                    });
                }}
            />

            {/* Manual Selection Queue - Gated Generation Workflow */}
            <div className="rounded-2xl border border-[#E8E3E1]/60 bg-white p-5 shadow-[0_2px_12px_rgba(45,32,44,0.06)]">
                <ManualSelectionPanel onSaveStatus={setSaveStatus} />
            </div>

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
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => void handleAiFillLocation()}
                            disabled={geoAiFilling || !locationForm.name.trim()}
                            title={locationForm.name.trim() ? 'AI-fill geographic data for this city' : 'Enter a city name first'}
                            className="px-3.5 py-2 rounded-full border border-[#CEA277]/40 bg-[#FDF6EE] text-sm text-[#A0622A] inline-flex items-center gap-2 disabled:opacity-50 hover:bg-[#F9EBD9] transition-colors"
                        >
                            <Sparkles className={`w-4 h-4 ${geoAiFilling ? 'animate-pulse' : ''}`} />
                            {geoAiFilling ? 'AI Filling…' : 'AI Fill'}
                        </button>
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

                        {/* Geo Coordinates & Demographics */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                            <div>
                                <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                    Latitude
                                </label>
                                <input
                                    type="number"
                                    step="any"
                                    value={locationForm.latitude ?? ''}
                                    onChange={(event) =>
                                        setLocationForm((prev) => ({
                                            ...prev,
                                            latitude:
                                                event.target.value === ''
                                                    ? undefined
                                                    : Number(event.target.value),
                                        }))
                                    }
                                    className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                    placeholder="53.4285"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                    Longitude
                                </label>
                                <input
                                    type="number"
                                    step="any"
                                    value={locationForm.longitude ?? ''}
                                    onChange={(event) =>
                                        setLocationForm((prev) => ({
                                            ...prev,
                                            longitude:
                                                event.target.value === ''
                                                    ? undefined
                                                    : Number(event.target.value),
                                        }))
                                    }
                                    className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                    placeholder="14.5528"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                    Population
                                </label>
                                <input
                                    type="number"
                                    value={locationForm.population ?? ''}
                                    onChange={(event) =>
                                        setLocationForm((prev) => ({
                                            ...prev,
                                            population:
                                                event.target.value === ''
                                                    ? undefined
                                                    : Number(event.target.value),
                                        }))
                                    }
                                    className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                    placeholder="3,748,148"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                    Postal Code
                                </label>
                                <input
                                    type="text"
                                    value={locationForm.postalCode || ''}
                                    onChange={(event) =>
                                        setLocationForm((prev) => ({
                                            ...prev,
                                            postalCode: event.target.value,
                                        }))
                                    }
                                    className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                    placeholder="10115"
                                />
                            </div>
                        </div>

                        {/* Display Order */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div>
                                <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                    Display Order
                                </label>
                                <input
                                    type="number"
                                    value={locationForm.orderIndex ?? 0}
                                    onChange={(event) =>
                                        setLocationForm((prev) => ({
                                            ...prev,
                                            orderIndex: Number(event.target.value),
                                        }))
                                    }
                                    className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                />
                            </div>
                        </div>

                        {/* Travel & Logistics */}
                        <div className="border-t border-[#E8E3E1] pt-3">
                            <p className="text-xs font-semibold text-[#5A6A7E] uppercase tracking-wide mb-2">
                                Travel & Logistics Info
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                        Parking Info
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={locationForm.parkingInfo || ''}
                                        onChange={(event) =>
                                            setLocationForm((prev) => ({
                                                ...prev,
                                                parkingInfo: event.target.value,
                                            }))
                                        }
                                        className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm resize-y focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                        placeholder="Underground parking available…"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                        Public Transport
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={locationForm.publicTransportInfo || ''}
                                        onChange={(event) =>
                                            setLocationForm((prev) => ({
                                                ...prev,
                                                publicTransportInfo: event.target.value,
                                            }))
                                        }
                                        className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm resize-y focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                        placeholder="Tram lines 2, 5, 7…"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                        Accommodation
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={locationForm.accommodationInfo || ''}
                                        onChange={(event) =>
                                            setLocationForm((prev) => ({
                                                ...prev,
                                                accommodationInfo: event.target.value,
                                            }))
                                        }
                                        className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm resize-y focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                        placeholder="Nearby hotels and recovery apartments…"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Nearby Landmarks */}
                        <div>
                            <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                Nearby Landmarks (comma-separated)
                            </label>
                            <input
                                type="text"
                                value={(locationForm.nearbyLandmarks ?? []).join(', ')}
                                onChange={(event) =>
                                    setLocationForm((prev) => ({
                                        ...prev,
                                        nearbyLandmarks: event.target.value
                                            .split(',')
                                            .map((s) => s.trim())
                                            .filter(Boolean),
                                    }))
                                }
                                className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                placeholder="Central Station, Old Town, University Hospital"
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
                                <thead
                                    className={`${ADMIN_STICKY_TOP_CLASS} bg-[#FAFBFD] border-b border-[#E8ECF0] text-left text-[#5A6A7E]`}
                                >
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

            {/* ── Local SEO Dominance Tools ──────────────────────────────────────── */}
            <div className="space-y-4">
                <div>
                    <h3 className="text-lg font-bold text-[#2D202C] tracking-tight">Local SEO Dominance</h3>
                    <p className="text-xs text-[#8FA0B4] mt-0.5">NAP · Citations · GBP · Reviews · Keywords · Scheduling</p>
                </div>
                {/* Tabs */}
                <div className="flex items-center gap-1 flex-wrap border-b border-[#E8E3E1]">
                    {(
                        [
                            { id: 'nap', label: 'NAP Settings' },
                            { id: 'citations', label: 'Citations' },
                            { id: 'gbp', label: 'GBP' },
                            { id: 'reviews', label: 'Reviews' },
                            { id: 'keywords', label: 'Keywords' },
                            { id: 'scheduling', label: 'Scheduling' },
                        ] as const
                    ).map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setLocalSeoTab(tab.id)}
                            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
                                localSeoTab === tab.id
                                    ? 'border-[#CEA277] text-[#2D202C]'
                                    : 'border-transparent text-[#8FA0B4] hover:text-[#2D202C]'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
                <div className="pt-2">
                    {localSeoTab === 'nap' && <ClinicNapManager />}
                    {localSeoTab === 'citations' && <CitationManager />}
                    {localSeoTab === 'gbp' && <GbpIntegrationPanel />}
                    {localSeoTab === 'reviews' && <ReviewAutomationPanel />}
                    {localSeoTab === 'keywords' && <KeywordClusterManager />}
                    {localSeoTab === 'scheduling' && <GeoSchedulingPanel />}
                </div>
            </div>

            <ContentQualityPanel
                seoQa={seoQa}
                seoQaLoading={seoQaLoading}
                seoQaRefreshing={seoQaRefreshing}
                seoQaError={seoQaError}
                seoQaIncludeSsr={seoQaIncludeSsr}
                total={total}
                publishedCount={publishedCount}
                pendingReviewCount={pendingReviewCount}
                totalPageViews={totalPageViews}
                onToggleIncludeSsr={setSeoQaIncludeSsr}
                onSync={() => void loadSeoQa(true)}
                onFullRefresh={() => void refreshSeoQa()}
            />

            <LocationGrid
                loading={loading}
                items={items}
                total={total}
                page={page}
                totalPages={totalPages}
                searchQuery={searchQuery}
                filterEntityType={filterEntityType}
                filterAiStatus={filterAiStatus}
                filterPublished={filterPublished}
                viewMode={viewMode}
                selectedIds={selectedIds}
                allSelected={allSelected}
                bulkLoading={bulkLoading}
                translatingItemId={translatingItemId}
                onSearchQueryChange={(value) => {
                    setSearchQuery(value);
                    setPage(0);
                }}
                onFilterEntityTypeChange={(value) => {
                    setFilterEntityType(value);
                    setPage(0);
                }}
                onFilterAiStatusChange={(value) => {
                    setFilterAiStatus(value);
                    setPage(0);
                }}
                onFilterPublishedChange={(value) => {
                    setFilterPublished(value);
                    setPage(0);
                }}
                onPageChange={setPage}
                onSelectToggle={toggleSelect}
                onSelectAllToggle={toggleSelectAll}
                onBulkAction={(action) => void handleBulkAction(action)}
                onClearSelection={() => setSelectedIds(new Set())}
                onTogglePublish={(item) => void handleTogglePublish(item)}
                onRestore={(ids) => void handleRestore(ids)}
                onPreview={setPreviewItem}
                onAiTranslate={(item) => void handleAiTranslate(item)}
                onTranslations={(item) => void loadTranslationsForItem(item)}
                onEdit={openEdit}
                onRevisions={(id) => void loadRevisions(id)}
                onDelete={(id) => void handleDelete(id)}
            />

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

                            {/* SERP Preview */}
                            <div className="rounded-xl border border-[#E8E3E1] bg-[#FAFBFD] p-4">
                                <p className="text-xs font-medium uppercase tracking-wide text-[#5A6A7E] mb-3">
                                    Google SERP Preview
                                </p>
                                <div className="max-w-[600px]">
                                    <p className="text-sm text-[#1a0dab] truncate leading-snug">
                                        {(editForm.titleVariant as string)?.trim() ||
                                            editingItem.entity?.name ||
                                            'Page Title'}
                                    </p>
                                    <p className="text-xs text-[#006621] truncate mt-0.5">
                                        {(editForm.canonicalUrl as string)?.trim()
                                            ? `https://artmedicalcenter.com${editForm.canonicalUrl as string}`
                                            : 'https://artmedicalcenter.com/...'}
                                    </p>
                                    <p className="text-xs text-[#545454] mt-0.5 line-clamp-2 leading-relaxed">
                                        {(editForm.descriptionVariant as string)?.trim() ||
                                            'Meta description will appear here. Aim for 120-160 characters.'}
                                    </p>
                                </div>
                                <div className="flex items-center gap-4 mt-3 text-xs text-[#8FA0B4]">
                                    <span>
                                        Title: {((editForm.titleVariant as string) ?? '').length}/60
                                    </span>
                                    <span>
                                        Description:{' '}
                                        {((editForm.descriptionVariant as string) ?? '').length}
                                        /160
                                    </span>
                                </div>
                            </div>

                            {/* Focus Keywords & H1 Override */}
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-xs font-medium uppercase tracking-wide text-[#8FA0B4] mb-1.5">
                                        Focus Keywords
                                    </label>
                                    <input
                                        type="text"
                                        value={(editForm.focusKeywords as string) ?? ''}
                                        onChange={(e) =>
                                            setEditForm((f) => ({
                                                ...f,
                                                focusKeywords: e.target.value,
                                            }))
                                        }
                                        placeholder="plastic surgery berlin, medical aesthetics"
                                        className="w-full px-3 py-2.5 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30 focus:border-[#CEA277]"
                                    />
                                    <p className="text-xs text-[#8FA0B4] mt-1">
                                        Comma-separated primary keywords for this page
                                    </p>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium uppercase tracking-wide text-[#8FA0B4] mb-1.5">
                                        H1 Override
                                    </label>
                                    <input
                                        type="text"
                                        value={(editForm.h1Override as string) ?? ''}
                                        onChange={(e) =>
                                            setEditForm((f) => ({
                                                ...f,
                                                h1Override: e.target.value,
                                            }))
                                        }
                                        placeholder="Custom H1 heading (leave empty to use title)"
                                        className="w-full px-3 py-2.5 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30 focus:border-[#CEA277]"
                                    />
                                    <p className="text-xs text-[#8FA0B4] mt-1">
                                        Overrides the default H1 tag for this page
                                    </p>
                                </div>
                            </div>

                            {/* Robots & Image Alt */}
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-xs font-medium uppercase tracking-wide text-[#8FA0B4] mb-1.5">
                                        Robots Directives
                                    </label>
                                    <select
                                        value={
                                            (editForm.robotsDirectives as string) ?? 'index, follow'
                                        }
                                        onChange={(e) =>
                                            setEditForm((f) => ({
                                                ...f,
                                                robotsDirectives: e.target.value,
                                            }))
                                        }
                                        className="w-full px-3 py-2.5 rounded-lg border border-[#E8E3E1] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30 focus:border-[#CEA277]"
                                    >
                                        <option value="index, follow">
                                            index, follow (default)
                                        </option>
                                        <option value="noindex, follow">noindex, follow</option>
                                        <option value="index, nofollow">index, nofollow</option>
                                        <option value="noindex, nofollow">noindex, nofollow</option>
                                    </select>
                                    <p className="text-xs text-[#8FA0B4] mt-1">
                                        Controls how search engines index this page
                                    </p>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium uppercase tracking-wide text-[#8FA0B4] mb-1.5">
                                        Featured Image Alt Text
                                    </label>
                                    <input
                                        type="text"
                                        value={(editForm.imageAlt as string) ?? ''}
                                        onChange={(e) =>
                                            setEditForm((f) => ({
                                                ...f,
                                                imageAlt: e.target.value,
                                            }))
                                        }
                                        placeholder="Descriptive alt text for the page featured image"
                                        className="w-full px-3 py-2.5 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30 focus:border-[#CEA277]"
                                    />
                                </div>
                            </div>

                            {/* Open Graph Section */}
                            <div className="rounded-xl border border-[#E8E3E1] bg-[#FAFBFD] p-4 space-y-4">
                                <p className="text-xs font-semibold text-[#5A6A7E] uppercase tracking-wide">
                                    Open Graph (Facebook / LinkedIn)
                                </p>
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                            OG Title
                                        </label>
                                        <input
                                            type="text"
                                            value={(editForm.ogTitle as string) ?? ''}
                                            onChange={(e) =>
                                                setEditForm((f) => ({
                                                    ...f,
                                                    ogTitle: e.target.value,
                                                }))
                                            }
                                            placeholder="Falls back to Title Variant if empty"
                                            className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                            OG Image URL
                                        </label>
                                        <input
                                            type="text"
                                            value={(editForm.ogImageUrl as string) ?? ''}
                                            onChange={(e) =>
                                                setEditForm((f) => ({
                                                    ...f,
                                                    ogImageUrl: e.target.value,
                                                }))
                                            }
                                            placeholder="https://artmedicalcenter.com/images/..."
                                            className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                        OG Description
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={(editForm.ogDescription as string) ?? ''}
                                        onChange={(e) =>
                                            setEditForm((f) => ({
                                                ...f,
                                                ogDescription: e.target.value,
                                            }))
                                        }
                                        placeholder="Falls back to Description Variant if empty"
                                        className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm resize-y focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                        OG Image Alt
                                    </label>
                                    <input
                                        type="text"
                                        value={(editForm.ogImageAlt as string) ?? ''}
                                        onChange={(e) =>
                                            setEditForm((f) => ({
                                                ...f,
                                                ogImageAlt: e.target.value,
                                            }))
                                        }
                                        placeholder="Alt text for the OG share image"
                                        className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                    />
                                </div>
                            </div>

                            {/* Twitter Card Section */}
                            <div className="rounded-xl border border-[#E8E3E1] bg-[#FAFBFD] p-4 space-y-4">
                                <p className="text-xs font-semibold text-[#5A6A7E] uppercase tracking-wide">
                                    Twitter Card (X)
                                </p>
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                            Twitter Title
                                        </label>
                                        <input
                                            type="text"
                                            value={(editForm.twitterTitle as string) ?? ''}
                                            onChange={(e) =>
                                                setEditForm((f) => ({
                                                    ...f,
                                                    twitterTitle: e.target.value,
                                                }))
                                            }
                                            placeholder="Falls back to OG Title / Title Variant"
                                            className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                            Twitter Image URL
                                        </label>
                                        <input
                                            type="text"
                                            value={(editForm.twitterImageUrl as string) ?? ''}
                                            onChange={(e) =>
                                                setEditForm((f) => ({
                                                    ...f,
                                                    twitterImageUrl: e.target.value,
                                                }))
                                            }
                                            placeholder="Falls back to OG Image URL"
                                            className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                        Twitter Description
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={(editForm.twitterDescription as string) ?? ''}
                                        onChange={(e) =>
                                            setEditForm((f) => ({
                                                ...f,
                                                twitterDescription: e.target.value,
                                            }))
                                        }
                                        placeholder="Falls back to OG Description / Description Variant"
                                        className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm resize-y focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                                    />
                                </div>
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
                                        String(editForm.h1Override ?? '').trim() ||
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

                                    {/* SEO Summary */}
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 pt-3 border-t border-[#E8E3E1]">
                                        <div className="text-xs">
                                            <span className="font-medium text-[#5A6A7E]">
                                                OG Title:
                                            </span>{' '}
                                            <span className="text-[#8FA0B4]">
                                                {previewItem.ogTitle || 'Inherits title'}
                                            </span>
                                        </div>
                                        <div className="text-xs">
                                            <span className="font-medium text-[#5A6A7E]">
                                                Twitter Title:
                                            </span>{' '}
                                            <span className="text-[#8FA0B4]">
                                                {previewItem.twitterTitle || 'Inherits OG'}
                                            </span>
                                        </div>
                                        <div className="text-xs">
                                            <span className="font-medium text-[#5A6A7E]">
                                                Robots:
                                            </span>{' '}
                                            <span className="text-[#8FA0B4]">
                                                {previewItem.robotsDirectives || 'index, follow'}
                                            </span>
                                        </div>
                                        <div className="text-xs">
                                            <span className="font-medium text-[#5A6A7E]">
                                                Focus Keywords:
                                            </span>{' '}
                                            <span className="text-[#8FA0B4]">
                                                {previewItem.focusKeywords || '—'}
                                            </span>
                                        </div>
                                        <div className="text-xs">
                                            <span className="font-medium text-[#5A6A7E]">
                                                H1 Override:
                                            </span>{' '}
                                            <span className="text-[#8FA0B4]">
                                                {previewItem.h1Override || 'Auto'}
                                            </span>
                                        </div>
                                        <div className="text-xs">
                                            <span className="font-medium text-[#5A6A7E]">
                                                Image Alt:
                                            </span>{' '}
                                            <span className="text-[#8FA0B4]">
                                                {previewItem.imageAlt || '—'}
                                            </span>
                                        </div>
                                    </div>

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
