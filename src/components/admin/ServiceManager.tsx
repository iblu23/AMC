import { logger } from '@/lib/client-logger';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import { adminApi, type Service } from '../../services/adminApi';
import { Plus, Edit2, Trash2, X, Save, Upload, Clock, DollarSign } from 'lucide-react';
import TranslationTabs from '../../components/admin/TranslationTabs';
import AIFormFillButton from '../../components/admin/AIFormFillButton';
import SaveStatusBar from '../../components/admin/SaveStatusBar';

export default function ServiceManager() {
    const [services, setServices] = useState<Service[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingService, setEditingService] = useState<Service | null>(null);
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        duration_minutes: 60,
        price: 0,
        category: '',
        requires_consultation: false,
    });
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);

    useEffect(() => {
        loadServices();
    }, []);

    const loadServices = async () => {
        try {
            const response = await adminApi.getServices(undefined, false);
            setServices(response.data || []);
        } catch (error) {
            logger.error('Failed to load services:', { error: error });
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (service: Service) => {
        setEditingService(service);
        setFormData({
            name: service.name,
            description: service.description || '',
            duration_minutes: service.duration_minutes,
            price: service.price,
            category: service.category || '',
            requires_consultation: Boolean(service.requires_consultation),
        });
        setImagePreview(service.image_url || null);
        setShowForm(true);
    };

    const handleNew = () => {
        setEditingService(null);
        setFormData({
            name: '',
            description: '',
            duration_minutes: 60,
            price: 0,
            category: '',
            requires_consultation: false,
        });
        setImageFile(null);
        setImagePreview(null);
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
            data.append('name', formData.name);
            data.append('description', formData.description);
            data.append('duration_minutes', String(formData.duration_minutes));
            data.append('price', String(formData.price));
            data.append('category', formData.category);
            data.append('requires_consultation', formData.requires_consultation ? 'true' : 'false');
            if (imageFile) {
                data.append('image', imageFile);
            }

            if (editingService) {
                await adminApi.updateService(editingService.id, data);
            } else {
                await adminApi.createService(data);
            }

            setShowForm(false);
            loadServices();
            setSaveStatus({
                type: 'success',
                message: editingService ? 'Usługa zaktualizowana' : 'Usługa utworzona',
            });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error) {
            logger.error('Failed to save service:', { error: error });
            setSaveStatus({ type: 'error', message: 'Nie udało się zapisać usługi' });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Czy na pewno chcesz usunąć tę usługę?')) return;

        try {
            await adminApi.deleteService(id);
            loadServices();
            setSaveStatus({ type: 'success', message: 'Usługa usunięta' });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error) {
            logger.error('Failed to delete service:', { error: error });
            setSaveStatus({ type: 'error', message: 'Nie udało się usunąć usługi' });
        }
    };

    // Group services by category
    const groupedServices = services.reduce(
        (acc, service) => {
            const category = service.category || 'Inne';
            if (!acc[category]) acc[category] = [];
            acc[category].push(service);
            return acc;
        },
        {} as Record<string, Service[]>
    );

    if (loading) {
        return (
            <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]"></div>
            </div>
        );
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-[#1A2332]">Zarządzanie usługami</h2>
                <button
                    onClick={handleNew}
                    className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors"
                >
                    <Plus size={20} /> Dodaj usługę
                </button>
            </div>

            {/* Services by Category */}
            {Object.entries(groupedServices).map(([category, categoryServices]) => (
                <div key={category} className="mb-8">
                    <h3 className="text-lg font-semibold text-[#5A6A7E] mb-4">{category}</h3>
                    <div className="grid gap-4">
                        {categoryServices.map((service) => (
                            <div
                                key={service.id}
                                className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-4 flex items-center gap-4"
                            >
                                <div className="w-20 h-20 rounded-lg bg-gray-200 overflow-hidden flex-shrink-0">
                                    {service.image_url ? (
                                        <Image
                                            src={service.image_url}
                                            alt={service.name}
                                            className="w-full h-full object-cover"
                                            width={80}
                                            height={80}
                                            unoptimized
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-[#8FA0B4] text-2xl font-bold">
                                            {service.name.charAt(0)}
                                        </div>
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-semibold text-[#1A2332]">{service.name}</h4>
                                    <p className="text-sm text-[#5A6A7E] line-clamp-1">
                                        {service.description}
                                    </p>
                                    <div className="flex items-center gap-4 mt-2 text-sm">
                                        <span className="flex items-center gap-1 text-[#5A6A7E]">
                                            <Clock size={14} /> {service.duration_minutes} min
                                        </span>
                                        <span className="flex items-center gap-1 text-[#1D5394] font-medium">
                                            <DollarSign size={14} /> {service.price.toFixed(2)} PLN
                                        </span>
                                        {service.requires_consultation && (
                                            <span className="px-2 py-0.5 bg-[#FBF3EA] text-[#A0620D] text-xs rounded-full">
                                                Wymaga konsultacji
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span
                                        className={`px-2 py-1 text-xs rounded-full ${service.is_active ? 'bg-[#EAF6EF] text-[#0F7A52]' : 'bg-[#F0F4F8] text-[#5A6A7E]'}`}
                                    >
                                        {service.is_active ? 'Aktywna' : 'Nieaktywna'}
                                    </span>
                                    <button
                                        onClick={() => handleEdit(service)}
                                        className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors"
                                    >
                                        <Edit2 size={18} />
                                    </button>
                                    <button
                                        onClick={() => handleDelete(service.id)}
                                        className="p-2 text-[#8FA0B4] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ))}

            {services.length === 0 && (
                <div className="text-center py-12 text-[#5A6A7E]">
                    Brak usług. Kliknij "Dodaj usługę" aby dodać pierwszą.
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
                    <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] w-full max-w-4xl max-h-[95vh] overflow-y-auto">
                        <div className="p-6 border-b flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <h3 className="text-xl font-bold">
                                    {editingService ? 'Edytuj usługę' : 'Nowa usługa'}
                                </h3>
                                <AIFormFillButton
                                    formType="service"
                                    onFill={(data) => {
                                        setFormData((prev) => ({
                                            ...prev,
                                            name: String(data.name || prev.name),
                                            description: String(
                                                data.description || prev.description
                                            ),
                                            category: String(data.category || prev.category),
                                            duration_minutes:
                                                Number(data.duration_minutes) ||
                                                prev.duration_minutes,
                                            price: Number(data.price) || prev.price,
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
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Nazwa usługi *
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

                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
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
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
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
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Kategoria
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.category}
                                        onChange={(e) =>
                                            setFormData({ ...formData, category: e.target.value })
                                        }
                                        placeholder="np. Medycyna estetyczna"
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    id="requires_consultation"
                                    checked={formData.requires_consultation}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            requires_consultation: e.target.checked,
                                        })
                                    }
                                    className="w-4 h-4 text-[#1D5394] rounded focus:ring-[#1D5394]"
                                />
                                <label
                                    htmlFor="requires_consultation"
                                    className="text-sm font-medium text-[#5A6A7E]"
                                >
                                    Wymaga wcześniejszej konsultacji
                                </label>
                            </div>

                            {/* Translations */}
                            <TranslationTabs
                                entityType="services"
                                entityId={editingService?.id ?? null}
                                fields={[
                                    { key: 'name', label: 'Nazwa usługi', type: 'text' },
                                    { key: 'description', label: 'Opis', type: 'textarea' },
                                    { key: 'category', label: 'Kategoria', type: 'text' },
                                ]}
                                sourceValues={{
                                    name: formData.name,
                                    description: formData.description,
                                    category: formData.category,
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
        </div>
    );
}
