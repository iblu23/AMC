import { logger } from '../../lib/client-logger';
import { useState, useEffect, useDeferredValue, useMemo, useCallback } from 'react';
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
} from 'lucide-react';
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
import { generateSeoSlug, analyzeSeo } from '../../lib/procedureSeo';
import { ADMIN_MODAL_HEADER_P6_CLASS } from '@/components/admin/sharedClasses';
import { useManagedSubcategories } from '@/hooks/useManagedSubcategories';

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

export default function ProceduresManager() {
    const [procedures, setProcedures] = useState<Procedure[]>([]);
    const [staff, setStaff] = useState<Staff[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [showStaffModal, setShowStaffModal] = useState(false);
    const [editingProcedure, setEditingProcedure] = useState<Procedure | null>(null);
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
    const [seoData, setSeoData] = useState<SeoFormData>({
        seo_title: '',
        seo_description: '',
        seo_keywords: '',
        canonical_url: '',
        og_title: '',
        og_description: '',
        og_image_alt: '',
        image_alt: '',
    });
    const [procedureSlug, setProcedureSlug] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);
    const [selectedStaffIds, setSelectedStaffIds] = useState<number[]>([]);
    const [selectedProcedureIds, setSelectedProcedureIds] = useState<number[]>([]);
    const [showMediaUpload, setShowMediaUpload] = useState(false);
    const [uploadingMedia, setUploadingMedia] = useState(false);
    const [mediaUploadType, setMediaUploadType] = useState<'icon' | 'card'>('card');
    const [mediaUploadProcedure, setMediaUploadProcedure] = useState<Procedure | null>(null);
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
    const { subcategories: managedSubcategories, createSubcategory, updateSubcategory, deleteSubcategory } =
        useManagedSubcategories();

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

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            logger.debug('[ProceduresManager] Loading data...');

            // Load procedures and staff (critical)
            const [proceduresRes, staffRes, categoriesRes] = await Promise.all([
                adminApi.getProcedures({ activeOnly: true }),
                adminApi.getStaff(false),
                adminApi.getProcedureCategoryStats(),
            ]);

            logger.log('[ProceduresManager] Procedures response:', proceduresRes);
            logger.log('[ProceduresManager] Procedures count:', proceduresRes.data?.length || 0);
            logger.log('[ProceduresManager] First procedure:', proceduresRes.data?.[0]);

            setProcedures(proceduresRes.data || []);
            setStaff(staffRes.data || []);
            setCategories(categoriesRes.data || []);

            // Load managed categories (optional - don't block if table doesn't exist)
            try {
                const managedCategoriesRes = await adminApi.getProcedureCategories(false);
                setManagedCategories(managedCategoriesRes.data || []);
            } catch (catError) {
                logger.warn(
                    '[ProceduresManager] Failed to load managed categories (table may not exist):',
                    { error: catError instanceof Error ? catError : new Error(String(catError)) }
                );
                setManagedCategories([]);
            }

            // Expand all categories by default
            const allCategories = new Set(
                (proceduresRes.data || []).map((p) => p.category || 'Inne')
            );
            logger.log('[ProceduresManager] Categories to expand:', Array.from(allCategories));
            setExpandedCategories(allCategories);
        } catch (error) {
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
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (procedure: Procedure) => {
        setEditingProcedure(procedure);
        setAddingProcedureName(false);
        setNewProcedureName('');
        setFormData({
            name: procedure.name,
            category: procedure.category || '',
            subcategory: procedure.subcategory || '',
            description: procedure.description || '',
            requirements: procedure.requirements || '',
            preparations: procedure.preparations || '',
            contraindications: procedure.contraindications || '',
            adverse_events: procedure.adverse_events || '',
            duration_minutes: procedure.duration_minutes,
            staff_ids: ensureArray(procedure.assigned_staff_ids ?? procedure.staff_ids),
            is_active: Boolean(procedure.is_active),
            is_featured: Boolean(procedure.is_featured),
        });
        setSeoData({
            seo_title: procedure.seo_title || '',
            seo_description: procedure.seo_description || '',
            seo_keywords: procedure.seo_keywords || '',
            canonical_url: procedure.canonical_url || '',
            og_title: procedure.og_title || '',
            og_description: procedure.og_description || '',
            og_image_alt: procedure.og_image_alt || '',
            image_alt: procedure.image_alt || '',
        });
        setProcedureSlug(procedure.slug || '');
        setImagePreview(procedure.image_url || null);
        setShowForm(true);
    };

    const handleNew = () => {
        setEditingProcedure(null);
        setAddingProcedureName(false);
        setNewProcedureName('');
        setFormData({
            name: '',
            category: categoryFilter || '',
            subcategory: '',
            description: '',
            requirements: '',
            preparations: '',
            contraindications: '',
            adverse_events: '',
            duration_minutes: 60,
            staff_ids: [],
            is_active: true,
            is_featured: false,
        });
        setSeoData({
            seo_title: '',
            seo_description: '',
            seo_keywords: '',
            canonical_url: '',
            og_title: '',
            og_description: '',
            og_image_alt: '',
            image_alt: '',
        });
        setProcedureSlug('');
        setImageFile(null);
        setImagePreview(null);
        setShowForm(true);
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
            loadData();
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
            }

            setShowForm(false);
            setSaveStatus({
                type: 'success',
                message: editingProcedure ? 'Zabieg zaktualizowany' : 'Zabieg utworzony',
            });
            setTimeout(() => setSaveStatus(null), 4000);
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
            loadData();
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
        if (!confirm(`Czy na pewno chcesz usunąć ${selectedProcedureIds.length} zabiegów?`)) return;

        try {
            const result = await adminApi.bulkDeleteProcedures(selectedProcedureIds);
            if (!result.success) {
                throw new Error(result.error || 'Nie udało się usunąć zabiegów');
            }
            invalidateProcedureNameCache();
            setSelectedProcedureIds([]);
            loadData();
            setSaveStatus({
                type: 'success',
                message: `Usunięto ${selectedProcedureIds.length} zabiegów`,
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
            loadData();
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
        loadData();
        setSaveStatus({ type: 'success', message: 'Kategoria zapisana' });
        setTimeout(() => setSaveStatus(null), 4000);
    };

    const handleMediaUpload = (procedure: Procedure, type: 'icon' | 'card') => {
        setMediaUploadProcedure(procedure);
        setMediaUploadType(type);
        setShowMediaUpload(true);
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

    const handleMediaUploadSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!mediaUploadProcedure) return;

        const formData = new FormData(e.currentTarget);
        const file = formData.get('media') as File;
        if (!file) return;

        setUploadingMedia(true);
        try {
            if (mediaUploadType === 'icon') {
                await adminApi.uploadProcedureIcon(mediaUploadProcedure.id, file);
            } else {
                await adminApi.uploadProcedureCardPhoto(mediaUploadProcedure.id, file);
            }
            setShowMediaUpload(false);
            loadData();
            setSaveStatus({
                type: 'success',
                message: `${mediaUploadType === 'icon' ? 'Ikona' : 'Zdjęcie karty'} przesłane`,
            });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error) {
            logger.error('Failed to upload media', { error });
            setSaveStatus({ type: 'error', message: 'Nie udało się przesłać pliku' });
        } finally {
            setUploadingMedia(false);
        }
    };

    const handleImagePickerSelect = (imageUrl: string) => {
        if (imagePickerContext === 'form') {
            setImageFile(null);
            setImagePreview(imageUrl);
        } else if (imagePickerContext === 'media' && mediaUploadProcedure) {
            // For media upload (icon/card), update the procedure directly via API
            const updateProcedureImage = async () => {
                setUploadingMedia(true);
                try {
                    const formData = new FormData();
                    formData.append('image_url', imageUrl);
                    if (mediaUploadType === 'icon') {
                        formData.append('icon_url', imageUrl);
                        await adminApi.updateProcedure(mediaUploadProcedure.id, formData);
                    } else {
                        await adminApi.updateProcedure(mediaUploadProcedure.id, formData);
                    }
                    loadData();
                    setSaveStatus({
                        type: 'success',
                        message: `${mediaUploadType === 'icon' ? 'Ikona' : 'Zdjęcie karty'} ustawione z biblioteki`,
                    });
                    setTimeout(() => setSaveStatus(null), 4000);
                } catch (error) {
                    logger.error('Failed to set image from library', { error });
                    setSaveStatus({ type: 'error', message: 'Nie udało się ustawić zdjęcia' });
                } finally {
                    setUploadingMedia(false);
                    setShowMediaUpload(false);
                }
            };
            updateProcedureImage();
        }
        setShowImagePicker(false);
    };

    const toggleSelectAll = () => {
        if (selectedProcedureIds.length === filteredProcedures.length) {
            setSelectedProcedureIds([]);
        } else {
            setSelectedProcedureIds(filteredProcedures.map((p) => p.id));
        }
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

    const filteredProcedures = procedures
        .filter((p) => {
            const matchesSearch =
                !deferredSearchQuery ||
                p.name.toLowerCase().includes(deferredSearchQuery.toLowerCase()) ||
                p.description?.toLowerCase().includes(deferredSearchQuery.toLowerCase());
            const matchesCategory = !categoryFilter || p.category === categoryFilter;
            return matchesSearch && matchesCategory;
        })
        // Ensure deterministic ordering so newly added/updated procedures appear
        // in the correct position for the current filters
        .sort((a, b) => {
            const categoryA = (a.category || '').toLowerCase();
            const categoryB = (b.category || '').toLowerCase();
            if (categoryA !== categoryB) {
                return categoryA.localeCompare(categoryB, 'pl', { sensitivity: 'base' });
            }

            const subA = (a.subcategory || '').toLowerCase();
            const subB = (b.subcategory || '').toLowerCase();
            if (subA !== subB) {
                return subA.localeCompare(subB, 'pl', { sensitivity: 'base' });
            }

            return a.name.toLowerCase().localeCompare(b.name.toLowerCase(), 'pl', {
                sensitivity: 'base',
            });
        });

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
                onSave={() => loadData()}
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
                        onClick={() => setEditorView({ show: true })}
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

            {/* Procedures by Category */}
            {Object.entries(groupedProcedures).map(([category, subcategories]) => (
                <div key={category} className="mb-6">
                    <div className="flex items-center gap-2 mb-2">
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
                            {Object.entries(subcategories).map(
                                ([subcategory, subcategoryProcedures]) => (
                                    <div key={subcategory}>
                                        {subcategory !== 'Ogólne' && (
                                            <div className="flex items-center justify-between mb-2 ml-2">
                                                <h4 className="text-sm font-medium text-[#5A6A7E]">
                                                    {subcategory}
                                                </h4>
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
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
                                            {subcategoryProcedures.map((procedure) => (
                                                <div
                                                    key={procedure.id}
                                                    className="bg-white rounded-lg shadow-sm hover:shadow-[0_3px_12px_rgba(45,65,90,0.12)] transition-all border border-transparent hover:border-[#DDE2E8] group flex flex-col overflow-hidden relative"
                                                >
                                                    {/* Selection Checkbox */}
                                                    <div className="absolute top-2 left-2 z-10">
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                toggleSelectProcedure(procedure.id);
                                                            }}
                                                            className="p-1.5 bg-white/90 backdrop-blur-sm rounded-lg shadow-sm hover:bg-white transition-colors"
                                                        >
                                                            {selectedProcedureIds.includes(
                                                                procedure.id
                                                            ) ? (
                                                                <CheckSquare
                                                                    size={18}
                                                                    className="text-[#1D5394]"
                                                                />
                                                            ) : (
                                                                <Square
                                                                    size={18}
                                                                    className="text-[#8FA0B4]"
                                                                />
                                                            )}
                                                        </button>
                                                    </div>
                                                    {/* Card Image Area */}
                                                    <div
                                                        onClick={() =>
                                                            setEditorView({
                                                                show: true,
                                                                procedureId: procedure.id,
                                                            })
                                                        }
                                                        className="h-48 bg-[#F0F4F8] relative overflow-hidden cursor-pointer"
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
                                                                    size={48}
                                                                    strokeWidth={1}
                                                                />
                                                            </div>
                                                        )}
                                                        <div className="absolute top-3 right-3 flex items-center gap-2">
                                                            {procedure.is_featured && (
                                                                <span className="px-2 py-1 text-xs font-medium rounded-full backdrop-blur-md bg-amber-500/10 text-amber-700 border border-amber-200">
                                                                    Wyróżniony
                                                                </span>
                                                            )}
                                                            <span
                                                                className={`px-2 py-1 text-xs font-medium rounded-full backdrop-blur-md ${procedure.is_active ? 'bg-green-500/10 text-green-700 border border-green-200' : 'bg-[#F7F9FB]0/10 text-[#5A6A7E] border border-[#DDE2E8]'}`}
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
                                                                            setEditorView({
                                                                                show: true,
                                                                                procedureId:
                                                                                    procedure.id,
                                                                            }),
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
                                                                        label: 'Zmień zdjęcie',
                                                                        onSelect: () =>
                                                                            handleMediaUpload(
                                                                                procedure,
                                                                                'card'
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
                                                                triggerClassName="rounded-lg bg-white/90 p-2 text-[#5A6A7E] shadow-sm backdrop-blur-sm hover:bg-white"
                                                            />
                                                        </div>
                                                    </div>

                                                    {/* Card Content */}
                                                    <div
                                                        onClick={() =>
                                                            setEditorView({
                                                                show: true,
                                                                procedureId: procedure.id,
                                                            })
                                                        }
                                                        className="p-5 flex-1 flex flex-col cursor-pointer"
                                                    >
                                                        <h4 className="font-semibold text-lg text-[#1A2332] mb-2 line-clamp-1 group-hover:text-[#1D5394] transition-colors">
                                                            {procedure.name}
                                                        </h4>

                                                        <p className="text-sm text-[#5A6A7E] line-clamp-2 mb-4 flex-1">
                                                            {procedure.description || 'Brak opisu'}
                                                        </p>

                                                        {(procedure.preparations ||
                                                            procedure.contraindications ||
                                                            procedure.adverse_events) && (
                                                            <div className="space-y-1 mb-3">
                                                                {procedure.preparations && (
                                                                    <p className="text-xs text-[#5A6A7E] line-clamp-1">
                                                                        <span className="font-semibold">
                                                                            Przygotowania:
                                                                        </span>{' '}
                                                                        {procedure.preparations}
                                                                    </p>
                                                                )}
                                                                {procedure.contraindications && (
                                                                    <p className="text-xs text-[#5A6A7E] line-clamp-1">
                                                                        <span className="font-semibold">
                                                                            Przeciwwskazania:
                                                                        </span>{' '}
                                                                        {
                                                                            procedure.contraindications
                                                                        }
                                                                    </p>
                                                                )}
                                                                {procedure.adverse_events && (
                                                                    <p className="text-xs text-[#5A6A7E] line-clamp-1">
                                                                        <span className="font-semibold">
                                                                            Zdarzenia:
                                                                        </span>{' '}
                                                                        {procedure.adverse_events}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        )}

                                                        <div className="flex items-center justify-between pt-4 border-t border-[#E8ECF0] mt-auto">
                                                            <div className="flex items-center gap-4 text-sm text-[#5A6A7E]">
                                                                <span
                                                                    className="flex items-center gap-1.5"
                                                                    title="Liczba kroków"
                                                                >
                                                                    <Layers
                                                                        size={16}
                                                                        className="text-[#8FA0B4]"
                                                                    />
                                                                    {procedure.step_count || 0}{' '}
                                                                    kroków
                                                                </span>
                                                                <span className="flex items-center gap-1.5">
                                                                    <Clock
                                                                        size={16}
                                                                        className="text-[#8FA0B4]"
                                                                    />
                                                                    {procedure.duration_minutes} min
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )
                            )}
                        </div>
                    )}
                </div>
            ))}

            {filteredProcedures.length === 0 && (
                <div className="text-center py-12 text-[#5A6A7E]">
                    {searchQuery || categoryFilter
                        ? 'Brak wyników dla podanych filtrów'
                        : 'Brak zabiegów. Kliknij "Dodaj zabieg" aby dodać pierwszy.'}
                </div>
            )}

            <SaveStatusBar
                hasChanges={false}
                saving={saving}
                onSave={() => {}}
                successMessage={saveStatus?.type === 'success' ? saveStatus.message : undefined}
                errorMessage={saveStatus?.type === 'error' ? saveStatus.message : undefined}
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

                            <div className="grid grid-cols-2 gap-4">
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
                                </div>
                                <div className="flex items-end gap-4">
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

                            {/* Translations */}
                            <TranslationTabs
                                entityType="procedures"
                                entityId={editingProcedure?.id ?? null}
                                fields={[
                                    { key: 'name', label: 'Nazwa zabiegu', type: 'text' },
                                    { key: 'category', label: 'Kategoria', type: 'text' },
                                    { key: 'subcategory', label: 'Podkategoria', type: 'text' },
                                    { key: 'description', label: 'Opis', type: 'textarea' },
                                    { key: 'requirements', label: 'Wymagania', type: 'text' },
                                    {
                                        key: 'preparations',
                                        label: 'Przygotowania do zabiegu',
                                        type: 'textarea',
                                    },
                                    {
                                        key: 'contraindications',
                                        label: 'Przeciwwskazania',
                                        type: 'textarea',
                                    },
                                    {
                                        key: 'adverse_events',
                                        label: 'Zdarzenia niepożądane',
                                        type: 'textarea',
                                    },
                                ]}
                                sourceValues={{
                                    name: formData.name,
                                    category: formData.category,
                                    subcategory: formData.subcategory,
                                    description: formData.description,
                                    requirements: formData.requirements,
                                    preparations: formData.preparations,
                                    contraindications: formData.contraindications,
                                    adverse_events: formData.adverse_events,
                                }}
                            />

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

            {/* Media Upload Modal */}
            {showMediaUpload && mediaUploadProcedure && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] w-full max-w-md">
                        <div className="p-6 border-b flex justify-between items-center">
                            <div>
                                <h3 className="text-xl font-bold">
                                    {mediaUploadType === 'icon'
                                        ? 'Prześlij ikonę'
                                        : 'Prześlij zdjęcie karty'}
                                </h3>
                                <p className="text-sm text-[#5A6A7E]">
                                    {mediaUploadProcedure.name}
                                </p>
                            </div>
                            <button
                                onClick={() => setShowMediaUpload(false)}
                                className="p-2 hover:bg-[#F0F4F8] rounded-lg"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleMediaUploadSubmit} className="p-6">
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-2">
                                    Prześlij nowy plik
                                </label>
                                <input
                                    type="file"
                                    name="media"
                                    accept="image/*"
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                />
                            </div>

                            <div className="mb-4 flex items-center gap-3">
                                <div className="flex-1 border-t border-[#E8ECF0]" />
                                <span className="text-xs text-[#8FA0B4] uppercase">lub</span>
                                <div className="flex-1 border-t border-[#E8ECF0]" />
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    setImagePickerContext('media');
                                    setShowImagePicker(true);
                                }}
                                className="w-full mb-4 flex items-center justify-center gap-2 px-4 py-3 bg-[#EDE8F5] hover:bg-[#DDD5F0] text-[#5A6A7E] rounded-lg transition-colors"
                            >
                                <Layers size={18} />
                                Wybierz z biblioteki
                            </button>

                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowMediaUpload(false)}
                                    className="px-4 py-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg transition-colors"
                                >
                                    Anuluj
                                </button>
                                <button
                                    type="submit"
                                    disabled={uploadingMedia}
                                    className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50"
                                >
                                    <Upload size={18} />
                                    {uploadingMedia ? 'Przesyłanie...' : 'Prześlij'}
                                </button>
                            </div>
                        </form>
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
