import { logger } from '../../lib/client-logger';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import { adminApi, type Staff } from '../../services/adminApi';
import {
    Plus,
    Edit2,
    Trash2,
    X,
    Save,
    Upload,
    Calendar,
    GripVertical,
    Stethoscope,
} from 'lucide-react';
import StaffCalendarModal from '../../components/admin/StaffCalendarModal';
import TranslationTabs from '../../components/admin/TranslationTabs';
import AIFormFillButton from '../../components/admin/AIFormFillButton';
import ProfilesMediaUploader from '../../components/admin/ProfilesMediaUploader';
import { StaffCertificationsManager } from '../../components/admin/StaffCertificationsManager';
import StaffSeoFields, { type StaffSeoFormData } from '../../components/admin/StaffSeoFields';
import { buildStaffUpdateFormData, renumberStaffOrder } from '../../components/admin/staffFormData';
import { analyzeStaffSeo, generateSeoSlug } from '../../lib/staffSeo';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { areJsonValuesEqual, clonePlainData } from '@/lib/objectSerialization';

function toSchemaMarkupString(value: unknown): string {
    if (!value) return '';
    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (!trimmed) return '';
        try {
            return JSON.stringify(JSON.parse(trimmed), null, 2);
        } catch {
            return trimmed;
        }
    }

    try {
        return JSON.stringify(value, null, 2);
    } catch {
        return '';
    }
}

function extractStaffSchemaMarkup(seoData: unknown): unknown {
    if (!seoData || typeof seoData !== 'object' || Array.isArray(seoData)) {
        return null;
    }

    const candidate = seoData as { schemaMarkup?: unknown; schema_markup?: unknown };
    return candidate.schemaMarkup ?? candidate.schema_markup ?? null;
}

function isLocalPreviewUrl(value: string | null): value is string {
    return typeof value === 'string' && (value.startsWith('blob:') || value.startsWith('data:'));
}

