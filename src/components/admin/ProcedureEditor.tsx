'use client';

import { logger } from '@/lib/client-logger';
import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Image from 'next/image';
import {
    adminApi,
    type ProcedureAiInternalLinkingPlan,
    type ProcedureAiPhase8Result,
    type ProcedureInternalLinkingExportDestination,
    type Procedure,
    type ProcedureStep,
    type Staff,
} from '../../services/adminApi';
import { analyzeSeo, generateSeoSlug } from '../../lib/procedureSeo';
import {
    ArrowLeft,
    Plus,
    Save,
    Trash2,
    GripVertical,
    Upload,
    X,
    Image as ImageIcon,
    Users,
    Layers,
    Info,
    Link2,
    Sparkles,
    Film,
} from 'lucide-react';
import ProcedureCategorySelect from './ProcedureCategorySelect';
import ProcedureImagePicker from './ProcedureImagePicker';
import AdminStatusPanel from './AdminStatusPanel';
import ProcedureSeoFields, { type SeoFormData } from './ProcedureSeoFields';
import TranslationTabs from './TranslationTabs';
import ProcedureStructuredSectionsEditor, {
    buildDefaultProcedureSections,
    type ProcedureStructuredSection,
    type ProcedureSectionType,
} from './ProcedureStructuredSectionsEditor';
import {
    createDefaultProcedureFaqModule,
    normalizeProcedureFaqItems,
    type ProcedureFaqItem,
} from '@/features/procedures/faqModule';
import {
    mergeProcedureMirrorFromTreatment,
    normalizeProcedureEditorFormData,
    parseDurationMinutesFromTreatmentText,
    type ProcedureEditorFormData,
} from '@/features/procedures/procedureEditorFormState';
import {
    createIntegrationCorrelationId,
    evaluateProcedureIntegration,
    type ProcedureIntegrationResult,
} from '@/features/procedures/integration';
import {
    computeProcedureContextFingerprint,
    computeProcedureTopicFingerprint,
    createProcedureAiAuditBuffer,
    DEFAULT_PROCEDURE_AI_ORCHESTRATION_PREFS,
    fingerprintPrefix,
    getProcedureTypingSuggestions,
    getTransitiveDependents,
    hashPromptsBundle,
    runOrchestrationPipeline,
    type ProcedureAiOrchestrationPrefs,
    type ProcedureOrchestrationFieldId,
    type SafeAuditEvent,
    type TypingSuggestion,
    phase10Strings,
} from '@/features/procedures/aiOrchestration';
import ProcedureAiOrchestrationPanel from './ProcedureAiOrchestrationPanel';
import ProcedureIntegrationStrip from './ProcedureIntegrationStrip';
import ProcedureMediaManager from './ProcedureMediaManager';
import ProcedureFieldSuggestions, {
    useProcedureFieldSuggestionKeyboard,
} from './ProcedureFieldSuggestions';

interface ProcedureEditorProps {
    procedureId?: number;
    onBack: () => void;
    onSave?: () => void;
}

interface LocalStep {
    id?: number;
    tempId: string;
    order_index: number;
    title: string;
    instructions: string;
    image_url?: string;
    image_file?: File;
    image_preview?: string;
    image_id?: number;
    isNew?: boolean;
    isDeleted?: boolean;
    keepImageInGallery?: boolean;
}

type EditorialStatus = 'draft' | 'in_review' | 'approved' | 'scheduled' | 'published' | 'archived';

const SECTION_TYPE_EMOJI: Record<ProcedureSectionType, string> = {
    about: '📄',
    indications: '✅',
    effects: '✨',
    course: '🔬',
    preparation: '📌',
    recovery: '🛡️',
    faq: '❓',
    custom: '📝',
};

interface TreatmentBlock {
    id: string;
    type: 'rich_text' | 'image' | 'diagram' | 'link' | 'document' | 'embed' | 'faq';
    title: string;
    content: string;
    url: string;
    alt: string;
}

