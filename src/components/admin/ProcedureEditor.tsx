import { logger } from '@/lib/client-logger';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import { adminApi, type Procedure, type ProcedureStep, type Staff } from '../../services/adminApi';
import { generateSeoSlug } from '../../lib/procedureSeo';
import {
    ArrowLeft,
    Plus,
    Save,
    Trash2,
    GripVertical,
    Upload,
    X,
    Image as ImageIcon,
    Clock,
    Users,
    AlertCircle,
    CheckCircle,
} from 'lucide-react';
import ProcedureCategorySelect from './ProcedureCategorySelect';
import ProcedureImagePicker from './ProcedureImagePicker';
import { Layers } from 'lucide-react';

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
    isNew?: boolean;
    isDeleted?: boolean;
    keepImageInGallery?: boolean;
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
    const [mainImage, setMainImage] = useState<File | null>(null);
    const [mainImagePreview, setMainImagePreview] = useState<string | null>(null);
    const [showImagePicker, setShowImagePicker] = useState(false);
    const [imagePickerTarget, setImagePickerTarget] = useState<'main' | string>('main');

    // Drag state
    const [draggedStep, setDraggedStep] = useState<string | null>(null);
    const [dragOverStep, setDragOverStep] = useState<string | null>(null);

    useEffect(() => {
        loadData();
    }, [procedureId]);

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

    const handleImagePickerSelect = (imageUrl: string) => {
        if (imagePickerTarget === 'main') {
            setMainImage(null);
            setMainImagePreview(imageUrl);
        } else {
            updateStep(imagePickerTarget, {
                image_file: undefined,
                image_preview: imageUrl,
                image_url: imageUrl,
            });
        }
        setShowImagePicker(false);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.name.trim()) {
            setError('Nazwa zabiegu jest wymagana');
            return;
        }

        setSaving(true);
        setError(null);
        setSuccess(null);

        try {
            // First, save the main procedure
            const procedureFormData = new FormData();
            procedureFormData.append('name', formData.name);
            procedureFormData.append('category', formData.category);
            procedureFormData.append('subcategory', formData.subcategory);
            procedureFormData.append('description', formData.description);
            procedureFormData.append('requirements', formData.requirements);
            procedureFormData.append('preparations', formData.preparations);
            procedureFormData.append('contraindications', formData.contraindications);
            procedureFormData.append('adverse_events', formData.adverse_events);
            procedureFormData.append('duration_minutes', String(formData.duration_minutes));
            procedureFormData.append('staff_ids', JSON.stringify(formData.staff_ids));
            procedureFormData.append('is_active', formData.is_active ? 'true' : 'false');
            procedureFormData.append('is_featured', formData.is_featured ? 'true' : 'false');
            const resolvedSlug = _procedure?.slug || generateSeoSlug(formData.name);
            if (resolvedSlug) {
                procedureFormData.append('slug', resolvedSlug);
            }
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
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3 text-red-700">
                    <AlertCircle size={20} />
                    <span>{error}</span>
                    <button onClick={() => setError(null)} className="ml-auto">
                        <X size={18} />
                    </button>
                </div>
            )}

            {success && (
                <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3 text-green-700">
                    <CheckCircle size={20} />
                    <span>{success}</span>
                    <button onClick={() => setSuccess(null)} className="ml-auto">
                        <X size={18} />
                    </button>
                </div>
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

                    <div className="mt-4">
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
                            placeholder="Szczegółowy opis zabiegu..."
                        />
                    </div>

                    <div className="mt-4">
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                            Wymagania przygotowawcze
                        </label>
                        <input
                            type="text"
                            value={formData.requirements}
                            onChange={(e) =>
                                setFormData({ ...formData, requirements: e.target.value })
                            }
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                            placeholder='np. "Na czczo", "Bez makijażu"'
                        />
                    </div>

                    <div className="mt-4">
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
                            placeholder="Wpisz zalecenia przygotowawcze przed zabiegiem..."
                        />
                    </div>

                    <div className="mt-4">
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                            Przeciwwskazania
                        </label>
                        <textarea
                            value={formData.contraindications}
                            onChange={(e) =>
                                setFormData({ ...formData, contraindications: e.target.value })
                            }
                            rows={8}
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y"
                            placeholder="Wpisz przeciwwskazania do zabiegu..."
                        />
                    </div>

                    <div className="mt-4">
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
                            placeholder="Wpisz możliwe zdarzenia niepożądane po zabiegu..."
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4 mt-4">
                        <div>
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1 flex items-center gap-1">
                                <Clock size={14} /> Czas trwania (min)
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
                                <span className="text-sm font-medium text-[#5A6A7E]">
                                    Wyróżniony
                                </span>
                            </label>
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
