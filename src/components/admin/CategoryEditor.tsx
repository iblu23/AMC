import { logger } from '@/lib/client-logger';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import { adminApi, type ProcedureCategory } from '../../services/adminApi';
import { X, Save, Trash2 } from 'lucide-react';
import { ADMIN_MODAL_HEADER_PX6_PY4_CLASS } from '@/components/admin/sharedClasses';

interface CategoryEditorProps {
    category?: ProcedureCategory | null;
    onClose: () => void;
    onSave: () => void;
}

export default function CategoryEditor({ category, onClose, onSave }: CategoryEditorProps) {
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        order_index: 0,
        is_active: true,
    });
    const [iconFile, setIconFile] = useState<File | null>(null);
    const [iconPreview, setIconPreview] = useState<string | null>(null);
    const [backgroundFile, setBackgroundFile] = useState<File | null>(null);
    const [backgroundPreview, setBackgroundPreview] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [uploadingIcon, setUploadingIcon] = useState(false);
    const [uploadingBackground, setUploadingBackground] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (category) {
            setFormData({
                name: category.name,
                description: category.description || '',
                order_index: category.order_index,
                is_active: category.is_active,
            });
            setIconPreview(category.icon_url || null);
            setBackgroundPreview(category.background_image_url || null);
        }
    }, [category]);

    const handleIconChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setIconFile(file);
            setIconPreview(URL.createObjectURL(file));
        }
    };

    const handleBackgroundChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setBackgroundFile(file);
            setBackgroundPreview(URL.createObjectURL(file));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setError(null);

        try {
            let savedCategory: ProcedureCategory;

            if (category) {
                const result = await adminApi.updateProcedureCategory(category.id, formData);
                savedCategory = result.data!;
            } else {
                const result = await adminApi.createProcedureCategory(formData);
                savedCategory = result.data!;
            }

            // Upload icon if selected
            if (iconFile && savedCategory) {
                await adminApi.uploadCategoryIcon(savedCategory.id, iconFile);
            }

            // Upload background if selected
            if (backgroundFile && savedCategory) {
                await adminApi.uploadCategoryBackground(savedCategory.id, backgroundFile);
            }

            onSave();
            onClose();
        } catch (err) {
            logger.error('Failed to save category:', { error: err });
            const message = err instanceof Error ? err.message : 'Nieznany błąd';

            // Map known backend errors to friendly, localized messages
            if (message.includes('Category with this name already exists')) {
                setError(
                    'Kategoria o tej nazwie już istnieje. Wybierz inną nazwę lub edytuj istniejącą kategorię.'
                );
            } else {
                setError(`Nie udało się zapisać kategorii: ${message}`);
            }
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteIcon = async () => {
        if (!category) return;
        if (!confirm('Czy na pewno chcesz usunąć ikonę?')) return;

        setUploadingIcon(true);
        try {
            await adminApi.deleteCategoryIcon(category.id);
            setIconPreview(null);
            setIconFile(null);
            onSave();
        } catch (err) {
            logger.error('Failed to delete icon:', { error: err });
            setError('Nie udało się usunąć ikony');
        } finally {
            setUploadingIcon(false);
        }
    };

    const handleDeleteBackground = async () => {
        if (!category) return;
        if (!confirm('Czy na pewno chcesz usunąć tło?')) return;

        setUploadingBackground(true);
        try {
            await adminApi.deleteCategoryBackground(category.id);
            setBackgroundPreview(null);
            setBackgroundFile(null);
            onSave();
        } catch (err) {
            logger.error('Failed to delete background:', { error: err });
            setError('Nie udało się usunąć tła');
        } finally {
            setUploadingBackground(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-5xl w-full max-h-[95vh] overflow-y-auto">
                <div className={`${ADMIN_MODAL_HEADER_PX6_PY4_CLASS} bg-white border-[#DDE2E8]`}>
                    <h3 className="text-xl font-bold text-[#1A2332]">
                        {category ? 'Edytuj kategorię' : 'Nowa kategoria'}
                    </h3>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-[#F0F4F8] rounded-lg transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    {error && (
                        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                            {error}
                        </div>
                    )}

                    {/* Basic Info */}
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-2">
                                Nazwa kategorii *
                            </label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-2">
                                Opis
                            </label>
                            <textarea
                                value={formData.description}
                                onChange={(e) =>
                                    setFormData({ ...formData, description: e.target.value })
                                }
                                rows={8}
                                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-2">
                                    Kolejność
                                </label>
                                <input
                                    type="number"
                                    value={formData.order_index}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            order_index: parseInt(e.target.value),
                                        })
                                    }
                                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-2">
                                    Status
                                </label>
                                <select
                                    value={formData.is_active ? '1' : '0'}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            is_active: e.target.value === '1',
                                        })
                                    }
                                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                >
                                    <option value="1">Aktywna</option>
                                    <option value="0">Nieaktywna</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Icon Upload */}
                    <div>
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-2">
                            Ikona kategorii
                        </label>
                        <div className="flex items-start gap-4">
                            <div className="flex-1">
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleIconChange}
                                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                />
                                <p className="text-xs text-[#5A6A7E] mt-1">
                                    Zalecany rozmiar: 64x64px, format: PNG z przezroczystością
                                </p>
                            </div>
                            {iconPreview && (
                                <div className="relative">
                                    <div className="w-20 h-20 border-2 border-[#DDE2E8] rounded-lg overflow-hidden bg-[#F7F9FB] flex items-center justify-center">
                                        <Image
                                            src={iconPreview}
                                            alt="Icon preview"
                                            className="max-w-full max-h-full object-contain"
                                            width={80}
                                            height={80}
                                            unoptimized
                                        />
                                    </div>
                                    {category && (
                                        <button
                                            type="button"
                                            onClick={handleDeleteIcon}
                                            disabled={uploadingIcon}
                                            className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors disabled:opacity-50"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Background Upload */}
                    <div>
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-2">
                            Zdjęcie tła
                        </label>
                        <div className="space-y-4">
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleBackgroundChange}
                                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                            />
                            <p className="text-xs text-[#5A6A7E]">
                                Zalecany rozmiar: 1920x600px, format: JPG/WebP
                            </p>
                            {backgroundPreview && (
                                <div className="relative">
                                    <div className="w-full h-40 border-2 border-[#DDE2E8] rounded-lg overflow-hidden bg-[#F7F9FB]">
                                        <Image
                                            src={backgroundPreview}
                                            alt="Background preview"
                                            className="w-full h-full object-cover"
                                            width={1200}
                                            height={400}
                                            unoptimized
                                        />
                                    </div>
                                    {category && (
                                        <button
                                            type="button"
                                            onClick={handleDeleteBackground}
                                            disabled={uploadingBackground}
                                            className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors disabled:opacity-50"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex justify-end gap-3 pt-4 border-t">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg transition-colors"
                        >
                            Anuluj
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50"
                        >
                            {saving ? (
                                <>
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                    Zapisywanie...
                                </>
                            ) : (
                                <>
                                    <Save size={18} />
                                    Zapisz
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
