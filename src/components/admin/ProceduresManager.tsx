import { logger } from '../../lib/client-logger';
import { useState, useEffect, useDeferredValue, useMemo, useCallback, useRef } from 'react';
import Image from 'next/image';
import {
    adminApi,
    type Procedure,
    type Staff,
    type ProcedureCategory,
} from '../../services/adminApi';
import {
    Plus,
    Edit2,
    Trash2,
    X,
    Save,
    Upload,
    Clock,
    Users,
    Search,
    Filter,
    ChevronDown,
    ChevronRight,
    FileEdit,
    Image as ImageIcon,
    Layers,
    CheckSquare,
    Square,
    FolderX,
    AlertTriangle,
    Check,
    Film,
    GripVertical,
} from 'lucide-react';
import {
    DndContext,
    PointerSensor,
    KeyboardSensor,
    closestCenter,
    useSensor,
    useSensors,
    type DragEndEvent,
} from '@dnd-kit/core';
import {
    SortableContext,
    useSortable,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import ActionMenu from './ActionMenu';
import ProcedureEditor from './ProcedureEditor';
import TranslationTabs from '../../components/admin/TranslationTabs';
import AIFormFillButton from '../../components/admin/AIFormFillButton';
import SaveStatusBar from '../../components/admin/SaveStatusBar';
import CategoryEditor from '../../components/admin/CategoryEditor';
import ProcedureCategorySelect, {
    invalidateProcedureCategoryCache,
} from '../../components/admin/ProcedureCategorySelect';
import ProcedureNameSelect, {
    invalidateProcedureNameCache,
} from '../../components/admin/ProcedureNameSelect';
import ProcedureSeoFields, { type SeoFormData } from '../../components/admin/ProcedureSeoFields';
import ProcedureImagePicker from '../../components/admin/ProcedureImagePicker';
import ManagedSubcategoryField from '../../components/admin/ManagedSubcategoryField';
import ProcedureDesignerModal from '../../components/admin/ProcedureDesignerModal';
import { generateSeoSlug, analyzeSeo } from '../../lib/procedureSeo';
import { ADMIN_MODAL_HEADER_P6_CLASS } from '@/components/admin/sharedClasses';
import { useManagedSubcategories } from '@/hooks/useManagedSubcategories';

const CRITICAL_LOAD_TIMEOUT_MS = 15000;
const SECONDARY_LOAD_TIMEOUT_MS = 8000;

const withTimeout = async <T,>(
    task: Promise<T>,
    timeoutMs: number,
    label: string
): Promise<T> => {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    try {
        const timeoutPromise = new Promise<never>((_, reject) => {
            timeoutId = setTimeout(() => {
                reject(new Error(`[ProceduresManager] ${label} request timed out after ${timeoutMs}ms`));
            }, timeoutMs);
        });

        return await Promise.race([task, timeoutPromise]);
    } finally {
        if (timeoutId) {
            clearTimeout(timeoutId);
        }
    }
};

const ensureArray = (val: unknown): number[] => {
    const normalize = (input: unknown[]): number[] =>
        input
            .map((item) => {
                if (typeof item === 'number') return Number.isInteger(item) ? item : NaN;
                if (typeof item === 'string' && item.trim() !== '') {
                    return Number.parseInt(item, 10);
                }
                return NaN;
            })
            .filter((item) => Number.isInteger(item));

    if (Array.isArray(val)) return normalize(val);
    if (typeof val === 'string') {
        try {
            const parsed = JSON.parse(val);
            return Array.isArray(parsed) ? normalize(parsed) : [];
        } catch {
            return [];
        }
    }
    return [];
};

const normalizeOrderKey = (value: string): string => value.trim().toLocaleLowerCase('pl-PL');

const mergeOrderedNames = (previous: string[], preferred: string[]): string[] => {
    const preferredByKey = new Map<string, string>();
    for (const name of preferred) {
        const key = normalizeOrderKey(name);
        if (!key || preferredByKey.has(key)) continue;
        preferredByKey.set(key, name.trim());
    }

    const merged: string[] = [];
    const seen = new Set<string>();

    for (const name of previous) {
        const key = normalizeOrderKey(name);
        const canonical = preferredByKey.get(key);
        if (!canonical || seen.has(key)) continue;
        merged.push(canonical);
        seen.add(key);
    }

    for (const name of preferred) {
        const key = normalizeOrderKey(name);
        const canonical = preferredByKey.get(key);
        if (!canonical || seen.has(key)) continue;
        merged.push(canonical);
        seen.add(key);
    }

    return merged;
};

function SortableDragHandle({ id, label }: { id: string | number; label: string }) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id,
    });

    return (
        <button
            ref={setNodeRef}
            type="button"
            style={{
                transform: CSS.Transform.toString(transform),
                transition,
                opacity: isDragging ? 0.5 : 1,
            }}
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing rounded-lg p-1.5 text-[#8FA0B4] hover:bg-[#EAF1FB] hover:text-[#1D5394] transition-colors"
            aria-label={label}
            title={label}
        >
            <GripVertical size={16} />
        </button>
    );
}

