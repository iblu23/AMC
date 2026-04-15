import { logger } from '@/lib/client-logger';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import {
    adminApi,
    type Procedure,
    type ProcedureStep,
    type Staff,
    type ProcedureTreatmentComment,
    type ProcedureTreatmentVersion,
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
} from 'lucide-react';
import ProcedureCategorySelect from './ProcedureCategorySelect';
import ProcedureImagePicker from './ProcedureImagePicker';
import AdminStatusPanel from './AdminStatusPanel';
import ProcedureSeoFields, { type SeoFormData } from './ProcedureSeoFields';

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

interface TreatmentBlock {
    id: string;
    type: 'rich_text' | 'image' | 'diagram' | 'link' | 'document' | 'embed';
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
    const [relatedProcedures, setRelatedProcedures] = useState<Procedure[]>([]);
    const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
    const [treatmentVersions, setTreatmentVersions] = useState<ProcedureTreatmentVersion[]>([]);
    const [treatmentComments, setTreatmentComments] = useState<ProcedureTreatmentComment[]>([]);
    const [newComment, setNewComment] = useState('');

    // Form state
    const [formData, setFormData] = useState({
        name: '',
        category: '',
        subcategory: '',
        description: '',
        requirements: '',
        preparations: '',
        contraindications: '',
        adverse_events: '',
        duration_minutes: 60,
        staff_ids: [] as number[],
        is_active: true,
        is_featured: false,
    });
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

    // Drag state
    const [draggedStep, setDraggedStep] = useState<string | null>(null);
    const [dragOverStep, setDragOverStep] = useState<string | null>(null);