export default function ProcedureEditor({ procedureId, onBack, onSave }: ProcedureEditorProps) {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [_procedure, setProcedure] = useState<Procedure | null>(null);
    const [steps, setSteps] = useState<LocalStep[]>([]);
    const [staff, setStaff] = useState<Staff[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [deleteConfirm, setDeleteConfirm] = useState<{
        stepId: string;
        hasImage: boolean;
    } | null>(null);
    const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

    // Form state (normalized on load/merge — see procedureEditorFormState)
    const [formData, setFormData] = useState<ProcedureEditorFormData>(() =>
        normalizeProcedureEditorFormData(undefined)
    );
    const [treatmentData, setTreatmentData] = useState({
        locale: 'pl' as 'pl' | 'en' | 'de',
        duration: '',
        about_procedure: '',
        indications: '',
        effects: '',
        procedure_course: '',
        consultation_and_qualification: '',
        preparation_for_procedure: '',
        convalescence: '',
        contraindications: '',
        possible_complications: '',
        editorial_notes: '',
        content_tags: [] as string[],
        content_categories: [] as string[],
        related_treatments: [] as number[],
        rich_content_blocks: [] as TreatmentBlock[],
        structured_sections: buildDefaultProcedureSections() as ProcedureStructuredSection[],
    });
    const [workflowData, setWorkflowData] = useState({
        editorial_status: 'draft' as EditorialStatus,
        scheduled_publish_at: '',
        published_at: '',
        unpublished_at: '',
        change_summary: '',
    });
    const [mainImage, setMainImage] = useState<File | null>(null);
    const [mainImagePreview, setMainImagePreview] = useState<string | null>(null);
    const [showImagePicker, setShowImagePicker] = useState(false);
    const [imagePickerTarget, setImagePickerTarget] = useState<'main' | string>('main');
    const [seoData, setSeoData] = useState<SeoFormData>({
        seo_title: '',
        seo_description: '',
        seo_keywords: '',
        canonical_url: '',
        og_title: '',
        og_description: '',
        og_image_alt: '',
        image_alt: '',
        schema_markup: '',
    });
    const [procedureSlug, setProcedureSlug] = useState('');
    const [slugCheck, setSlugCheck] = useState<{
        available: boolean;
        collisions: Array<{ source: string; id: number; name: string }>;
        suggestions: string[];
    }>({ available: true, collisions: [], suggestions: [] });
    const [slugOverrideConfirmed, setSlugOverrideConfirmed] = useState(false);
    const [slugOverrideReason, setSlugOverrideReason] = useState('');
    const [seoOverrideJustification, setSeoOverrideJustification] = useState('');
    const [manualSeoEditorOpen, setManualSeoEditorOpen] = useState(false);
    const [manualSeoDraft, setManualSeoDraft] = useState('');
    const [manualSeoError, setManualSeoError] = useState<string | null>(null);
    const [aiPrompts, setAiPrompts] = useState({
        prompt10002: '',
        prompt10003: '',
        prompt10004: '',
        prompt10005: '',
        prompt10007: '',
        prompt10011: '',
        prompt10012: '',
    });
    const [phase3TextOutput, setPhase3TextOutput] = useState('');
    const [phase4PreviewOutput, setPhase4PreviewOutput] = useState('');
    const [phase4OutlinePreview, setPhase4OutlinePreview] = useState<
        Array<{ id: string; title: string; summary: string }>
    >([]);
    const [generatingPhase3, setGeneratingPhase3] = useState(false);
    const [generatingOutline, setGeneratingOutline] = useState(false);
    const [generatingAllSections, setGeneratingAllSections] = useState(false);
    const [generatingSectionId, setGeneratingSectionId] = useState<string | null>(null);
    const [generatingFaqSectionId, setGeneratingFaqSectionId] = useState<string | null>(null);
    const [generatingPhase7, setGeneratingPhase7] = useState(false);
    const [generatingPhase8, setGeneratingPhase8] = useState(false);
    const [savingPhase7Export, setSavingPhase7Export] = useState(false);
    const [phase7Destination, setPhase7Destination] =
        useState<ProcedureInternalLinkingExportDestination>('both');
    const [phase7Input, setPhase7Input] = useState({
        coreTopic: '',
        primaryHubPageUrl: '',
        supportingHubPageUrls: [] as string[],
        relatedProcedureSeeds: [] as string[],
        clusterSubtopics: [] as string[],
        brandTerms: [] as string[],
        localeBasePath: '',
        maxSpokesPerHub: 8,
        targetLinkDensityPer1000Words: 5,
    });
    const [phase7Plan, setPhase7Plan] = useState<ProcedureAiInternalLinkingPlan | null>(null);
    const [phase7ExportPayloads, setPhase7ExportPayloads] = useState<{
        locale?: 'pl' | 'en' | 'de';
        destination?: ProcedureInternalLinkingExportDestination;
        savedAt?: string;
        contentPlanning?: Record<string, unknown>;
        sitemapTooling?: Record<string, unknown>;
    } | null>(null);
    const [phase8Input, setPhase8Input] = useState({
        intendedAudience: '',
        geographicRelevance: '',
        currentDate: new Date().toISOString().slice(0, 10),
        disclosedConflictsOfInterest: [] as string[],
        availablePublicRecords: [] as string[],
        blockVariant: 'standard' as 'meta' | 'standard' | 'longform',
    });
    const [phase8TrustLayer, setPhase8TrustLayer] = useState<ProcedureAiPhase8Result | null>(null);

    const [phase10Prefs, setPhase10Prefs] = useState<ProcedureAiOrchestrationPrefs>(
        DEFAULT_PROCEDURE_AI_ORCHESTRATION_PREFS
    );
    const [orchestrationRunning, setOrchestrationRunning] = useState(false);
    const [orchestrationProgress, setOrchestrationProgress] = useState('');
    const [orchestrationSteps, setOrchestrationSteps] = useState<
        import('@/features/procedures/aiOrchestration/types').PipelineStepResult[]
    >([]);
    const [staleFieldHints, setStaleFieldHints] = useState<ProcedureOrchestrationFieldId[]>([]);
    const [lastOrchestrationFingerprint, setLastOrchestrationFingerprint] = useState<string | null>(
        null
    );
    const [integrationFromServer, setIntegrationFromServer] =
        useState<ProcedureIntegrationResult | null>(null);
    const integrationReadinessAbortRef = useRef<AbortController | null>(null);
    const [auditEvents, setAuditEvents] = useState<SafeAuditEvent[]>([]);
    const [hasOrchestrationSnapshot, setHasOrchestrationSnapshot] = useState(false);
    const orchestrationAbortRef = useRef<AbortController | null>(null);
    const orchestrationSnapshotRef = useRef<{
        formData: ProcedureEditorFormData;
        treatmentData: typeof treatmentData;
        seoData: SeoFormData;
        procedureSlug: string;
        phase3TextOutput: string;
        phase4PreviewOutput: string;
        phase4OutlinePreview: Array<{ id: string; title: string; summary: string }>;
    } | null>(null);
    const auditBufferRef = useRef<ReturnType<typeof createProcedureAiAuditBuffer> | null>(null);
    if (!auditBufferRef.current) {
        auditBufferRef.current = createProcedureAiAuditBuffer();
    }

    const integrationCorrelationRef = useRef<string | null>(null);
    if (!integrationCorrelationRef.current) {
        integrationCorrelationRef.current = createIntegrationCorrelationId();
    }

    // Drag state
    const [draggedStep, setDraggedStep] = useState<string | null>(null);
    const [dragOverStep, setDragOverStep] = useState<string | null>(null);
    /** When false, H1 stays synced to name and the H1 field is hidden. */
    const [h1FieldExpanded, setH1FieldExpanded] = useState(false);

    useEffect(() => {
        loadData();
    }, [procedureId]);

    useEffect(() => {
        setH1FieldExpanded(false);
    }, [procedureId]);

    useEffect(() => {
        const key = `procedure-editor-draft-${procedureId ?? 'new'}`;
        if (procedureId) {
            return;
        }

        try {
            const raw = localStorage.getItem(key);
            if (!raw) return;
            const parsed = JSON.parse(raw) as {
                formData?: Partial<ProcedureEditorFormData> | Record<string, unknown>;
                treatmentData?: typeof treatmentData;
                workflowData?: typeof workflowData;
                steps?: LocalStep[];
                seoData?: SeoFormData;
                procedureSlug?: string;
            };
            if (parsed.formData) {
                setFormData((prev) =>
                    normalizeProcedureEditorFormData({ ...prev, ...parsed.formData })
                );
            }
            if (parsed.treatmentData) {
                const td = parsed.treatmentData;
                setTreatmentData((prev) => ({
                    ...prev,
                    ...td,
                    structured_sections: td.structured_sections ?? prev.structured_sections,
                }));
            }
            if (parsed.workflowData) setWorkflowData(parsed.workflowData);
            if (parsed.steps) setSteps(parsed.steps);
            if (parsed.seoData) setSeoData(parsed.seoData);
            if (parsed.procedureSlug) setProcedureSlug(parsed.procedureSlug);
        } catch (error) {
            logger.warn('Failed to restore procedure draft', { error });
        }
    }, [procedureId]);

    useEffect(() => {
        const timeout = window.setTimeout(() => {
            const key = `procedure-editor-draft-${procedureId ?? 'new'}`;
            const draft = {
                formData: normalizeProcedureEditorFormData(
                    mergeProcedureMirrorFromTreatment(
                        formData,
                        {
                            about_procedure: treatmentData.about_procedure,
                            preparation_for_procedure: treatmentData.preparation_for_procedure,
                            contraindications: treatmentData.contraindications,
                            possible_complications: treatmentData.possible_complications,
                        },
                        treatmentData.duration
                    )
                ),
                treatmentData,
                workflowData,
                steps,
                seoData,
                procedureSlug,
            };
            localStorage.setItem(key, JSON.stringify(draft));
        }, 1200);

        return () => window.clearTimeout(timeout);
    }, [procedureId, formData, treatmentData, workflowData, steps, seoData, procedureSlug]);

    useEffect(() => {
        if (!formData.h1.trim() && formData.name.trim()) {
            setFormData((prev) => ({ ...prev, h1: prev.name }));
        }
    }, [formData.h1, formData.name]);

    useEffect(() => {
        const slugToCheck = (procedureSlug || generateSeoSlug(formData.name)).trim();
        if (!slugToCheck) {
            setSlugCheck({ available: true, collisions: [], suggestions: [] });
            return;
        }

        const timeout = window.setTimeout(async () => {
            try {
                const params = new URLSearchParams({ slug: slugToCheck });
                if (procedureId) {
                    params.set('exclude_id', String(procedureId));
                }
                const response = await fetch(`/api/procedures/check-slug?${params.toString()}`);
                const payload = (await response.json()) as {
                    data?: {
                        available?: boolean;
                        collisions?: Array<{ source: string; id: number; name: string }>;
                        slugIndex?: { suggestions?: string[] };
                    };
                };
                setSlugCheck({
                    available: payload.data?.available ?? true,
                    collisions: payload.data?.collisions ?? [],
                    suggestions: payload.data?.slugIndex?.suggestions ?? [],
                });
            } catch {
                setSlugCheck({ available: true, collisions: [], suggestions: [] });
            }
        }, 250);

        return () => window.clearTimeout(timeout);
    }, [formData.name, procedureId, procedureSlug]);

    useEffect(() => {
        try {
            const raw = localStorage.getItem('amc.procedureAi.phase10.prefs');
            if (raw) {
                const parsed = JSON.parse(raw) as ProcedureAiOrchestrationPrefs;
                setPhase10Prefs((prev) => ({ ...prev, ...parsed }));
            }
        } catch (error) {
            logger.warn('Failed to load Phase 10 AI prefs', { error });
        }
    }, []);

    useEffect(() => {
        try {
            localStorage.setItem('amc.procedureAi.phase10.prefs', JSON.stringify(phase10Prefs));
        } catch (error) {
            logger.warn('Failed to persist Phase 10 AI prefs', { error });
        }
    }, [phase10Prefs]);

    useEffect(() => {
        if (!lastOrchestrationFingerprint) {
            setStaleFieldHints([]);
            return;
        }
        const timeout = window.setTimeout(() => {
            const topicFp = computeProcedureTopicFingerprint({
                locale: treatmentData.locale,
                pageTopic: formData.name.trim() || formData.h1.trim() || 'Procedure',
                promptsFingerprint: hashPromptsBundle(aiPrompts),
                metadata: {
                    h1: formData.h1,
                    slug: procedureSlug || generateSeoSlug(formData.name),
                    metaTitle: seoData.seo_title,
                    metaDescription: seoData.seo_description,
                },
            });
            if (topicFp !== lastOrchestrationFingerprint) {
                setStaleFieldHints(getTransitiveDependents('procedure_name'));
            } else {
                setStaleFieldHints([]);
            }
        }, 800);
        return () => window.clearTimeout(timeout);
    }, [
        formData.name,
        formData.h1,
        procedureSlug,
        seoData.seo_title,
        seoData.seo_description,
        treatmentData.locale,
        aiPrompts,
        lastOrchestrationFingerprint,
    ]);

    const phase10Ui = phase10Strings(treatmentData.locale);

    const sectionTranslationFields = useMemo(() => {
        const sections = treatmentData.structured_sections;
        if (!sections || sections.length === 0) return [];

        const result: Array<{
            key: string;
            label: string;
            type: 'text' | 'textarea';
            placeholder?: string;
        }> = [];

        const sorted = [...sections].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

        for (const section of sorted) {
            if (!section.key) continue;
            const emoji = SECTION_TYPE_EMOJI[section.type] ?? '📄';
            const label = section.title || section.key;

            result.push({
                key: `sec__${section.key}__title`,
                label: `${emoji} [${label}] — tytuł sekcji`,
                type: 'text',
                placeholder: `Tytuł sekcji "${label}"`,
            });

            result.push({
                key: `sec__${section.key}__body`,
                label: `${emoji} [${label}] — treść sekcji`,
                type: 'textarea',
                placeholder: 'Główna treść sekcji',
            });

            if (section.summary) {
                result.push({
                    key: `sec__${section.key}__summary`,
                    label: `${emoji} [${label}] — lead / podsumowanie`,
                    type: 'textarea',
                    placeholder: 'Krótki lead widoczny pod tytułem sekcji',
                });
            }

            if (section.bullets && section.bullets.filter(Boolean).length > 0) {
                result.push({
                    key: `sec__${section.key}__bullets`,
                    label: `${emoji} [${label}] — punkty (jeden per linia)`,
                    type: 'textarea',
                    placeholder: 'Każdy punkt na osobnej linii',
                });
            }
        }

        return result;
    }, [treatmentData.structured_sections]);

    const sectionSourceValues = useMemo(() => {
        const values: Record<string, string> = {};
        const sections = treatmentData.structured_sections;
        if (!sections) return values;

        for (const section of sections) {
            if (!section.key) continue;
            values[`sec__${section.key}__title`] = section.title ?? '';
            values[`sec__${section.key}__body`] = section.body ?? '';
            if (section.summary) {
                values[`sec__${section.key}__summary`] = section.summary;
            }
            if (section.bullets && section.bullets.filter(Boolean).length > 0) {
                values[`sec__${section.key}__bullets`] = section.bullets
                    .filter(Boolean)
                    .join('\n');
            }
        }

        return values;
    }, [treatmentData.structured_sections]);

    const procedureNameSuggestions = useMemo(
        () =>
            getProcedureTypingSuggestions('procedure_name', formData.name, {
                locale: treatmentData.locale,
                mode: phase10Prefs.suggestionMode,
            }),
        [formData.name, treatmentData.locale, phase10Prefs.suggestionMode]
    );

    const applyNameSuggestion = useCallback((s: TypingSuggestion) => {
        if (s.kind === 'slug' && s.value) {
            setProcedureSlug(s.value);
            setSlugOverrideConfirmed(false);
        } else if (s.value) {
            setFormData((prev) => ({
                ...prev,
                name: prev.name ? `${prev.name} ${s.value}` : s.value,
            }));
        }
    }, []);

    const nameSuggestionKb = useProcedureFieldSuggestionKeyboard({
        suggestions: phase10Prefs.suggestionsEnabled ? procedureNameSuggestions : [],
        enabled: phase10Prefs.suggestionsEnabled,
        onApply: applyNameSuggestion,
    });

    const loadData = async () => {
        try {
            setLoading(true);

            const staffRes = await adminApi.getStaff(false);
            setStaff(staffRes.data || []);

            if (procedureId) {
                // Load existing procedure
                const [procedureRes, stepsRes] = await Promise.all([
                    adminApi.getProcedure(procedureId),
                    adminApi.getProcedureSteps(procedureId),
                ]);

                if (procedureRes.data) {
                    const proc = procedureRes.data;
                    setProcedure(proc);
                    setFormData(
                        normalizeProcedureEditorFormData({
                            name: proc.name,
                            h1:
                                typeof proc.treatment?.runtime_field_values?.h1 === 'string'
                                    ? proc.treatment.runtime_field_values.h1
                                    : proc.name,
                            category: proc.category || '',
                            subcategory: proc.subcategory || '',
                            description: proc.description || '',
                            requirements: proc.requirements || '',
                            preparations: proc.preparations || '',
                            contraindications: proc.contraindications || '',
                            adverse_events: proc.adverse_events || '',
                            duration_minutes: proc.duration_minutes,
                            staff_ids: proc.assigned_staff_ids || proc.staff_ids || [],
                            is_active: Boolean(proc.is_active),
                            is_featured: Boolean(proc.is_featured),
                        })
                    );
                    {
                        const resolvedH1 =
                            typeof proc.treatment?.runtime_field_values?.h1 === 'string'
                                ? proc.treatment.runtime_field_values.h1
                                : proc.name;
                        if ((resolvedH1 || '').trim() !== (proc.name || '').trim()) {
                            setH1FieldExpanded(true);
                        }
                    }
                    setProcedureSlug(proc.slug || generateSeoSlug(proc.name));
                    setSeoData({
                        seo_title: proc.seo_title || '',
                        seo_description: proc.seo_description || '',
                        seo_keywords: proc.seo_keywords || '',
                        canonical_url: proc.canonical_url || '',
                        og_title: proc.og_title || '',
                        og_description: proc.og_description || '',
                        og_image_alt: proc.og_image_alt || '',
                        image_alt: proc.image_alt || '',
                        schema_markup:
                            typeof proc.schema_markup === 'string'
                                ? proc.schema_markup
                                : proc.schema_markup
                                  ? JSON.stringify(proc.schema_markup, null, 2)
                                  : '',
                    });
                    if (proc.treatment) {
                        const treatmentLocale = proc.treatment.locale ?? 'pl';
                        const runtimeValues =
                            proc.treatment.runtime_field_values &&
                            typeof proc.treatment.runtime_field_values === 'object' &&
                            !Array.isArray(proc.treatment.runtime_field_values)
                                ? proc.treatment.runtime_field_values
                                : {};
                        const storedPhase7Plan =
                            runtimeValues.internal_linking_phase7 &&
                            typeof runtimeValues.internal_linking_phase7 === 'object' &&
                            !Array.isArray(runtimeValues.internal_linking_phase7)
                                ? (runtimeValues.internal_linking_phase7 as ProcedureAiInternalLinkingPlan)
                                : null;
                        const storedPhase7Exports =
                            runtimeValues.internal_linking_phase7_exports &&
                            typeof runtimeValues.internal_linking_phase7_exports === 'object' &&
                            !Array.isArray(runtimeValues.internal_linking_phase7_exports)
                                ? (runtimeValues.internal_linking_phase7_exports as {
                                      locale?: 'pl' | 'en' | 'de';
                                      destination?: ProcedureInternalLinkingExportDestination;
                                      savedAt?: string;
                                      contentPlanning?: Record<string, unknown>;
                                      sitemapTooling?: Record<string, unknown>;
                                  })
                                : null;
                        const storedPhase8TrustLayer =
                            runtimeValues.eeat_phase8_trust_layer &&
                            typeof runtimeValues.eeat_phase8_trust_layer === 'object' &&
                            !Array.isArray(runtimeValues.eeat_phase8_trust_layer)
                                ? (runtimeValues.eeat_phase8_trust_layer as ProcedureAiPhase8Result)
                                : null;
                        const storedPhase8Input =
                            runtimeValues.eeat_phase8_input &&
                            typeof runtimeValues.eeat_phase8_input === 'object' &&
                            !Array.isArray(runtimeValues.eeat_phase8_input)
                                ? (runtimeValues.eeat_phase8_input as {
                                      intendedAudience?: string;
                                      geographicRelevance?: string;
                                      currentDate?: string;
                                      disclosedConflictsOfInterest?: string[];
                                      availablePublicRecords?: string[];
                                      blockVariant?: 'meta' | 'standard' | 'longform';
                                  })
                                : null;

                        setTreatmentData({
                            locale: treatmentLocale,
                            duration: proc.treatment.duration || '',
                            about_procedure: proc.treatment.about_procedure || '',
                            indications: proc.treatment.indications || '',
                            effects: proc.treatment.effects || '',
                            procedure_course: proc.treatment.procedure_course || '',
                            consultation_and_qualification:
                                proc.treatment.consultation_and_qualification || '',
                            preparation_for_procedure:
                                proc.treatment.preparation_for_procedure || '',
                            convalescence: proc.treatment.convalescence || '',
                            contraindications: proc.treatment.contraindications || '',
                            possible_complications: proc.treatment.possible_complications || '',
                            editorial_notes: proc.treatment.editorial_notes || '',
                            content_tags: proc.treatment.content_tags || [],
                            content_categories: proc.treatment.content_categories || [],
                            related_treatments: proc.treatment.related_treatments || [],
                            rich_content_blocks:
                                (proc.treatment.rich_content_blocks as
                                    | TreatmentBlock[]
                                    | undefined) || [],
                            structured_sections: (
                                (proc.treatment.structured_sections as
                                    | ProcedureStructuredSection[]
                                    | undefined) ??
                                (proc.treatment.runtime_field_values?.structured_sections as
                                    | ProcedureStructuredSection[]
                                    | undefined) ??
                                buildDefaultProcedureSections()
                            ).map((section, index) => ({
                                ...section,
                                summary: section.summary || '',
                                body: section.body || '',
                                bullets: section.bullets ?? [],
                                cta: section.cta || '',
                                media: section.media ?? [],
                                order: typeof section.order === 'number' ? section.order : index,
                                isCollapsed: Boolean(section.isCollapsed),
                            })),
                        });
                        setPhase7Plan(storedPhase7Plan);
                        setPhase7ExportPayloads(storedPhase7Exports);
                        setPhase8TrustLayer(storedPhase8TrustLayer);
                        if (storedPhase8Input) {
                            setPhase8Input((prev) => ({
                                ...prev,
                                intendedAudience:
                                    storedPhase8Input.intendedAudience ?? prev.intendedAudience,
                                geographicRelevance:
                                    storedPhase8Input.geographicRelevance ??
                                    prev.geographicRelevance,
                                currentDate: storedPhase8Input.currentDate ?? prev.currentDate,
                                disclosedConflictsOfInterest:
                                    storedPhase8Input.disclosedConflictsOfInterest ??
                                    prev.disclosedConflictsOfInterest,
                                availablePublicRecords:
                                    storedPhase8Input.availablePublicRecords ??
                                    prev.availablePublicRecords,
                                blockVariant: storedPhase8Input.blockVariant ?? prev.blockVariant,
                            }));
                        }
                        setPhase7Input((prev) => ({
                            ...prev,
                            coreTopic: proc.name || prev.coreTopic,
                            primaryHubPageUrl:
                                prev.primaryHubPageUrl ||
                                `/${treatmentLocale}/zabiegi/${proc.slug || generateSeoSlug(proc.name)}`,
                            localeBasePath: `/${treatmentLocale}`,
                        }));
                        setWorkflowData({
                            editorial_status: proc.treatment.editorial_status || 'draft',
                            scheduled_publish_at: proc.treatment.scheduled_publish_at || '',
                            published_at: proc.treatment.published_at || '',
                            unpublished_at: proc.treatment.unpublished_at || '',
                            change_summary: '',
                        });
                    }
                    setMainImagePreview(proc.image_url || null);
                }

                if (stepsRes.data) {
                    setSteps(
                        stepsRes.data.map((step: ProcedureStep) => ({
                            id: step.id,
                            tempId: `existing-${step.id}`,
                            order_index: step.order_index,
                            title: step.title || '',
                            instructions: step.instructions || '',
                            image_url: step.image_url,
                        }))
                    );
                }
            }
        } catch (err) {
            logger.error('Failed to load data:', { error: err });
            setError('Nie udało się załadować danych');
        } finally {
            setLoading(false);
        }
    };

    const generateTempId = () => `new-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const addStep = () => {
        const newStep: LocalStep = {
            tempId: generateTempId(),
            order_index: steps.length,
            title: '',
            instructions: '',
            isNew: true,
        };
        setSteps([...steps, newStep]);
    };

    const updateStep = (tempId: string, updates: Partial<LocalStep>) => {
        setSteps(steps.map((step) => (step.tempId === tempId ? { ...step, ...updates } : step)));
    };

    const handleStepImageChange = (tempId: string, file: File | null) => {
        if (file) {
            const preview = URL.createObjectURL(file);
            updateStep(tempId, { image_file: file, image_preview: preview });
        }
    };

    const removeStepImage = (tempId: string) => {
        updateStep(tempId, {
            image_file: undefined,
            image_preview: undefined,
            image_url: undefined,
        });
    };

    const confirmDeleteStep = (tempId: string) => {
        const step = steps.find((s) => s.tempId === tempId);
        if (step) {
            if (step.isNew) {
                // New step, just remove it
                setSteps(steps.filter((s) => s.tempId !== tempId));
            } else if (step.image_url) {
                // Existing step with image, ask about gallery
                setDeleteConfirm({ stepId: tempId, hasImage: true });
            } else {
                // Existing step without image
                setDeleteConfirm({ stepId: tempId, hasImage: false });
            }
        }
    };

    const executeDeleteStep = (keepInGallery: boolean) => {
        if (!deleteConfirm) return;

        const step = steps.find((s) => s.tempId === deleteConfirm.stepId);
        if (step) {
            if (step.isNew) {
                setSteps(steps.filter((s) => s.tempId !== deleteConfirm.stepId));
            } else {
                // Mark for deletion
                updateStep(deleteConfirm.stepId, {
                    isDeleted: true,
                    keepImageInGallery: keepInGallery,
                });
            }
        }
        setDeleteConfirm(null);
    };

    // Drag and drop handlers
    const handleDragStart = (tempId: string) => {
        setDraggedStep(tempId);
    };

    const handleDragOver = (e: React.DragEvent, tempId: string) => {
        e.preventDefault();
        if (draggedStep !== tempId) {
            setDragOverStep(tempId);
        }
    };

    const handleDragLeave = () => {
        setDragOverStep(null);
    };

    const handleDrop = (e: React.DragEvent, targetTempId: string) => {
        e.preventDefault();
        if (!draggedStep || draggedStep === targetTempId) return;

        const activeSteps = steps.filter((s) => !s.isDeleted);
        const draggedIndex = activeSteps.findIndex((s) => s.tempId === draggedStep);
        const targetIndex = activeSteps.findIndex((s) => s.tempId === targetTempId);

        if (draggedIndex === -1 || targetIndex === -1) return;

        const newSteps = [...steps];
        const activeNewSteps = newSteps.filter((s) => !s.isDeleted);
        const [removed] = activeNewSteps.splice(draggedIndex, 1);
        activeNewSteps.splice(targetIndex, 0, removed);

        // Update order_index for active steps
        activeNewSteps.forEach((step, index) => {
            step.order_index = index;
        });

        // Merge back with deleted steps
        const deletedSteps = newSteps.filter((s) => s.isDeleted);
        setSteps([...activeNewSteps, ...deletedSteps]);

        setDraggedStep(null);
        setDragOverStep(null);
    };

    const handleDragEnd = () => {
        setDraggedStep(null);
        setDragOverStep(null);
    };

    const handleMainImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setMainImage(file);
            setMainImagePreview(URL.createObjectURL(file));
        }
    };

    const openImagePicker = (target: 'main' | string) => {
        setImagePickerTarget(target);
        setShowImagePicker(true);
    };

    const handleImagePickerSelect = (imageUrl: string, imageId?: number) => {
        if (imagePickerTarget === 'main') {
            setMainImage(null);
            setMainImagePreview(imageUrl);
        } else {
            updateStep(imagePickerTarget, {
                image_file: undefined,
                image_preview: imageUrl,
                image_url: imageUrl,
                image_id: imageId,
            });
        }
        setShowImagePicker(false);
    };

    const parseCsvList = (value: string): string[] =>
        value
            .split(',')
            .map((item) => item.trim())
            .filter((item) => item.length > 0);

    const parseListValue = (value: string): string[] =>
        value
            .split(/\n|,|;/)
            .map((item) => item.trim())
            .filter((item) => item.length > 0);

    const listToMultiline = (values: string[]): string => values.join('\n');

    useEffect(() => {
        const topic = formData.h1.trim() || formData.name.trim();
        if (!topic) {
            return;
        }

        setPhase7Input((prev) => ({
            ...prev,
            coreTopic: prev.coreTopic || topic,
            primaryHubPageUrl:
                prev.primaryHubPageUrl ||
                `/${treatmentData.locale}/zabiegi/${
                    procedureSlug || generateSeoSlug(formData.name || 'procedure')
                }`,
            localeBasePath: prev.localeBasePath || `/${treatmentData.locale}`,
        }));
    }, [formData.h1, formData.name, treatmentData.locale, procedureSlug]);

    const fieldClassName = (field: string) =>
        `w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent ${
            validationErrors[field] ? 'border-red-500 bg-red-50' : ''
        }`;

    const renderFieldLabel = (label: string, required = false, tooltip?: string) => (
        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
            {label} {required && <span className="text-red-600">*</span>}
            {tooltip && (
                <span className="ml-1 inline-flex align-middle text-[#8FA0B4]" title={tooltip}>
                    <Info size={14} />
                </span>
            )}
        </label>
    );

    const integrationSession = useMemo(() => {
        const resolvedName = formData.name.trim() || formData.h1.trim();
        const pageTopic = formData.name.trim() || formData.h1.trim() || 'Procedure';
        const currentTopicFingerprint = computeProcedureTopicFingerprint({
            locale: treatmentData.locale,
            pageTopic,
            promptsFingerprint: hashPromptsBundle(aiPrompts),
            metadata: {
                h1: formData.h1,
                slug: procedureSlug || generateSeoSlug(formData.name),
                metaTitle: seoData.seo_title,
                metaDescription: seoData.seo_description,
            },
        });
        const validation = {
            name: resolvedName,
            slug: procedureSlug || generateSeoSlug(formData.name),
            seoTitle: seoData.seo_title,
            seoDescription: seoData.seo_description,
            seoKeywords: seoData.seo_keywords,
            description: treatmentData.about_procedure,
            canonicalUrl: seoData.canonical_url,
            ogTitle: seoData.og_title,
            ogDescription: seoData.og_description,
            imageAlt: seoData.image_alt,
            hasImage: Boolean(mainImagePreview),
            targetStatus: workflowData.editorial_status,
            treatment: {
                ...treatmentData,
                runtime_field_values: {
                    h1: formData.h1,
                    structured_sections: treatmentData.structured_sections,
                },
                structured_sections: treatmentData.structured_sections,
            },
        };
        const localResult = evaluateProcedureIntegration({
            correlationId: integrationCorrelationRef.current!,
            validation,
            seoOverrideJustification: seoOverrideJustification,
            lastOrchestrationTopicFingerprint: lastOrchestrationFingerprint,
            currentTopicFingerprint,
        });
        const readinessBody =
            resolvedName.length > 0
                ? {
                      correlationId: integrationCorrelationRef.current!,
                      seoOverrideJustification: seoOverrideJustification || null,
                      lastOrchestrationTopicFingerprint: lastOrchestrationFingerprint,
                      currentTopicFingerprint,
                      validation,
                  }
                : null;
        return { localResult, readinessBody };
    }, [
        formData.name,
        formData.h1,
        procedureSlug,
        seoData.seo_title,
        seoData.seo_description,
        seoData.seo_keywords,
        seoData.canonical_url,
        seoData.og_title,
        seoData.og_description,
        seoData.image_alt,
        treatmentData,
        workflowData.editorial_status,
        mainImagePreview,
        seoOverrideJustification,
        lastOrchestrationFingerprint,
        aiPrompts,
    ]);

    const procedureIntegration = integrationFromServer ?? integrationSession.localResult;

    useEffect(() => {
        if (!adminApi.hasClientToken()) {
            setIntegrationFromServer(null);
            return;
        }
        const body = integrationSession.readinessBody;
        if (!body) {
            setIntegrationFromServer(null);
            return;
        }

        const debounceMs = 450;
        const timer = window.setTimeout(() => {
            integrationReadinessAbortRef.current?.abort();
            const ac = new AbortController();
            integrationReadinessAbortRef.current = ac;

            void adminApi
                .postProcedureIntegrationReadiness(body, { signal: ac.signal })
                .then((res) => {
                    if (ac.signal.aborted) return;
                    if (res.success && res.data) {
                        setIntegrationFromServer(res.data);
                    } else {
                        setIntegrationFromServer(null);
                    }
                })
                .catch((err) => {
                    if (ac.signal.aborted) return;
                    logger.warn('Procedure integration readiness request failed', { error: err });
                    setIntegrationFromServer(null);
                });
        }, debounceMs);

        return () => {
            window.clearTimeout(timer);
            integrationReadinessAbortRef.current?.abort();
        };
    }, [integrationSession.readinessBody]);

    const seoValidationPreview = procedureIntegration.seoReport;

    const applySectionsUpdate = (sections: ProcedureStructuredSection[]) => {
        const lookup = new Map(sections.map((section) => [section.key, section]));
        setTreatmentData((prev) => ({
            ...prev,
            structured_sections: sections,
            about_procedure: lookup.get('about_procedure')?.body ?? prev.about_procedure,
            indications: lookup.get('indications')?.body ?? prev.indications,
            effects: lookup.get('effects')?.body ?? prev.effects,
            procedure_course: lookup.get('procedure_course')?.body ?? prev.procedure_course,
            preparation_for_procedure:
                lookup.get('preparation_for_procedure')?.body ?? prev.preparation_for_procedure,
            convalescence: lookup.get('convalescence')?.body ?? prev.convalescence,
        }));
    };

    const buildAiSectionsPayload = () =>
        treatmentData.structured_sections.map((section) => ({
            id: section.id,
            key: section.key,
            type: section.type,
            title: section.title,
            summary: section.summary || '',
            targetKeywords: section.bullets ?? [],
        }));

    const buildFaqSectionBody = (items: ProcedureFaqItem[]) =>
        items
            .map((item) => `### ${item.question}\n\n${item.answer}`)
            .join('\n\n')
            .trim();

    const handleGeneratePhase3Fields = async () => {
        setGeneratingPhase3(true);
        setError(null);

        try {
            const response = await adminApi.generateProcedureAiContent({
                mode: 'phase3-fields',
                locale: treatmentData.locale,
                pageTopic: formData.name.trim() || formData.h1.trim() || 'Procedure',
                prompts: aiPrompts,
                metadata: {
                    h1: formData.h1,
                    slug: procedureSlug || generateSeoSlug(formData.name),
                    metaTitle: seoData.seo_title,
                    metaDescription: seoData.seo_description,
                },
                sections: buildAiSectionsPayload(),
            });

            const phase3 = response.data?.phase3;
            if (!phase3) {
                throw new Error('AI did not return Phase 3 fields.');
            }

            setFormData((prev) =>
                normalizeProcedureEditorFormData({ ...prev, h1: phase3.fields.h1 })
            );
            setProcedureSlug(phase3.fields.slug);
            setSeoData((prev) => ({
                ...prev,
                seo_title: phase3.fields.metaTitle,
                seo_description: phase3.fields.metaDescription,
            }));
            setPhase3TextOutput(phase3.text);
        } catch (err) {
            logger.error('Phase 3 AI generation failed', { error: err });
            setError(
                err instanceof Error
                    ? err.message
                    : 'Nie udało się wygenerować metadanych (Phase 3).'
            );
        } finally {
            setGeneratingPhase3(false);
        }
    };

    const handleGeneratePhase4Outline = async () => {
        setGeneratingOutline(true);
        setError(null);

        try {
            const response = await adminApi.generateProcedureAiContent({
                mode: 'phase4-outline',
                locale: treatmentData.locale,
                pageTopic: formData.name.trim() || formData.h1.trim() || 'Procedure',
                prompts: aiPrompts,
                metadata: {
                    h1: formData.h1,
                    slug: procedureSlug || generateSeoSlug(formData.name),
                    metaTitle: seoData.seo_title,
                    metaDescription: seoData.seo_description,
                },
                sections: buildAiSectionsPayload(),
            });

            const outline = response.data?.outline;
            if (!outline) {
                throw new Error('AI did not return a Phase 4 outline.');
            }

            setPhase4OutlinePreview(
                outline.sections.map((section) => ({
                    id: section.id,
                    title: section.title,
                    summary: section.summary || '',
                }))
            );

            applySectionsUpdate(
                treatmentData.structured_sections.map((section) => {
                    const generated = outline.sections.find((item) => item.id === section.id);
                    return generated
                        ? {
                              ...section,
                              title: generated.title || section.title,
                              summary: generated.summary || section.summary || '',
                              bullets:
                                  generated.targetKeywords && generated.targetKeywords.length > 0
                                      ? generated.targetKeywords
                                      : section.bullets,
                          }
                        : section;
                })
            );
        } catch (err) {
            logger.error('Phase 4 outline generation failed', { error: err });
            setError(
                err instanceof Error ? err.message : 'Nie udało się wygenerować outline (Phase 4).'
            );
        } finally {
            setGeneratingOutline(false);
        }
    };

    const handleGenerateSingleSection = async (section: ProcedureStructuredSection) => {
        setGeneratingSectionId(section.id);
        setError(null);

        try {
            const response = await adminApi.generateProcedureAiContent({
                mode: 'phase4-section',
                locale: treatmentData.locale,
                pageTopic: formData.name.trim() || formData.h1.trim() || 'Procedure',
                prompts: aiPrompts,
                metadata: {
                    h1: formData.h1,
                    slug: procedureSlug || generateSeoSlug(formData.name),
                    metaTitle: seoData.seo_title,
                    metaDescription: seoData.seo_description,
                },
                sections: buildAiSectionsPayload(),
                sectionId: section.id,
            });

            const generatedSection = response.data?.section;
            if (!generatedSection) {
                throw new Error('AI did not return generated section content.');
            }

            const hasMatchingSection = treatmentData.structured_sections.some(
                (item) => item.id === generatedSection.id
            );
            if (!hasMatchingSection) {
                throw new Error(`AI returned an unknown section id: ${generatedSection.id}`);
            }

            applySectionsUpdate(
                treatmentData.structured_sections.map((item) =>
                    item.id === generatedSection.id
                        ? {
                              ...item,
                              body: generatedSection.content,
                              summary: generatedSection.summary || item.summary || '',
                              cta:
                                  generatedSection.ctaPlacements?.length > 0
                                      ? generatedSection.ctaPlacements.join(' | ')
                                      : item.cta,
                          }
                        : item
                )
            );
        } catch (err) {
            logger.error('Phase 4 section generation failed', { error: err });
            setError(
                err instanceof Error ? err.message : 'Nie udało się wygenerować sekcji (Phase 4).'
            );
        } finally {
            setGeneratingSectionId(null);
        }
    };

    const handleGenerateFaqSection = async (section: ProcedureStructuredSection) => {
        setGeneratingFaqSectionId(section.id);
        setError(null);

        try {
            const fallbackModule = createDefaultProcedureFaqModule({
                topic: formData.name.trim() || formData.h1.trim() || section.title,
                locale: treatmentData.locale,
                targetPagePath: `/${treatmentData.locale}/zabiegi/${
                    procedureSlug || generateSeoSlug(formData.name || section.title)
                }`,
            });
            const faqModule = {
                ...fallbackModule,
                ...section.faqModule,
                generatorInput: {
                    ...fallbackModule.generatorInput,
                    ...section.faqModule?.generatorInput,
                },
            };

            const response = await adminApi.generateProcedureAiContent({
                mode: 'phase5-faqs',
                locale: treatmentData.locale,
                pageTopic: formData.name.trim() || formData.h1.trim() || 'Procedure',
                prompts: {
                    prompt10008: faqModule.prompt10008 || '',
                },
                faqInput: faqModule.generatorInput,
            });

            const generatedFaqs = normalizeProcedureFaqItems(
                response.data?.faqs ?? [],
                faqModule.generatorInput
            );

            if (generatedFaqs.length < 3) {
                throw new Error('FAQ generation did not return the minimum three unique items.');
            }

            applySectionsUpdate(
                treatmentData.structured_sections.map((item) =>
                    item.id === section.id
                        ? {
                              ...item,
                              summary: `${generatedFaqs.length} FAQ items generated`,
                              body: buildFaqSectionBody(generatedFaqs),
                              bullets: generatedFaqs.flatMap((faq) => faq.keywords).slice(0, 12),
                              faqModule: {
                                  ...faqModule,
                                  items: generatedFaqs,
                              },
                          }
                        : item
                )
            );
        } catch (err) {
            logger.error('Phase 5 FAQ generation failed', { error: err });
            setError(
                err instanceof Error ? err.message : 'Nie udalo sie wygenerowac FAQ (Phase 5).'
            );
        } finally {
            setGeneratingFaqSectionId(null);
        }
    };

    const handleGenerateAllSections = async () => {
        setGeneratingAllSections(true);
        setError(null);

        try {
            const response = await adminApi.generateProcedureAiContent({
                mode: 'phase4-all',
                locale: treatmentData.locale,
                pageTopic: formData.name.trim() || formData.h1.trim() || 'Procedure',
                prompts: aiPrompts,
                metadata: {
                    h1: formData.h1,
                    slug: procedureSlug || generateSeoSlug(formData.name),
                    metaTitle: seoData.seo_title,
                    metaDescription: seoData.seo_description,
                },
                sections: buildAiSectionsPayload(),
            });

            const generatedSections = response.data?.sections ?? [];
            if (generatedSections.length === 0) {
                throw new Error('AI did not return generated sections.');
            }

            applySectionsUpdate(
                treatmentData.structured_sections.map((section) => {
                    const generated = generatedSections.find((item) => item.id === section.id);
                    return generated
                        ? {
                              ...section,
                              body: generated.content,
                              summary: generated.summary || section.summary || '',
                              cta:
                                  generated.ctaPlacements?.length > 0
                                      ? generated.ctaPlacements.join(' | ')
                                      : section.cta,
                          }
                        : section;
                })
            );

            setPhase4PreviewOutput(response.data?.fullDocument || '');
        } catch (err) {
            logger.error('Phase 4 full generation failed', { error: err });
            setError(
                err instanceof Error ? err.message : 'Nie udało się wygenerować tresci (Phase 4).'
            );
        } finally {
            setGeneratingAllSections(false);
        }
    };

    const pushAudit = useCallback((ev: Omit<SafeAuditEvent, 'ts'>) => {
        const buf = auditBufferRef.current!;
        buf.push(ev);
        setAuditEvents(buf.snapshot());
    }, []);

    const handleSaveOrchestrationSnapshot = () => {
        orchestrationSnapshotRef.current = {
            formData: normalizeProcedureEditorFormData(formData),
            treatmentData: structuredClone(treatmentData),
            seoData: { ...seoData },
            procedureSlug,
            phase3TextOutput,
            phase4PreviewOutput,
            phase4OutlinePreview: [...phase4OutlinePreview],
        };
        pushAudit({
            kind: 'rollback',
            fingerprintPrefix: 'snapshot',
            locale: treatmentData.locale,
        });
        setHasOrchestrationSnapshot(true);
        setSuccess('Editor snapshot saved for rollback.');
    };

    const handleRestoreOrchestrationSnapshot = () => {
        const snap = orchestrationSnapshotRef.current;
        if (!snap) return;
        setFormData(normalizeProcedureEditorFormData(snap.formData));
        setTreatmentData(snap.treatmentData);
        setSeoData(snap.seoData);
        setProcedureSlug(snap.procedureSlug);
        setPhase3TextOutput(snap.phase3TextOutput);
        setPhase4PreviewOutput(snap.phase4PreviewOutput);
        setPhase4OutlinePreview(snap.phase4OutlinePreview);
        setStaleFieldHints([]);
        pushAudit({
            kind: 'rollback',
            fingerprintPrefix: 'restore',
            locale: treatmentData.locale,
        });
        setHasOrchestrationSnapshot(false);
        setSuccess('Restored editor snapshot.');
    };

    const handleCancelPhase10 = () => {
        orchestrationAbortRef.current?.abort();
        setOrchestrationRunning(false);
        setOrchestrationProgress('');
        pushAudit({
            kind: 'orchestration_abort',
            fingerprintPrefix: 'abort',
            locale: treatmentData.locale,
        });
    };

    const handlePhase10GenerateAll = async () => {
        setError(null);
        orchestrationAbortRef.current = new AbortController();
        const ac = orchestrationAbortRef.current;

        const pageTopic = formData.name.trim() || formData.h1.trim() || 'Procedure';
        const fullFp = computeProcedureContextFingerprint({
            locale: treatmentData.locale,
            pageTopic,
            promptsFingerprint: hashPromptsBundle(aiPrompts),
            metadata: {
                h1: formData.h1,
                slug: procedureSlug || generateSeoSlug(formData.name),
                metaTitle: seoData.seo_title,
                metaDescription: seoData.seo_description,
            },
            sectionShape: treatmentData.structured_sections.map((s) => ({ id: s.id, key: s.key })),
        });
        const fpPrefix = fingerprintPrefix(fullFp);

        orchestrationSnapshotRef.current = {
            formData: normalizeProcedureEditorFormData(formData),
            treatmentData: structuredClone(treatmentData),
            seoData: { ...seoData },
            procedureSlug,
            phase3TextOutput,
            phase4PreviewOutput,
            phase4OutlinePreview: [...phase4OutlinePreview],
        };
        setHasOrchestrationSnapshot(true);

        pushAudit({
            kind: 'orchestration_start',
            fingerprintPrefix: fpPrefix,
            locale: treatmentData.locale,
        });

        setOrchestrationRunning(true);
        setOrchestrationProgress('Phase 3…');
        setOrchestrationSteps([]);

        const promptsFull = {
            ...aiPrompts,
            prompt10008: '',
            prompt10010: '',
        };

        try {
            const result = await runOrchestrationPipeline({
                abortSignal: ac.signal,
                generate: (payload) =>
                    adminApi.generateProcedureAiContent(
                        payload as Parameters<typeof adminApi.generateProcedureAiContent>[0]
                    ),
                locale: treatmentData.locale,
                pageTopic,
                prompts: promptsFull,
                structuredSections: treatmentData.structured_sections,
                metadata: {
                    h1: formData.h1,
                    slug: procedureSlug || generateSeoSlug(formData.name),
                    metaTitle: seoData.seo_title,
                    metaDescription: seoData.seo_description,
                },
                includePhase6: phase10Prefs.includeStructuredDataInPipeline,
                onPhase3: (phase3) => {
                    setOrchestrationProgress('Metadata (Phase 3)…');
                    setFormData((prev) =>
                        normalizeProcedureEditorFormData({ ...prev, h1: phase3.fields.h1 })
                    );
                    setProcedureSlug(phase3.fields.slug);
                    setSeoData((prev) => ({
                        ...prev,
                        seo_title: phase3.fields.metaTitle,
                        seo_description: phase3.fields.metaDescription,
                    }));
                    setPhase3TextOutput(phase3.text);
                },
                onPhase4All: ({ sections, fullDocument, outline }) => {
                    setOrchestrationProgress('Sections (Phase 4)…');
                    setTreatmentData((prev) => {
                        const merged = prev.structured_sections.map((section) => {
                            const gen = sections.find((item) => item.id === section.id);
                            const out = outline?.sections?.find((o) => o.id === section.id);
                            let next: ProcedureStructuredSection = { ...section };
                            if (out) {
                                next = {
                                    ...next,
                                    title: out.title || next.title,
                                    summary: out.summary || next.summary || '',
                                    bullets:
                                        out.targetKeywords && out.targetKeywords.length > 0
                                            ? out.targetKeywords
                                            : next.bullets,
                                };
                            }
                            if (gen) {
                                next = {
                                    ...next,
                                    body: gen.content,
                                    summary: gen.summary || next.summary || '',
                                    cta: gen.ctaPlacements?.length
                                        ? gen.ctaPlacements.join(' | ')
                                        : next.cta,
                                };
                            }
                            return next;
                        });
                        const lookup = new Map(merged.map((s) => [s.key, s]));
                        return {
                            ...prev,
                            structured_sections: merged,
                            about_procedure:
                                lookup.get('about_procedure')?.body ?? prev.about_procedure,
                            indications: lookup.get('indications')?.body ?? prev.indications,
                            effects: lookup.get('effects')?.body ?? prev.effects,
                            procedure_course:
                                lookup.get('procedure_course')?.body ?? prev.procedure_course,
                            preparation_for_procedure:
                                lookup.get('preparation_for_procedure')?.body ??
                                prev.preparation_for_procedure,
                            convalescence: lookup.get('convalescence')?.body ?? prev.convalescence,
                        };
                    });
                    setPhase4PreviewOutput(fullDocument ?? '');
                    if (outline?.sections) {
                        setPhase4OutlinePreview(
                            outline.sections.map((item) => ({
                                id: item.id,
                                title: item.title,
                                summary: item.summary || '',
                            }))
                        );
                    }
                },
                onFaqSection: (sectionId, generatedFaqs, ctx) => {
                    setOrchestrationProgress('FAQ (Phase 5)…');
                    setTreatmentData((prev) => {
                        const merged = prev.structured_sections.map((item) => {
                            if (item.id !== sectionId) return item;
                            const fallbackModule = createDefaultProcedureFaqModule({
                                topic: ctx.pageTopic.trim() || item.title,
                                locale: ctx.locale,
                                targetPagePath: `/${ctx.locale}/zabiegi/${
                                    ctx.slug || generateSeoSlug(ctx.pageTopic)
                                }`,
                            });
                            const faqModule = {
                                ...fallbackModule,
                                ...item.faqModule,
                                generatorInput: {
                                    ...fallbackModule.generatorInput,
                                    ...item.faqModule?.generatorInput,
                                },
                            };
                            return {
                                ...item,
                                summary: `${generatedFaqs.length} FAQ items generated`,
                                body: generatedFaqs
                                    .map((faq) => `### ${faq.question}\n\n${faq.answer}`)
                                    .join('\n\n')
                                    .trim(),
                                bullets: generatedFaqs.flatMap((faq) => faq.keywords).slice(0, 12),
                                faqModule: {
                                    ...faqModule,
                                    items: generatedFaqs,
                                },
                            };
                        });
                        const lookup = new Map(merged.map((s) => [s.key, s]));
                        return {
                            ...prev,
                            structured_sections: merged,
                            about_procedure:
                                lookup.get('about_procedure')?.body ?? prev.about_procedure,
                            indications: lookup.get('indications')?.body ?? prev.indications,
                            effects: lookup.get('effects')?.body ?? prev.effects,
                            procedure_course:
                                lookup.get('procedure_course')?.body ?? prev.procedure_course,
                            preparation_for_procedure:
                                lookup.get('preparation_for_procedure')?.body ??
                                prev.preparation_for_procedure,
                            convalescence: lookup.get('convalescence')?.body ?? prev.convalescence,
                        };
                    });
                },
                onPhase6: phase10Prefs.includeStructuredDataInPipeline
                    ? (graphJson) => {
                          setOrchestrationProgress('Structured data (Phase 6)…');
                          setSeoData((prev) => ({ ...prev, schema_markup: graphJson }));
                      }
                    : undefined,
            });

            setOrchestrationSteps(result.steps);

            if (result.ok && result.finalMetadata) {
                setLastOrchestrationFingerprint(
                    computeProcedureTopicFingerprint({
                        locale: treatmentData.locale,
                        pageTopic,
                        promptsFingerprint: hashPromptsBundle(aiPrompts),
                        metadata: {
                            h1: result.finalMetadata.h1,
                            slug: result.finalMetadata.slug,
                            metaTitle: result.finalMetadata.metaTitle,
                            metaDescription: result.finalMetadata.metaDescription,
                        },
                    })
                );
                setStaleFieldHints([]);
                setSuccess('Orchestrated generation completed. Review content before publishing.');
                pushAudit({
                    kind: 'orchestration_complete',
                    fingerprintPrefix: fpPrefix,
                    locale: treatmentData.locale,
                });
            } else if (!result.ok) {
                setError(result.errorMessage ?? 'Orchestrated generation failed.');
                pushAudit({
                    kind: 'orchestration_error',
                    fingerprintPrefix: fpPrefix,
                    locale: treatmentData.locale,
                    step: result.failedStep,
                });
            }
        } catch (err) {
            if (err instanceof Error && err.name === 'AbortError') {
                setSuccess('Orchestration cancelled.');
            } else {
                logger.error('Phase 10 orchestration failed', { error: err });
                setError(err instanceof Error ? err.message : 'Orchestrated generation failed.');
            }
        } finally {
            setOrchestrationRunning(false);
            setOrchestrationProgress('');
        }
    };

    const handleGeneratePhase7InternalLinking = async () => {
        setGeneratingPhase7(true);
        setError(null);

        try {
            const response = await adminApi.generateProcedureAiContent({
                mode: 'phase7-internal-linking',
                locale: treatmentData.locale,
                pageTopic: formData.name.trim() || formData.h1.trim() || 'Procedure',
                prompts: {
                    prompt10002: aiPrompts.prompt10002,
                    prompt10003: aiPrompts.prompt10003,
                    prompt10004: aiPrompts.prompt10004,
                    prompt10005: aiPrompts.prompt10005,
                    prompt10007: aiPrompts.prompt10007,
                    prompt10011: aiPrompts.prompt10011,
                },
                metadata: {
                    h1: formData.h1,
                    slug: procedureSlug || generateSeoSlug(formData.name),
                    metaTitle: seoData.seo_title,
                    metaDescription: seoData.seo_description,
                },
                internalLinkingInput: {
                    ...phase7Input,
                    coreTopic:
                        phase7Input.coreTopic.trim() ||
                        formData.h1.trim() ||
                        formData.name.trim() ||
                        'Procedure',
                    primaryHubPageUrl:
                        phase7Input.primaryHubPageUrl.trim() ||
                        `/${treatmentData.locale}/zabiegi/${
                            procedureSlug || generateSeoSlug(formData.name || 'procedure')
                        }`,
                    localeBasePath: phase7Input.localeBasePath.trim() || `/${treatmentData.locale}`,
                },
            });

            const plan = response.data?.internalLinkingPlan;
            if (!plan) {
                throw new Error('AI did not return a Phase 7 internal linking plan.');
            }

            setPhase7Plan(plan);
            setPhase7ExportPayloads(null);
            setSuccess('Phase 7 linking cluster generated. Review and export when ready.');
        } catch (err) {
            logger.error('Phase 7 internal linking generation failed', { error: err });
            setError(
                err instanceof Error
                    ? err.message
                    : 'Nie udało się wygenerować planu linkowania (Phase 7).'
            );
        } finally {
            setGeneratingPhase7(false);
        }
    };

    const handleExportPhase7Payload = async () => {
        if (!phase7Plan) {
            setError('Generate Phase 7 first so there is a linking plan to export.');
            return;
        }

        if (!procedureId) {
            setError('Save the procedure first, then run the Phase 7 export action.');
            return;
        }

        setSavingPhase7Export(true);
        setError(null);

        try {
            const response = await adminApi.exportProcedureInternalLinking(procedureId, {
                plan: phase7Plan,
                locale: treatmentData.locale,
                destination: phase7Destination,
                saveToProcedure: true,
            });

            const payloads = response.data
                ? {
                      locale: response.data.locale,
                      destination: response.data.destination,
                      savedAt: response.data.savedAt,
                      ...(response.data.payloads ?? {}),
                  }
                : {};
            setPhase7ExportPayloads(payloads);
            setSuccess('Phase 7 export payload saved and prepared for tooling.');
        } catch (err) {
            logger.error('Phase 7 export action failed', { error: err });
            setError(
                err instanceof Error
                    ? err.message
                    : 'Nie udało się zapisać payloadu linkowania (Phase 7).'
            );
        } finally {
            setSavingPhase7Export(false);
        }
    };

    const handleGeneratePhase8EeatModule = async () => {
        setGeneratingPhase8(true);
        setError(null);

        try {
            const selectedStaff = staff.filter((member) => formData.staff_ids.includes(member.id));
            const clinicianPool =
                selectedStaff.length > 0
                    ? selectedStaff
                    : staff.filter((member) => member.is_doctor);

            const clinicianProfiles = clinicianPool.slice(0, 8).map((member) => ({
                id: member.id,
                fullName: member.name,
                degreeTitles: member.title
                    ? member.title
                          .split(',')
                          .map((item) => item.trim())
                          .filter(Boolean)
                    : [],
                specialty: member.specialization || member.specialties || '',
                boardCertification: '',
                licenseJurisdiction: '',
                yearsPracticing: null,
                primaryAffiliations: member.achievements
                    ? [member.achievements].filter(Boolean)
                    : [],
                notablePositions: member.groups_clubs
                    ? member.groups_clubs
                          .split(',')
                          .map((item) => item.trim())
                          .filter(Boolean)
                    : [],
                relevantPublications: member.top_skills
                    ? member.top_skills
                          .split(',')
                          .map((item) => item.trim())
                          .filter(Boolean)
                    : [],
                conflictsOfInterestDisclosed: '',
                publicProfileUrl: member.slug
                    ? `/${treatmentData.locale}/zespol/${member.slug}`
                    : '',
                isVerified: Boolean(member.slug && (member.specialization || member.title)),
                verificationNotes: member.slug
                    ? 'Profile linked from staff directory'
                    : 'Missing public profile slug',
                topicsOfExpertise: member.best_procedures
                    ? member.best_procedures
                          .split(',')
                          .map((item) => item.trim())
                          .filter(Boolean)
                    : [],
                lastVerifiedAt: member.updated_at,
            }));

            const response = await adminApi.generateProcedureAiContent({
                mode: 'phase8-eeat-module',
                locale: treatmentData.locale,
                pageTopic: formData.name.trim() || formData.h1.trim() || 'Procedure',
                prompts: {
                    prompt10012: aiPrompts.prompt10012,
                },
                eeatInput: {
                    topic: formData.name.trim() || formData.h1.trim() || 'Procedure',
                    intendedAudience: phase8Input.intendedAudience,
                    geographicRelevance: phase8Input.geographicRelevance,
                    currentDate: phase8Input.currentDate,
                    disclosedConflictsOfInterest: phase8Input.disclosedConflictsOfInterest,
                    clinicianProfiles,
                    availablePublicRecords: phase8Input.availablePublicRecords,
                    blockVariant: phase8Input.blockVariant,
                },
            });

            if (!response.data?.phase8) {
                throw new Error('AI did not return a Phase 8 trust layer payload.');
            }

            setPhase8TrustLayer(response.data.phase8);
            setSuccess('Phase 8 E-E-A-T trust layer generated. Review and save to publish.');
        } catch (err) {
            logger.error('Phase 8 E-E-A-T generation failed', { error: err });
            setError(
                err instanceof Error
                    ? err.message
                    : 'Nie udało się wygenerować warstwy zaufania (Phase 8).'
            );
        } finally {
            setGeneratingPhase8(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const nextErrors: Record<string, string> = {};
        if (!formData.name.trim()) {
            nextErrors.name = 'Nazwa zabiegu jest wymagana';
        }
        if (!formData.h1.trim()) {
            nextErrors.h1 = 'H1 jest wymagane';
        }

        if (Object.keys(nextErrors).length > 0) {
            setValidationErrors(nextErrors);
            setError('Uzupełnij wymagane pola');
            return;
        }

        if (!slugCheck.available && !slugOverrideConfirmed) {
            setError(
                'Slug koliduje z inną stroną. Potwierdź ręczne nadpisanie lub wybierz sugestię.'
            );
            return;
        }

        if (
            (workflowData.editorial_status === 'published' ||
                workflowData.editorial_status === 'scheduled') &&
            seoValidationPreview.criticalBlockers.length > 0
        ) {
            setError('Publikacja zablokowana: usuń krytyczne braki SEO (H1/slug/meta/FAQ).');
            return;
        }

        if (
            (workflowData.editorial_status === 'published' ||
                workflowData.editorial_status === 'scheduled') &&
            seoValidationPreview.score < 70 &&
            !seoOverrideJustification.trim()
        ) {
            setError('Wynik SEO poniżej progu publikacji. Dodaj uzasadnienie nadpisania.');
            return;
        }
        setValidationErrors({});

        setSaving(true);
        setError(null);
        setSuccess(null);

        try {
            // First, save the main procedure
            const procedureFormData = new FormData();
            const normalizedDurationMinutes = parseDurationMinutesFromTreatmentText(
                treatmentData.duration,
                formData.duration_minutes
            );
            const resolvedSlug = (
                procedureSlug.trim() ||
                _procedure?.slug ||
                generateSeoSlug(formData.name)
            ).trim();
            const seoAnalysis = analyzeSeo({
                name: formData.name,
                seoTitle: seoData.seo_title,
                seoDescription: seoData.seo_description,
                seoKeywords: seoData.seo_keywords,
                slug: resolvedSlug,
                canonicalUrl: seoData.canonical_url,
                ogTitle: seoData.og_title,
                ogDescription: seoData.og_description,
                imageAlt: seoData.image_alt,
                hasImage: Boolean(mainImagePreview),
                description: treatmentData.about_procedure,
            });
            procedureFormData.append('name', formData.name);
            procedureFormData.append('h1', formData.h1);
            procedureFormData.append('category', formData.category);
            procedureFormData.append('subcategory', formData.subcategory);
            procedureFormData.append('description', treatmentData.about_procedure);
            procedureFormData.append('requirements', treatmentData.preparation_for_procedure);
            procedureFormData.append('preparations', treatmentData.preparation_for_procedure);
            procedureFormData.append('contraindications', treatmentData.contraindications);
            procedureFormData.append('adverse_events', treatmentData.possible_complications);
            procedureFormData.append('duration_minutes', String(normalizedDurationMinutes));
            procedureFormData.append('staff_ids', JSON.stringify(formData.staff_ids));
            procedureFormData.append('is_active', formData.is_active ? 'true' : 'false');
            procedureFormData.append('is_featured', formData.is_featured ? 'true' : 'false');
            if (resolvedSlug) {
                procedureFormData.append('slug', resolvedSlug);
            }
            procedureFormData.append(
                'slug_override_confirmed',
                slugOverrideConfirmed ? 'true' : 'false'
            );
            procedureFormData.append('slug_override_reason', slugOverrideReason);
            procedureFormData.append('seo_override_justification', seoOverrideJustification);
            procedureFormData.append('seo_title', seoData.seo_title);
            procedureFormData.append('seo_description', seoData.seo_description);
            procedureFormData.append('seo_keywords', seoData.seo_keywords);
            procedureFormData.append(
                'canonical_url',
                seoData.canonical_url || (resolvedSlug ? `/zabiegi/${resolvedSlug}` : '')
            );
            procedureFormData.append('og_title', seoData.og_title);
            procedureFormData.append('og_description', seoData.og_description);
            procedureFormData.append('og_image_alt', seoData.og_image_alt);
            procedureFormData.append('image_alt', seoData.image_alt);
            procedureFormData.append('seo_score', String(seoAnalysis.overall.score));
            if (seoData.schema_markup.trim()) {
                procedureFormData.append('schema_markup', seoData.schema_markup);
            }

            procedureFormData.append(
                'treatment',
                JSON.stringify({
                    locale: treatmentData.locale,
                    duration: treatmentData.duration,
                    about_procedure: treatmentData.about_procedure,
                    indications: treatmentData.indications,
                    effects: treatmentData.effects,
                    procedure_course: treatmentData.procedure_course,
                    consultation_and_qualification: treatmentData.consultation_and_qualification,
                    preparation_for_procedure: treatmentData.preparation_for_procedure,
                    convalescence: treatmentData.convalescence,
                    contraindications: treatmentData.contraindications,
                    possible_complications: treatmentData.possible_complications,
                    rich_content_blocks: treatmentData.rich_content_blocks,
                    structured_sections: treatmentData.structured_sections,
                    runtime_field_values: {
                        h1: formData.h1,
                        structured_sections: treatmentData.structured_sections,
                        ...(phase7Plan ? { internal_linking_phase7: phase7Plan } : {}),
                        ...(phase7ExportPayloads
                            ? { internal_linking_phase7_exports: phase7ExportPayloads }
                            : {}),
                        ...(phase8TrustLayer ? { eeat_phase8_trust_layer: phase8TrustLayer } : {}),
                        eeat_phase8_input: {
                            intendedAudience: phase8Input.intendedAudience,
                            geographicRelevance: phase8Input.geographicRelevance,
                            currentDate: phase8Input.currentDate,
                            disclosedConflictsOfInterest: phase8Input.disclosedConflictsOfInterest,
                            availablePublicRecords: phase8Input.availablePublicRecords,
                            blockVariant: phase8Input.blockVariant,
                        },
                    },
                    editorial_status: workflowData.editorial_status,
                    editorial_notes: treatmentData.editorial_notes,
                    content_tags: treatmentData.content_tags,
                    content_categories: treatmentData.content_categories,
                    related_treatments: treatmentData.related_treatments,
                    scheduled_publish_at: workflowData.scheduled_publish_at || null,
                    published_at: workflowData.published_at || null,
                    unpublished_at: workflowData.unpublished_at || null,
                    change_summary: workflowData.change_summary,
                })
            );
            if (mainImage) {
                procedureFormData.append('image', mainImage);
            } else if (mainImagePreview && !procedureId) {
                // Image selected from library (URL, not a File upload)
                procedureFormData.append('image_url', mainImagePreview);
            } else if (mainImagePreview && procedureId) {
                // Preserve or update the image URL when editing
                procedureFormData.append('image_url', mainImagePreview);
            }

            let savedProcedureId = procedureId;

            if (procedureId) {
                await adminApi.updateProcedure(procedureId, procedureFormData);
            } else {
                const result = await adminApi.createProcedure(procedureFormData);
                savedProcedureId = result.data?.id;
            }

            if (!savedProcedureId) {
                throw new Error('Failed to save procedure');
            }

            // Handle deleted steps
            const deletedSteps = steps.filter((s) => s.isDeleted && s.id);
            for (const step of deletedSteps) {
                if (step.id) {
                    await adminApi.deleteProcedureStep(
                        savedProcedureId,
                        step.id,
                        step.keepImageInGallery
                    );
                }
            }

            // Handle step updates and creates
            const activeSteps = steps.filter((s) => !s.isDeleted);

            for (const step of activeSteps) {
                const stepFormData = new FormData();
                stepFormData.append('title', step.title);
                stepFormData.append('instructions', step.instructions);
                stepFormData.append('order_index', String(step.order_index));

                if (step.image_file) {
                    stepFormData.append('image', step.image_file);
                } else if (step.image_id) {
                    stepFormData.append('image_id', String(step.image_id));
                }

                if (step.id) {
                    // Update existing step
                    await adminApi.updateProcedureStep(savedProcedureId, step.id, stepFormData);
                } else {
                    // Create new step
                    await adminApi.createProcedureStep(savedProcedureId, stepFormData);
                }
            }

            // Reorder steps if needed
            const stepIds = activeSteps.filter((s) => s.id).map((s) => s.id!);
            if (stepIds.length > 0) {
                await adminApi.reorderProcedureSteps(savedProcedureId, stepIds);
            }

            setSuccess('Zabieg został zapisany pomyślnie');
            localStorage.removeItem(`procedure-editor-draft-${procedureId ?? 'new'}`);
            onSave?.();

            // Reload data to get fresh IDs
            if (!procedureId) {
                // If creating new, go back to list
                setTimeout(() => onBack(), 1500);
            } else {
                await loadData();
            }
        } catch (err) {
            logger.error('Failed to save procedure:', { error: err });
            const message =
                err instanceof Error && err.message ? err.message : 'Nie udało się zapisać zabiegu';
            setError(message);
        } finally {
            setSaving(false);
        }
    };

    const activeSteps = steps.filter((s) => !s.isDeleted);
    if (loading) {
        return (
            <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]"></div>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto">
            {/* Header */}
            <div className="flex items-center gap-4 mb-6">
                <button
                    onClick={onBack}
                    className="p-2 hover:bg-[#F0F4F8] rounded-lg transition-colors"
                >
                    <ArrowLeft size={20} />
                </button>
                <h2 className="text-2xl font-bold text-[#1A2332]">
                    {procedureId ? 'Edytuj zabieg' : 'Nowy zabieg'}
                </h2>
            </div>

            {/* Alerts */}
            {error && (
                <AdminStatusPanel
                    status="error"
                    message={error}
                    title="Nie udało się zapisać zabiegu"
                    onDismiss={() => setError(null)}
                    className="mb-6"
                />
            )}

            {success && (
                <AdminStatusPanel
                    status="success"
                    message={success}
                    title="Zabieg zapisany"
                    onDismiss={() => setSuccess(null)}
                    className="mb-6"
                />
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Main Info Card */}
                <div className="bg-white rounded-lg shadow-sm p-6">
                    <h3 className="text-lg font-semibold text-[#1A2332] mb-4">
                        Informacje podstawowe
                    </h3>

                    {/* Main Image */}
                    <div className="flex items-start gap-6 mb-6">
                        <div className="w-32 h-32 rounded-lg bg-[#F0F4F8] overflow-hidden flex-shrink-0 border-2 border-dashed border-[#DDE2E8]">
                            {mainImagePreview ? (
                                <Image
                                    src={mainImagePreview}
                                    alt="Preview"
                                    className="w-full h-full object-cover"
                                    width={128}
                                    height={128}
                                    unoptimized
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-[#8FA0B4]">
                                    <ImageIcon size={32} />
                                </div>
                            )}
                        </div>
                        <div className="flex-1">
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-2">
                                Zdjęcie główne
                            </label>
                            <div className="flex flex-wrap gap-2">
                                <label className="inline-flex items-center gap-2 px-4 py-2 bg-[#F0F4F8] hover:bg-[#E8ECF0] rounded-lg cursor-pointer transition-colors">
                                    <Upload size={18} />
                                    <span>Prześlij nowe</span>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleMainImageChange}
                                        className="hidden"
                                    />
                                </label>
                                <button
                                    type="button"
                                    onClick={() => openImagePicker('main')}
                                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#EDE8F5] hover:bg-[#DDD5F0] text-[#5A6A7E] rounded-lg transition-colors"
                                >
                                    <Layers size={18} />
                                    <span>Wybierz z biblioteki</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2 relative">
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                Nazwa zabiegu *
                            </label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                onKeyDown={nameSuggestionKb.onKeyDown}
                                onFocus={nameSuggestionKb.onFocus}
                                onBlur={nameSuggestionKb.onBlur}
                                aria-autocomplete="list"
                                required
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                placeholder="np. Lifting twarzy"
                            />
                            <ProcedureFieldSuggestions
                                suggestions={procedureNameSuggestions}
                                enabled={phase10Prefs.suggestionsEnabled}
                                open={nameSuggestionKb.open}
                                activeIndex={nameSuggestionKb.activeIndex}
                                listLabel={phase10Ui.suggestionListLabel}
                                onApply={applyNameSuggestion}
                                onActiveChange={nameSuggestionKb.setActiveIndex}
                            />
                        </div>
                        {!h1FieldExpanded && (
                            <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E8ECF0] bg-[#F8FAFD] px-3 py-2">
                                <p className="text-sm text-[#5A6A7E]">
                                    Nagłówek H1 na stronie jest taki sam jak nazwa (zalecane).
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setH1FieldExpanded(true)}
                                    className="shrink-0 text-sm font-medium text-[#1D5394] underline-offset-2 hover:underline"
                                >
                                    Ustaw inny nagłówek H1
                                </button>
                            </div>
                        )}
                        {h1FieldExpanded && (
                            <div>
                                {renderFieldLabel('H1 (nagłówek strony)', true)}
                                <input
                                    type="text"
                                    value={formData.h1}
                                    onChange={(e) =>
                                        setFormData((prev) => ({ ...prev, h1: e.target.value }))
                                    }
                                    className={fieldClassName('h1')}
                                    placeholder="Naglowek H1 widoczny na stronie"
                                />
                                <button
                                    type="button"
                                    onClick={() => {
                                        setFormData((prev) => ({ ...prev, h1: prev.name }));
                                        setH1FieldExpanded(false);
                                    }}
                                    className="mt-1 text-xs font-medium text-[#5A6A7E] underline-offset-2 hover:underline"
                                >
                                    Użyj nazwy zabiegu jako H1
                                </button>
                            </div>
                        )}
                        <div className={h1FieldExpanded ? undefined : 'col-span-2'}>
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                Canonical URL
                            </label>
                            <input
                                type="text"
                                value={seoData.canonical_url}
                                onChange={(e) =>
                                    setSeoData((prev) => ({
                                        ...prev,
                                        canonical_url: e.target.value,
                                    }))
                                }
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                placeholder={`/zabiegi/${
                                    procedureSlug || generateSeoSlug(formData.name)
                                }`}
                            />
                        </div>
                        {!slugCheck.available && (
                            <div className="col-span-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                                <p className="font-medium">
                                    Slug collision detected in global slug index.
                                </p>
                                <p className="mt-1">
                                    Existing matches:{' '}
                                    {slugCheck.collisions
                                        .map((entry) => `${entry.source}#${entry.id}`)
                                        .join(', ')}
                                </p>
                                <div className="mt-2 flex flex-wrap gap-2">
                                    {slugCheck.suggestions.map((suggestion) => (
                                        <button
                                            key={suggestion}
                                            type="button"
                                            onClick={() => {
                                                setProcedureSlug(suggestion);
                                                setSlugOverrideConfirmed(true);
                                            }}
                                            className="rounded-full border border-amber-300 bg-white px-3 py-1 text-xs"
                                        >
                                            {suggestion}
                                        </button>
                                    ))}
                                </div>
                                <label className="mt-3 flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={slugOverrideConfirmed}
                                        onChange={(e) => setSlugOverrideConfirmed(e.target.checked)}
                                        className="h-4 w-4"
                                    />
                                    <span>I confirm manual slug override</span>
                                </label>
                                <input
                                    type="text"
                                    value={slugOverrideReason}
                                    onChange={(e) => setSlugOverrideReason(e.target.value)}
                                    className="mt-2 w-full rounded-lg border border-amber-300 px-3 py-2"
                                    placeholder="Reason for override (audit trail)"
                                />
                            </div>
                        )}
                        <div>
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                Kategoria
                            </label>
                            <ProcedureCategorySelect
                                value={formData.category}
                                onChange={(val) => setFormData({ ...formData, category: val })}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                Podkategoria
                            </label>
                            <input
                                type="text"
                                value={formData.subcategory}
                                onChange={(e) =>
                                    setFormData({ ...formData, subcategory: e.target.value })
                                }
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                placeholder="np. Twarz"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                Czas trwania (minuty)
                            </label>
                            <input
                                type="number"
                                min={1}
                                step={1}
                                value={formData.duration_minutes}
                                onChange={(e) => {
                                    const n = Math.max(1, parseInt(e.target.value, 10) || 0);
                                    setFormData((prev) => ({ ...prev, duration_minutes: n || 60 }));
                                }}
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                            />
                            <p className="mt-1 text-xs text-[#5A6A7E]">
                                Wartość liczbowa w bazie (cennik, SEO, dane strukturalne).
                            </p>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                Czas zabiegu (tekst na stronie)
                            </label>
                            <input
                                type="text"
                                value={treatmentData.duration}
                                onChange={(e) =>
                                    setTreatmentData((prev) => ({
                                        ...prev,
                                        duration: e.target.value,
                                    }))
                                }
                                placeholder="np. 45 min, 1–2 h — jak w modalu katalogu zabiegów"
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                            />
                            <p className="mt-1 text-xs text-[#5A6A7E]">
                                Widoczne w modalu /zabiegi i w banerze czasu. Puste: wyświetli się
                                automatycznie {formData.duration_minutes} min.
                            </p>
                        </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-end gap-4">
                        <label className="flex items-center gap-2 p-2">
                            <input
                                type="checkbox"
                                checked={formData.is_active}
                                onChange={(e) =>
                                    setFormData({ ...formData, is_active: e.target.checked })
                                }
                                className="w-4 h-4 text-[#1D5394] rounded focus:ring-[#1D5394]"
                            />
                            <span className="text-sm font-medium text-[#5A6A7E]">Aktywny</span>
                        </label>
                        <label className="flex items-center gap-2 p-2">
                            <input
                                type="checkbox"
                                checked={formData.is_featured}
                                onChange={(e) =>
                                    setFormData({ ...formData, is_featured: e.target.checked })
                                }
                                className="w-4 h-4 text-amber-500 rounded focus:ring-amber-500"
                            />
                            <span className="text-sm font-medium text-[#5A6A7E]">Wyróżniony</span>
                        </label>
                    </div>

                    <div className="border-t border-[#DDE2E8] mt-8 pt-6">
                        <h3 className="text-lg font-semibold text-[#1A2332]">SEO i publikacja</h3>
                        <p className="mt-1 text-sm text-[#5A6A7E]">
                            Jedna ścieżka: meta i social poniżej, potem status publikacji (bez
                            powielania ocen z osobnych paneli).
                        </p>
                        <p className="mt-1 text-sm text-[#5A6A7E]">
                            Zostaw puste dla automatycznej generacji — dotyczy pola Canonical URL w
                            „Informacje podstawowe”.
                        </p>
                        <div className="mt-4 space-y-6 rounded-xl border border-[#DDE2E8] bg-[#FBFDFF] p-5">
                            <ProcedureSeoFields
                                mode="procedureEditor"
                                name={formData.name}
                                pageHeading={formData.h1.trim() || formData.name.trim()}
                                slug={procedureSlug || generateSeoSlug(formData.name)}
                                description={treatmentData.about_procedure || formData.description}
                                category={formData.category}
                                hasImage={Boolean(mainImagePreview)}
                                imageUrl={mainImagePreview || undefined}
                                seoData={seoData}
                                onSeoChange={setSeoData}
                                onSlugChange={setProcedureSlug}
                            />

                            <div className="rounded-lg border border-[#DDE2E8] bg-white p-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <h4 className="text-sm font-semibold text-[#1A2332]">
                                            Manual SEO data editor
                                        </h4>
                                        <p className="mt-1 text-xs text-[#5A6A7E]">
                                            Optional: review and edit generated SEO as raw JSON
                                            before saving.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (!manualSeoEditorOpen) {
                                                setManualSeoDraft(JSON.stringify(seoData, null, 2));
                                                setManualSeoError(null);
                                            }
                                            setManualSeoEditorOpen((prev) => !prev);
                                        }}
                                        className="rounded-lg border border-[#C9D4E2] bg-white px-3 py-1.5 text-xs font-medium text-[#1A2332] transition-colors hover:bg-[#F4F7FA]"
                                    >
                                        {manualSeoEditorOpen
                                            ? 'Hide manual editor'
                                            : 'Edit SEO manually'}
                                    </button>
                                </div>
                                {manualSeoEditorOpen && (
                                    <div className="mt-3 space-y-3">
                                        <textarea
                                            value={manualSeoDraft}
                                            onChange={(e) => setManualSeoDraft(e.target.value)}
                                            rows={12}
                                            className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-xs font-mono text-[#1A2332]"
                                        />
                                        {manualSeoError && (
                                            <p className="text-xs text-[#8B2E2E]">
                                                {manualSeoError}
                                            </p>
                                        )}
                                        <div className="flex flex-wrap gap-2">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setManualSeoDraft(
                                                        JSON.stringify(seoData, null, 2)
                                                    );
                                                    setManualSeoError(null);
                                                }}
                                                className="rounded-lg border border-[#DDE2E8] bg-white px-3 py-1.5 text-xs font-medium text-[#5A6A7E] transition-colors hover:bg-[#F4F7FA]"
                                            >
                                                Reset draft
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    try {
                                                        const parsed = JSON.parse(
                                                            manualSeoDraft
                                                        ) as Partial<SeoFormData>;
                                                        const nextSeoData: SeoFormData = {
                                                            seo_title:
                                                                typeof parsed.seo_title === 'string'
                                                                    ? parsed.seo_title
                                                                    : '',
                                                            seo_description:
                                                                typeof parsed.seo_description ===
                                                                'string'
                                                                    ? parsed.seo_description
                                                                    : '',
                                                            seo_keywords:
                                                                typeof parsed.seo_keywords ===
                                                                'string'
                                                                    ? parsed.seo_keywords
                                                                    : '',
                                                            canonical_url:
                                                                typeof parsed.canonical_url ===
                                                                'string'
                                                                    ? parsed.canonical_url
                                                                    : '',
                                                            og_title:
                                                                typeof parsed.og_title === 'string'
                                                                    ? parsed.og_title
                                                                    : '',
                                                            og_description:
                                                                typeof parsed.og_description ===
                                                                'string'
                                                                    ? parsed.og_description
                                                                    : '',
                                                            og_image_alt:
                                                                typeof parsed.og_image_alt ===
                                                                'string'
                                                                    ? parsed.og_image_alt
                                                                    : '',
                                                            image_alt:
                                                                typeof parsed.image_alt === 'string'
                                                                    ? parsed.image_alt
                                                                    : '',
                                                            schema_markup:
                                                                typeof parsed.schema_markup ===
                                                                'string'
                                                                    ? parsed.schema_markup
                                                                    : '',
                                                        };
                                                        setSeoData(nextSeoData);
                                                        setManualSeoError(null);
                                                        setSuccess(
                                                            'Manual SEO data applied. Review publish validation before saving.'
                                                        );
                                                    } catch {
                                                        setManualSeoError(
                                                            'Invalid JSON. Fix formatting and try again.'
                                                        );
                                                    }
                                                }}
                                                className="rounded-lg bg-[#1D5394] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#174680]"
                                            >
                                                Apply manual SEO data
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="border-t border-[#DDE2E8] pt-5">
                                <h4 className="text-sm font-semibold text-[#1A2332]">
                                    SEO — publikacja (walidacja)
                                </h4>
                                <p className="mt-1 text-xs text-[#5A6A7E]">
                                    Tu widać, co blokuje publikację (treść, FAQ, meta). Uzupełnij
                                    pola powyżej i treść zabiegu niżej.
                                </p>
                                <div className="mt-3 grid grid-cols-2 gap-3 text-xs text-[#4A5568] md:grid-cols-4">
                                    <div className="rounded-lg bg-white p-2">
                                        Wynik: <strong>{seoValidationPreview.score}/100</strong>
                                    </div>
                                    <div className="rounded-lg bg-white p-2">
                                        Słowa: <strong>{seoValidationPreview.wordCount}</strong>
                                    </div>
                                    <div className="rounded-lg bg-white p-2">
                                        Krytyczne:{' '}
                                        <strong>
                                            {seoValidationPreview.criticalBlockers.length}
                                        </strong>
                                    </div>
                                    <div className="rounded-lg bg-white p-2">
                                        Publikacja:{' '}
                                        <strong>
                                            {seoValidationPreview.canPublish ? 'tak' : 'nie'}
                                        </strong>
                                    </div>
                                </div>
                                {seoValidationPreview.issues.length > 0 && (
                                    <ul className="mt-3 space-y-1 text-xs text-[#7A2F2F]">
                                        {seoValidationPreview.issues.slice(0, 8).map((issue) => (
                                            <li key={`${issue.code}-${issue.field}`}>
                                                • {issue.message}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                <div className="mt-3">
                                    <label className="mb-1 block text-xs font-medium text-[#5A6A7E]">
                                        Uzasadnienie publikacji przy niskim wyniku (wymagane poniżej
                                        progu)
                                    </label>
                                    <textarea
                                        value={seoOverrideJustification}
                                        onChange={(e) =>
                                            setSeoOverrideJustification(e.target.value)
                                        }
                                        rows={3}
                                        className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <details className="mt-6 rounded-xl border border-[#DDE2E8] bg-white p-4">
                        <summary className="cursor-pointer list-none text-sm font-semibold text-[#1A2332] [&::-webkit-details-marker]:hidden">
                            Integracja systemu (Phase 12){' '}
                            <span className="font-normal text-[#5A6A7E]">
                                — status powiązań i gotowości
                            </span>
                        </summary>
                        <div className="mt-4">
                            <ProcedureIntegrationStrip
                                integration={procedureIntegration}
                                serverSynced={integrationFromServer !== null}
                            />
                        </div>
                    </details>

                    <div className="border-t border-[#DDE2E8] mt-8 pt-6 space-y-6">
                        <div className="flex items-center justify-between gap-3">
                            <h3 className="text-lg font-semibold text-[#1A2332]">
                                Opis redakcyjny zabiegu
                            </h3>
                            <div className="text-xs text-[#5A6A7E]">
                                Sekcje wymagane oznaczone <span className="text-red-600">*</span>
                            </div>
                        </div>

                        <div className="rounded-xl border border-[#DDE2E8] bg-[#F8FAFD] p-4 space-y-4">
                            <div>
                                <h4 className="text-sm font-semibold text-[#1A2332]">
                                    AI Prompts (10002-10005, 10007)
                                </h4>
                                <p className="mt-1 text-xs text-[#5A6A7E]">
                                    Phase 3 generates fields first. Phase 4 generates outline and
                                    section content.
                                </p>
                            </div>

                            <ProcedureAiOrchestrationPanel
                                locale={treatmentData.locale}
                                prefs={phase10Prefs}
                                onPrefsChange={setPhase10Prefs}
                                isRunning={orchestrationRunning}
                                progressLabel={orchestrationProgress}
                                lastSteps={orchestrationSteps}
                                staleFields={staleFieldHints}
                                canRestore={hasOrchestrationSnapshot}
                                onGenerateAll={handlePhase10GenerateAll}
                                onCancel={handleCancelPhase10}
                                onSaveSnapshot={handleSaveOrchestrationSnapshot}
                                onRestoreSnapshot={handleRestoreOrchestrationSnapshot}
                                onRegenerateDependents={handlePhase10GenerateAll}
                                auditEvents={auditEvents}
                            />

                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                <input
                                    value={aiPrompts.prompt10002}
                                    onChange={(e) =>
                                        setAiPrompts((prev) => ({
                                            ...prev,
                                            prompt10002: e.target.value,
                                        }))
                                    }
                                    className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                    placeholder="Prompt 10002"
                                />
                                <input
                                    value={aiPrompts.prompt10003}
                                    onChange={(e) =>
                                        setAiPrompts((prev) => ({
                                            ...prev,
                                            prompt10003: e.target.value,
                                        }))
                                    }
                                    className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                    placeholder="Prompt 10003"
                                />
                                <input
                                    value={aiPrompts.prompt10004}
                                    onChange={(e) =>
                                        setAiPrompts((prev) => ({
                                            ...prev,
                                            prompt10004: e.target.value,
                                        }))
                                    }
                                    className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                    placeholder="Prompt 10004"
                                />
                                <input
                                    value={aiPrompts.prompt10005}
                                    onChange={(e) =>
                                        setAiPrompts((prev) => ({
                                            ...prev,
                                            prompt10005: e.target.value,
                                        }))
                                    }
                                    className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                    placeholder="Prompt 10005"
                                />
                            </div>

                            <textarea
                                value={aiPrompts.prompt10007}
                                onChange={(e) =>
                                    setAiPrompts((prev) => ({
                                        ...prev,
                                        prompt10007: e.target.value,
                                    }))
                                }
                                rows={3}
                                className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                placeholder="Prompt 10007 (main content generation guidance)"
                            />

                            <textarea
                                value={aiPrompts.prompt10011}
                                onChange={(e) =>
                                    setAiPrompts((prev) => ({
                                        ...prev,
                                        prompt10011: e.target.value,
                                    }))
                                }
                                rows={3}
                                className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                placeholder="Prompt 10011 (internal linking system guidance)"
                            />

                            <textarea
                                value={aiPrompts.prompt10012}
                                onChange={(e) =>
                                    setAiPrompts((prev) => ({
                                        ...prev,
                                        prompt10012: e.target.value,
                                    }))
                                }
                                rows={3}
                                className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                placeholder="Prompt 10012 (E-E-A-T trust layer guidance)"
                            />

                            <div className="rounded-lg border border-[#DDE2E8] bg-white p-3 space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 text-sm font-semibold text-[#1A2332]">
                                        <Link2 size={16} />
                                        Phase 7 Internal Linking Inputs
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleGeneratePhase7InternalLinking}
                                        disabled={generatingPhase7 || orchestrationRunning}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#B8D4C2] bg-[#F3FBF6] px-3 py-1.5 text-xs font-medium text-[#1E5C3B] transition-colors hover:bg-[#E8F7EE] disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        <Sparkles size={14} />
                                        {generatingPhase7
                                            ? 'Auto generating...'
                                            : 'AI Auto Generate'}
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                    <input
                                        value={phase7Input.coreTopic}
                                        onChange={(e) =>
                                            setPhase7Input((prev) => ({
                                                ...prev,
                                                coreTopic: e.target.value,
                                            }))
                                        }
                                        className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                        placeholder="Core topic"
                                    />
                                    <input
                                        value={phase7Input.primaryHubPageUrl}
                                        onChange={(e) =>
                                            setPhase7Input((prev) => ({
                                                ...prev,
                                                primaryHubPageUrl: e.target.value,
                                            }))
                                        }
                                        className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                        placeholder="Primary hub page URL"
                                    />
                                    <input
                                        value={phase7Input.localeBasePath}
                                        onChange={(e) =>
                                            setPhase7Input((prev) => ({
                                                ...prev,
                                                localeBasePath: e.target.value,
                                            }))
                                        }
                                        className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                        placeholder="Locale base path (e.g. /pl)"
                                    />
                                    <div className="grid grid-cols-2 gap-2">
                                        <input
                                            type="number"
                                            min={4}
                                            max={20}
                                            value={phase7Input.maxSpokesPerHub}
                                            onChange={(e) =>
                                                setPhase7Input((prev) => ({
                                                    ...prev,
                                                    maxSpokesPerHub: Math.max(
                                                        4,
                                                        Math.min(20, Number(e.target.value) || 8)
                                                    ),
                                                }))
                                            }
                                            className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                            placeholder="Max spokes"
                                        />
                                        <input
                                            type="number"
                                            min={2}
                                            max={20}
                                            value={phase7Input.targetLinkDensityPer1000Words}
                                            onChange={(e) =>
                                                setPhase7Input((prev) => ({
                                                    ...prev,
                                                    targetLinkDensityPer1000Words: Math.max(
                                                        2,
                                                        Math.min(20, Number(e.target.value) || 5)
                                                    ),
                                                }))
                                            }
                                            className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                            placeholder="Links/1000 words"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                                    <textarea
                                        value={listToMultiline(phase7Input.supportingHubPageUrls)}
                                        onChange={(e) =>
                                            setPhase7Input((prev) => ({
                                                ...prev,
                                                supportingHubPageUrls: parseListValue(
                                                    e.target.value
                                                ),
                                            }))
                                        }
                                        rows={3}
                                        className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                        placeholder="Supporting hub URLs (line-separated)"
                                    />
                                    <textarea
                                        value={listToMultiline(phase7Input.relatedProcedureSeeds)}
                                        onChange={(e) =>
                                            setPhase7Input((prev) => ({
                                                ...prev,
                                                relatedProcedureSeeds: parseListValue(
                                                    e.target.value
                                                ),
                                            }))
                                        }
                                        rows={3}
                                        className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                        placeholder="Related procedure seeds"
                                    />
                                    <textarea
                                        value={listToMultiline(phase7Input.clusterSubtopics)}
                                        onChange={(e) =>
                                            setPhase7Input((prev) => ({
                                                ...prev,
                                                clusterSubtopics: parseListValue(e.target.value),
                                            }))
                                        }
                                        rows={3}
                                        className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                        placeholder="Cluster subtopics"
                                    />
                                </div>

                                <input
                                    value={phase7Input.brandTerms.join(', ')}
                                    onChange={(e) =>
                                        setPhase7Input((prev) => ({
                                            ...prev,
                                            brandTerms: parseCsvList(e.target.value),
                                        }))
                                    }
                                    className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                    placeholder="Brand terms (comma separated)"
                                />
                            </div>

                            <div className="rounded-lg border border-[#DDE2E8] bg-white p-3 space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 text-sm font-semibold text-[#1A2332]">
                                        <Info size={16} />
                                        Phase 8 E-E-A-T Trust Inputs
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleGeneratePhase8EeatModule}
                                        disabled={generatingPhase8 || orchestrationRunning}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#CFAF6B]/60 bg-[#FFF8E8] px-3 py-1.5 text-xs font-medium text-[#6A4A12] transition-colors hover:bg-[#FEEFCD] disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        <Sparkles size={14} />
                                        {generatingPhase8
                                            ? 'Auto generating...'
                                            : 'AI Auto Generate'}
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                                    <input
                                        value={phase8Input.intendedAudience}
                                        onChange={(e) =>
                                            setPhase8Input((prev) => ({
                                                ...prev,
                                                intendedAudience: e.target.value,
                                            }))
                                        }
                                        className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                        placeholder="Intended audience"
                                    />
                                    <input
                                        value={phase8Input.geographicRelevance}
                                        onChange={(e) =>
                                            setPhase8Input((prev) => ({
                                                ...prev,
                                                geographicRelevance: e.target.value,
                                            }))
                                        }
                                        className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                        placeholder="Geographic relevance"
                                    />
                                    <input
                                        type="date"
                                        value={phase8Input.currentDate}
                                        onChange={(e) =>
                                            setPhase8Input((prev) => ({
                                                ...prev,
                                                currentDate: e.target.value,
                                            }))
                                        }
                                        className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                    />
                                </div>

                                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                    <textarea
                                        value={listToMultiline(
                                            phase8Input.disclosedConflictsOfInterest
                                        )}
                                        onChange={(e) =>
                                            setPhase8Input((prev) => ({
                                                ...prev,
                                                disclosedConflictsOfInterest: parseListValue(
                                                    e.target.value
                                                ),
                                            }))
                                        }
                                        rows={3}
                                        className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                        placeholder="Disclosed conflicts of interest (line-separated)"
                                    />
                                    <textarea
                                        value={listToMultiline(phase8Input.availablePublicRecords)}
                                        onChange={(e) =>
                                            setPhase8Input((prev) => ({
                                                ...prev,
                                                availablePublicRecords: parseListValue(
                                                    e.target.value
                                                ),
                                            }))
                                        }
                                        rows={3}
                                        className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                        placeholder="Available public records (URLs or notes, line-separated)"
                                    />
                                </div>

                                <select
                                    value={phase8Input.blockVariant}
                                    onChange={(e) =>
                                        setPhase8Input((prev) => ({
                                            ...prev,
                                            blockVariant: e.target.value as
                                                | 'meta'
                                                | 'standard'
                                                | 'longform',
                                        }))
                                    }
                                    className="w-full rounded-lg border border-[#D4DCE5] bg-white px-3 py-2 text-sm"
                                >
                                    <option value="standard">
                                        Authority block length: standard (120-180 words)
                                    </option>
                                    <option value="meta">
                                        Authority block length: meta (60-100 words)
                                    </option>
                                    <option value="longform">
                                        Authority block length: long-form (240-320 words)
                                    </option>
                                </select>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={handleGeneratePhase3Fields}
                                    disabled={generatingPhase3 || orchestrationRunning}
                                    className="rounded-lg bg-[#1D5394] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#174275] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {generatingPhase3
                                        ? 'Generating Phase 3...'
                                        : 'Generate Phase 3 Fields'}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleGeneratePhase4Outline}
                                    disabled={generatingOutline || orchestrationRunning}
                                    className="rounded-lg border border-[#C9D4E2] bg-white px-4 py-2 text-sm font-medium text-[#1A2332] transition-colors hover:bg-[#F4F7FA] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {generatingOutline
                                        ? 'Generating Outline...'
                                        : 'Generate Phase 4 Outline'}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleGenerateAllSections}
                                    disabled={generatingAllSections || orchestrationRunning}
                                    className="rounded-lg border border-[#CEA277]/50 bg-[#FFF9F2] px-4 py-2 text-sm font-medium text-[#2D202C] transition-colors hover:bg-[#FEF1E1] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {generatingAllSections
                                        ? 'Generating All Sections...'
                                        : 'Generate All Sections (Phase 4)'}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleGeneratePhase7InternalLinking}
                                    disabled={generatingPhase7 || orchestrationRunning}
                                    className="rounded-lg border border-[#B8D4C2] bg-[#F3FBF6] px-4 py-2 text-sm font-medium text-[#1E5C3B] transition-colors hover:bg-[#E8F7EE] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {generatingPhase7
                                        ? 'Generating Phase 7...'
                                        : 'Generate Phase 7 Linking Cluster'}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleGeneratePhase8EeatModule}
                                    disabled={generatingPhase8 || orchestrationRunning}
                                    className="rounded-lg border border-[#CFAF6B]/60 bg-[#FFF8E8] px-4 py-2 text-sm font-medium text-[#6A4A12] transition-colors hover:bg-[#FEEFCD] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {generatingPhase8
                                        ? 'Generating Phase 8...'
                                        : 'Generate Phase 8 Trust Layer'}
                                </button>
                                <div className="flex items-center gap-2">
                                    <select
                                        value={phase7Destination}
                                        onChange={(e) =>
                                            setPhase7Destination(
                                                e.target
                                                    .value as ProcedureInternalLinkingExportDestination
                                            )
                                        }
                                        className="rounded-lg border border-[#D4DCE5] bg-white px-3 py-2 text-sm"
                                    >
                                        <option value="both">Export both payloads</option>
                                        <option value="content-planning">
                                            Content planning only
                                        </option>
                                        <option value="sitemap-tooling">
                                            Sitemap tooling only
                                        </option>
                                    </select>
                                    <button
                                        type="button"
                                        onClick={handleExportPhase7Payload}
                                        disabled={
                                            generatingPhase7 ||
                                            savingPhase7Export ||
                                            orchestrationRunning ||
                                            !procedureId ||
                                            !phase7Plan
                                        }
                                        className="rounded-lg border border-[#D4C2E8] bg-[#F8F4FD] px-4 py-2 text-sm font-medium text-[#5B2F85] transition-colors hover:bg-[#F0E7FA] disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {savingPhase7Export
                                            ? 'Saving export payload...'
                                            : 'Save + Export Phase 7 Payload'}
                                    </button>
                                </div>
                            </div>

                            {phase3TextOutput && (
                                <div className="rounded-lg border border-[#DDE2E8] bg-white p-3">
                                    <h5 className="text-xs font-semibold uppercase tracking-wide text-[#5A6A7E]">
                                        Phase 3 Output
                                    </h5>
                                    <pre className="mt-2 whitespace-pre-wrap text-sm text-[#1A2332]">
                                        {phase3TextOutput}
                                    </pre>
                                </div>
                            )}

                            {phase4OutlinePreview.length > 0 && (
                                <div className="rounded-lg border border-[#DDE2E8] bg-white p-3">
                                    <h5 className="text-xs font-semibold uppercase tracking-wide text-[#5A6A7E]">
                                        Phase 4 Outline
                                    </h5>
                                    <ul className="mt-2 space-y-1 text-sm text-[#1A2332]">
                                        {phase4OutlinePreview.map((item) => (
                                            <li key={item.id}>
                                                <strong>{item.title}:</strong> {item.summary}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {phase4PreviewOutput && (
                                <div className="rounded-lg border border-[#DDE2E8] bg-white p-3">
                                    <h5 className="text-xs font-semibold uppercase tracking-wide text-[#5A6A7E]">
                                        Phase 4 Full Document Preview
                                    </h5>
                                    <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap text-sm text-[#1A2332]">
                                        {phase4PreviewOutput}
                                    </pre>
                                </div>
                            )}

                            {phase7Plan && (
                                <div className="rounded-lg border border-[#DDE2E8] bg-white p-3">
                                    <h5 className="text-xs font-semibold uppercase tracking-wide text-[#5A6A7E]">
                                        Phase 7 Internal Linking JSON
                                    </h5>
                                    <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap text-xs text-[#1A2332]">
                                        {JSON.stringify(phase7Plan, null, 2)}
                                    </pre>
                                </div>
                            )}

                            {phase7ExportPayloads && (
                                <div className="rounded-lg border border-[#DDE2E8] bg-white p-3">
                                    <h5 className="text-xs font-semibold uppercase tracking-wide text-[#5A6A7E]">
                                        Phase 7 Export Payloads
                                    </h5>
                                    <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap text-xs text-[#1A2332]">
                                        {JSON.stringify(phase7ExportPayloads, null, 2)}
                                    </pre>
                                </div>
                            )}

                            {phase8TrustLayer && (
                                <div className="rounded-lg border border-[#DDE2E8] bg-white p-3">
                                    <h5 className="text-xs font-semibold uppercase tracking-wide text-[#5A6A7E]">
                                        Phase 8 E-E-A-T Trust Layer JSON
                                    </h5>
                                    <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap text-xs text-[#1A2332]">
                                        {JSON.stringify(phase8TrustLayer, null, 2)}
                                    </pre>
                                </div>
                            )}
                        </div>

                        <div className="rounded-xl border border-[#DDE2E8] bg-[#FBFDFF] p-4">
                            <div className="mb-3 flex items-center justify-between">
                                <h4 className="text-sm font-semibold text-[#1A2332]">
                                    Structured Sections (SEO-safe modular editor)
                                </h4>
                                <span className="text-xs text-[#5A6A7E]">
                                    Add, duplicate, collapse and reorder sections
                                </span>
                            </div>
                            <ProcedureStructuredSectionsEditor
                                sections={treatmentData.structured_sections}
                                locale={treatmentData.locale}
                                pageTopic={
                                    formData.name.trim() || formData.h1.trim() || 'Procedure'
                                }
                                targetPagePath={`/${treatmentData.locale}/zabiegi/${
                                    procedureSlug || generateSeoSlug(formData.name || 'procedure')
                                }`}
                                onChange={applySectionsUpdate}
                                onGenerateSection={handleGenerateSingleSection}
                                onGenerateFaqs={handleGenerateFaqSection}
                                generatingSectionId={generatingSectionId}
                                generatingFaqSectionId={generatingFaqSectionId}
                                procedureId={procedureId}
                            />
                        </div>
                    </div>
                </div>

                {/* Staff Assignment Card */}
                <div className="bg-white rounded-lg shadow-sm p-6">
                    <div className="flex items-center gap-2 mb-4">
                        <Users size={20} className="text-[#1D5394]" />
                        <h3 className="text-lg font-semibold text-[#1A2332]">
                            Przypisany personel
                        </h3>
                    </div>
                    <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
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
                                                staff_ids: [...formData.staff_ids, member.id],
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
                                <div>
                                    <span className="text-sm font-medium">{member.name}</span>
                                    <span className="text-xs text-[#5A6A7E] block">
                                        {member.specialization}
                                    </span>
                                </div>
                            </label>
                        ))}
                    </div>
                </div>

                {/* Procedure Steps Card */}
                <div className="bg-white rounded-lg shadow-sm p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-[#1A2332]">Kroki zabiegu</h3>
                        <button
                            type="button"
                            onClick={addStep}
                            className="flex items-center gap-2 px-3 py-1.5 bg-[#EAF1FB] text-[#1D5394] rounded-lg hover:bg-[#D6E5F8] transition-colors text-sm"
                        >
                            <Plus size={16} /> Dodaj krok
                        </button>
                    </div>

                    {activeSteps.length === 0 ? (
                        <div className="text-center py-8 text-[#5A6A7E] border-2 border-dashed border-[#DDE2E8] rounded-lg">
                            <p>Brak kroków. Kliknij "Dodaj krok" aby dodać pierwszy.</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {activeSteps.map((step, index) => (
                                <div
                                    key={step.tempId}
                                    draggable
                                    onDragStart={() => handleDragStart(step.tempId)}
                                    onDragOver={(e) => handleDragOver(e, step.tempId)}
                                    onDragLeave={handleDragLeave}
                                    onDrop={(e) => handleDrop(e, step.tempId)}
                                    onDragEnd={handleDragEnd}
                                    className={`bg-white rounded-lg p-4 shadow-sm border transition-all ${
                                        draggedStep === step.tempId
                                            ? 'opacity-50 border-[#1D5394]'
                                            : ''
                                    } ${
                                        dragOverStep === step.tempId
                                            ? 'border-[#1D5394] bg-[#EAF1FB]'
                                            : 'border-[#DDE2E8]'
                                    }`}
                                >
                                    <div className="flex items-start gap-4">
                                        {/* Drag Handle */}
                                        <div className="cursor-grab active:cursor-grabbing text-[#8FA0B4] hover:text-[#5A6A7E] pt-2">
                                            <GripVertical size={20} />
                                        </div>

                                        {/* Step Number */}
                                        <div className="w-8 h-8 rounded-full bg-[#EAF1FB] text-[#1D5394] flex items-center justify-center font-bold text-sm flex-shrink-0">
                                            {index + 1}
                                        </div>

                                        {/* Step Content */}
                                        <div className="flex-1 space-y-4">
                                            <div>
                                                <input
                                                    type="text"
                                                    value={step.title}
                                                    onChange={(e) =>
                                                        updateStep(step.tempId, {
                                                            title: e.target.value,
                                                        })
                                                    }
                                                    placeholder="Tytuł kroku (opcjonalnie)"
                                                    className="w-full px-0 py-1 border-0 border-b border-transparent hover:border-[#DDE2E8] focus:border-[#1D5394] focus:ring-0 text-lg font-medium text-[#1A2332] bg-transparent placeholder-[#8FA0B4] transition-colors"
                                                />
                                            </div>
                                            <textarea
                                                value={step.instructions}
                                                onChange={(e) =>
                                                    updateStep(step.tempId, {
                                                        instructions: e.target.value,
                                                    })
                                                }
                                                placeholder="Instrukcje dla tego kroku..."
                                                rows={5}
                                                className="w-full px-3 py-2 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm bg-[#F7F9FB] resize-y"
                                            />

                                            {/* Image Upload Zone */}
                                            <div className="border-2 border-dashed border-[#DDE2E8] rounded-lg p-4 bg-[#F7F9FB]/50 hover:bg-[#F7F9FB] transition-colors">
                                                {step.image_preview || step.image_url ? (
                                                    <div className="flex items-center gap-4">
                                                        <Image
                                                            src={
                                                                step.image_preview ??
                                                                step.image_url ??
                                                                ''
                                                            }
                                                            alt="Step preview"
                                                            className="w-24 h-24 object-cover rounded-lg shadow-sm"
                                                            width={96}
                                                            height={96}
                                                            unoptimized
                                                        />
                                                        <div className="flex-1">
                                                            <p className="text-sm text-[#5A6A7E] mb-2">
                                                                Zdjęcie zostanie zapisane w chmurze
                                                                (R2):{' '}
                                                                <span className="font-mono text-xs bg-gray-200 px-1 rounded">
                                                                    /uploads/optimized/
                                                                </span>
                                                            </p>
                                                            <div className="flex gap-2">
                                                                <label className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-[#DDE2E8] hover:bg-[#F7F9FB] rounded-lg text-sm cursor-pointer transition-colors shadow-sm">
                                                                    <Upload size={14} />
                                                                    Zmień
                                                                    <input
                                                                        type="file"
                                                                        accept="image/*"
                                                                        onChange={(e) =>
                                                                            e.target.files?.[0] &&
                                                                            handleStepImageChange(
                                                                                step.tempId,
                                                                                e.target.files[0]
                                                                            )
                                                                        }
                                                                        className="hidden"
                                                                    />
                                                                </label>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        removeStepImage(step.tempId)
                                                                    }
                                                                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg text-sm transition-colors"
                                                                >
                                                                    <X size={14} />
                                                                    Usuń
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="flex flex-col items-center justify-center py-6 text-[#8FA0B4]">
                                                        <div className="flex gap-3 mb-2">
                                                            <label className="flex flex-col items-center gap-1 px-4 py-3 bg-white rounded-lg shadow-sm cursor-pointer hover:text-[#1D5394] transition-colors">
                                                                <Upload size={20} />
                                                                <span className="text-xs font-medium">
                                                                    Prześlij
                                                                </span>
                                                                <input
                                                                    type="file"
                                                                    accept="image/*"
                                                                    onChange={(e) =>
                                                                        e.target.files?.[0] &&
                                                                        handleStepImageChange(
                                                                            step.tempId,
                                                                            e.target.files[0]
                                                                        )
                                                                    }
                                                                    className="hidden"
                                                                />
                                                            </label>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    openImagePicker(step.tempId)
                                                                }
                                                                className="flex flex-col items-center gap-1 px-4 py-3 bg-white rounded-lg shadow-sm hover:text-[#1D5394] transition-colors"
                                                            >
                                                                <Layers size={20} />
                                                                <span className="text-xs font-medium">
                                                                    Biblioteka
                                                                </span>
                                                            </button>
                                                        </div>
                                                        <span className="text-xs text-[#8FA0B4]">
                                                            JPG, PNG (max 5MB)
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Delete Button */}
                                        <button
                                            type="button"
                                            onClick={() => confirmDeleteStep(step.tempId)}
                                            className="p-2 text-[#8FA0B4] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Translations Card */}
                <div className="bg-white rounded-lg shadow-sm p-6">
                    <div className="flex items-center gap-2 mb-4">
                        <span className="text-lg">🌐</span>
                        <h3 className="text-lg font-semibold text-[#1A2332]">Tłumaczenia</h3>
                        <span className="ml-auto text-xs text-[#5A6A7E]">
                            Wszystkie pola widoczne na stronie dla pacjenta
                        </span>
                    </div>
                    <p className="mb-4 text-sm text-[#5A6A7E]">
                        Poniżej znajdziesz tłumaczenia wszystkich treści widocznych na karcie
                        zabiegu i w modalu. Użyj przycisku{' '}
                        <strong>Auto-tłumacz (Hugging Face)</strong>, aby wypełnić je automatycznie,
                        a następnie przejrzyj i zatwierdź każde pole.
                    </p>
                    <TranslationTabs
                        entityType="procedures"
                        entityId={procedureId ?? null}
                        fields={[
                            /* ── Widoczne na karcie zabiegu (/zabiegi) ─────────── */
                            {
                                key: 'name',
                                label: '📋 Nazwa zabiegu — karta + nagłówek modalu',
                                type: 'text',
                                placeholder: 'Nazwa widoczna na karcie i w nagłówku modalu',
                            },
                            {
                                key: 'description',
                                label: '📝 Opis skrócony — podgląd na karcie + sekcja „Opis" w modalu',
                                type: 'textarea',
                                placeholder: 'Krótki opis wyświetlany na karcie i jako lead w modalu',
                            },
                            {
                                key: 'procedure_duration_display',
                                label: '⏱ Czas zabiegu — chip w nagłówku modalu',
                                type: 'text',
                                placeholder: 'np. 45 min · 1–2 h (widoczne w nagłówku modalu i na karcie)',
                            },
                            /* ── Sekcje opisu zabiegu — dynamiczne (generator sekcji) ── */
                            ...sectionTranslationFields,
                            /* ── SEO — widoczne w wynikach wyszukiwania ─────────── */
                            {
                                key: 'seo_title',
                                label: '🔍 Tytuł SEO — zakładka przeglądarki + wyniki Google',
                                type: 'text',
                                placeholder: 'Tytuł strony w wynikach wyszukiwania (max 60 znaków)',
                            },
                            {
                                key: 'seo_description',
                                label: '🔍 Meta description — opis pod tytułem w Google',
                                type: 'textarea',
                                placeholder: 'Krótki opis w wynikach wyszukiwania (max 160 znaków)',
                            },
                        ]}
                        sourceValues={{
                            name: formData.name,
                            description: formData.description,
                            procedure_duration_display: treatmentData.duration,
                            ...sectionSourceValues,
                            seo_title: seoData.seo_title,
                            seo_description: seoData.seo_description,
                        }}
                    />
                </div>

                {/* Submit Button */}
                <div className="flex justify-end gap-3 sticky bottom-4">
                    <button
                        type="button"
                        onClick={onBack}
                        className="px-6 py-3 text-[#5A6A7E] bg-white hover:bg-[#F0F4F8] rounded-lg transition-colors shadow-sm"
                    >
                        Anuluj
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="flex items-center gap-2 px-6 py-3 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50 shadow-lg"
                    >
                        <Save size={18} />
                        {saving ? 'Zapisywanie...' : 'Zapisz zabieg'}
                    </button>
                </div>
            </form>

            {/* Media Library — only available once the procedure has been saved */}
            {procedureId ? (
                <div className="mt-6 bg-white rounded-lg shadow-sm p-6">
                    <div className="flex items-center gap-2 mb-4">
                        <Film size={20} className="text-[#1D5394]" />
                        <h3 className="text-lg font-semibold text-[#1A2332]">Biblioteka mediów</h3>
                        <span className="ml-auto text-xs text-[#5A6A7E]">
                            Zdjęcia i wideo dla tego zabiegu
                        </span>
                    </div>
                    <ProcedureMediaManager procedureId={procedureId} />
                </div>
            ) : (
                <div className="mt-6 flex items-center gap-2 rounded-xl border border-[#DDE2E8] bg-[#F8FAFD] p-4 text-sm text-[#5A6A7E]">
                    <Film size={16} className="shrink-0 text-[#8FA0B4]" />
                    <span>Biblioteka mediów jest dostępna po zapisaniu zabiegu.</span>
                </div>
            )}

            {/* Image Picker Modal */}
            {showImagePicker && (
                <ProcedureImagePicker
                    onSelect={handleImagePickerSelect}
                    onClose={() => setShowImagePicker(false)}
                    category="procedure"
                />
            )}

            {/* Delete Step Confirmation Modal */}
            {deleteConfirm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] w-full max-w-md p-6">
                        <h3 className="text-lg font-bold text-[#1A2332] mb-4">Usuń krok</h3>
                        {deleteConfirm.hasImage ? (
                            <>
                                <p className="text-[#5A6A7E] mb-6">
                                    Ten krok zawiera zdjęcie. Co chcesz zrobić ze zdjęciem?
                                </p>
                                <div className="space-y-3">
                                    <button
                                        onClick={() => executeDeleteStep(true)}
                                        className="w-full px-4 py-3 bg-[#F0F4F8] hover:bg-[#E8ECF0] rounded-lg text-left transition-colors"
                                    >
                                        <span className="font-medium">Zachowaj w Galerii</span>
                                        <span className="text-sm text-[#5A6A7E] block">
                                            Zdjęcie pozostanie dostępne w module Galeria
                                        </span>
                                    </button>
                                    <button
                                        onClick={() => executeDeleteStep(false)}
                                        className="w-full px-4 py-3 bg-red-50 hover:bg-red-50 text-red-700 rounded-lg text-left transition-colors"
                                    >
                                        <span className="font-medium">Usuń całkowicie</span>
                                        <span className="text-sm text-red-500 block">
                                            Zdjęcie zostanie trwale usunięte
                                        </span>
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                <p className="text-[#5A6A7E] mb-6">
                                    Czy na pewno chcesz usunąć ten krok?
                                </p>
                                <div className="flex justify-end gap-3">
                                    <button
                                        onClick={() => setDeleteConfirm(null)}
                                        className="px-4 py-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg transition-colors"
                                    >
                                        Anuluj
                                    </button>
                                    <button
                                        onClick={() => executeDeleteStep(false)}
                                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                                    >
                                        Usuń
                                    </button>
                                </div>
                            </>
                        )}
                        <button
                            onClick={() => setDeleteConfirm(null)}
                            className="absolute top-4 right-4 p-2 hover:bg-[#F0F4F8] rounded-lg"
                        >
                            <X size={20} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
