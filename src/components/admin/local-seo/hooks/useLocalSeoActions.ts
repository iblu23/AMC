import { useCallback } from 'react';
import {
    adminApi,
    type ContentLocationItem,
    type LocalSeoAiAssistPayload,
    type LocationAdminItem,
    type LocationAdminPayload,
} from '@/services/adminApi';
import { buildProcedureJsonLd } from '@/lib/procedureSeo';
import { buildStaffPersonSchema } from '@/lib/staffSeo';
import { SEO_CONFIG } from '@/lib/seoConfig';
import { buildLocalSeoHreflangSnippet, validateLocalSeoSchema } from '../seoScoringAdapter';
import { INITIAL_LOCATION_FORM } from '../types';
import type { LocalSeoDataState } from './useLocalSeoData';

export function useLocalSeoActions(state: LocalSeoDataState) {
    const resetLocationForm = () => {
        state.setLocationForm(INITIAL_LOCATION_FORM);
        state.setEditingLocationSlug(null);
    };

    const openEditLocation = (location: LocationAdminItem) => {
        state.setEditingLocationSlug(location.slug);
        state.setLocationForm({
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
            localInsurancePartners: location.localInsurancePartners ?? [],
            nearbyLandmarks: location.nearbyLandmarks ?? [],
        });
    };

    const toOptionalNumber = (value: number | undefined): number | undefined => {
        if (value === undefined || Number.isNaN(value)) {
            return undefined;
        }
        return value;
    };

    const handleSaveLocation = async () => {
        const name = state.locationForm.name.trim();
        const country = state.locationForm.country.trim();
        const countryCode = state.locationForm.countryCode.trim().toUpperCase();

        if (!name || !country || !countryCode) {
            state.setSaveStatus({
                type: 'error',
                message: 'Location requires name, country and country code',
            });
            return;
        }

        const payload: LocationAdminPayload = {
            name,
            slug: state.locationForm.slug?.trim() || undefined,
            type: state.locationForm.type,
            country,
            countryCode,
            region: state.locationForm.region?.trim() || undefined,
            regionCode: state.locationForm.regionCode?.trim() || undefined,
            postalCode: state.locationForm.postalCode?.trim() || undefined,
            latitude: toOptionalNumber(state.locationForm.latitude),
            longitude: toOptionalNumber(state.locationForm.longitude),
            population: toOptionalNumber(state.locationForm.population),
            distanceFromClinicKm: toOptionalNumber(state.locationForm.distanceFromClinicKm),
            isActive: state.locationForm.isActive,
            isPrimary: state.locationForm.isPrimary,
            orderIndex: state.locationForm.orderIndex,
            metaTitle: state.locationForm.metaTitle?.trim() || undefined,
            metaDescription: state.locationForm.metaDescription?.trim() || undefined,
            seoKeywords: state.locationForm.seoKeywords?.trim() || undefined,
            parkingInfo: state.locationForm.parkingInfo?.trim() || undefined,
            publicTransportInfo: state.locationForm.publicTransportInfo?.trim() || undefined,
            accommodationInfo: state.locationForm.accommodationInfo?.trim() || undefined,
            localInsurancePartners:
                state.locationForm.localInsurancePartners &&
                state.locationForm.localInsurancePartners.length > 0
                    ? state.locationForm.localInsurancePartners
                    : undefined,
            nearbyLandmarks:
                state.locationForm.nearbyLandmarks && state.locationForm.nearbyLandmarks.length > 0
                    ? state.locationForm.nearbyLandmarks
                    : undefined,
        };

        try {
            state.setLocationSaving(true);
            if (state.editingLocationSlug) {
                await adminApi.updateLocation(state.editingLocationSlug, payload);
                state.setSaveStatus({ type: 'success', message: 'Location updated successfully' });
            } else {
                await adminApi.createLocation(payload);
                state.setSaveStatus({ type: 'success', message: 'Location created successfully' });
            }

            resetLocationForm();
            await state.loadLocations();
        } catch (error) {
            state.setSaveStatus({
                type: 'error',
                message: error instanceof Error ? error.message : 'Failed to save location',
            });
        } finally {
            state.setLocationSaving(false);
        }
    };

    const handleDeleteLocation = async (slug: string) => {
        if (!confirm('Delete this location and its linked local SEO pages?')) {
            return;
        }

        try {
            state.setLocationDeletingSlug(slug);
            await adminApi.deleteLocation(slug);
            state.setSaveStatus({ type: 'success', message: 'Location deleted successfully' });
            await Promise.all([state.loadLocations(), state.loadItems()]);
            if (state.editingLocationSlug === slug) {
                resetLocationForm();
            }
        } catch (error) {
            state.setSaveStatus({
                type: 'error',
                message: error instanceof Error ? error.message : 'Failed to delete location',
            });
        } finally {
            state.setLocationDeletingSlug(null);
        }
    };

    const toggleSelect = (id: number) => {
        state.setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const toggleSelectAll = () => {
        if (state.allSelected) {
            state.setSelectedIds(new Set());
        } else {
            state.setSelectedIds(new Set(state.items.map((item) => item.id)));
        }
    };

    const handleBulkAction = async (action: string) => {
        if (state.selectedIds.size === 0) return;
        try {
            state.setBulkLoading(true);
            const result = await adminApi.bulkContentLocationAction(
                action,
                Array.from(state.selectedIds)
            );
            if (result.data) {
                state.setSaveStatus({
                    type: 'success',
                    message: `${action}: ${result.data.affected} of ${result.data.requested} items updated`,
                });
            }
            state.setSelectedIds(new Set());
            await state.loadItems();
        } catch (error) {
            state.setSaveStatus({
                type: 'error',
                message: error instanceof Error ? error.message : 'Bulk operation failed',
            });
        } finally {
            state.setBulkLoading(false);
        }
    };

    const openEdit = (item: ContentLocationItem) => {
        state.setEditingItem(item);
        state.setHreflangInjected(false);
        state.setSchemaInjected(false);
        state.setEditForm({
            titleVariant: item.titleVariant ?? '',
            descriptionVariant: item.descriptionVariant ?? '',
            contentVariant: item.contentVariant ?? '',
            canonicalUrl: item.canonicalUrl ?? '',
            isCanonical: item.isCanonical,
            isPublished: item.isPublished,
            schemaMarkup: item.schemaMarkup ?? '',
            hreflangOverrides: item.hreflangOverrides ?? '',
            // Open Graph
            ogTitle: item.ogTitle ?? '',
            ogDescription: item.ogDescription ?? '',
            ogImageUrl: item.ogImageUrl ?? '',
            ogImageAlt: item.ogImageAlt ?? '',
            // Twitter Card
            twitterTitle: item.twitterTitle ?? '',
            twitterDescription: item.twitterDescription ?? '',
            twitterImageUrl: item.twitterImageUrl ?? '',
            // Additional SEO
            focusKeywords: item.focusKeywords ?? '',
            robotsDirectives: item.robotsDirectives ?? 'index, follow',
            h1Override: item.h1Override ?? '',
            imageAlt: item.imageAlt ?? '',
            changeSummary: '',
        });
    };

    const buildAiPayload = useCallback((): LocalSeoAiAssistPayload | null => {
        if (!state.editingItem) return null;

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
                entityType: state.editingItem.entityType,
                entityName: state.editingItem.entity?.name,
                entitySlug: state.editingItem.entity?.slug,
                locationName: state.editingItem.location?.name,
                locationSlug: state.editingItem.location?.slug,
                country: state.editingItem.location?.country,
            },
            data: {
                titleVariant: (state.editForm.titleVariant as string) ?? '',
                descriptionVariant: (state.editForm.descriptionVariant as string) ?? '',
                contentVariant: (state.editForm.contentVariant as string) ?? '',
                canonicalUrl: (state.editForm.canonicalUrl as string) ?? '',
                isCanonical: Boolean(state.editForm.isCanonical),
                isPublished: Boolean(state.editForm.isPublished),
                schemaMarkup: normalizeJsonField(state.editForm.schemaMarkup),
                hreflangOverrides: normalizeJsonField(state.editForm.hreflangOverrides),
            },
        };
    }, [state.editingItem, state.editForm]);

    const handleGenerateWithAi = async () => {
        const payload = buildAiPayload();
        if (!payload) return;

        try {
            state.setAiDraftGenerating(true);
            const response = await adminApi.generateLocalSeoWithAi(payload);
            if (response.data?.generated) {
                state.setEditForm((prev) => ({
                    ...prev,
                    titleVariant: response.data?.generated.titleVariant ?? prev.titleVariant,
                    descriptionVariant:
                        response.data?.generated.descriptionVariant ?? prev.descriptionVariant,
                    contentVariant: response.data?.generated.contentVariant ?? prev.contentVariant,
                    changeSummary:
                        (prev.changeSummary as string) || 'AI-generated Local SEO content update',
                }));
                state.setSaveStatus({
                    type: 'success',
                    message: 'AI content generated for this page',
                });
            }
        } catch (error) {
            state.setSaveStatus({
                type: 'error',
                message: error instanceof Error ? error.message : 'AI generation failed',
            });
        } finally {
            state.setAiDraftGenerating(false);
        }
    };

    const handleInjectHreflangEverywhere = () => {
        if (!state.editingItem) return;

        const snippet = buildLocalSeoHreflangSnippet({
            entityType: state.editingItem.entityType,
            titleVariant: String(state.editForm.titleVariant ?? ''),
            descriptionVariant: String(state.editForm.descriptionVariant ?? ''),
            canonicalUrl: String(state.editForm.canonicalUrl ?? ''),
            isPublished: Boolean(state.editForm.isPublished ?? false),
            entityName: state.editingItem.entity?.name,
            entitySlug: state.editingItem.entity?.slug,
            schemaMarkup: state.editForm.schemaMarkup,
        });

        state.setEditForm((prev) => ({
            ...prev,
            hreflangOverrides: snippet,
        }));
        state.setHreflangInjected(true);
        window.setTimeout(() => state.setHreflangInjected(false), 1800);
    };

    const handleInjectSchemaOrgJson = () => {
        if (!state.editingItem) return;

        const siteUrl = SEO_CONFIG.siteUrl.replace(/\/$/, '');
        const entityType = state.editingItem.entityType.toLowerCase();
        const entityId = state.editingItem.entityId;
        const locationId = state.editingItem.locationId;
        const entitySlug = state.editingItem.entity?.slug || '';
        const entityName = state.editingItem.entity?.name || 'Art Medical Center';
        const locationSlug = state.editingItem.location?.slug || '';
        const locationName = state.editingItem.location?.name || '';
        const locationCountry = state.editingItem.location?.country || 'PL';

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

        const canonicalCandidate = String(state.editForm.canonicalUrl ?? '').trim();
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
        const titleVariant = String(state.editForm.titleVariant ?? '').trim() || entityName;
        const descriptionVariant = String(state.editForm.descriptionVariant ?? '').trim();
        const contentVariant = String(state.editForm.contentVariant ?? '').trim();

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
                datePublished: new Date(state.editingItem.createdAt).toISOString(),
                dateModified: new Date(state.editingItem.updatedAt).toISOString(),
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

        state.setEditForm((prev) => ({
            ...prev,
            schemaMarkup: JSON.stringify(schema, null, 2),
        }));
        state.setSchemaInjected(true);
        window.setTimeout(() => state.setSchemaInjected(false), 1800);
    };

    const handleFormatSchemaMarkup = () => {
        const rawValue = state.editForm.schemaMarkup;
        if (rawValue == null) return;

        try {
            const parsed = typeof rawValue === 'string' ? JSON.parse(rawValue || '{}') : rawValue;

            state.setEditForm((prev) => ({
                ...prev,
                schemaMarkup: JSON.stringify(parsed, null, 2),
            }));
            state.setSaveStatus({ type: 'success', message: 'Schema JSON formatted' });
        } catch {
            state.setSaveStatus({ type: 'error', message: 'Invalid Schema JSON: cannot format' });
        }
    };

    const handleGenerateDashboardAiInsights = async () => {
        const dashboardSnapshot = {
            totals: {
                total: state.total,
                publishedCount: state.publishedCount,
                pendingReviewCount: state.pendingReviewCount,
                totalPageViews: state.totalPageViews,
            },
            seoQa: state.seoQa
                ? {
                      generatedAt: state.seoQa.generatedAt,
                      totals: state.seoQa.totals,
                      crawlStatus: state.seoQa.monitors.crawlStatus,
                  }
                : null,
            pagesSample: state.items.slice(0, 40).map((item) => ({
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
                schemaMarkup: state.seoQa?.totals ?? null,
                hreflangOverrides: null,
            },
        };

        try {
            state.setAiInsightsGenerating(true);
            const response = await adminApi.generateLocalSeoInsights(payload);
            if (response.data?.insights) {
                state.setAiInsights(response.data.insights);
                state.setAiInsightsGeneratedAt(
                    response.data.generatedAt
                        ? new Date(response.data.generatedAt).toLocaleString('pl-PL')
                        : null
                );
                state.setSaveStatus({
                    type: 'success',
                    message: 'AI insights generated successfully',
                });
            }
        } catch (error) {
            state.setSaveStatus({
                type: 'error',
                message: error instanceof Error ? error.message : 'AI insights generation failed',
            });
        } finally {
            state.setAiInsightsGenerating(false);
        }
    };

    const loadTranslationsForItem = async (item: ContentLocationItem) => {
        try {
            state.setTranslationsItem(item);
            state.setTranslationsLoading(true);
            state.setTranslationsData({});
            const response = await adminApi.getTranslations('content_locations', item.id);
            state.setTranslationsData(response.data ?? {});
        } catch (error) {
            state.setSaveStatus({
                type: 'error',
                message: error instanceof Error ? error.message : 'Failed to load translations',
            });
            state.setTranslationsItem(null);
        } finally {
            state.setTranslationsLoading(false);
        }
    };

    const handleSave = async () => {
        if (!state.editingItem) return;

        if (
            Boolean(state.editForm.isPublished) &&
            state.seoSentinelReport &&
            !state.seoSentinelReport.canPublish
        ) {
            state.setSaveStatus({
                type: 'error',
                message: 'Publish blocked: fix SEO Sentinel critical issues first.',
            });
            return;
        }

        try {
            state.setSaving(true);
            const payload = { ...state.editForm };
            if (typeof payload.schemaMarkup === 'string' && payload.schemaMarkup) {
                try {
                    payload.schemaMarkup = JSON.parse(payload.schemaMarkup as string);
                } catch {
                    state.setSaveStatus({
                        type: 'error',
                        message: 'Invalid JSON in schema markup',
                    });
                    state.setSaving(false);
                    return;
                }
            }

            const schemaQa = validateLocalSeoSchema(payload.schemaMarkup);
            if (schemaQa.errors.length > 0) {
                state.setSaveStatus({
                    type: 'error',
                    message: `Schema QA failed: ${schemaQa.errors[0]}`,
                });
                state.setSaving(false);
                return;
            }

            if (Boolean(state.editForm.isPublished) && schemaQa.warnings.length > 0) {
                state.setSaveStatus({
                    type: 'error',
                    message: `Publish blocked by Schema QA: ${schemaQa.warnings[0]}`,
                });
                state.setSaving(false);
                return;
            }

            if (typeof payload.hreflangOverrides === 'string' && payload.hreflangOverrides) {
                try {
                    payload.hreflangOverrides = JSON.parse(payload.hreflangOverrides as string);
                } catch {
                    state.setSaveStatus({
                        type: 'error',
                        message: 'Invalid JSON in hreflang overrides',
                    });
                    state.setSaving(false);
                    return;
                }
            }

            await adminApi.updateContentLocation(state.editingItem.id, payload);
            state.setSaveStatus({ type: 'success', message: 'Saved successfully' });
            state.setEditingItem(null);
            await state.loadItems();
        } catch (error) {
            state.setSaveStatus({
                type: 'error',
                message: error instanceof Error ? error.message : 'Save failed',
            });
        } finally {
            state.setSaving(false);
        }
    };

    const handleTogglePublish = async (item: ContentLocationItem) => {
        try {
            await adminApi.updateContentLocation(item.id, {
                isPublished: !item.isPublished,
                changeSummary: item.isPublished ? 'Unpublished' : 'Published',
            });
            state.setSaveStatus({
                type: 'success',
                message: item.isPublished ? 'Unpublished' : 'Published',
            });
            await state.loadItems();
        } catch (error) {
            state.setSaveStatus({
                type: 'error',
                message: error instanceof Error ? error.message : 'Toggle failed',
            });
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Move this item to trash?')) return;
        try {
            await adminApi.deleteContentLocation(id);
            state.setSaveStatus({ type: 'success', message: 'Moved to trash' });
            await state.loadItems();
        } catch (error) {
            state.setSaveStatus({
                type: 'error',
                message: error instanceof Error ? error.message : 'Delete failed',
            });
        }
    };

    const handleRestore = async (ids: number[]) => {
        try {
            await adminApi.bulkContentLocationAction('restore', ids);
            state.setSaveStatus({ type: 'success', message: 'Restored successfully' });
            await state.loadItems();
        } catch (error) {
            state.setSaveStatus({
                type: 'error',
                message: error instanceof Error ? error.message : 'Restore failed',
            });
        }
    };

    const loadRevisions = async (id: number) => {
        try {
            state.setRevisionsItemId(id);
            state.setRevisionsLoading(true);
            const result = await adminApi.getContentLocationRevisions(id);
            state.setRevisions(result.data ?? []);
        } catch {
            state.setSaveStatus({ type: 'error', message: 'Failed to load revisions' });
        } finally {
            state.setRevisionsLoading(false);
        }
    };

    const handleRollback = async (revisionNumber: number) => {
        if (!state.revisionsItemId) return;
        if (
            !confirm(
                `Rollback to revision #${revisionNumber}? Current state will be saved as a new revision.`
            )
        ) {
            return;
        }
        try {
            await adminApi.rollbackContentLocation(state.revisionsItemId, revisionNumber);
            state.setSaveStatus({
                type: 'success',
                message: `Rolled back to revision #${revisionNumber}`,
            });
            state.setRevisionsItemId(null);
            await state.loadItems();
        } catch (error) {
            state.setSaveStatus({
                type: 'error',
                message: error instanceof Error ? error.message : 'Rollback failed',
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
            state.setSaveStatus({
                type: 'error',
                message: 'No Local SEO content to translate for this page',
            });
            return;
        }

        try {
            state.setTranslatingItemId(item.id);
            await adminApi.autoTranslate('content_locations', item.id, 'pl', fields);
            state.setSaveStatus({
                type: 'success',
                message: 'AI translations generated for EN and DE',
            });
        } catch (error) {
            state.setSaveStatus({
                type: 'error',
                message: error instanceof Error ? error.message : 'AI translation failed',
            });
        } finally {
            state.setTranslatingItemId(null);
        }
    };

    const generateAllLocalSeoPages = async () => {
        try {
            state.setLocalSeoGenerating(true);
            state.setLocalSeoGenerationError(null);

            const response = await adminApi.generateAllLocalSeoPages();
            if (response.data) {
                state.setLocalSeoGenerationReport(response.data);
                await state.loadItems();
                await state.loadSeoQa(true);
            }
        } catch (generationError) {
            // Extract detailed error message from API response if available
            const apiError = generationError as { 
                message?: string; 
                error?: string; 
                details?: string;
                code?: string;
            };
            
            const message = apiError.details 
                ? `${apiError.error}: ${apiError.details}`
                : apiError.error 
                    ? apiError.error
                    : generationError instanceof Error
                        ? generationError.message
                        : 'Failed to generate local SEO pages';
            
            state.setLocalSeoGenerationError(message);
        } finally {
            state.setLocalSeoGenerating(false);
        }
    };

    const deleteAllLocalSeoPages = async () => {
        if (!confirm('Move all generated Local SEO pages to trash?')) {
            return;
        }

        try {
            state.setLocalSeoDeletingAll(true);
            state.setLocalSeoGenerationError(null);

            const response = await adminApi.deleteAllLocalSeoPages();
            const deleted = response.data?.deleted ?? 0;

            state.setSaveStatus({
                type: 'success',
                message: `Moved ${deleted} generated Local SEO pages to trash`,
            });
            state.setLocalSeoGenerationReport(null);

            await Promise.all([state.loadItems(), state.loadSeoQa(true)]);
        } catch (deleteError) {
            const message =
                deleteError instanceof Error
                    ? deleteError.message
                    : 'Failed to delete generated local SEO pages';
            state.setLocalSeoGenerationError(message);
        } finally {
            state.setLocalSeoDeletingAll(false);
        }
    };

    const generateDoctorProcedureLandingPages = async () => {
        try {
            state.setDplpGenerating(true);
            state.setDplpError(null);

            const response = await adminApi.generateDoctorProcedureLandingPages();
            if (response.data) {
                state.setDplpReport(response.data);
                state.setSaveStatus({
                    type: 'success',
                    message: `Doctor-procedure pages: ${response.data.created} created, ${response.data.existing} already existed.`,
                });
            }
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to generate doctor-procedure landing pages';
            state.setDplpError(message);
        } finally {
            state.setDplpGenerating(false);
        }
    };

    const permanentlyDeleteAllLocalSeoPages = async () => {
        if (!confirm('Permanently delete ALL generated Local SEO pages? This cannot be undone.')) {
            return;
        }

        try {
            state.setLocalSeoDeletingAllPermanent(true);
            state.setLocalSeoGenerationError(null);

            const response = await adminApi.deleteAllLocalSeoPages({ permanent: true });
            const deleted = response.data?.deleted ?? 0;

            state.setSaveStatus({
                type: 'success',
                message: `Permanently deleted ${deleted} generated Local SEO pages`,
            });
            state.setLocalSeoGenerationReport(null);

            await Promise.all([state.loadItems(), state.loadSeoQa(true)]);
        } catch (deleteError) {
            const message =
                deleteError instanceof Error
                    ? deleteError.message
                    : 'Failed to permanently delete generated local SEO pages';
            state.setLocalSeoGenerationError(message);
        } finally {
            state.setLocalSeoDeletingAllPermanent(false);
        }
    };

    return {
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
    };
}