    useEffect(() => {
        loadData();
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
                formData?: typeof formData;
                treatmentData?: typeof treatmentData;
                workflowData?: typeof workflowData;
                steps?: LocalStep[];
                seoData?: SeoFormData;
                procedureSlug?: string;
            };
            if (parsed.formData) setFormData(parsed.formData);
            if (parsed.treatmentData) setTreatmentData(parsed.treatmentData);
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
                formData,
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

    const loadData = async () => {
        try {
            setLoading(true);

            const [staffRes, proceduresRes] = await Promise.all([
                adminApi.getStaff(false),
                adminApi.getProcedures({ activeOnly: true }),
            ]);
            setStaff(staffRes.data || []);
            setRelatedProcedures(
                (proceduresRes.data || []).filter((item) => item.id !== procedureId)
            );

            if (procedureId) {
                // Load existing procedure
                const [procedureRes, stepsRes] = await Promise.all([
                    adminApi.getProcedure(procedureId),
                    adminApi.getProcedureSteps(procedureId),
                ]);

                if (procedureRes.data) {
                    const proc = procedureRes.data;
                    setProcedure(proc);
                    setFormData({
                        name: proc.name,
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
                    });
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
                        setTreatmentData({
                            locale: proc.treatment.locale ?? 'pl',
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
                        });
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

                const [versionsRes, commentsRes] = await Promise.all([
                    adminApi.getProcedureTreatmentVersions(procedureId, {
                        locale: treatmentData.locale,
                    }),
                    adminApi.getProcedureTreatmentVersions(procedureId, {
                        locale: treatmentData.locale,
                        includeComments: true,
                    }),
                ]);

                setTreatmentVersions((versionsRes.data as ProcedureTreatmentVersion[]) || []);
                setTreatmentComments((commentsRes.data as ProcedureTreatmentComment[]) || []);
            }
        } catch (err) {
            logger.error('Failed to load data:', { error: err });
            setError('Nie udało się załadować danych');
        } finally {
            setLoading(false);
        }
    };

    const handleAddComment = async () => {
        if (!procedureId || !newComment.trim()) return;
        try {
            await adminApi.addProcedureTreatmentComment(procedureId, {
                locale: treatmentData.locale,
                comment: newComment.trim(),
            });
            const commentsRes = await adminApi.getProcedureTreatmentVersions(procedureId, {
                locale: treatmentData.locale,
                includeComments: true,
            });
            setTreatmentComments((commentsRes.data as ProcedureTreatmentComment[]) || []);
            setNewComment('');
        } catch (error) {
            logger.error('Failed to add treatment comment', { error });
        }
    };

    const handleRevertVersion = async (versionId: number) => {
        if (!procedureId) return;
        try {
            await adminApi.revertProcedureTreatmentVersion(
                procedureId,
                versionId,
                treatmentData.locale
            );
            await loadData();
            setSuccess('Przywrócono wersję treści zabiegu');
        } catch (error) {
            logger.error('Failed to revert treatment version', { error });
            setError('Nie udało się przywrócić wersji');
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

    const addTreatmentBlock = () => {
        setTreatmentData((prev) => ({
            ...prev,
            rich_content_blocks: [
                ...prev.rich_content_blocks,
                {
                    id: `block-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                    type: 'rich_text',
                    title: '',
                    content: '',
                    url: '',
                    alt: '',
                },
            ],
        }));
    };

    const updateTreatmentBlock = (id: string, updates: Partial<TreatmentBlock>) => {
        setTreatmentData((prev) => ({
            ...prev,
            rich_content_blocks: prev.rich_content_blocks.map((block) =>
                block.id === id ? { ...block, ...updates } : block
            ),
        }));
    };

    const removeTreatmentBlock = (id: string) => {
        setTreatmentData((prev) => ({
            ...prev,
            rich_content_blocks: prev.rich_content_blocks.filter((block) => block.id !== id),
        }));
    };

    const toggleRelatedTreatment = (id: number) => {
        setTreatmentData((prev) => ({
            ...prev,
            related_treatments: prev.related_treatments.includes(id)
                ? prev.related_treatments.filter((item) => item !== id)
                : [...prev.related_treatments, id],
        }));
    };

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

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const nextErrors: Record<string, string> = {};
        if (!formData.name.trim()) {
            nextErrors.name = 'Nazwa zabiegu jest wymagana';
        }

        if (!treatmentData.duration.trim()) nextErrors.duration = 'Pole wymagane';
        if (!treatmentData.about_procedure.trim()) nextErrors.about_procedure = 'Pole wymagane';
        if (!treatmentData.indications.trim()) nextErrors.indications = 'Pole wymagane';
        if (!treatmentData.effects.trim()) nextErrors.effects = 'Pole wymagane';
        if (!treatmentData.procedure_course.trim()) nextErrors.procedure_course = 'Pole wymagane';
        if (!treatmentData.consultation_and_qualification.trim()) {
            nextErrors.consultation_and_qualification = 'Pole wymagane';
        }
        if (!treatmentData.preparation_for_procedure.trim()) {
            nextErrors.preparation_for_procedure = 'Pole wymagane';
        }
        if (!treatmentData.convalescence.trim()) nextErrors.convalescence = 'Pole wymagane';
        if (!treatmentData.contraindications.trim()) {
            nextErrors.contraindications = 'Pole wymagane';
        }
        if (!treatmentData.possible_complications.trim()) {
            nextErrors.possible_complications = 'Pole wymagane';
        }

        if (Object.keys(nextErrors).length > 0) {
            setValidationErrors(nextErrors);
            setError('Uzupełnij wymagane pola redakcyjne zabiegu');
            return;
        }
        setValidationErrors({});

        setSaving(true);
        setError(null);
        setSuccess(null);

        try {
            // First, save the main procedure
            const procedureFormData = new FormData();
            const durationFromEditorial = treatmentData.duration.match(/\d+/);
            const normalizedDurationMinutes = durationFromEditorial
                ? parseInt(durationFromEditorial[0], 10)
                : formData.duration_minutes;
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
                        <div className="col-span-2">
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                Nazwa zabiegu *
                            </label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                required
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                placeholder="np. Lifting twarzy"
                            />
                        </div>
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
                        <ProcedureSeoFields
                            name={formData.name}
                            slug={procedureSlug || generateSeoSlug(formData.name)}
                            description={treatmentData.about_procedure || formData.description}
                            category={formData.category}
                            hasImage={Boolean(mainImagePreview)}
                            imageUrl={mainImagePreview || undefined}
                            seoData={seoData}
                            onSeoChange={setSeoData}
                            onSlugChange={setProcedureSlug}
                        />
                    </div>

                    <div className="border-t border-[#DDE2E8] mt-8 pt-6 space-y-6">
                        <div className="flex items-center justify-between gap-3">
                            <h3 className="text-lg font-semibold text-[#1A2332]">
                                Opis redakcyjny zabiegu
                            </h3>
                            <div className="text-xs text-[#5A6A7E]">
                                Sekcje wymagane oznaczone <span className="text-red-600">*</span>
                            </div>
                        </div>

                        <div>
                            {renderFieldLabel(
                                'Czas trwania',
                                true,
                                'Opisowy czas trwania w języku pacjenta'
                            )}
                            <input
                                aria-label="Czas trwania zabiegu"
                                value={treatmentData.duration}
                                onChange={(e) =>
                                    setTreatmentData((prev) => ({
                                        ...prev,
                                        duration: e.target.value,
                                    }))
                                }
                                className={fieldClassName('duration')}
                                placeholder="np. 60-90 minut"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                {renderFieldLabel('Status redakcyjny', true)}
                                <select
                                    aria-label="Status redakcyjny"
                                    value={workflowData.editorial_status}
                                    onChange={(e) =>
                                        setWorkflowData((prev) => ({
                                            ...prev,
                                            editorial_status: e.target.value as EditorialStatus,
                                        }))
                                    }
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394]"
                                >
                                    <option value="draft">Szkic</option>
                                    <option value="in_review">W recenzji</option>
                                    <option value="approved">Zatwierdzony</option>
                                    <option value="scheduled">Zaplanowany</option>
                                    <option value="published">Opublikowany</option>
                                    <option value="archived">Zarchiwizowany</option>
                                </select>
                            </div>
                            <div>
                                {renderFieldLabel(
                                    'Podsumowanie zmiany',
                                    false,
                                    'Wersjonowanie i audyt'
                                )}
                                <input
                                    aria-label="Podsumowanie zmiany"
                                    value={workflowData.change_summary}
                                    onChange={(e) =>
                                        setWorkflowData((prev) => ({
                                            ...prev,
                                            change_summary: e.target.value,
                                        }))
                                    }
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394]"
                                    placeholder="Krótki opis zmian"
                                />
                            </div>
                        </div>

                        {workflowData.editorial_status === 'scheduled' && (
                            <div>
                                {renderFieldLabel('Planowana publikacja', true)}
                                <input
                                    type="datetime-local"
                                    aria-label="Data planowanej publikacji"
                                    value={workflowData.scheduled_publish_at}
                                    onChange={(e) =>
                                        setWorkflowData((prev) => ({
                                            ...prev,
                                            scheduled_publish_at: e.target.value,
                                        }))
                                    }
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394]"
                                />
                            </div>
                        )}

                        <div>
                            {renderFieldLabel('Uwagi redakcyjne', false)}
                            <textarea
                                aria-label="Uwagi redakcyjne"
                                value={treatmentData.editorial_notes}
                                onChange={(e) =>
                                    setTreatmentData((prev) => ({
                                        ...prev,
                                        editorial_notes: e.target.value,
                                    }))
                                }
                                rows={4}
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394]"
                            />
                        </div>

                        <div>
                            {renderFieldLabel('O zabiegu', true)}
                            <textarea
                                aria-label="O zabiegu"
                                value={treatmentData.about_procedure}
                                onChange={(e) =>
                                    setTreatmentData((prev) => ({
                                        ...prev,
                                        about_procedure: e.target.value,
                                    }))
                                }
                                rows={5}
                                className={fieldClassName('about_procedure')}
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                {renderFieldLabel('Dla kogo jest zabieg (wskazania)', true)}
                                <textarea
                                    aria-label="Wskazania"
                                    value={treatmentData.indications}
                                    onChange={(e) =>
                                        setTreatmentData((prev) => ({
                                            ...prev,
                                            indications: e.target.value,
                                        }))
                                    }
                                    rows={5}
                                    className={fieldClassName('indications')}
                                />
                            </div>
                            <div>
                                {renderFieldLabel('Efekty', true)}
                                <textarea
                                    aria-label="Efekty zabiegu"
                                    value={treatmentData.effects}
                                    onChange={(e) =>
                                        setTreatmentData((prev) => ({
                                            ...prev,
                                            effects: e.target.value,
                                        }))
                                    }
                                    rows={5}
                                    className={fieldClassName('effects')}
                                />
                            </div>
                        </div>

                        <div>
                            {renderFieldLabel('Przebieg zabiegu', true)}
                            <textarea
                                aria-label="Przebieg zabiegu"
                                value={treatmentData.procedure_course}
                                onChange={(e) =>
                                    setTreatmentData((prev) => ({
                                        ...prev,
                                        procedure_course: e.target.value,
                                    }))
                                }
                                rows={5}
                                className={fieldClassName('procedure_course')}
                            />
                        </div>

                        <div>
                            {renderFieldLabel('Konsultacja i kwalifikacja', true)}
                            <textarea
                                aria-label="Konsultacja i kwalifikacja"
                                value={treatmentData.consultation_and_qualification}
                                onChange={(e) =>
                                    setTreatmentData((prev) => ({
                                        ...prev,
                                        consultation_and_qualification: e.target.value,
                                    }))
                                }
                                rows={5}
                                className={fieldClassName('consultation_and_qualification')}
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                {renderFieldLabel('Przygotowanie do zabiegu', true)}
                                <textarea
                                    aria-label="Przygotowanie do zabiegu"
                                    value={treatmentData.preparation_for_procedure}
                                    onChange={(e) =>
                                        setTreatmentData((prev) => ({
                                            ...prev,
                                            preparation_for_procedure: e.target.value,
                                        }))
                                    }
                                    rows={5}
                                    className={fieldClassName('preparation_for_procedure')}
                                />
                            </div>
                            <div>
                                {renderFieldLabel('Rekonwalescencja', true)}
                                <textarea
                                    aria-label="Rekonwalescencja"
                                    value={treatmentData.convalescence}
                                    onChange={(e) =>
                                        setTreatmentData((prev) => ({
                                            ...prev,
                                            convalescence: e.target.value,
                                        }))
                                    }
                                    rows={5}
                                    className={fieldClassName('convalescence')}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                {renderFieldLabel('Przeciwwskazania', true)}
                                <textarea
                                    aria-label="Przeciwwskazania"
                                    value={treatmentData.contraindications}
                                    onChange={(e) =>
                                        setTreatmentData((prev) => ({
                                            ...prev,
                                            contraindications: e.target.value,
                                        }))
                                    }
                                    rows={5}
                                    className={fieldClassName('contraindications')}
                                />
                            </div>
                            <div>
                                {renderFieldLabel('Możliwe powikłania', true)}
                                <textarea
                                    aria-label="Możliwe powikłania"
                                    value={treatmentData.possible_complications}
                                    onChange={(e) =>
                                        setTreatmentData((prev) => ({
                                            ...prev,
                                            possible_complications: e.target.value,
                                        }))
                                    }
                                    rows={5}
                                    className={fieldClassName('possible_complications')}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                {renderFieldLabel(
                                    'Tagi (po przecinku)',
                                    false,
                                    'Pomaga filtrować i indeksować treści'
                                )}
                                <input
                                    aria-label="Tagi"
                                    value={treatmentData.content_tags.join(', ')}
                                    onChange={(e) =>
                                        setTreatmentData((prev) => ({
                                            ...prev,
                                            content_tags: parseCsvList(e.target.value),
                                        }))
                                    }
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394]"
                                />
                            </div>
                            <div>
                                {renderFieldLabel('Kategorie treści (po przecinku)', false)}
                                <input
                                    aria-label="Kategorie treści"
                                    value={treatmentData.content_categories.join(', ')}
                                    onChange={(e) =>
                                        setTreatmentData((prev) => ({
                                            ...prev,
                                            content_categories: parseCsvList(e.target.value),
                                        }))
                                    }
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394]"
                                />
                            </div>
                        </div>

                        <div>
                            {renderFieldLabel('Powiązane zabiegi (autosuggest)', false)}
                            <div className="max-h-44 overflow-y-auto border rounded-lg p-3 grid grid-cols-1 md:grid-cols-2 gap-2">
                                {relatedProcedures.map((proc) => (
                                    <label
                                        key={proc.id}
                                        className="flex items-center gap-2 text-sm"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={treatmentData.related_treatments.includes(
                                                proc.id
                                            )}
                                            onChange={() => toggleRelatedTreatment(proc.id)}
                                            className="w-4 h-4"
                                        />
                                        <span>{proc.name}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h4 className="font-semibold text-[#1A2332]">
                                    Bloki rich content i media
                                </h4>
                                <button
                                    type="button"
                                    onClick={addTreatmentBlock}
                                    className="px-3 py-1.5 rounded-lg bg-[#EAF1FB] text-[#1D5394] hover:bg-[#D6E5F8] transition-colors text-sm"
                                >
                                    Dodaj blok
                                </button>
                            </div>
                            {treatmentData.rich_content_blocks.length === 0 && (
                                <p className="text-sm text-[#5A6A7E]">Brak bloków dodatkowych.</p>
                            )}
                            {treatmentData.rich_content_blocks.map((block) => (
                                <div
                                    key={block.id}
                                    className="border rounded-lg p-3 space-y-2 bg-[#F9FBFD]"
                                >
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                                        <select
                                            aria-label="Typ bloku"
                                            value={block.type}
                                            onChange={(e) =>
                                                updateTreatmentBlock(block.id, {
                                                    type: e.target.value as TreatmentBlock['type'],
                                                })
                                            }
                                            className="px-3 py-2 border rounded-lg"
                                        >
                                            <option value="rich_text">Rich text</option>
                                            <option value="image">Obraz</option>
                                            <option value="diagram">Diagram</option>
                                            <option value="link">Link</option>
                                            <option value="document">Dokument</option>
                                            <option value="embed">Embed</option>
                                        </select>
                                        <input
                                            aria-label="Tytuł bloku"
                                            value={block.title}
                                            onChange={(e) =>
                                                updateTreatmentBlock(block.id, {
                                                    title: e.target.value,
                                                })
                                            }
                                            className="px-3 py-2 border rounded-lg"
                                            placeholder="Tytuł bloku"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => removeTreatmentBlock(block.id)}
                                            className="px-3 py-2 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition-colors"
                                        >
                                            Usuń
                                        </button>
                                    </div>
                                    <input
                                        aria-label="URL bloku"
                                        value={block.url}
                                        onChange={(e) =>
                                            updateTreatmentBlock(block.id, { url: e.target.value })
                                        }
                                        className="w-full px-3 py-2 border rounded-lg"
                                        placeholder="URL obrazu, diagramu, dokumentu lub osadzenia"
                                    />
                                    <textarea
                                        aria-label="Treść bloku"
                                        value={block.content}
                                        onChange={(e) =>
                                            updateTreatmentBlock(block.id, {
                                                content: e.target.value,
                                            })
                                        }
                                        rows={3}
                                        className="w-full px-3 py-2 border rounded-lg"
                                        placeholder="Treść bloku"
                                    />
                                </div>
                            ))}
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

                <div className="bg-white rounded-lg shadow-sm p-6 space-y-4">
                    <h3 className="text-lg font-semibold text-[#1A2332]">
                        Historia wersji i komentarze
                    </h3>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="border rounded-lg p-3">
                            <h4 className="font-medium text-[#1A2332] mb-2">Wersje treści</h4>
                            <div className="space-y-2 max-h-56 overflow-y-auto">
                                {treatmentVersions.length === 0 && (
                                    <p className="text-sm text-[#5A6A7E]">
                                        Brak zapisanych wersji.
                                    </p>
                                )}
                                {treatmentVersions.map((version) => (
                                    <div
                                        key={version.id}
                                        className="flex items-center justify-between gap-2 p-2 rounded bg-[#F7F9FB]"
                                    >
                                        <div className="text-sm">
                                            <div className="font-medium">
                                                Wersja {version.version_number}
                                            </div>
                                            <div className="text-[#5A6A7E]">
                                                {new Date(version.created_at).toLocaleString()}
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleRevertVersion(version.id)}
                                            className="px-2 py-1 text-xs bg-[#EAF1FB] text-[#1D5394] rounded hover:bg-[#D6E5F8]"
                                        >
                                            Przywróć
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="border rounded-lg p-3">
                            <h4 className="font-medium text-[#1A2332] mb-2">
                                Komentarze redakcyjne
                            </h4>
                            <div className="space-y-2 max-h-40 overflow-y-auto mb-3">
                                {treatmentComments.length === 0 && (
                                    <p className="text-sm text-[#5A6A7E]">Brak komentarzy.</p>
                                )}
                                {treatmentComments.map((comment) => (
                                    <div
                                        key={comment.id}
                                        className="p-2 rounded bg-[#F7F9FB] text-sm"
                                    >
                                        <div className="text-[#1A2332]">{comment.comment}</div>
                                        <div className="text-xs text-[#5A6A7E] mt-1">
                                            {new Date(comment.created_at).toLocaleString()}
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="flex gap-2">
                                <input
                                    aria-label="Dodaj komentarz redakcyjny"
                                    value={newComment}
                                    onChange={(e) => setNewComment(e.target.value)}
                                    className="flex-1 px-3 py-2 border rounded-lg"
                                    placeholder="Dodaj komentarz..."
                                />
                                <button
                                    type="button"
                                    onClick={handleAddComment}
                                    className="px-3 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680]"
                                >
                                    Dodaj
                                </button>
                            </div>
                        </div>
                    </div>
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