export default function ProceduresManager() {
    const [procedures, setProcedures] = useState<Procedure[]>([]);
    const [staff, setStaff] = useState<Staff[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [showStaffModal, setShowStaffModal] = useState(false);
    const [editingProcedure] = useState<Procedure | null>(null);
    const [savedProcedureId, setSavedProcedureId] = useState<number | null>(null);
    const [selectedProcedure, setSelectedProcedure] = useState<Procedure | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const deferredSearchQuery = useDeferredValue(searchQuery);
    const [editorView, setEditorView] = useState<{ show: boolean; procedureId?: number }>({
        show: false,
    });
    const [categoryFilter, setCategoryFilter] = useState('');
    const [, setCategories] = useState<{ category: string; subcategory: string; count: number }[]>(
        []
    );
    const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
    const [designerModal, setDesignerModal] = useState<{
        open: boolean;
        procedureId?: number;
    }>({ open: false });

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
        /** Patient-facing time line; synced to `treatment.duration` (modal / catalog). */
        procedure_duration_display: '',
        staff_ids: [] as number[],
        is_active: true,
        is_featured: false,
    });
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
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [pendingProcedureOrderUpdates, setPendingProcedureOrderUpdates] = useState<
        Record<number, number>
    >({});
    const [saveStatus, setSaveStatus] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);
    const [selectedStaffIds, setSelectedStaffIds] = useState<number[]>([]);
    const [selectedProcedureIds, setSelectedProcedureIds] = useState<number[]>([]);
    const [showImagePicker, setShowImagePicker] = useState(false);
    const [imagePickerContext, setImagePickerContext] = useState<'form' | 'media'>('form');
    const [showCategoryEditor, setShowCategoryEditor] = useState(false);
    const [editingCategory, setEditingCategory] = useState<ProcedureCategory | null>(null);
    const [managedCategories, setManagedCategories] = useState<ProcedureCategory[]>([]);
    const [addingProcedureName, setAddingProcedureName] = useState(false);
    const [newProcedureName, setNewProcedureName] = useState('');
    const [creatingProcedureName, setCreatingProcedureName] = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState<{
        show: boolean;
        category: string;
        subcategory?: string;
        displayName: string;
        procedureCount: number;
    } | null>(null);
    const [deletingCategory, setDeletingCategory] = useState(false);
    const [procedureDeleteConfirm, setProcedureDeleteConfirm] = useState<Procedure | null>(null);
    const [deletingProcedureId, setDeletingProcedureId] = useState<number | null>(null);
    const {
        subcategories: managedSubcategories,
        createSubcategory,
        updateSubcategory,
        deleteSubcategory,
        reorderSubcategories,
    } = useManagedSubcategories();
    const [categoryOrder, setCategoryOrder] = useState<string[]>([]);
    const [subcategoryOrder, setSubcategoryOrder] = useState<string[]>([]);
    const latestLoadRequestRef = useRef(0);

    const orderedManagedSubcategories = useMemo(
        () =>
            [...managedSubcategories]
                .filter((item) => item.name?.trim() && !item.is_deleted)
                .sort(
                    (left, right) =>
                        left.order_index - right.order_index ||
                        left.name.localeCompare(right.name, 'pl', { sensitivity: 'base' })
                ),
        [managedSubcategories]
    );

    const selectedManagedSubcategory = useMemo(() => {
        const current = formData.subcategory.trim().toLocaleLowerCase('pl-PL');
        if (!current) return null;
        return (
            orderedManagedSubcategories.find(
                (item) => item.name.trim().toLocaleLowerCase('pl-PL') === current
            ) ?? null
        );
    }, [formData.subcategory, orderedManagedSubcategories]);

    // Stable reference — never changes across renders; safe to list in useCallback deps.
    const loadData = useCallback(async () => {
        const loadRequestId = latestLoadRequestRef.current + 1;
        latestLoadRequestRef.current = loadRequestId;

        try {
            logger.debug('[ProceduresManager] Loading data...');

            // Critical path: keep manager responsive even when non-critical calls are slow.
            const [proceduresRes, categoriesRes] = await Promise.all([
                withTimeout(
                    adminApi.getProcedures({ activeOnly: true }),
                    CRITICAL_LOAD_TIMEOUT_MS,
                    'procedures'
                ),
                withTimeout(
                    adminApi.getProcedureCategoryStats(),
                    CRITICAL_LOAD_TIMEOUT_MS,
                    'procedure category stats'
                ),
            ]);
            if (latestLoadRequestRef.current !== loadRequestId) return;

            logger.log('[ProceduresManager] Procedures response:', proceduresRes);
            logger.log('[ProceduresManager] Procedures count:', proceduresRes.data?.length || 0);
            logger.log('[ProceduresManager] First procedure:', proceduresRes.data?.[0]);

            setProcedures(proceduresRes.data || []);
            persistedProcedureOrderRef.current = new Map(
                (proceduresRes.data || []).map((item) => [item.id, item.order_index ?? 0])
            );
            setPendingProcedureOrderUpdates({});
            setCategories(categoriesRes.data || []);

            // Expand all categories by default as soon as procedure data lands.
            const allCategories = new Set(
                (proceduresRes.data || []).map((p) => p.category || 'Inne')
            );
            logger.log('[ProceduresManager] Categories to expand:', Array.from(allCategories));
            setExpandedCategories(allCategories);
            setLoading(false);

            // Secondary data should never block initial manager rendering.
            const [staffRes, managedCategoriesRes] = await Promise.allSettled([
                withTimeout(adminApi.getStaff(false), SECONDARY_LOAD_TIMEOUT_MS, 'staff'),
                withTimeout(
                    adminApi.getProcedureCategories(false),
                    SECONDARY_LOAD_TIMEOUT_MS,
                    'managed procedure categories'
                ),
            ]);
            if (latestLoadRequestRef.current !== loadRequestId) return;

            if (staffRes.status === 'fulfilled') {
                setStaff(staffRes.value.data || []);
            } else {
                logger.warn('[ProceduresManager] Failed to load staff (non-blocking):', {
                    error:
                        staffRes.reason instanceof Error
                            ? staffRes.reason
                            : new Error(String(staffRes.reason)),
                });
                setStaff([]);
            }

            if (managedCategoriesRes.status === 'fulfilled') {
                setManagedCategories(managedCategoriesRes.value.data || []);
            } else {
                logger.warn(
                    '[ProceduresManager] Failed to load managed categories (non-blocking):',
                    {
                        error:
                            managedCategoriesRes.reason instanceof Error
                                ? managedCategoriesRes.reason
                                : new Error(String(managedCategoriesRes.reason)),
                    }
                );
                setManagedCategories([]);
            }

        } catch (error) {
            if (latestLoadRequestRef.current !== loadRequestId) return;
            logger.error('[ProceduresManager] Failed to load data:', {
                error: error instanceof Error ? error : new Error(String(error)),
            });
            if (error instanceof Error) {
                logger.error('[ProceduresManager] Error details:', {
                    error,
                    message: error.message,
                    stack: error.stack,
                });
            }
            setSaveStatus({
                type: 'error',
                message: 'Nie udało się załadować listy zabiegów. Spróbuj ponownie.',
            });
            setTimeout(() => setSaveStatus(null), 4000);
        } finally {
            if (latestLoadRequestRef.current === loadRequestId) {
                setLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        void loadData();
    }, [loadData]);

    const closeForm = () => {
        setShowForm(false);
        setSavedProcedureId(null);
        setSaveStatus(null);
    };

    const openProcedureEditor = (procedureId?: number) => {
        setDesignerModal({ open: false });
        closeForm();
        setEditorView({ show: true, procedureId });
    };

    const handleEdit = (procedure: Procedure) => {
        openProcedureEditor(procedure.id);
    };

    const handleNew = () => {
        openProcedureEditor();
    };

    const handleOptimisticDesignerChange = ({
        mode,
        procedure,
    }: {
        mode: 'create' | 'update';
        procedure: Procedure;
    }) => {
        const previous = procedures;

        if (mode === 'create') {
            setProcedures((prev) => [procedure, ...prev]);
        } else {
            setProcedures((prev) =>
                prev.map((item) => (item.id === procedure.id ? { ...item, ...procedure } : item))
            );
        }

        return () => setProcedures(previous);
    };

    const handleDesignerPersisted = (persisted: Procedure) => {
        setProcedures((prev) => {
            const hasExisting = prev.some((item) => item.id === persisted.id);

            if (hasExisting) {
                return prev.map((item) => (item.id === persisted.id ? persisted : item));
            }

            const withoutOptimistic = prev.filter(
                (item) => !(item.id < 0 && item.name.trim() === persisted.name.trim())
            );

            return [persisted, ...withoutOptimistic];
        });

        setSaveStatus({
            type: 'success',
            message: persisted.id ? 'Zabieg zapisany w nowym edytorze' : 'Zabieg utworzony',
        });
        setTimeout(() => setSaveStatus(null), 4000);
    };

    const handleManageStaff = (procedure: Procedure) => {
        setSelectedProcedure(procedure);
        setSelectedStaffIds(ensureArray(procedure.assigned_staff_ids ?? procedure.staff_ids));
        setShowStaffModal(true);
    };

    const handleSaveStaff = async () => {
        if (!selectedProcedure) return;

        try {
            await adminApi.assignStaffToProcedure(
                selectedProcedure.id,
                ensureArray(selectedStaffIds)
            );
            setShowStaffModal(false);
            void loadData();
        } catch (error) {
            logger.error('Failed to assign staff', { error });
            alert('Nie udało się przypisać personelu');
        }
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleCreateManagedSubcategory = useCallback(
        async (name: string) => {
            const created = await createSubcategory({ name, is_visible: true });
            setFormData((prev) => ({ ...prev, subcategory: created?.name ?? name }));
        },
        [createSubcategory]
    );

    const handleEditManagedSubcategory = useCallback(
        async (id: number, name: string) => {
            const updated = await updateSubcategory(id, { name, is_visible: true });
            setFormData((prev) => ({ ...prev, subcategory: updated?.name ?? name }));
        },
        [updateSubcategory]
    );

    const handleDeleteManagedSubcategory = useCallback(
        async (id: number) => {
            await deleteSubcategory(id);
            setFormData((prev) => ({ ...prev, subcategory: '' }));
        },
        [deleteSubcategory]
    );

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
            data.append('duration_minutes', String(formData.duration_minutes));
            const durationDisplay =
                formData.procedure_duration_display.trim() ||
                `${formData.duration_minutes} min`;
            data.append(
                'treatment',
                JSON.stringify({
                    locale: 'pl' as const,
                    duration: durationDisplay,
                })
            );
            data.append('staff_ids', JSON.stringify(formData.staff_ids));
            data.append('is_active', formData.is_active ? 'true' : 'false');
            data.append('is_featured', formData.is_featured ? 'true' : 'false');

            const resolvedSlug = (procedureSlug.trim() || generateSeoSlug(formData.name)).trim();
            if (resolvedSlug) {
                data.append('slug', resolvedSlug);
                if (!procedureSlug.trim()) {
                    setProcedureSlug(resolvedSlug);
                }
            }

            // SEO fields
            const seoAnalysis = analyzeSeo({
                name: formData.name,
                seoTitle: seoData.seo_title,
                seoDescription: seoData.seo_description,
                seoKeywords: seoData.seo_keywords,
                slug: procedureSlug,
                canonicalUrl: seoData.canonical_url,
                ogTitle: seoData.og_title,
                ogDescription: seoData.og_description,
                imageAlt: seoData.image_alt,
                hasImage: Boolean(imagePreview),
                description: formData.description,
            });
            data.append('seo_title', seoData.seo_title);
            data.append('seo_description', seoData.seo_description);
            data.append('seo_keywords', seoData.seo_keywords);
            data.append(
                'canonical_url',
                seoData.canonical_url || (resolvedSlug ? `/zabiegi/${resolvedSlug}` : '')
            );
            data.append('og_title', seoData.og_title);
            data.append('og_description', seoData.og_description);
            data.append('og_image_alt', seoData.og_image_alt);
            data.append('image_alt', seoData.image_alt);
            data.append('schema_markup', seoData.schema_markup);
            data.append('seo_score', String(seoAnalysis.overall.score));

            // If there's a new image file, upload it first and get the URL
            if (imageFile) {
                try {
                    const uploadResult = await adminApi.uploadImage(imageFile, 'procedure');
                    logger.debug('Procedure image upload result', { uploadResult });
                    if (uploadResult.success && uploadResult.data?.url) {
                        data.append('image_url', uploadResult.data.url);
                    } else {
                        logger.warn('Procedure image upload may have failed', { uploadResult });
                    }
                } catch (uploadError) {
                    logger.error('Procedure image upload failed', { error: uploadError });
                    // Continue without image - it's optional
                }
            } else if (imagePreview) {
                // Image selected from library (URL, not a File upload)
                data.append('image_url', imagePreview);
            }

            let savedProcedure: Procedure | null = null;

            if (editingProcedure) {
                const result = await adminApi.updateProcedure(editingProcedure.id, data);
                if (!result.success || !result.data) {
                    throw new Error(result.error || 'Nie udało się zaktualizować zabiegu');
                }
                savedProcedure = result.data;
                invalidateProcedureNameCache();
                // Optimistically update the local list so changes are visible immediately
                setProcedures((prev) =>
                    prev.map((p) => (p.id === savedProcedure!.id ? savedProcedure! : p))
                );
            } else {
                const result = await adminApi.createProcedure(data);
                if (!result.success || !result.data) {
                    throw new Error(result.error || 'Nie udało się utworzyć zabiegu');
                }
                savedProcedure = result.data;
                invalidateProcedureNameCache();
                // Add new procedure so it appears in the current list instantly
                setProcedures((prev) => [...prev, savedProcedure!]);
                // Keep form open so user can immediately add translations
                setSavedProcedureId(savedProcedure.id);
            }

            if (editingProcedure) {
                setShowForm(false);
            }
            setSaveStatus({
                type: 'success',
                message: editingProcedure ? 'Zabieg zaktualizowany' : 'Zabieg zapisany — dodaj tłumaczenia poniżej',
            });
            if (editingProcedure) {
                setTimeout(() => setSaveStatus(null), 4000);
            }
        } catch (error) {
            logger.error('Failed to save procedure:', {
                error: error instanceof Error ? error : new Error(String(error)),
            });
            setSaveStatus({ type: 'error', message: 'Nie udało się zapisać zabiegu' });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: number) => {
        try {
            setDeletingProcedureId(id);
            const result = await adminApi.deleteProcedure(id);
            if (!result.success) {
                throw new Error(result.error || 'Nie udało się usunąć zabiegu');
            }
            invalidateProcedureNameCache();
            void loadData();
            setSaveStatus({ type: 'success', message: 'Zabieg usunięty' });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error) {
            logger.error('Failed to delete procedure', { error });
            const errorMessage =
                error instanceof Error ? error.message : 'Nie udało się usunąć zabiegu';
            setSaveStatus({ type: 'error', message: errorMessage });
        } finally {
            setDeletingProcedureId(null);
            setProcedureDeleteConfirm(null);
        }
    };

    const handleBulkDelete = async () => {
        if (selectedProcedureIds.length === 0) return;
        // Capture before any state change so the success message is correct
        const deletedCount = selectedProcedureIds.length;
        if (!confirm(`Czy na pewno chcesz usunąć ${deletedCount} zabiegów?`)) return;

        try {
            const result = await adminApi.bulkDeleteProcedures(selectedProcedureIds);
            if (!result.success) {
                throw new Error(result.error || 'Nie udało się usunąć zabiegów');
            }
            invalidateProcedureNameCache();
            setSelectedProcedureIds([]);
            void loadData();
            setSaveStatus({
                type: 'success',
                message: `Usunięto ${deletedCount} zabiegów`,
            });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error) {
            logger.error('Failed to bulk delete procedures', { error });
            const errorMessage =
                error instanceof Error ? error.message : 'Nie udało się usunąć zabiegów';
            setSaveStatus({ type: 'error', message: errorMessage });
        }
    };

    const handleDeleteCategory = (category: string, subcategory?: string) => {
        const displayName = subcategory ? `${category} > ${subcategory}` : category;
        // Count procedures in this category/subcategory from the current data
        const count = procedures.filter((p) => {
            if (subcategory) {
                return p.category === category && p.subcategory === subcategory;
            }
            return p.category === category;
        }).length;

        setDeleteConfirm({
            show: true,
            category,
            subcategory,
            displayName,
            procedureCount: count,
        });
    };

    const confirmDeleteCategory = async () => {
        if (!deleteConfirm) return;

        setDeletingCategory(true);
        try {
            await adminApi.deleteCategory(deleteConfirm.category, deleteConfirm.subcategory);
            setDeleteConfirm(null);
            void loadData();
            setSaveStatus({
                type: 'success',
                message: `Usunięto kategorię "${deleteConfirm.displayName}"`,
            });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error) {
            logger.error('Failed to delete category', { error });
            const errorMessage =
                error instanceof Error ? error.message : 'Nie udało się usunąć kategorii';
            setSaveStatus({ type: 'error', message: errorMessage });
        } finally {
            setDeletingCategory(false);
        }
    };

    const handleEditCategory = (categoryName: string) => {
        const category = managedCategories.find((c) => c.name === categoryName);
        setEditingCategory(category || null);
        setShowCategoryEditor(true);
    };

    const handleNewCategory = () => {
        setEditingCategory(null);
        setShowCategoryEditor(true);
    };

    const handleCategoryEditorClose = () => {
        setShowCategoryEditor(false);
        setEditingCategory(null);
    };

    const handleCategoryEditorSave = () => {
        invalidateProcedureCategoryCache();
        void loadData();
        setSaveStatus({ type: 'success', message: 'Kategoria zapisana' });
        setTimeout(() => setSaveStatus(null), 4000);
    };

    const handleMediaUpload = (procedure: Procedure) => {
        openProcedureEditor(procedure.id);
    };

    const handleInlineCreateProcedureName = async () => {
        const trimmed = newProcedureName.trim();
        if (!trimmed) return;

        setCreatingProcedureName(true);
        try {
            await adminApi.createManagedProcedureName(trimmed);
            invalidateProcedureNameCache();
            setFormData((prev) => ({ ...prev, name: trimmed }));
            setNewProcedureName('');
            setAddingProcedureName(false);
        } catch (error) {
            logger.error('Failed to create managed procedure name', { error });
            const errorMessage =
                error instanceof Error ? error.message : 'Nie udało się dodać nazwy zabiegu';
            setSaveStatus({ type: 'error', message: errorMessage });
        } finally {
            setCreatingProcedureName(false);
        }
    };

    const handleImagePickerSelect = (imageUrl: string) => {
        if (imagePickerContext === 'form') {
            setImageFile(null);
            setImagePreview(imageUrl);
        }
        setShowImagePicker(false);
    };

    const toggleSelectProcedure = (id: number) => {
        setSelectedProcedureIds((prev) =>
            prev.includes(id) ? prev.filter((pid) => pid !== id) : [...prev, id]
        );
    };

    const toggleCategory = (category: string) => {
        setExpandedCategories((prev) => {
            const next = new Set(prev);
            if (next.has(category)) {
                next.delete(category);
            } else {
                next.add(category);
            }
            return next;
        });
    };

    useEffect(() => {
        const managedNames = [...managedCategories]
            .filter((item) => item.name?.trim())
            .sort(
                (left, right) =>
                    left.order_index - right.order_index ||
                    left.name.localeCompare(right.name, 'pl', { sensitivity: 'base' })
            )
            .map((item) => item.name.trim());
        const existing = new Set(managedNames.map((name) => name.toLocaleLowerCase('pl-PL')));
        const fromProcedures = procedures
            .map((procedure) => procedure.category?.trim())
            .filter((name): name is string => Boolean(name))
            .filter((name) => !existing.has(name.toLocaleLowerCase('pl-PL')))
            .sort((a, b) => a.localeCompare(b, 'pl', { sensitivity: 'base' }));
        const preferred = [...managedNames, ...fromProcedures];
        setCategoryOrder((prev) => mergeOrderedNames(prev, preferred));
    }, [managedCategories, procedures]);

    useEffect(() => {
        const ordered = orderedManagedSubcategories.map((item) => item.name.trim());
        const managedSet = new Set(ordered.map((name) => name.toLocaleLowerCase('pl-PL')));
        const fromProcedures = procedures
            .map((procedure) => procedure.subcategory?.trim())
            .filter((name): name is string => Boolean(name))
            .filter((name) => !managedSet.has(name.toLocaleLowerCase('pl-PL')))
            .sort((a, b) => a.localeCompare(b, 'pl', { sensitivity: 'base' }));
        const preferred = ['Ogólne', ...ordered, ...fromProcedures];
        setSubcategoryOrder((prev) => {
            const merged = mergeOrderedNames(prev, preferred).filter(
                (name) => normalizeOrderKey(name) !== normalizeOrderKey('Ogólne')
            );
            return ['Ogólne', ...merged];
        });
    }, [orderedManagedSubcategories, procedures]);

    const handleCategoryDragEnd = useCallback(
        async (event: DragEndEvent) => {
            const { active, over } = event;
            if (!over || active.id === over.id) return;

            const oldIndex = categoryOrder.indexOf(String(active.id));
            const newIndex = categoryOrder.indexOf(String(over.id));
            if (oldIndex === -1 || newIndex === -1) return;

            // Optimistic update — immediately reflects in UI
            const next = [...categoryOrder];
            const [moved] = next.splice(oldIndex, 1);
            next.splice(newIndex, 0, moved);
            setCategoryOrder(next);

            const managedMap = new Map(
                managedCategories.map(
                    (item) => [item.name.toLocaleLowerCase('pl-PL'), item.id] as const
                )
            );
            const orderedIds = next
                .map((name) => managedMap.get(name.toLocaleLowerCase('pl-PL')))
                .filter((id): id is number => typeof id === 'number');

            if (orderedIds.length > 0) {
                try {
                    await adminApi.reorderManagedCategories(orderedIds);
                    void loadData();
                } catch {
                    // Roll back optimistic update on failure
                    setCategoryOrder((prev) => {
                        const reverted = [...prev];
                        const [back] = reverted.splice(newIndex, 1);
                        reverted.splice(oldIndex, 0, back);
                        return reverted;
                    });
                    setSaveStatus({
                        type: 'error',
                        message: 'Nie udało się zapisać kolejności kategorii',
                    });
                    setTimeout(() => setSaveStatus(null), 4000);
                }
            }
        },
        [categoryOrder, managedCategories, loadData]
    );

    const handleSubcategoryDragEnd = useCallback(
        async (event: DragEndEvent) => {
            const { active, over } = event;
            if (!over || active.id === over.id) return;

            const oldIndex = subcategoryOrder.indexOf(String(active.id));
            const newIndex = subcategoryOrder.indexOf(String(over.id));
            if (oldIndex === -1 || newIndex === -1) return;

            // Optimistic update
            const next = [...subcategoryOrder];
            const [moved] = next.splice(oldIndex, 1);
            next.splice(newIndex, 0, moved);
            setSubcategoryOrder(next);

            const managedByName = new Map(
                orderedManagedSubcategories.map((item) => [
                    item.name.toLocaleLowerCase('pl-PL'),
                    item.id,
                ] as const)
            );
            const ids = next
                .map((name) => managedByName.get(name.toLocaleLowerCase('pl-PL')))
                .filter((id): id is number => typeof id === 'number');
            if (ids.length > 0) {
                try {
                    await reorderSubcategories(ids);
                    void loadData();
                } catch {
                    // Roll back
                    setSubcategoryOrder((prev) => {
                        const reverted = [...prev];
                        const [back] = reverted.splice(newIndex, 1);
                        reverted.splice(oldIndex, 0, back);
                        return reverted;
                    });
                    setSaveStatus({
                        type: 'error',
                        message: 'Nie udało się zapisać kolejności podkategorii',
                    });
                    setTimeout(() => setSaveStatus(null), 4000);
                }
            }
        },
        [orderedManagedSubcategories, reorderSubcategories, subcategoryOrder, loadData]
    );

    // Ref so drag handler always reads the latest procedures without being recreated on every
    // render — prevents DnD context instability when procedures state changes.
    const proceduresRef = useRef(procedures);
    proceduresRef.current = procedures;
    const persistedProcedureOrderRef = useRef<Map<number, number>>(new Map());

    const handleSaveProcedureOrder = useCallback(async () => {
        const items = Object.entries(pendingProcedureOrderUpdates).map(([id, orderIndex]) => ({
            id: Number(id),
            order_index: orderIndex,
        }));
        if (items.length === 0) return;

        setSaving(true);
        try {
            await adminApi.reorderProcedures(items);
            setSaveStatus({ type: 'success', message: 'Kolejność zabiegów zapisana' });
            setTimeout(() => setSaveStatus(null), 4000);
            await loadData();
        } catch {
            setSaveStatus({
                type: 'error',
                message: 'Nie udało się zapisać kolejności zabiegów',
            });
            setTimeout(() => setSaveStatus(null), 4000);
        } finally {
            setSaving(false);
        }
    }, [loadData, pendingProcedureOrderUpdates]);

    const handleDiscardProcedureOrder = useCallback(() => {
        setPendingProcedureOrderUpdates({});
        void loadData();
    }, [loadData]);

    const handleProcedureDragEnd = useCallback(
        (category: string, subcategory: string, event: DragEndEvent) => {
            const { active, over } = event;
            if (!over || active.id === over.id) return;

            const currentProcedures = proceduresRef.current;
            const scoped = currentProcedures.filter(
                (item) =>
                    (item.category || 'Inne') === category &&
                    (item.subcategory || 'Ogólne') === subcategory
            );
            const oldIndex = scoped.findIndex((item) => item.id === active.id);
            const newIndex = scoped.findIndex((item) => item.id === over.id);
            if (oldIndex === -1 || newIndex === -1) return;

            const reordered = [...scoped];
            const [moved] = reordered.splice(oldIndex, 1);
            reordered.splice(newIndex, 0, moved);

            // Correct optimistic update: assign new order_index values so the sort
            // function in filteredProcedures reflects the new order immediately.
            // The previous implementation only swapped item references without
            // updating order_index, so the sort reverted them instantly.
            const newOrderMap = new Map(reordered.map((item, index) => [item.id, index]));
            setProcedures((prev) =>
                prev.map((item) => {
                    const newIdx = newOrderMap.get(item.id);
                    if (newIdx === undefined) return item;
                    return { ...item, order_index: newIdx };
                })
            );
            setPendingProcedureOrderUpdates((prev) => {
                const next = { ...prev };
                for (let index = 0; index < reordered.length; index += 1) {
                    const item = reordered[index];
                    const persisted = persistedProcedureOrderRef.current.get(item.id) ?? 0;
                    if (persisted === index) {
                        delete next[item.id];
                    } else {
                        next[item.id] = index;
                    }
                }
                return next;
            });
        },
        // procedures read via ref — stable callback that doesn't recreate on every render.
        []
    );

    const categoryPosition = new Map(
        categoryOrder.map((name, index) => [name.toLocaleLowerCase('pl-PL'), index] as const)
    );
    const subcategoryPosition = new Map(
        subcategoryOrder.map((name, index) => [name.toLocaleLowerCase('pl-PL'), index] as const)
    );

    const filteredProcedures = procedures
        .filter((p) => {
            const matchesSearch =
                !deferredSearchQuery ||
                p.name.toLowerCase().includes(deferredSearchQuery.toLowerCase()) ||
                p.description?.toLowerCase().includes(deferredSearchQuery.toLowerCase());
            const matchesCategory = !categoryFilter || p.category === categoryFilter;
            return matchesSearch && matchesCategory;
        })
        .sort((a, b) => {
            const categoryA = (a.category || 'Inne').trim();
            const categoryB = (b.category || 'Inne').trim();
            const categoryOrderA =
                categoryPosition.get(categoryA.toLocaleLowerCase('pl-PL')) ?? Number.MAX_SAFE_INTEGER;
            const categoryOrderB =
                categoryPosition.get(categoryB.toLocaleLowerCase('pl-PL')) ?? Number.MAX_SAFE_INTEGER;
            if (categoryOrderA !== categoryOrderB) {
                return categoryOrderA - categoryOrderB;
            }
            if (categoryA !== categoryB) {
                return categoryA.localeCompare(categoryB, 'pl', { sensitivity: 'base' });
            }

            const subA = (a.subcategory || 'Ogólne').trim();
            const subB = (b.subcategory || 'Ogólne').trim();
            const subOrderA =
                subcategoryPosition.get(subA.toLocaleLowerCase('pl-PL')) ?? Number.MAX_SAFE_INTEGER;
            const subOrderB =
                subcategoryPosition.get(subB.toLocaleLowerCase('pl-PL')) ?? Number.MAX_SAFE_INTEGER;
            if (subOrderA !== subOrderB) {
                return subOrderA - subOrderB;
            }
            if (subA !== subB) {
                return subA.localeCompare(subB, 'pl', { sensitivity: 'base' });
            }

            const orderA = a.order_index ?? Number.MAX_SAFE_INTEGER;
            const orderB = b.order_index ?? Number.MAX_SAFE_INTEGER;
            if (orderA !== orderB) {
                return orderA - orderB;
            }

            return a.name.toLowerCase().localeCompare(b.name.toLowerCase(), 'pl', {
                sensitivity: 'base',
            });
        });

    const toggleSelectAll = () => {
        if (selectedProcedureIds.length === filteredProcedures.length) {
            setSelectedProcedureIds([]);
        } else {
            setSelectedProcedureIds(filteredProcedures.map((p) => p.id));
        }
    };

    const groupedProcedures = filteredProcedures.reduce(
        (acc, procedure) => {
            const category = procedure.category || 'Inne';
            if (!acc[category]) acc[category] = {};
            const subcategory = procedure.subcategory || 'Ogólne';
            if (!acc[category][subcategory]) acc[category][subcategory] = [];
            acc[category][subcategory].push(procedure);
            return acc;
        },
        {} as Record<string, Record<string, Procedure[]>>
    );

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );
    const orderedCategories = categoryOrder
        .filter((category) => groupedProcedures[category])
        .map((category) => [category, groupedProcedures[category]] as const);

    if (loading) {
        return (
            <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]"></div>
            </div>
        );
    }

    // Show full editor if editorView is active
    if (editorView.show) {
        return (
            <ProcedureEditor
                procedureId={editorView.procedureId}
                onBack={() => setEditorView({ show: false })}
                onSave={() => void loadData()}
            />
        );
    }

    return (
        <div>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
                <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-[#1A2332]">
                        Zarządzanie zabiegami
                    </h2>
                    {selectedProcedureIds.length > 0 && (
                        <p className="text-sm text-[#1D5394] mt-1">
                            Zaznaczono: {selectedProcedureIds.length}
                        </p>
                    )}
                </div>
                <div className="flex flex-wrap gap-2">
                    {selectedProcedureIds.length > 0 && (
                        <button
                            onClick={handleBulkDelete}
                            className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-red-50 text-red-700 rounded-lg hover:bg-red-200 transition-colors text-sm sm:text-base"
                        >
                            <Trash2 size={18} /> Usuń zaznaczone ({selectedProcedureIds.length})
                        </button>
                    )}
                    <button
                        onClick={toggleSelectAll}
                        className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-[#F0F4F8] text-[#5A6A7E] rounded-lg hover:bg-[#E8ECF0] transition-colors text-sm sm:text-base"
                    >
                        {selectedProcedureIds.length === filteredProcedures.length &&
                        filteredProcedures.length > 0 ? (
                            <>
                                <CheckSquare size={18} /> Odznacz wszystkie
                            </>
                        ) : (
                            <>
                                <Square size={18} /> Zaznacz wszystkie
                            </>
                        )}
                    </button>
                    <button
                        onClick={handleNewCategory}
                        className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-[#EAF1FB] text-indigo-700 rounded-lg hover:bg-indigo-200 transition-colors text-sm sm:text-base"
                        title="Dodaj nową kategorię z ikoną i tłem"
                    >
                        <Plus size={18} /> Kategoria
                    </button>
                    <button
                        onClick={() => openProcedureEditor()}
                        className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-[#EAF1FB] text-[#1D5394] rounded-lg hover:bg-[#D6E5F8] transition-colors text-sm sm:text-base"
                    >
                        <FileEdit size={18} /> <span className="hidden sm:inline">Pełny</span>{' '}
                        Edytor
                    </button>
                    <button
                        onClick={handleNew}
                        className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors text-sm sm:text-base"
                    >
                        <Plus size={18} /> Zabieg
                    </button>
                </div>
            </div>

            {Object.keys(pendingProcedureOrderUpdates).length > 0 && (
                <div className="mb-4 rounded-xl border border-[#F0D080] bg-[#FFFBF0] px-4 py-3">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm text-[#7A5800]">
                            Kolejnosc po DnD nie jest jeszcze zapisana.
                        </p>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleDiscardProcedureOrder}
                                disabled={saving}
                                className="px-3 py-1.5 text-sm text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg disabled:opacity-50"
                            >
                                Odrzuc zmiany
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleSaveProcedureOrder()}
                                disabled={saving}
                                className="inline-flex items-center gap-2 rounded-lg bg-[#1D5394] px-4 py-1.5 text-sm text-white hover:bg-[#174680] disabled:opacity-50"
                            >
                                {saving ? 'Zapisywanie...' : 'Zapisz kolejnosc'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Search and Filter */}
            <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-3 sm:p-4 mb-6 flex flex-col sm:flex-row gap-3 sm:gap-4">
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
                        {managedCategories.map((cat) => (
                            <option key={cat.id} value={cat.name}>
                                {cat.name}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <p className="mb-6 rounded-xl border border-[#DDE2E8] bg-[#F9FBFD] px-4 py-3 text-sm text-[#5A6A7E]">
                Upload wideo i zdjęć: kliknij przycisk "Media: zdjęcia i wideo" na karcie zabiegu
                lub wybierz tę samą opcję z menu akcji.
            </p>

            {/* Procedures by Category */}
            <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={(event) => void handleCategoryDragEnd(event)}
            >
                <SortableContext
                    items={orderedCategories.map(([category]) => category)}
                    strategy={verticalListSortingStrategy}
                >
                    {orderedCategories.map(([category, subcategories]) => (
                <div key={category} className="mb-6">
                    <div className="flex items-center gap-2 mb-2">
                        <SortableDragHandle
                            id={category}
                            label={`Przeciągnij aby zmienić kolejność kategorii ${category}`}
                        />
                        <button
                            onClick={() => toggleCategory(category)}
                            className="flex items-center gap-2 flex-1 text-left p-3 bg-[#F0F4F8] hover:bg-[#E8ECF0] rounded-lg transition-colors"
                        >
                            {expandedCategories.has(category) ? (
                                <ChevronDown size={20} />
                            ) : (
                                <ChevronRight size={20} />
                            )}
                            <span className="font-semibold text-[#1A2332]">{category}</span>
                            <span className="text-sm text-[#5A6A7E]">
                                ({Object.values(subcategories).flat().length} zabiegów)
                            </span>
                        </button>
                        <ActionMenu
                            ariaLabel={`Akcje dla kategorii ${category}`}
                            items={[
                                {
                                    key: 'edit-category',
                                    label: 'Edytuj kategorię',
                                    onSelect: () => handleEditCategory(category),
                                    icon: <Edit2 size={14} />,
                                },
                                {
                                    key: 'delete-category',
                                    label: 'Usuń kategorię',
                                    onSelect: () => handleDeleteCategory(category),
                                    icon: <FolderX size={14} />,
                                    tone: 'danger',
                                },
                            ]}
                        />
                    </div>

                    {expandedCategories.has(category) && (
                        <div className="ml-4 space-y-4">
                            <DndContext
                                sensors={sensors}
                                collisionDetection={closestCenter}
                                onDragEnd={(event) => void handleSubcategoryDragEnd(event)}
                            >
                                <SortableContext
                                    items={subcategoryOrder.filter((name) => subcategories[name])}
                                    strategy={verticalListSortingStrategy}
                                >
                                    {subcategoryOrder
                                        .filter((name) => subcategories[name])
                                        .map((subcategory) => {
                                            const subcategoryProcedures = subcategories[subcategory];
                                            return (
                                    <div key={subcategory}>
                                        {subcategory !== 'Ogólne' && (
                                            <div className="flex items-center justify-between mb-2 ml-2">
                                                <div className="flex items-center gap-2">
                                                    <SortableDragHandle
                                                        id={subcategory}
                                                        label={`Przeciągnij aby zmienić kolejność podkategorii ${subcategory}`}
                                                    />
                                                    <h4 className="text-sm font-medium text-[#5A6A7E]">
                                                        {subcategory}
                                                    </h4>
                                                </div>
                                                <ActionMenu
                                                    ariaLabel={`Akcje dla podkategorii ${subcategory}`}
                                                    items={[
                                                        {
                                                            key: 'delete-subcategory',
                                                            label: 'Usuń podkategorię',
                                                            onSelect: () =>
                                                                handleDeleteCategory(
                                                                    category,
                                                                    subcategory
                                                                ),
                                                            icon: <FolderX size={14} />,
                                                            tone: 'danger',
                                                        },
                                                    ]}
                                                    triggerClassName="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                                                />
                                            </div>
                                        )}
                                        <DndContext
                                            sensors={sensors}
                                            collisionDetection={closestCenter}
                                            onDragEnd={(event) =>
                                                void handleProcedureDragEnd(
                                                    category,
                                                    subcategory,
                                                    event
                                                )
                                            }
                                        >
                                            <SortableContext
                                                items={subcategoryProcedures.map(
                                                    (procedure) => procedure.id
                                                )}
                                                strategy={verticalListSortingStrategy}
                                            >
                                                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-2.5 sm:gap-3">
                                                    {subcategoryProcedures.map((procedure) => (
                                                <div
                                                    key={procedure.id}
                                                    className="bg-white rounded-md shadow-[0_1px_4px_rgba(45,65,90,0.08)] hover:shadow-[0_2px_8px_rgba(45,65,90,0.14)] transition-all border border-[#E8ECF0] group flex flex-col overflow-hidden relative"
                                                >
                                                    <div className="absolute top-2 right-2 z-10">
                                                        <SortableDragHandle
                                                            id={procedure.id}
                                                            label={`Przeciągnij aby zmienić kolejność zabiegu ${procedure.name}`}
                                                        />
                                                    </div>
                                                    {/* Selection Checkbox */}
                                                    <div className="absolute top-2 left-2 z-10">
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                toggleSelectProcedure(procedure.id);
                                                            }}
                                                            className="p-1 bg-white/90 backdrop-blur-sm rounded-md shadow-sm hover:bg-white transition-colors"
                                                        >
                                                            {selectedProcedureIds.includes(
                                                                procedure.id
                                                            ) ? (
                                                                <CheckSquare
                                                                    size={15}
                                                                    className="text-[#1D5394]"
                                                                />
                                                            ) : (
                                                                <Square
                                                                    size={15}
                                                                    className="text-[#8FA0B4]"
                                                                />
                                                            )}
                                                        </button>
                                                    </div>
                                                    {/* Card Image Area */}
                                                    <div
                                                        onClick={() =>
                                                            openProcedureEditor(procedure.id)
                                                        }
                                                        className="aspect-[4/3] bg-[#F0F4F8] relative overflow-hidden cursor-pointer"
                                                    >
                                                        {procedure.image_url ? (
                                                            <Image
                                                                src={procedure.image_url}
                                                                alt={procedure.name}
                                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                                fill
                                                                sizes="(max-width: 768px) 100vw, 33vw"
                                                                unoptimized
                                                            />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center text-[#8FA0B4]">
                                                                <ImageIcon
                                                                    size={34}
                                                                    strokeWidth={1}
                                                                />
                                                            </div>
                                                        )}
                                                        <div className="absolute top-2 right-2 flex items-center gap-1.5">
                                                            {procedure.is_featured && (
                                                                <span className="px-1.5 py-0.5 text-[10px] font-medium rounded-full backdrop-blur-md bg-amber-500/10 text-amber-700 border border-amber-200">
                                                                    Wyróżniony
                                                                </span>
                                                            )}
                                                            <span
                                                                className={`px-1.5 py-0.5 text-[10px] font-medium rounded-full backdrop-blur-md ${procedure.is_active ? 'bg-green-500/10 text-green-700 border border-green-200' : 'bg-[#F7F9FB]/80 text-[#5A6A7E] border border-[#DDE2E8]'}`}
                                                            >
                                                                {procedure.is_active
                                                                    ? 'Aktywny'
                                                                    : 'Wersja robocza'}
                                                            </span>
                                                            <ActionMenu
                                                                ariaLabel={`Akcje dla zabiegu ${procedure.name}`}
                                                                items={[
                                                                    {
                                                                        key: 'full-editor',
                                                                        label: 'Pełny edytor',
                                                                        onSelect: () =>
                                                                            openProcedureEditor(
                                                                                procedure.id
                                                                            ),
                                                                        icon: (
                                                                            <FileEdit size={14} />
                                                                        ),
                                                                    },
                                                                    {
                                                                        key: 'quick-edit',
                                                                        label: 'Edytuj',
                                                                        onSelect: () =>
                                                                            handleEdit(procedure),
                                                                        icon: <Edit2 size={14} />,
                                                                    },
                                                                    {
                                                                        key: 'upload-card',
                                                                        label: 'Media: zdjęcia i wideo',
                                                                        onSelect: () =>
                                                                            handleMediaUpload(
                                                                                procedure
                                                                            ),
                                                                        icon: (
                                                                            <ImageIcon size={14} />
                                                                        ),
                                                                    },
                                                                    {
                                                                        key: 'manage-staff',
                                                                        label: 'Przypisz personel',
                                                                        onSelect: () =>
                                                                            handleManageStaff(
                                                                                procedure
                                                                            ),
                                                                        icon: <Users size={14} />,
                                                                    },
                                                                    {
                                                                        key: 'delete',
                                                                        label: 'Usuń zabieg',
                                                                        onSelect: () =>
                                                                            setProcedureDeleteConfirm(
                                                                                procedure
                                                                            ),
                                                                        icon: <Trash2 size={14} />,
                                                                        tone: 'danger',
                                                                    },
                                                                ]}
                                                                triggerClassName="rounded-md bg-white/90 p-1 text-[#5A6A7E] shadow-sm backdrop-blur-sm hover:bg-white"
                                                            />
                                                        </div>
                                                    </div>

                                                    {/* Card Content */}
                                                    <div
                                                        onClick={() =>
                                                            openProcedureEditor(procedure.id)
                                                        }
                                                        className="p-3 flex-1 flex flex-col cursor-pointer"
                                                    >
                                                        <h4 className="font-semibold text-sm text-[#1A2332] mb-1.5 line-clamp-2 leading-tight group-hover:text-[#1D5394] transition-colors min-h-[2.4rem]">
                                                            {procedure.name}
                                                        </h4>

                                                        <p className="text-xs text-[#5A6A7E] line-clamp-2 mb-2.5 flex-1 leading-snug">
                                                            {procedure.description || 'Brak opisu'}
                                                        </p>

                                                        {(procedure.preparations ||
                                                            procedure.contraindications ||
                                                            procedure.adverse_events) && (
                                                            <div className="space-y-0.5 mb-2">
                                                                {procedure.preparations && (
                                                                    <p className="text-[11px] text-[#5A6A7E] line-clamp-1">
                                                                        <span className="font-semibold">
                                                                            Przygotowania:
                                                                        </span>{' '}
                                                                        {procedure.preparations}
                                                                    </p>
                                                                )}
                                                                {procedure.contraindications && (
                                                                    <p className="text-[11px] text-[#5A6A7E] line-clamp-1">
                                                                        <span className="font-semibold">
                                                                            Przeciwwskazania:
                                                                        </span>{' '}
                                                                        {
                                                                            procedure.contraindications
                                                                        }
                                                                    </p>
                                                                )}
                                                                {procedure.adverse_events && (
                                                                    <p className="text-[11px] text-[#5A6A7E] line-clamp-1">
                                                                        <span className="font-semibold">
                                                                            Zdarzenia:
                                                                        </span>{' '}
                                                                        {procedure.adverse_events}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        )}

                                                        <div className="flex items-center justify-between pt-2.5 border-t border-[#E8ECF0] mt-auto">
                                                            <div className="flex items-center gap-2.5 text-[11px] text-[#5A6A7E]">
                                                                <span
                                                                    className="flex items-center gap-1"
                                                                    title="Liczba kroków"
                                                                >
                                                                    <Layers
                                                                        size={13}
                                                                        className="text-[#8FA0B4]"
                                                                    />
                                                                    {procedure.step_count || 0}{' '}
                                                                    kroków
                                                                </span>
                                                                <span className="flex items-center gap-1">
                                                                    <Clock
                                                                        size={13}
                                                                        className="text-[#8FA0B4]"
                                                                    />
                                                                    {procedure.duration_minutes} min
                                                                </span>
                                                            </div>
                                                            <button
                                                                type="button"
                                                                onClick={(event) => {
                                                                    event.stopPropagation();
                                                                    handleMediaUpload(procedure);
                                                                }}
                                                                className="inline-flex items-center gap-1 rounded-md border border-[#DDE2E8] bg-white px-2 py-1 text-[11px] font-medium text-[#1D5394] transition-colors hover:bg-[#F4F7FA]"
                                                                aria-label={`Otwórz media dla zabiegu ${procedure.name}`}
                                                            >
                                                                <Film size={12} />
                                                                Media
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                                </div>
                                            </SortableContext>
                                        </DndContext>
                                    </div>
                                        );
                                        })}
                                </SortableContext>
                            </DndContext>
                        </div>
                    )}
                </div>
                    ))}
                </SortableContext>
            </DndContext>

            {filteredProcedures.length === 0 && (
                <div className="text-center py-12 text-[#5A6A7E]">
                    {searchQuery || categoryFilter
                        ? 'Brak wyników dla podanych filtrów'
                        : 'Brak zabiegów. Kliknij "Dodaj zabieg" aby dodać pierwszy.'}
                </div>
            )}

            <SaveStatusBar
                hasChanges={Object.keys(pendingProcedureOrderUpdates).length > 0}
                saving={saving}
                onSave={() => void handleSaveProcedureOrder()}
                onDiscard={handleDiscardProcedureOrder}
                successMessage={saveStatus?.type === 'success' ? saveStatus.message : undefined}
                errorMessage={saveStatus?.type === 'error' ? saveStatus.message : undefined}
            />

            <ProcedureDesignerModal
                isOpen={designerModal.open}
                procedureId={designerModal.procedureId}
                onClose={() => setDesignerModal({ open: false })}
                onOptimisticChange={handleOptimisticDesignerChange}
                onPersisted={handleDesignerPersisted}
            />

            {/* Form Modal */}
            {showForm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] w-full max-w-5xl max-h-[95vh] overflow-y-auto">
                        <div className={`${ADMIN_MODAL_HEADER_P6_CLASS} bg-white`}>
                            <div className="flex items-center gap-3">
                                <h3 className="text-xl font-bold">
                                    {editingProcedure ? 'Edytuj zabieg' : 'Nowy zabieg'}
                                </h3>
                                <AIFormFillButton
                                    formType="procedure"
                                    onFill={(data) => {
                                        const newName = String(data.name || '');
                                        setFormData((prev) => ({
                                            ...prev,
                                            name: String(data.name || prev.name),
                                            category: String(data.category || prev.category),
                                            subcategory: String(
                                                data.subcategory || prev.subcategory
                                            ),
                                            description: String(
                                                data.description || prev.description
                                            ),
                                            requirements: String(
                                                data.requirements || prev.requirements
                                            ),
                                            preparations: String(
                                                data.preparations || prev.preparations
                                            ),
                                            contraindications: String(
                                                data.contraindications || prev.contraindications
                                            ),
                                            adverse_events: String(
                                                data.adverse_events || prev.adverse_events
                                            ),
                                            duration_minutes:
                                                Number(data.duration_minutes) ||
                                                prev.duration_minutes,
                                        }));
                                        // Auto-generate SEO from AI-filled data
                                        if (newName) {
                                            const slug = generateSeoSlug(newName);
                                            setProcedureSlug(slug);
                                            const desc = String(data.description || '');
                                            const cat = String(data.category || '');
                                            const seoTitle =
                                                `${newName} | Art Medical Center`.substring(0, 60);
                                            const seoDesc = desc
                                                ? desc
                                                      .replace(/\n+/g, ' ')
                                                      .replace(/\s+/g, ' ')
                                                      .trim()
                                                      .substring(0, 160)
                                                : `${newName} — profesjonalny zabieg w Art Medical Center.`.substring(
                                                      0,
                                                      160
                                                  );
                                            const keywords = [
                                                newName,
                                                cat,
                                                'zabieg',
                                                'Art Medical Center',
                                            ]
                                                .filter(Boolean)
                                                .join(', ');
                                            setSeoData((prev) => ({
                                                ...prev,
                                                seo_title: prev.seo_title || seoTitle,
                                                seo_description: prev.seo_description || seoDesc,
                                                seo_keywords: prev.seo_keywords || keywords,
                                                og_title: prev.og_title || seoTitle,
                                                og_description: prev.og_description || seoDesc,
                                                canonical_url:
                                                    prev.canonical_url || `/zabiegi/${slug}`,
                                            }));
                                        }
                                    }}
                                />
                            </div>
                            <button
                                onClick={closeForm}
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
                                <div className="flex flex-wrap gap-2">
                                    <label className="block">
                                        <span className="px-4 py-2 bg-[#F0F4F8] hover:bg-[#E8ECF0] rounded-lg cursor-pointer inline-flex items-center gap-2 transition-colors">
                                            <Upload size={16} />
                                            Prześlij nowe
                                        </span>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleImageChange}
                                            className="hidden"
                                        />
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setImagePickerContext('form');
                                            setShowImagePicker(true);
                                        }}
                                        className="px-4 py-2 bg-[#EDE8F5] hover:bg-[#DDD5F0] text-[#5A6A7E] rounded-lg inline-flex items-center gap-2 transition-colors"
                                    >
                                        <Layers size={16} />Z biblioteki
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Nazwa zabiegu *
                                    </label>
                                    {addingProcedureName ? (
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="text"
                                                value={newProcedureName}
                                                onChange={(e) =>
                                                    setNewProcedureName(e.target.value)
                                                }
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        e.preventDefault();
                                                        void handleInlineCreateProcedureName();
                                                    }
                                                    if (e.key === 'Escape') {
                                                        setAddingProcedureName(false);
                                                        setNewProcedureName('');
                                                    }
                                                }}
                                                autoFocus
                                                required
                                                placeholder="Dodaj nową nazwę zabiegu..."
                                                className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                            />
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    void handleInlineCreateProcedureName()
                                                }
                                                disabled={
                                                    creatingProcedureName ||
                                                    !newProcedureName.trim()
                                                }
                                                className="p-2 text-green-600 hover:bg-green-50 rounded-lg disabled:opacity-50"
                                                title="Utwórz nazwę"
                                            >
                                                <Check size={16} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setAddingProcedureName(false);
                                                    setNewProcedureName('');
                                                }}
                                                className="p-2 text-[#8FA0B4] hover:bg-[#E8ECF0] rounded-lg"
                                                title="Anuluj"
                                            >
                                                <X size={16} />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            <ProcedureNameSelect
                                                value={formData.name}
                                                onChange={(val) =>
                                                    setFormData({ ...formData, name: val })
                                                }
                                                required
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setAddingProcedureName(true)}
                                                className="p-2 text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg flex-shrink-0"
                                                title="Dodaj nową nazwę zabiegu"
                                            >
                                                <Plus size={16} />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Kategoria
                                    </label>
                                    <ProcedureCategorySelect
                                        value={formData.category}
                                        onChange={(val) =>
                                            setFormData({ ...formData, category: val })
                                        }
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Podkategoria
                                    </label>
                                    <ManagedSubcategoryField
                                        valueId={selectedManagedSubcategory?.id ?? null}
                                        options={orderedManagedSubcategories}
                                        onSelect={(id) => {
                                            const selected = orderedManagedSubcategories.find(
                                                (item) => item.id === id
                                            );
                                            setFormData({
                                                ...formData,
                                                subcategory: selected?.name ?? '',
                                            });
                                        }}
                                        onCreate={handleCreateManagedSubcategory}
                                        onEdit={handleEditManagedSubcategory}
                                        onDelete={handleDeleteManagedSubcategory}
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
                                    Wymagania przygotowawcze
                                </label>
                                <input
                                    type="text"
                                    value={formData.requirements}
                                    onChange={(e) =>
                                        setFormData({ ...formData, requirements: e.target.value })
                                    }
                                    placeholder='np. "Na czczo", "Bez makijażu"'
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

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Czas trwania (min)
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
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                    <p className="mt-1 text-xs text-[#8A96A8]">
                                        Używane m.in. do ceny, SEO i sortowania.
                                    </p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Czas zabiegu (tekst na stronie)
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.procedure_duration_display}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                procedure_duration_display: e.target.value,
                                            })
                                        }
                                        placeholder="np. 45 min, 1–2 h, ok. 90 minut"
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                    <p className="mt-1 text-xs text-[#8A96A8]">
                                        To samo, co w modalu zabiegu na /zabiegi. Puste = automatycznie
                                        &quot;{formData.duration_minutes} min&quot;.
                                    </p>
                                </div>
                                <div className="flex flex-wrap items-end gap-4 sm:col-span-2">
                                    <label className="flex items-center gap-2 p-2">
                                        <input
                                            type="checkbox"
                                            checked={formData.is_active}
                                            onChange={(e) =>
                                                setFormData({
                                                    ...formData,
                                                    is_active: e.target.checked,
                                                })
                                            }
                                            className="w-4 h-4 text-[#1D5394] rounded focus:ring-[#1D5394]"
                                        />
                                        <span className="text-sm font-medium text-[#5A6A7E]">
                                            Aktywny
                                        </span>
                                    </label>
                                    <label className="flex items-center gap-2 p-2">
                                        <input
                                            type="checkbox"
                                            checked={formData.is_featured}
                                            onChange={(e) =>
                                                setFormData({
                                                    ...formData,
                                                    is_featured: e.target.checked,
                                                })
                                            }
                                            className="w-4 h-4 text-amber-500 rounded focus:ring-amber-500"
                                        />
                                        <span className="text-sm font-medium text-[#5A6A7E]">
                                            Wyróżniony
                                        </span>
                                    </label>
                                </div>
                            </div>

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
                                                checked={ensureArray(formData.staff_ids).includes(
                                                    member.id
                                                )}
                                                onChange={(e) => {
                                                    const ids = ensureArray(formData.staff_ids);
                                                    if (e.target.checked) {
                                                        setFormData({
                                                            ...formData,
                                                            staff_ids: [...ids, member.id],
                                                        });
                                                    } else {
                                                        setFormData({
                                                            ...formData,
                                                            staff_ids: ids.filter(
                                                                (id) => id !== member.id
                                                            ),
                                                        });
                                                    }
                                                }}
                                                className="w-4 h-4 text-[#1D5394] rounded focus:ring-[#1D5394]"
                                            />
                                            <div>
                                                <span className="text-sm">{member.name}</span>
                                                <span className="text-xs text-[#5A6A7E] block">
                                                    {member.specialization}
                                                </span>
                                            </div>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {/* SEO & Meta Fields */}
                            <ProcedureSeoFields
                                mode="full"
                                name={formData.name}
                                slug={procedureSlug || generateSeoSlug(formData.name)}
                                description={formData.description}
                                category={formData.category}
                                hasImage={Boolean(imagePreview)}
                                imageUrl={imagePreview || undefined}
                                seoData={seoData}
                                onSeoChange={setSeoData}
                                onSlugChange={setProcedureSlug}
                            />

                            {/* Translations — unlocked immediately after first save */}
                            {savedProcedureId && (
                                <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                                    <span className="mt-0.5 text-base">✅</span>
                                    <div>
                                        <span className="font-semibold">Zabieg zapisany!</span>{' '}
                                        Możesz teraz dodać tłumaczenia. Naciśnij{' '}
                                        <strong>Auto-tłumacz</strong>, aby wypełnić je automatycznie,
                                        lub wprowadź ręcznie. Kliknij{' '}
                                        <strong>Zapisz tłumaczenia</strong> gdy skończysz.
                                    </div>
                                </div>
                            )}
                            <TranslationTabs
                                entityType="procedures"
                                entityId={savedProcedureId ?? editingProcedure?.id ?? null}
                                fields={[
                                    /* ── Widoczne na karcie zabiegu (/zabiegi) ── */
                                    {
                                        key: 'name',
                                        label: '📋 Nazwa zabiegu (karta + modal)',
                                        type: 'text',
                                        placeholder: 'Nazwa widoczna na karcie i w nagłówku modalu',
                                    },
                                    {
                                        key: 'description',
                                        label: '📝 Opis skrócony (karta + sekcja Opis w modalu)',
                                        type: 'textarea',
                                        placeholder: 'Krótki opis wyświetlany na karcie i jako lead w modalu',
                                    },
                                    {
                                        key: 'procedure_duration_display',
                                        label: '⏱ Czas zabiegu — tekst w modalu',
                                        type: 'text',
                                        placeholder: 'np. 45 min · 1–2 h (widoczne w nagłówku modalu)',
                                    },
                                    /* ── Widoczne w modalu ── */
                                    {
                                        key: 'requirements',
                                        label: '✅ Wskazania (sekcja Wskazania w modalu)',
                                        type: 'textarea',
                                        placeholder: 'Lista wskazań do zabiegu',
                                    },
                                    {
                                        key: 'preparations',
                                        label: '📌 Przygotowanie / Notatki (sekcja Notatki w modalu)',
                                        type: 'textarea',
                                        placeholder: 'Zalecenia przedzabiegowe lub dodatkowe notatki',
                                    },
                                    {
                                        key: 'adverse_events',
                                        label: '⚠️ Efekty uboczne (sekcja Efekty uboczne w modalu)',
                                        type: 'textarea',
                                        placeholder: 'Możliwe efekty uboczne / zdarzenia niepożądane',
                                    },
                                    {
                                        key: 'contraindications',
                                        label: '🚫 Przeciwwskazania (dane w bazie, nie wyświetlane na stronie)',
                                        type: 'textarea',
                                        placeholder: 'Przechowywane w bazie danych',
                                    },
                                    /* ── SEO — wpływa na wyniki wyszukiwania ── */
                                    {
                                        key: 'seo_title',
                                        label: '🔍 Tytuł SEO (zakładka przeglądarki + wyniki Google)',
                                        type: 'text',
                                        placeholder: 'Tytuł strony w wynikach wyszukiwania',
                                    },
                                    {
                                        key: 'seo_description',
                                        label: '🔍 Opis SEO (meta description — wyniki wyszukiwania)',
                                        type: 'textarea',
                                        placeholder: 'Krótki opis wyświetlany pod tytułem w Google (max 160 znaków)',
                                    },
                                ]}
                                sourceValues={{
                                    name: formData.name,
                                    description: formData.description,
                                    procedure_duration_display: formData.procedure_duration_display,
                                    requirements: formData.requirements,
                                    preparations: formData.preparations,
                                    adverse_events: formData.adverse_events,
                                    contraindications: formData.contraindications,
                                    seo_title: seoData.seo_title,
                                    seo_description: seoData.seo_description,
                                }}
                            />

                            <div className="flex justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={closeForm}
                                    className="px-4 py-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg transition-colors"
                                >
                                    {savedProcedureId ? 'Zamknij' : 'Anuluj'}
                                </button>
                                {!savedProcedureId && (
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50"
                                >
                                    <Save size={18} />
                                    {saving ? 'Zapisywanie...' : 'Zapisz'}
                                </button>
                                )}
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Staff Assignment Modal */}
            {showStaffModal && selectedProcedure && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] w-full max-w-2xl max-h-[92vh] overflow-hidden">
                        <div className="p-6 border-b flex justify-between items-center">
                            <div>
                                <h3 className="text-xl font-bold">Przypisz personel</h3>
                                <p className="text-sm text-[#5A6A7E]">{selectedProcedure.name}</p>
                            </div>
                            <button
                                onClick={() => setShowStaffModal(false)}
                                className="p-2 hover:bg-[#F0F4F8] rounded-lg"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto max-h-[72vh]">
                            <div className="space-y-2">
                                {staff.map((member) => (
                                    <label
                                        key={member.id}
                                        className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${selectedStaffIds.includes(member.id) ? 'bg-[#EAF1FB] border-[#DDE2E8] border' : 'bg-[#F7F9FB] hover:bg-[#F0F4F8]'}`}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={selectedStaffIds.includes(member.id)}
                                            onChange={(e) => {
                                                if (e.target.checked) {
                                                    setSelectedStaffIds([
                                                        ...selectedStaffIds,
                                                        member.id,
                                                    ]);
                                                } else {
                                                    setSelectedStaffIds(
                                                        selectedStaffIds.filter(
                                                            (id) => id !== member.id
                                                        )
                                                    );
                                                }
                                            }}
                                            className="w-4 h-4 text-[#1D5394] rounded focus:ring-[#1D5394]"
                                        />
                                        <div className="flex-1">
                                            <span className="font-medium">{member.name}</span>
                                            <span className="text-sm text-[#5A6A7E] block">
                                                {member.title} • {member.specialization}
                                            </span>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="p-6 border-t flex justify-between items-center">
                            <span className="text-sm text-[#5A6A7E]">
                                {selectedStaffIds.length} osób wybranych
                            </span>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowStaffModal(false)}
                                    className="px-4 py-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg transition-colors"
                                >
                                    Anuluj
                                </button>
                                <button
                                    onClick={handleSaveStaff}
                                    className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors"
                                >
                                    <Save size={18} /> Zapisz
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Category Editor Modal */}
            {showCategoryEditor && (
                <CategoryEditor
                    category={editingCategory}
                    onClose={handleCategoryEditorClose}
                    onSave={handleCategoryEditorSave}
                />
            )}

            {/* Delete Category Confirmation Modal */}
            {deleteConfirm?.show && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white/95 backdrop-blur-xl border border-[#E8ECF0] rounded-2xl shadow-[0_8px_32px_rgba(45,65,90,0.18)] w-full max-w-md overflow-hidden">
                        {/* Header */}
                        <div className="p-6 pb-4 flex items-start gap-4">
                            <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center">
                                <AlertTriangle size={24} className="text-red-500" />
                            </div>
                            <div className="flex-1">
                                <h3 className="text-lg font-bold text-[#1A2332] mb-1">
                                    Usuń kategorię
                                </h3>
                                <p className="text-sm text-[#5A6A7E]">
                                    Czy na pewno chcesz usunąć kategorię{' '}
                                    <span className="font-semibold text-[#1A2332]">
                                        &ldquo;{deleteConfirm.displayName}&rdquo;
                                    </span>
                                    ?
                                </p>
                            </div>
                        </div>

                        {/* Warning */}
                        <div className="mx-6 mb-4 p-3 bg-red-50/80 border border-red-100 rounded-xl">
                            <p className="text-sm text-red-700 leading-relaxed">
                                <strong>{deleteConfirm.procedureCount}</strong>{' '}
                                {deleteConfirm.procedureCount === 1
                                    ? 'zabieg zostanie trwale usunięty'
                                    : 'zabiegów zostanie trwale usuniętych'}{' '}
                                wraz z krokami, zdjęciami i przypisanym personelem. Tej operacji nie
                                można cofnąć.
                            </p>
                        </div>

                        {/* Actions */}
                        <div className="px-6 pb-6 flex justify-end gap-3">
                            <button
                                onClick={() => setDeleteConfirm(null)}
                                disabled={deletingCategory}
                                className="px-4 py-2.5 text-sm font-medium text-[#5A6A7E] bg-[#F0F4F8] hover:bg-[#E8ECF0] rounded-xl transition-colors disabled:opacity-50"
                            >
                                Anuluj
                            </button>
                            <button
                                onClick={confirmDeleteCategory}
                                disabled={deletingCategory}
                                className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50"
                            >
                                <Trash2 size={16} />
                                {deletingCategory ? 'Usuwanie...' : 'Usuń trwale'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {procedureDeleteConfirm && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white/95 backdrop-blur-xl border border-[#E8ECF0] rounded-2xl shadow-[0_8px_32px_rgba(45,65,90,0.18)] w-full max-w-md overflow-hidden">
                        <div className="p-6 pb-4 flex items-start gap-4">
                            <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center">
                                <AlertTriangle size={24} className="text-red-500" />
                            </div>
                            <div className="flex-1">
                                <h3 className="text-lg font-bold text-[#1A2332] mb-1">
                                    Usuń zabieg
                                </h3>
                                <p className="text-sm text-[#5A6A7E]">
                                    Czy na pewno chcesz trwale usunąć zabieg
                                    <span className="font-semibold text-[#1A2332]">
                                        {' '}
                                        &ldquo;{procedureDeleteConfirm.name}&rdquo;
                                    </span>
                                    ?
                                </p>
                            </div>
                        </div>

                        <div className="mx-6 mb-4 p-3 bg-red-50/80 border border-red-100 rounded-xl">
                            <p className="text-sm text-red-700 leading-relaxed">
                                Operacja usunie rekord zabiegu z bazy danych wraz z powiązanymi
                                danymi zależnymi. Tej operacji nie można cofnąć.
                            </p>
                        </div>

                        <div className="px-6 pb-6 flex justify-end gap-3">
                            <button
                                onClick={() => setProcedureDeleteConfirm(null)}
                                disabled={deletingProcedureId === procedureDeleteConfirm.id}
                                className="px-4 py-2.5 text-sm font-medium text-[#5A6A7E] bg-[#F0F4F8] hover:bg-[#E8ECF0] rounded-xl transition-colors disabled:opacity-50"
                            >
                                Anuluj
                            </button>
                            <button
                                onClick={() => void handleDelete(procedureDeleteConfirm.id)}
                                disabled={deletingProcedureId === procedureDeleteConfirm.id}
                                className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50"
                            >
                                <Trash2 size={16} />
                                {deletingProcedureId === procedureDeleteConfirm.id
                                    ? 'Usuwanie...'
                                    : 'Usuń trwale'}
                            </button>
                        </div>
                    </div>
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
        </div>
    );
}
