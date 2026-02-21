'use client';

import { useState, useEffect } from 'react';
import { adminApi, type Procedure, type PriceHistory, type Staff } from '@/services/adminApi';
import {
    Plus,
    Edit2,
    Trash2,
    X,
    Save,
    Upload,
    Clock,
    DollarSign,
    History,
    RefreshCw,
    Search,
    Filter,
} from 'lucide-react';

export default function PriceManager() {
    const [procedures, setProcedures] = useState<Procedure[]>([]);
    const [staff, setStaff] = useState<Staff[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [showHistory, setShowHistory] = useState(false);
    const [showBulkUpdate, setShowBulkUpdate] = useState(false);
    const [editingProcedure, setEditingProcedure] = useState<Procedure | null>(null);
    const [selectedProcedure, setSelectedProcedure] = useState<Procedure | null>(null);
    const [priceHistory, setPriceHistory] = useState<PriceHistory[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [categories, setCategories] = useState<string[]>([]);
    const [bulkPrices, setBulkPrices] = useState<{ id: number; price: number; name: string }[]>([]);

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
    });
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [proceduresRes, staffRes] = await Promise.all([
                adminApi.getProcedures({ activeOnly: false }),
                adminApi.getStaff(false),
            ]);
            setProcedures(proceduresRes.data || []);
            setStaff(staffRes.data || []);

            const uniqueCategories = [
                ...new Set((proceduresRes.data || []).map((p) => p.category).filter(Boolean)),
            ] as string[];
            setCategories(uniqueCategories);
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
        });
        setImagePreview(procedure.image_url || null);
        setShowForm(true);
    };

    const handleNew = () => {
        setEditingProcedure(null);
        setFormData({
            name: '',
            category: '',
            subcategory: '',
            description: '',
            requirements: '',
            price: 0,
            price_text: '',
            duration_minutes: 60,
            staff_ids: [],
        });
        setImageFile(null);
        setImagePreview(null);
        setShowForm(true);
    };

    const handleViewHistory = async (procedure: Procedure) => {
        setSelectedProcedure(procedure);
        try {
            const response = await adminApi.getPriceHistory(procedure.id);
            setPriceHistory(response.data || []);
            setShowHistory(true);
        } catch (error) {
            console.error('Failed to load price history:', error);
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
        } catch (error) {
            console.error('Failed to save procedure:', error);
            alert('Nie udało się zapisać');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Czy na pewno chcesz usunąć ten zabieg?')) return;

        try {
            await adminApi.deleteProcedure(id);
            loadData();
        } catch (error) {
            console.error('Failed to delete procedure:', error);
            alert('Nie udało się usunąć');
        }
    };

    const handleOpenBulkUpdate = () => {
        setBulkPrices(procedures.map((p) => ({ id: p.id, price: p.price, name: p.name })));
        setShowBulkUpdate(true);
    };

    const handleBulkPriceChange = (id: number, newPrice: number) => {
        setBulkPrices((prev) => prev.map((p) => (p.id === id ? { ...p, price: newPrice } : p)));
    };

    const handleBulkUpdate = async () => {
        const updates = bulkPrices
            .filter((bp) => {
                const original = procedures.find((p) => p.id === bp.id);
                return original && original.price !== bp.price;
            })
            .map((bp) => ({ id: bp.id, price: bp.price }));

        if (updates.length === 0) {
            alert('Brak zmian do zapisania');
            return;
        }

        try {
            await adminApi.bulkUpdatePrices(updates);
            setShowBulkUpdate(false);
            loadData();
        } catch (error) {
            console.error('Failed to bulk update prices:', error);
            alert('Nie udało się zaktualizować cen');
        }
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
            if (!acc[category]) acc[category] = [];
            acc[category].push(procedure);
            return acc;
        },
        {} as Record<string, Procedure[]>
    );

    if (loading) {
        return (
            <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
            </div>
        );
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Zarządzanie cenami zabiegów</h2>
                <div className="flex gap-2">
                    <button
                        onClick={handleOpenBulkUpdate}
                        className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                    >
                        <RefreshCw size={20} /> Aktualizacja zbiorcza
                    </button>
                    <button
                        onClick={handleNew}
                        className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                    >
                        <Plus size={20} /> Dodaj zabieg
                    </button>
                </div>
            </div>

            {/* Search and Filter */}
            <div className="bg-white rounded-xl shadow-sm p-4 mb-6 flex gap-4">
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
                        {categories.map((cat) => (
                            <option key={cat} value={cat}>
                                {cat}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Procedures by Category */}
            {Object.entries(groupedProcedures).map(([category, categoryProcedures]) => (
                <div key={category} className="mb-8">
                    <h3 className="text-lg font-semibold text-gray-700 mb-4">{category}</h3>
                    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                        <table className="w-full">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                                        Nazwa
                                    </th>
                                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                                        Podkategoria
                                    </th>
                                    <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">
                                        Czas
                                    </th>
                                    <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">
                                        Cena (PLN)
                                    </th>
                                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                                        Personel
                                    </th>
                                    <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">
                                        Status
                                    </th>
                                    <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">
                                        Akcje
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {categoryProcedures.map((procedure) => (
                                    <tr key={procedure.id} className="hover:bg-gray-50">
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                {procedure.image_url ? (
                                                    <img
                                                        src={procedure.image_url}
                                                        alt=""
                                                        className="w-10 h-10 rounded-lg object-cover"
                                                    />
                                                ) : (
                                                    <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center text-purple-600 font-bold">
                                                        {procedure.name.charAt(0)}
                                                    </div>
                                                )}
                                                <span className="font-medium text-gray-900">
                                                    {procedure.name}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-600">
                                            {procedure.subcategory || '-'}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className="flex items-center justify-center gap-1 text-sm text-gray-600">
                                                <Clock size={14} /> {procedure.duration_minutes} min
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <span className="flex items-center justify-end gap-1 text-purple-600 font-semibold">
                                                <DollarSign size={14} />{' '}
                                                {procedure.price_text ||
                                                    `${procedure.price.toFixed(2)} PLN`}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-600">
                                            {procedure.assigned_staff_ids?.length || 0} osób
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span
                                                className={`px-2 py-1 text-xs rounded-full ${procedure.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}
                                            >
                                                {procedure.is_active ? 'Aktywny' : 'Nieaktywny'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center justify-end gap-1">
                                                <button
                                                    onClick={() => handleViewHistory(procedure)}
                                                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                    title="Historia cen"
                                                >
                                                    <History size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleEdit(procedure)}
                                                    className="p-2 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                                                    title="Edytuj"
                                                >
                                                    <Edit2 size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(procedure.id)}
                                                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                    title="Usuń"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            ))}

            {filteredProcedures.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                    {searchQuery || categoryFilter
                        ? 'Brak wyników dla podanych filtrów'
                        : 'Brak zabiegów. Kliknij "Dodaj zabieg" aby dodać pierwszy.'}
                </div>
            )}

            {/* Form Modal */}
            {showForm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                        <div className="p-6 border-b flex justify-between items-center sticky top-0 bg-white">
                            <h3 className="text-xl font-bold">
                                {editingProcedure ? 'Edytuj zabieg' : 'Nowy zabieg'}
                            </h3>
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
                                        {categories.map((cat) => (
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
                                    Wymagania (np. "Na czczo")
                                </label>
                                <input
                                    type="text"
                                    value={formData.requirements}
                                    onChange={(e) =>
                                        setFormData({ ...formData, requirements: e.target.value })
                                    }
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
                                        Czas trwania (min) *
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
                                        required
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                    />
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
                                            <span className="text-sm">{member.name}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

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

            {/* Price History Modal */}
            {showHistory && selectedProcedure && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[80vh] overflow-hidden">
                        <div className="p-6 border-b flex justify-between items-center">
                            <div>
                                <h3 className="text-xl font-bold">Historia cen</h3>
                                <p className="text-sm text-gray-500">{selectedProcedure.name}</p>
                            </div>
                            <button
                                onClick={() => setShowHistory(false)}
                                className="p-2 hover:bg-gray-100 rounded-lg"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto max-h-96">
                            {priceHistory.length === 0 ? (
                                <p className="text-center text-gray-500">Brak historii zmian cen</p>
                            ) : (
                                <div className="space-y-3">
                                    {priceHistory.map((entry) => (
                                        <div
                                            key={entry.id}
                                            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                                        >
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-red-500 line-through">
                                                        {entry.old_price.toFixed(2)} PLN
                                                    </span>
                                                    <span className="text-gray-400">→</span>
                                                    <span className="text-green-600 font-semibold">
                                                        {entry.new_price.toFixed(2)} PLN
                                                    </span>
                                                </div>
                                                <p className="text-xs text-gray-500 mt-1">
                                                    {entry.changed_by_name || 'System'} •{' '}
                                                    {new Date(entry.changed_at).toLocaleDateString(
                                                        'pl-PL',
                                                        {
                                                            day: 'numeric',
                                                            month: 'long',
                                                            year: 'numeric',
                                                            hour: '2-digit',
                                                            minute: '2-digit',
                                                        }
                                                    )}
                                                </p>
                                            </div>
                                            <div
                                                className={`text-sm font-medium ${entry.new_price > entry.old_price ? 'text-green-600' : 'text-red-600'}`}
                                            >
                                                {entry.new_price > entry.old_price ? '+' : ''}
                                                {(
                                                    ((entry.new_price - entry.old_price) /
                                                        entry.old_price) *
                                                    100
                                                ).toFixed(1)}
                                                %
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Bulk Update Modal */}
            {showBulkUpdate && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[80vh] overflow-hidden">
                        <div className="p-6 border-b flex justify-between items-center">
                            <h3 className="text-xl font-bold">Aktualizacja zbiorcza cen</h3>
                            <button
                                onClick={() => setShowBulkUpdate(false)}
                                className="p-2 hover:bg-gray-100 rounded-lg"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto max-h-96">
                            <div className="space-y-2">
                                {bulkPrices.map((bp) => {
                                    const original = procedures.find((p) => p.id === bp.id);
                                    const hasChanged = original && original.price !== bp.price;
                                    return (
                                        <div
                                            key={bp.id}
                                            className={`flex items-center justify-between p-3 rounded-lg ${hasChanged ? 'bg-yellow-50' : 'bg-gray-50'}`}
                                        >
                                            <span className="font-medium">{bp.name}</span>
                                            <div className="flex items-center gap-2">
                                                {hasChanged && (
                                                    <span className="text-sm text-gray-500 line-through">
                                                        {original?.price.toFixed(2)}
                                                    </span>
                                                )}
                                                <input
                                                    type="number"
                                                    value={bp.price}
                                                    onChange={(e) =>
                                                        handleBulkPriceChange(
                                                            bp.id,
                                                            parseFloat(e.target.value) || 0
                                                        )
                                                    }
                                                    min="0"
                                                    step="0.01"
                                                    className="w-32 px-3 py-1 border rounded-lg text-right focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                                />
                                                <span className="text-sm text-gray-500">PLN</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="p-6 border-t flex justify-end gap-3">
                            <button
                                onClick={() => setShowBulkUpdate(false)}
                                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                            >
                                Anuluj
                            </button>
                            <button
                                onClick={handleBulkUpdate}
                                className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                            >
                                <Save size={18} /> Zapisz zmiany
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
