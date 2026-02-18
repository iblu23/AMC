import { useState, useEffect } from 'react';
import { adminApi, type Procedure, type Staff } from '../../services/adminApi';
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
} from 'lucide-react';
import ProcedureEditor from './ProcedureEditor';
import TranslationTabs from '../../components/admin/TranslationTabs';
import AIFormFillButton from '../../components/admin/AIFormFillButton';
import SaveStatusBar from '../../components/admin/SaveStatusBar';

export default function ProceduresManager() {
    const [procedures, setProcedures] = useState<Procedure[]>([]);
    const [staff, setStaff] = useState<Staff[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [showStaffModal, setShowStaffModal] = useState(false);
    const [editingProcedure, setEditingProcedure] = useState<Procedure | null>(null);
    const [selectedProcedure, setSelectedProcedure] = useState<Procedure | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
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
        price: 0,
        price_text: '',
        duration_minutes: 60,
        staff_ids: [] as number[],
        is_active: true,
        is_featured: false,
    });
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
    const [selectedStaffIds, setSelectedStaffIds] = useState<number[]>([]);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [proceduresRes, staffRes, categoriesRes] = await Promise.all([
                adminApi.getProcedures({ activeOnly: false }),
                adminApi.getStaff(false),
                adminApi.getProcedureCategories(),
            ]);
            setProcedures(proceduresRes.data || []);
            setStaff(staffRes.data || []);
            setCategories(categoriesRes.data || []);

            // Expand all categories by default
            const allCategories = new Set(
                (proceduresRes.data || []).map((p) => p.category || 'Inne')
            );
            setExpandedCategories(allCategories);
        } catch (error) {
            console.error('Failed to load data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (procedure: Procedure) => {
        setEditingProcedure(procedure);
        setFormData({
            name: procedure.name,
            category: procedure.category || '',
            subcategory: procedure.subcategory || '',
            description: procedure.description || '',
            requirements: procedure.requirements || '',
            price: procedure.price,
            price_text: procedure.price_text || '',
            duration_minutes: procedure.duration_minutes,
            staff_ids: procedure.assigned_staff_ids || procedure.staff_ids || [],
            is_active: Boolean(procedure.is_active),
            is_featured: Boolean(procedure.is_featured),
        });
        setImagePreview(procedure.image_url || null);
        setShowForm(true);
    };

    const handleNew = () => {
        setEditingProcedure(null);
        setFormData({
            name: '',
            category: categoryFilter || '',
            subcategory: '',
            description: '',
            requirements: '',
            price: 0,
            price_text: '',
            duration_minutes: 60,
            staff_ids: [],
            is_active: true,
            is_featured: false,
        });
        setImageFile(null);
        setImagePreview(null);
        setShowForm(true);
    };

    const handleManageStaff = (procedure: Procedure) => {
        setSelectedProcedure(procedure);
        setSelectedStaffIds(procedure.assigned_staff_ids || procedure.staff_ids || []);
        setShowStaffModal(true);
    };

    const handleSaveStaff = async () => {
        if (!selectedProcedure) return;

        try {
            await adminApi.assignStaffToProcedure(selectedProcedure.id, selectedStaffIds);
            setShowStaffModal(false);
            loadData();
        } catch (error) {
            console.error('Failed to assign staff:', error);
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
            data.append('price', String(formData.price));
            data.append('price_text', formData.price_text);
            data.append('duration_minutes', String(formData.duration_minutes));
            data.append('staff_ids', JSON.stringify(formData.staff_ids));
            data.append('is_active', formData.is_active ? 'true' : 'false');
            data.append('is_featured', formData.is_featured ? 'true' : 'false');
            if (imageFile) {
                data.append('image', imageFile);
            }

            if (editingProcedure) {
                await adminApi.updateProcedure(editingProcedure.id, data);
            } else {
                await adminApi.createProcedure(data);
            }

            setShowForm(false);
            loadData();
            setSaveStatus({ type: 'success', message: editingProcedure ? 'Zabieg zaktualizowany' : 'Zabieg utworzony' });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error) {
            console.error('Failed to save procedure:', error);
            setSaveStatus({ type: 'error', message: 'Nie udało się zapisać zabiegu' });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Czy na pewno chcesz usunąć ten zabieg?')) return;

        try {
            await adminApi.deleteProcedure(id);
            loadData();
            setSaveStatus({ type: 'success', message: 'Zabieg usunięty' });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error) {
            console.error('Failed to delete procedure:', error);
            setSaveStatus({ type: 'error', message: 'Nie udało się usunąć zabiegu' });
        }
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

    const filteredProcedures = procedures.filter((p) => {
        const matchesSearch =
            !searchQuery ||
            p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.description?.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory = !categoryFilter || p.category === categoryFilter;
        return matchesSearch && matchesCategory;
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

    const uniqueCategories = [
        ...new Set(procedures.map((p) => p.category).filter(Boolean)),
    ] as string[];

    if (loading) {
        return (
            <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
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
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    Zarządzanie zabiegami
                </h2>
                <div className="flex flex-wrap gap-2">
                    <button
                        onClick={() => setEditorView({ show: true })}
                        className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors text-sm sm:text-base"
                    >
                        <FileEdit size={18} /> <span className="hidden sm:inline">Pełny</span>{' '}
                        Edytor
                    </button>
                    <button
                        onClick={handleNew}
                        className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm sm:text-base"
                    >
                        <Plus size={18} /> Dodaj
                    </button>
                </div>
            </div>

            {/* Search and Filter */}
            <div className="bg-white rounded-xl shadow-sm p-3 sm:p-4 mb-6 flex flex-col sm:flex-row gap-3 sm:gap-4">
                <div className="flex-1 relative">
                    <Search
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                        type="text"
                        placeholder="Szukaj zabiegu..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                </div>
                <div className="relative">
                    <Filter
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="pl-10 pr-8 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent appearance-none bg-white"
                    >
                        <option value="">Wszystkie kategorie</option>
                        {uniqueCategories.map((cat) => (
                            <option key={cat} value={cat}>
                                {cat}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Procedures by Category */}
            {Object.entries(groupedProcedures).map(([category, subcategories]) => (
                <div key={category} className="mb-6">
                    <button
                        onClick={() => toggleCategory(category)}
                        className="flex items-center gap-2 w-full text-left p-3 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors mb-2"
                    >
                        {expandedCategories.has(category) ? (
                            <ChevronDown size={20} />
                        ) : (
                            <ChevronRight size={20} />
                        )}
                        <span className="font-semibold text-gray-800">{category}</span>
                        <span className="text-sm text-gray-500">
                            ({Object.values(subcategories).flat().length} zabiegów)
                        </span>
                    </button>

                    {expandedCategories.has(category) && (
                        <div className="ml-4 space-y-4">
                            {Object.entries(subcategories).map(
                                ([subcategory, subcategoryProcedures]) => (
                                    <div key={subcategory}>
                                        {subcategory !== 'Ogólne' && (
                                            <h4 className="text-sm font-medium text-gray-600 mb-2 ml-2">
                                                {subcategory}
                                            </h4>
                                        )}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
                                            {subcategoryProcedures.map((procedure) => (
                                                <div
                                                    key={procedure.id}
                                                    onClick={() =>
                                                        setEditorView({
                                                            show: true,
                                                            procedureId: procedure.id,
                                                        })
                                                    }
                                                    className="bg-white rounded-lg shadow-sm hover:shadow-md transition-all cursor-pointer border border-transparent hover:border-purple-200 group flex flex-col overflow-hidden"
                                                >
                                                    {/* Card Image Area */}
                                                    <div className="h-48 bg-gray-100 relative overflow-hidden">
                                                        {procedure.image_url ? (
                                                            <img
                                                                src={procedure.image_url}
                                                                alt={procedure.name}
                                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                            />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center text-gray-300">
                                                                <ImageIcon
                                                                    size={48}
                                                                    strokeWidth={1}
                                                                />
                                                            </div>
                                                        )}
                                                        <div className="absolute top-3 right-3 flex gap-2">
                                                            {procedure.is_featured && (
                                                                <span className="px-2 py-1 text-xs font-medium rounded-full backdrop-blur-md bg-amber-500/10 text-amber-700 border border-amber-200">
                                                                    Wyróżniony
                                                                </span>
                                                            )}
                                                            <span
                                                                className={`px-2 py-1 text-xs font-medium rounded-full backdrop-blur-md ${procedure.is_active ? 'bg-green-500/10 text-green-700 border border-green-200' : 'bg-gray-500/10 text-gray-600 border border-gray-200'}`}
                                                            >
                                                                {procedure.is_active
                                                                    ? 'Aktywny'
                                                                    : 'Wersja robocza'}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {/* Card Content */}
                                                    <div className="p-5 flex-1 flex flex-col">
                                                        <h4 className="font-semibold text-lg text-gray-900 mb-2 line-clamp-1 group-hover:text-purple-700 transition-colors">
                                                            {procedure.name}
                                                        </h4>

                                                        <p className="text-sm text-gray-500 line-clamp-2 mb-4 flex-1">
                                                            {procedure.description || 'Brak opisu'}
                                                        </p>

                                                        <div className="flex items-center justify-between pt-4 border-t border-gray-100 mt-auto">
                                                            <div className="flex items-center gap-4 text-sm text-gray-600">
                                                                <span
                                                                    className="flex items-center gap-1.5"
                                                                    title="Liczba kroków"
                                                                >
                                                                    <Layers
                                                                        size={16}
                                                                        className="text-purple-400"
                                                                    />
                                                                    {procedure.step_count || 0}{' '}
                                                                    kroków
                                                                </span>
                                                                <span className="flex items-center gap-1.5">
                                                                    <Clock
                                                                        size={16}
                                                                        className="text-purple-400"
                                                                    />
                                                                    {procedure.duration_minutes} min
                                                                </span>
                                                            </div>
                                                            <span className="text-lg font-semibold text-purple-700">
                                                                {procedure.price_text ||
                                                                    `${procedure.price.toLocaleString('pl-PL')} zł`}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {/* Hover Actions Overlay */}
                                                    <div className="px-5 pb-4 pt-0 md:opacity-0 md:group-hover:opacity-100 transition-opacity flex justify-end gap-2">
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleManageStaff(procedure);
                                                            }}
                                                            className="p-2 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                                                            title="Przypisz personel"
                                                        >
                                                            <Users size={18} />
                                                        </button>
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleEdit(procedure);
                                                            }}
                                                            className="p-2 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                                                            title="Szybka edycja"
                                                        >
                                                            <Edit2 size={18} />
                                                        </button>
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleDelete(procedure.id);
                                                            }}
                                                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                            title="Usuń"
                                                        >
                                                            <Trash2 size={18} />
                                                        </button>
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
                <div className="text-center py-12 text-gray-500">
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
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                        <div className="p-6 border-b flex justify-between items-center sticky top-0 bg-white">
                            <div className="flex items-center gap-3">
                                <h3 className="text-xl font-bold">
                                    {editingProcedure ? 'Edytuj zabieg' : 'Nowy zabieg'}
                                </h3>
                                <AIFormFillButton
                                    formType="procedure"
                                    onFill={(data) => {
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
                                            price: Number(data.price) || prev.price,
                                            price_text: String(data.price_text || prev.price_text),
                                            duration_minutes:
                                                Number(data.duration_minutes) ||
                                                prev.duration_minutes,
                                        }));
                                    }}
                                />
                            </div>
                            <button
                                onClick={() => setShowForm(false)}
                                className="p-2 hover:bg-gray-100 rounded-lg"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            {/* Image Upload */}
                            <div className="flex items-center gap-4">
                                <div className="w-24 h-24 rounded-lg bg-gray-200 overflow-hidden flex-shrink-0">
                                    {imagePreview ? (
                                        <img
                                            src={imagePreview}
                                            alt="Preview"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-gray-400">
                                            <Upload size={24} />
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <label className="block">
                                        <span className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer inline-block transition-colors">
                                            Wybierz zdjęcie
                                        </span>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleImageChange}
                                            className="hidden"
                                        />
                                    </label>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Nazwa zabiegu *
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.name}
                                        onChange={(e) =>
                                            setFormData({ ...formData, name: e.target.value })
                                        }
                                        required
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Kategoria
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.category}
                                        onChange={(e) =>
                                            setFormData({ ...formData, category: e.target.value })
                                        }
                                        placeholder="np. Chirurgia plastyczna"
                                        list="categories-list"
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                    />
                                    <datalist id="categories-list">
                                        {uniqueCategories.map((cat) => (
                                            <option key={cat} value={cat} />
                                        ))}
                                    </datalist>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Podkategoria
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.subcategory}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                subcategory: e.target.value,
                                            })
                                        }
                                        placeholder="np. Twarz"
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Opis
                                </label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) =>
                                        setFormData({ ...formData, description: e.target.value })
                                    }
                                    rows={3}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Wymagania przygotowawcze
                                </label>
                                <input
                                    type="text"
                                    value={formData.requirements}
                                    onChange={(e) =>
                                        setFormData({ ...formData, requirements: e.target.value })
                                    }
                                    placeholder='np. "Na czczo", "Bez makijażu"'
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                />
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Cena (PLN) *
                                    </label>
                                    <input
                                        type="number"
                                        value={formData.price}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                price: parseFloat(e.target.value) || 0,
                                            })
                                        }
                                        min="0"
                                        step="0.01"
                                        required
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Cena (tekst wyświetlany)
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.price_text}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                price_text: e.target.value,
                                            })
                                        }
                                        placeholder="np. 39.000 zł + klej tkankowy"
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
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
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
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
                                            className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
                                        />
                                        <span className="text-sm font-medium text-gray-700">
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
                                        <span className="text-sm font-medium text-gray-700">
                                            Wyróżniony
                                        </span>
                                    </label>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Przypisany personel
                                </label>
                                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto border rounded-lg p-2">
                                    {staff.map((member) => (
                                        <label
                                            key={member.id}
                                            className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={formData.staff_ids.includes(member.id)}
                                                onChange={(e) => {
                                                    if (e.target.checked) {
                                                        setFormData({
                                                            ...formData,
                                                            staff_ids: [
                                                                ...formData.staff_ids,
                                                                member.id,
                                                            ],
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
                                                className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
                                            />
                                            <div>
                                                <span className="text-sm">{member.name}</span>
                                                <span className="text-xs text-gray-500 block">
                                                    {member.specialization}
                                                </span>
                                            </div>
                                        </label>
                                    ))}
                                </div>
                            </div>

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
                                    { key: 'price_text', label: 'Cena (tekst)', type: 'text' },
                                ]}
                                sourceValues={{
                                    name: formData.name,
                                    category: formData.category,
                                    subcategory: formData.subcategory,
                                    description: formData.description,
                                    requirements: formData.requirements,
                                    price_text: formData.price_text,
                                }}
                            />

                            <div className="flex justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                >
                                    Anuluj
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50"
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
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[80vh] overflow-hidden">
                        <div className="p-6 border-b flex justify-between items-center">
                            <div>
                                <h3 className="text-xl font-bold">Przypisz personel</h3>
                                <p className="text-sm text-gray-500">{selectedProcedure.name}</p>
                            </div>
                            <button
                                onClick={() => setShowStaffModal(false)}
                                className="p-2 hover:bg-gray-100 rounded-lg"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto max-h-96">
                            <div className="space-y-2">
                                {staff.map((member) => (
                                    <label
                                        key={member.id}
                                        className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${selectedStaffIds.includes(member.id) ? 'bg-purple-50 border-purple-200 border' : 'bg-gray-50 hover:bg-gray-100'}`}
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
                                            className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
                                        />
                                        <div className="flex-1">
                                            <span className="font-medium">{member.name}</span>
                                            <span className="text-sm text-gray-500 block">
                                                {member.title} • {member.specialization}
                                            </span>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="p-6 border-t flex justify-between items-center">
                            <span className="text-sm text-gray-500">
                                {selectedStaffIds.length} osób wybranych
                            </span>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowStaffModal(false)}
                                    className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                >
                                    Anuluj
                                </button>
                                <button
                                    onClick={handleSaveStaff}
                                    className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                                >
                                    <Save size={18} /> Zapisz
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