export default function StaffManager() {
    const [staff, setStaff] = useState<Staff[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingStaff, setEditingStaff] = useState<Staff | null>(null);
    const [formData, setFormData] = useState({
        name: '',
        title: '',
        specialization: '',
        specialties: '',
        top_skills: '',
        achievements: '',
        patient_style: '',
        groups_clubs: '',
        best_procedures: '',
        total_surgeries: '',
        happy_patients_percent: '',
        bio: '',
        email: '',
        phone: '',
        order_index: 0,
        consultation_status: 'available' as 'available' | 'unavailable',
        is_doctor: false,
    });
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [hasChanges, setHasChanges] = useState(false);
    const [originalStaff, setOriginalStaff] = useState<Staff[]>([]);
    const [calendarStaff, setCalendarStaff] = useState<Staff | null>(null);
    const [seoData, setSeoData] = useState<StaffSeoFormData>({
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
    const [staffSlug, setStaffSlug] = useState('');

    const buildStaffAutoFillText = () => {
        const values = [
            ['name', formData.name],
            ['title', formData.title],
            ['specialization', formData.specialization],
            ['specialties', formData.specialties],
            ['top_skills', formData.top_skills],
            ['achievements', formData.achievements],
            ['patient_style', formData.patient_style],
            ['groups_clubs', formData.groups_clubs],
            ['best_procedures', formData.best_procedures],
            ['total_surgeries', formData.total_surgeries],
            ['happy_patients_percent', formData.happy_patients_percent],
            ['bio', formData.bio],
            ['email', formData.email],
            ['phone', formData.phone],
        ]
            .filter(([, value]) => String(value).trim().length > 0)
            .map(([key, value]) => `${key}: ${String(value).trim()}`)
            .join('\n');

        return values || 'name: staff member';
    };

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    useEffect(() => {
        loadStaff();
    }, []);

    useEffect(() => {
        if (!isLocalPreviewUrl(imagePreview)) {
            return;
        }

        return () => {
            URL.revokeObjectURL(imagePreview);
        };
    }, [imagePreview]);

    useEffect(() => {
        const hasChanges = !areJsonValuesEqual(staff, originalStaff);
        logger.log('Checking changes:', {
            hasChanges,
            staffLength: staff.length,
            originalLength: originalStaff.length,
        });
        setHasChanges(hasChanges);
    }, [staff, originalStaff]);

    const loadStaff = async () => {
        try {
            const response = await adminApi.getStaff(false);
            const staffData = renumberStaffOrder(response.data || []);
            setStaff(staffData);
            setOriginalStaff(clonePlainData(staffData));
            setHasChanges(false);
        } catch (error) {
            logger.error('Failed to load staff:', {
                error: error instanceof Error ? error : new Error(String(error)),
            });
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (member: Staff) => {
        setEditingStaff(member);
        setFormData({
            name: member.name,
            title: member.title,
            specialization: member.specialization || '',
            specialties: member.specialties || '',
            top_skills: member.top_skills || '',
            achievements: member.achievements || '',
            patient_style: member.patient_style || '',
            groups_clubs: member.groups_clubs || '',
            best_procedures: member.best_procedures || '',
            total_surgeries:
                member.total_surgeries !== undefined && member.total_surgeries !== null
                    ? String(member.total_surgeries)
                    : '',
            happy_patients_percent:
                member.happy_patients_percent !== undefined &&
                member.happy_patients_percent !== null
                    ? String(member.happy_patients_percent)
                    : '',
            bio: member.bio || '',
            email: member.email || '',
            phone: member.phone || '',
            order_index: member.order_index,
            consultation_status: member.consultation_status || 'available',
            is_doctor: Boolean(member.is_doctor),
        });
        setImagePreview(member.image_url || null);
        setSeoData({
            seo_title: member.seo_title || '',
            seo_description: member.seo_description || '',
            seo_keywords: member.seo_keywords || '',
            canonical_url: member.canonical_url || '',
            og_title: member.og_title || '',
            og_description: member.og_description || '',
            og_image_alt: member.og_image_alt || '',
            image_alt: member.image_alt || '',
            schema_markup: toSchemaMarkupString(extractStaffSchemaMarkup(member.seo_data)),
        });
        setStaffSlug(member.slug || '');
        setShowForm(true);
    };

    const handleInlineEdit = (id: number, field: keyof Staff, value: any) => {
        logger.log('Inline edit:', { id, field, value });
        setStaff((prev) => {
            const updated = prev.map((member) =>
                member.id === id ? { ...member, [field]: value } : member
            );
            logger.log('Updated staff:', updated);
            return updated;
        });
    };

    const handleSaveAllChanges = async () => {
        setSaving(true);
        try {
            // Check if order changed
            const orderChanged = staff.some((member, index) => {
                const originalIndex = originalStaff.findIndex((orig) => orig.id === member.id);
                return originalIndex !== index;
            });

            // Save order if changed
            if (orderChanged) {
                const order = staff.map((member) => member.id);
                await adminApi.reorderStaff(order);
            }

            // Save field changes
            const updatedStaff = staff.filter((member) => {
                const original = originalStaff.find((orig) => orig.id === member.id);
                return original ? !areJsonValuesEqual(original, member) : false;
            });

            for (const member of updatedStaff) {
                const data = buildStaffUpdateFormData(member);
                await adminApi.updateStaff(member.id, data);
            }

            setOriginalStaff(clonePlainData(staff));
            setHasChanges(false);
            alert('Zmiany zostały zapisane');
        } catch (error) {
            logger.error('Failed to save changes:', { error: error });
            alert('Nie udało się zapisać zmian');
        } finally {
            setSaving(false);
        }
    };

    const handleNew = () => {
        setEditingStaff(null);
        setFormData({
            name: '',
            title: '',
            specialization: '',
            specialties: '',
            top_skills: '',
            achievements: '',
            patient_style: '',
            groups_clubs: '',
            best_procedures: '',
            total_surgeries: '',
            happy_patients_percent: '',
            bio: '',
            email: '',
            phone: '',
            order_index: 0,
            consultation_status: 'available',
            is_doctor: false,
        });
        setImageFile(null);
        setImagePreview(null);
        setSeoData({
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
        setStaffSlug('');
        setShowForm(true);
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);

        try {
            const data = new FormData();
            Object.entries(formData).forEach(([key, value]) => {
                if (!editingStaff && key === 'order_index') {
                    return;
                }

                if (key === 'is_doctor') {
                    data.append(key, value ? '1' : '0');
                } else {
                    data.append(key, String(value));
                }
            });

            if (imageFile) {
                const uploadResult = await adminApi.uploadImage(imageFile, 'staff');
                if (!uploadResult.success || !uploadResult.data?.url) {
                    throw new Error(uploadResult.error || 'Nie udało się przesłać zdjęcia');
                }
                data.append('image_url', uploadResult.data.url);
            }

            const resolvedSlug = staffSlug.trim() || generateSeoSlug(formData.name);
            if (resolvedSlug) {
                data.append('slug', resolvedSlug);
                if (!staffSlug.trim()) {
                    setStaffSlug(resolvedSlug);
                }
            }
            if (seoData.seo_title) data.append('seo_title', seoData.seo_title);
            if (seoData.seo_description) data.append('seo_description', seoData.seo_description);
            if (seoData.seo_keywords) data.append('seo_keywords', seoData.seo_keywords);
            if (seoData.canonical_url) data.append('canonical_url', seoData.canonical_url);
            if (seoData.og_title) data.append('og_title', seoData.og_title);
            if (seoData.og_description) data.append('og_description', seoData.og_description);
            if (seoData.og_image_alt) data.append('og_image_alt', seoData.og_image_alt);
            if (seoData.image_alt) data.append('image_alt', seoData.image_alt);

            const schemaMarkupRaw = seoData.schema_markup.trim();
            if (schemaMarkupRaw) {
                try {
                    const parsedSchema = JSON.parse(schemaMarkupRaw) as Record<string, unknown>;
                    const existingSeoData =
                        editingStaff?.seo_data &&
                        typeof editingStaff.seo_data === 'object' &&
                        !Array.isArray(editingStaff.seo_data)
                            ? (editingStaff.seo_data as Record<string, unknown>)
                            : {};

                    data.append(
                        'seo_data',
                        JSON.stringify({
                            ...existingSeoData,
                            schemaMarkup: parsedSchema,
                        })
                    );
                } catch {
                    alert('Schema Markup (JSON-LD) musi być poprawnym JSON.');
                    setSaving(false);
                    return;
                }
            }

            const seoAnalysis = analyzeStaffSeo({
                name: formData.name,
                title: formData.title,
                specialization: formData.specialization,
                slug: staffSlug,
                bio: formData.bio,
                seoTitle: seoData.seo_title,
                seoDescription: seoData.seo_description,
                seoKeywords: seoData.seo_keywords,
                canonicalUrl: seoData.canonical_url,
                imageAlt: seoData.image_alt,
                hasImage: !!(imageFile || imagePreview),
                ogTitle: seoData.og_title,
                ogDescription: seoData.og_description,
            });
            data.append('seo_score', String(seoAnalysis.overall.score));

            if (editingStaff) {
                await adminApi.updateStaff(editingStaff.id, data);
            } else {
                await adminApi.createStaff(data);
            }

            setShowForm(false);
            setImageFile(null);
            loadStaff();
        } catch (error) {
            logger.error('Failed to save staff:', { error: error });
            alert('Nie udało się zapisać');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Czy na pewno chcesz usunąć tego członka zespołu?')) return;

        try {
            await adminApi.deleteStaff(id);
            loadStaff();
        } catch (error: any) {
            logger.error('Failed to delete staff:', { error: error });
            const errorMessage = error?.message || 'Nie udało się usunąć';
            alert(`Błąd usuwania: ${errorMessage}`);
        }
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;

        if (over && active.id !== over.id) {
            setStaff((items) => {
                const oldIndex = items.findIndex((item) => item.id === active.id);
                const newIndex = items.findIndex((item) => item.id === over.id);
                return renumberStaffOrder(arrayMove(items, oldIndex, newIndex));
            });
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]"></div>
            </div>
        );
    }

    return (
        <div>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
                <h2 className="text-xl sm:text-2xl font-bold text-[#1A2332]">
                    Zarządzanie zespołem
                </h2>
                <div className="flex flex-wrap gap-2">
                    {hasChanges && (
                        <button
                            onClick={handleSaveAllChanges}
                            disabled={saving}
                            className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50"
                        >
                            <Save size={20} />
                            {saving ? 'Zapisywanie...' : 'Zapisz zmiany'}
                        </button>
                    )}
                    <button
                        onClick={handleNew}
                        className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors"
                    >
                        <Plus size={20} /> Dodaj członka
                    </button>
                </div>
            </div>

            {/* Staff List */}
            <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
            >
                <SortableContext
                    items={staff.map((m) => m.id)}
                    strategy={verticalListSortingStrategy}
                >
                    <div className="grid gap-4">
                        {staff.map((member) => (
                            <SortableStaffItem
                                key={member.id}
                                member={member}
                                onEdit={handleEdit}
                                onDelete={handleDelete}
                                onInlineEdit={handleInlineEdit}
                                onCalendar={setCalendarStaff}
                            />
                        ))}

                        {staff.length === 0 && (
                            <div className="text-center py-12 text-[#5A6A7E]">
                                Brak członków zespołu. Kliknij "Dodaj członka" aby dodać pierwszego.
                            </div>
                        )}
                    </div>
                </SortableContext>
            </DndContext>

            {/* Form Modal */}
            {showForm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] w-full max-w-4xl max-h-[95vh] overflow-y-auto">
                        <div className="p-6 border-b flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <h3 className="text-xl font-bold">
                                    {editingStaff
                                        ? 'Edytuj członka zespołu'
                                        : 'Nowy członek zespołu'}
                                </h3>
                                <AIFormFillButton
                                    formType="staff"
                                    autoFillText={buildStaffAutoFillText()}
                                    onFill={(data) => {
                                        setFormData((prev) => ({
                                            ...prev,
                                            name:
                                                typeof data.name === 'string' && data.name
                                                    ? data.name
                                                    : prev.name,
                                            title:
                                                typeof data.title === 'string' && data.title
                                                    ? data.title
                                                    : prev.title,
                                            specialization:
                                                typeof data.specialization === 'string' &&
                                                data.specialization
                                                    ? data.specialization
                                                    : prev.specialization,
                                            specialties:
                                                typeof data.specialties === 'string' &&
                                                data.specialties
                                                    ? data.specialties
                                                    : prev.specialties,
                                            top_skills:
                                                typeof data.top_skills === 'string' &&
                                                data.top_skills
                                                    ? data.top_skills
                                                    : prev.top_skills,
                                            achievements:
                                                typeof data.achievements === 'string' &&
                                                data.achievements
                                                    ? data.achievements
                                                    : prev.achievements,
                                            patient_style:
                                                typeof data.patient_style === 'string' &&
                                                data.patient_style
                                                    ? data.patient_style
                                                    : prev.patient_style,
                                            groups_clubs:
                                                typeof data.groups_clubs === 'string' &&
                                                data.groups_clubs
                                                    ? data.groups_clubs
                                                    : prev.groups_clubs,
                                            best_procedures:
                                                typeof data.best_procedures === 'string' &&
                                                data.best_procedures
                                                    ? data.best_procedures
                                                    : prev.best_procedures,
                                            total_surgeries:
                                                typeof data.total_surgeries === 'number'
                                                    ? String(data.total_surgeries)
                                                    : prev.total_surgeries,
                                            happy_patients_percent:
                                                typeof data.happy_patients_percent === 'number'
                                                    ? String(data.happy_patients_percent)
                                                    : prev.happy_patients_percent,
                                            bio:
                                                typeof data.bio === 'string' && data.bio
                                                    ? data.bio
                                                    : prev.bio,
                                            email:
                                                typeof data.email === 'string' && data.email
                                                    ? data.email
                                                    : prev.email,
                                            phone:
                                                typeof data.phone === 'string' && data.phone
                                                    ? data.phone
                                                    : prev.phone,
                                        }));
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
                                <div className="w-24 h-24 rounded-full bg-gray-200 overflow-hidden flex-shrink-0">
                                    {imagePreview ? (
                                        isLocalPreviewUrl(imagePreview) ? (
                                            <img
                                                src={imagePreview}
                                                alt="Preview"
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <Image
                                                src={imagePreview}
                                                alt="Preview"
                                                className="w-full h-full object-cover"
                                                width={96}
                                                height={96}
                                                unoptimized
                                            />
                                        )
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-[#8FA0B4]">
                                            <Upload size={24} />
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <label className="block">
                                        <span className="px-4 py-2 bg-[#F0F4F8] hover:bg-[#E8ECF0] rounded-lg cursor-pointer inline-block transition-colors">
                                            Wybierz zdjęcie
                                        </span>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleImageChange}
                                            className="hidden"
                                        />
                                    </label>
                                    <p className="text-xs text-[#5A6A7E] mt-1">
                                        JPG, PNG, max 10MB
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Imię i nazwisko *
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.name}
                                        onChange={(e) =>
                                            setFormData({ ...formData, name: e.target.value })
                                        }
                                        required
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Stanowisko *
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.title}
                                        onChange={(e) =>
                                            setFormData({ ...formData, title: e.target.value })
                                        }
                                        required
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Specjalizacja
                                </label>
                                <input
                                    type="text"
                                    value={formData.specialization}
                                    onChange={(e) =>
                                        setFormData({ ...formData, specialization: e.target.value })
                                    }
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Specialties (lista, oddziel przecinkami)
                                </label>
                                <input
                                    type="text"
                                    value={formData.specialties}
                                    onChange={(e) =>
                                        setFormData({ ...formData, specialties: e.target.value })
                                    }
                                    placeholder="np. rhinoplasty, liposuction"
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Top Skills
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.top_skills}
                                        onChange={(e) =>
                                            setFormData({ ...formData, top_skills: e.target.value })
                                        }
                                        placeholder="np. precision surgery, revision cases"
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Patient Style
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.patient_style}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                patient_style: e.target.value,
                                            })
                                        }
                                        placeholder="np. calm, caring"
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Achievements (lista)
                                    </label>
                                    <textarea
                                        value={formData.achievements}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                achievements: e.target.value,
                                            })
                                        }
                                        rows={4}
                                        placeholder="np. 500+ surgeries, international speaker"
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Groups/Clubs (lista)
                                    </label>
                                    <textarea
                                        value={formData.groups_clubs}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                groups_clubs: e.target.value,
                                            })
                                        }
                                        rows={4}
                                        placeholder="np. PTChP"
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Best Procedures (lista)
                                </label>
                                <textarea
                                    value={formData.best_procedures}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            best_procedures: e.target.value,
                                        })
                                    }
                                    rows={4}
                                    placeholder="np. rhinoplasty, facelift"
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Stats: Total Surgeries
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        value={formData.total_surgeries}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                total_surgeries: e.target.value,
                                            })
                                        }
                                        placeholder="np. 2000"
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Stats: Happy Patients (%)
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        max={100}
                                        value={formData.happy_patients_percent}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                happy_patients_percent: e.target.value,
                                            })
                                        }
                                        placeholder="np. 98"
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Bio
                                </label>
                                <textarea
                                    value={formData.bio}
                                    onChange={(e) =>
                                        setFormData({ ...formData, bio: e.target.value })
                                    }
                                    rows={10}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Email
                                    </label>
                                    <input
                                        type="email"
                                        value={formData.email}
                                        onChange={(e) =>
                                            setFormData({ ...formData, email: e.target.value })
                                        }
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Telefon
                                    </label>
                                    <input
                                        type="tel"
                                        value={formData.phone}
                                        onChange={(e) =>
                                            setFormData({ ...formData, phone: e.target.value })
                                        }
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                            </div>

                            {/* Isolated Media (profile + description photos) */}
                            <ProfilesMediaUploader
                                entityType="staff"
                                entityId={editingStaff?.id ?? null}
                            />

                            {/* Translations */}
                            <TranslationTabs
                                entityType="staff"
                                entityId={editingStaff?.id ?? null}
                                fields={[
                                    { key: 'name', label: 'Imię i nazwisko', type: 'text' },
                                    { key: 'title', label: 'Stanowisko', type: 'text' },
                                    { key: 'specialization', label: 'Specjalizacja', type: 'text' },
                                    {
                                        key: 'specialties',
                                        label: 'Specialties (lista)',
                                        type: 'textarea',
                                    },
                                    { key: 'top_skills', label: 'Top Skills', type: 'text' },
                                    {
                                        key: 'achievements',
                                        label: 'Achievements (lista)',
                                        type: 'textarea',
                                    },
                                    { key: 'patient_style', label: 'Patient Style', type: 'text' },
                                    {
                                        key: 'groups_clubs',
                                        label: 'Groups/Clubs (lista)',
                                        type: 'textarea',
                                    },
                                    {
                                        key: 'best_procedures',
                                        label: 'Best Procedures (lista)',
                                        type: 'textarea',
                                    },
                                    { key: 'bio', label: 'Bio', type: 'textarea' },
                                ]}
                                sourceValues={{
                                    name: formData.name,
                                    title: formData.title,
                                    specialization: formData.specialization,
                                    specialties: formData.specialties,
                                    top_skills: formData.top_skills,
                                    achievements: formData.achievements,
                                    patient_style: formData.patient_style,
                                    groups_clubs: formData.groups_clubs,
                                    best_procedures: formData.best_procedures,
                                    bio: formData.bio,
                                }}
                            />

                            {/* Certifications Manager */}
                            {editingStaff?.id && (
                                <div className="border-t pt-6">
                                    <StaffCertificationsManager
                                        staffId={editingStaff.id}
                                        staffName={editingStaff.name}
                                    />
                                </div>
                            )}

                            {/* SEO Fields */}
                            <div className="border-t pt-6">
                                <StaffSeoFields
                                    name={formData.name}
                                    title={formData.title}
                                    specialization={formData.specialization}
                                    slug={staffSlug}
                                    bio={formData.bio}
                                    hasImage={!!(imageFile || imagePreview)}
                                    imageUrl={imagePreview || undefined}
                                    seoData={seoData}
                                    onSeoChange={setSeoData}
                                    onSlugChange={setStaffSlug}
                                    existingId={editingStaff?.id}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-2">
                                    Klasyfikacja personelu
                                </label>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setFormData({ ...formData, is_doctor: !formData.is_doctor })
                                    }
                                    className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 transition-all ${
                                        formData.is_doctor
                                            ? 'border-[#1D5394] bg-[#EAF1FB] text-[#1D5394] shadow-sm'
                                            : 'border-[#DDE2E8] bg-white text-[#5A6A7E] hover:border-[#8FA0B4]'
                                    }`}
                                >
                                    <Stethoscope size={18} />
                                    <span className="text-sm font-medium">
                                        {formData.is_doctor
                                            ? 'Lekarz (Doctor)'
                                            : 'Oznacz jako lekarza'}
                                    </span>
                                </button>
                                <p className="text-xs text-[#8FA0B4] mt-1">
                                    Lekarze są widoczni w kalendarzu konsultacji i cennikach
                                    zabiegów
                                </p>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-2">
                                    Dostępność do konsultacji
                                </label>
                                <div className="flex gap-4">
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="radio"
                                            name="consultation_status"
                                            value="available"
                                            checked={formData.consultation_status === 'available'}
                                            onChange={(e) =>
                                                setFormData({
                                                    ...formData,
                                                    consultation_status: e.target.value as
                                                        | 'available'
                                                        | 'unavailable',
                                                })
                                            }
                                            className="w-4 h-4 text-[#1D5394] focus:ring-[#1D5394]"
                                        />
                                        <span className="text-sm">Dostępny do konsultacji</span>
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="radio"
                                            name="consultation_status"
                                            value="unavailable"
                                            checked={formData.consultation_status === 'unavailable'}
                                            onChange={(e) =>
                                                setFormData({
                                                    ...formData,
                                                    consultation_status: e.target.value as
                                                        | 'available'
                                                        | 'unavailable',
                                                })
                                            }
                                            className="w-4 h-4 text-[#1D5394] focus:ring-[#1D5394]"
                                        />
                                        <span className="text-sm">Niedostępny do konsultacji</span>
                                    </label>
                                </div>
                            </div>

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

            {/* Calendar Modal */}
            {calendarStaff && (
                <StaffCalendarModal
                    staff={calendarStaff}
                    onClose={() => setCalendarStaff(null)}
                    onSave={() => {
                        loadStaff();
                    }}
                />
            )}
        </div>
    );
}

interface SortableStaffItemProps {
    member: Staff;
    onEdit: (member: Staff) => void;
    onDelete: (id: number) => void;
    onInlineEdit: (id: number, field: keyof Staff, value: any) => void;
    onCalendar: (member: Staff) => void;
}

function SortableStaffItem({
    member,
    onEdit,
    onDelete,
    onInlineEdit,
    onCalendar,
}: SortableStaffItemProps) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: member.id,
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-4 hover:shadow-[0_3px_12px_rgba(45,65,90,0.12)] transition-shadow"
        >
            <div className="flex items-start gap-4">
                <button
                    {...attributes}
                    {...listeners}
                    className="cursor-grab active:cursor-grabbing p-2 text-[#8FA0B4] hover:text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg transition-colors flex-shrink-0"
                    title="Przeciągnij aby zmienić kolejność"
                >
                    <GripVertical size={20} />
                </button>
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gray-200 overflow-hidden flex-shrink-0">
                    {member.image_url ? (
                        <Image
                            src={member.image_url}
                            alt={member.name}
                            className="w-full h-full object-cover"
                            width={64}
                            height={64}
                            unoptimized
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#8FA0B4] text-xl font-bold">
                            {member.name.charAt(0)}
                        </div>
                    )}
                </div>
                <div className="flex-1 min-w-0">
                    <input
                        type="text"
                        value={member.name}
                        onChange={(e) => onInlineEdit(member.id, 'name', e.target.value)}
                        className="font-semibold text-[#1A2332] bg-white border border-[#DDE2E8] rounded px-2 py-1 mb-1 w-full text-sm sm:text-base focus:border-[#1D5394] focus:outline-none focus:ring-1 focus:ring-[#1D5394]"
                    />
                    <input
                        type="text"
                        value={member.title}
                        onChange={(e) => onInlineEdit(member.id, 'title', e.target.value)}
                        className="text-xs sm:text-sm text-[#5A6A7E] bg-white border border-[#DDE2E8] rounded px-2 py-1 mb-1 w-full focus:border-[#1D5394] focus:outline-none focus:ring-1 focus:ring-[#1D5394]"
                    />
                    <input
                        type="text"
                        value={member.specialization || ''}
                        onChange={(e) => onInlineEdit(member.id, 'specialization', e.target.value)}
                        placeholder="Specjalizacja"
                        className="text-xs text-[#1D5394] bg-white border border-[#DDE2E8] rounded px-2 py-1 w-full focus:border-[#1D5394] focus:outline-none focus:ring-1 focus:ring-[#1D5394]"
                    />

                    <div className="mt-2 space-y-1.5">
                        {member.specialties && (
                            <p className="text-[11px] text-[#5A6A7E] leading-relaxed">
                                <span className="font-medium text-[#1A2332]">Specialties:</span>{' '}
                                {member.specialties}
                            </p>
                        )}
                        {member.top_skills && (
                            <p className="text-[11px] text-[#5A6A7E] leading-relaxed">
                                <span className="font-medium text-[#1A2332]">Top Skills:</span>{' '}
                                {member.top_skills}
                            </p>
                        )}
                        {(member.total_surgeries != null ||
                            member.happy_patients_percent != null) && (
                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                                {member.total_surgeries != null && (
                                    <span className="px-2 py-0.5 text-[10px] rounded-full bg-[#EAF1FB] text-[#1D5394]">
                                        {member.total_surgeries.toLocaleString()}+ surgeries
                                    </span>
                                )}
                                {member.happy_patients_percent != null && (
                                    <span className="px-2 py-0.5 text-[10px] rounded-full bg-[#EAF6EF] text-[#0F7A52]">
                                        {member.happy_patients_percent}% happy patients
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t">
                <button
                    onClick={() => onInlineEdit(member.id, 'is_active', !member.is_active)}
                    className={`px-2 py-1 text-xs rounded-full transition-colors ${
                        member.is_active
                            ? 'bg-[#EAF6EF] text-[#0F7A52] hover:bg-green-200'
                            : 'bg-[#F0F4F8] text-[#5A6A7E] hover:bg-[#E8ECF0]'
                    }`}
                >
                    {member.is_active ? 'Aktywny' : 'Nieaktywny'}
                </button>
                <button
                    onClick={() => onInlineEdit(member.id, 'is_doctor', !member.is_doctor)}
                    className={`flex items-center gap-1 px-2 py-1 text-xs rounded-full transition-colors ${
                        member.is_doctor
                            ? 'bg-[#EAF1FB] text-[#1D5394] hover:bg-blue-200 ring-1 ring-[#1D5394]/20'
                            : 'bg-[#F0F4F8] text-[#8FA0B4] hover:bg-[#E8ECF0]'
                    }`}
                    title="Klasyfikacja: Lekarz"
                >
                    <Stethoscope size={12} />
                    {member.is_doctor ? 'Lekarz' : 'Nie-lekarz'}
                </button>
                <button
                    onClick={() =>
                        onInlineEdit(
                            member.id,
                            'consultation_status',
                            member.consultation_status === 'available' ? 'unavailable' : 'available'
                        )
                    }
                    className={`px-2 py-1 text-xs rounded-full transition-colors ${
                        member.consultation_status === 'available'
                            ? 'bg-[#EAF1FB] text-[#1D5394] hover:bg-blue-200'
                            : 'bg-[#FBF3EA] text-[#A0620D] hover:bg-orange-200'
                    }`}
                    title="Dostępność do konsultacji"
                >
                    {member.consultation_status === 'available' ? '✓ Konsultacje' : '✗ Konsultacje'}
                </button>
                <button
                    onClick={() => onCalendar(member)}
                    className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors"
                    title="Kalendarz dostępności"
                >
                    <Calendar size={18} />
                </button>
                <button
                    onClick={() => onEdit(member)}
                    className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors"
                >
                    <Edit2 size={18} />
                </button>
                <button
                    onClick={() => onDelete(member.id)}
                    className="p-2 text-[#8FA0B4] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                    <Trash2 size={18} />
                </button>
            </div>
        </div>
    );
}
