import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { adminApi, type GalleryImage } from '../../services/adminApi';
import {
    X,
    Search,
    Upload,
    Check,
    ChevronLeft,
    ChevronRight,
    Image as ImageIcon,
} from 'lucide-react';
import { logger } from '@/lib/client-logger';

interface ProcedureImagePickerProps {
    onSelect: (imageUrl: string, imageId?: number) => void;
    onClose: () => void;
    /** Optional: also allow uploading a new image from this picker */
    allowUpload?: boolean;
    /** Optional: pre-filter by image category */
    category?: string;
    title?: string;
}

const PAGE_SIZE = 20;

export default function ProcedureImagePicker({
    onSelect,
    onClose,
    allowUpload = true,
    category: defaultCategory,
    title = 'Wybierz zdjęcie z biblioteki',
}: ProcedureImagePickerProps) {
    const [images, setImages] = useState<GalleryImage[]>([]);
    const [categories, setCategories] = useState<{ category: string; count: number }[]>([]);
    const [selectedCategory, setSelectedCategory] = useState<string | undefined>(defaultCategory);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [selectedImage, setSelectedImage] = useState<GalleryImage | null>(null);
    const [uploading, setUploading] = useState(false);

    const loadImages = useCallback(async (pageNum: number, cat?: string) => {
        try {
            setLoading(true);
            const res = await adminApi.getImages(cat, pageNum, PAGE_SIZE);
            const data = res.data || [];
            setImages(data);
            setHasMore(data.length === PAGE_SIZE);
        } catch (err) {
            logger.error('Failed to load images for picker', { error: err });
            setImages([]);
        } finally {
            setLoading(false);
        }
    }, []);

    const loadCategories = useCallback(async () => {
        try {
            const res = await adminApi.getImageCategories();
            setCategories(res.data || []);
        } catch (err) {
            logger.error('Failed to load image categories', { error: err });
        }
    }, []);

    useEffect(() => {
        loadCategories();
    }, [loadCategories]);

    useEffect(() => {
        setPage(1);
        setSelectedImage(null);
        loadImages(1, selectedCategory);
    }, [selectedCategory, loadImages]);

    const handlePageChange = (newPage: number) => {
        setPage(newPage);
        setSelectedImage(null);
        loadImages(newPage, selectedCategory);
    };

    const handleConfirm = () => {
        if (selectedImage) {
            onSelect(selectedImage.url, selectedImage.id);
        }
    };

    const handleUploadNew = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        try {
            const res = await adminApi.uploadImage(file, selectedCategory || 'procedure');
            if (res.success && res.data) {
                onSelect(res.data.url, res.data.id);
            }
        } catch (err) {
            logger.error('Failed to upload image from picker', { error: err });
        } finally {
            setUploading(false);
        }
    };

    const filteredImages = searchQuery
        ? images.filter(
              (img) =>
                  img.filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  img.original_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  img.alt_text?.toLowerCase().includes(searchQuery.toLowerCase())
          )
        : images;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] w-full max-w-3xl max-h-[85vh] flex flex-col">
                {/* Header */}
                <div className="p-5 border-b border-[#E8ECF0] flex justify-between items-center flex-shrink-0">
                    <h3 className="text-lg font-bold text-[#2D415A]">{title}</h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-2 hover:bg-[#F0F4F8] rounded-lg transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Filters */}
                <div className="p-4 border-b border-[#E8ECF0] flex flex-wrap items-center gap-3 flex-shrink-0">
                    <div className="relative flex-1 min-w-[200px]">
                        <Search
                            size={16}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8FA0B4]"
                        />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Szukaj po nazwie..."
                            className="w-full pl-9 pr-3 py-2 border border-[#DDE2E8] rounded-lg text-sm focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                        />
                    </div>
                    <select
                        value={selectedCategory || ''}
                        onChange={(e) => setSelectedCategory(e.target.value || undefined)}
                        className="px-3 py-2 border border-[#DDE2E8] rounded-lg text-sm focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                    >
                        <option value="">Wszystkie kategorie</option>
                        {categories.map((cat) => (
                            <option key={cat.category} value={cat.category}>
                                {cat.category} ({cat.count})
                            </option>
                        ))}
                    </select>
                    {allowUpload && (
                        <label className="inline-flex items-center gap-2 px-4 py-2 bg-[#F0F4F8] hover:bg-[#E8ECF0] rounded-lg cursor-pointer transition-colors text-sm font-medium text-[#5A6A7E]">
                            <Upload size={16} />
                            {uploading ? 'Przesyłanie...' : 'Prześlij nowe'}
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleUploadNew}
                                className="hidden"
                                disabled={uploading}
                            />
                        </label>
                    )}
                </div>

                {/* Image Grid */}
                <div className="flex-1 overflow-y-auto p-4">
                    {loading ? (
                        <div className="flex items-center justify-center py-12 text-[#8FA0B4]">
                            <div className="animate-spin w-6 h-6 border-2 border-[#1D5394] border-t-transparent rounded-full mr-3" />
                            Ładowanie zdjęć...
                        </div>
                    ) : filteredImages.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-[#8FA0B4]">
                            <ImageIcon size={48} className="mb-3 opacity-50" />
                            <p className="text-sm">Brak zdjęć do wyświetlenia</p>
                            {allowUpload && (
                                <p className="text-xs mt-1">Prześlij nowe zdjęcie powyżej</p>
                            )}
                        </div>
                    ) : (
                        <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                            {filteredImages.map((img) => (
                                <button
                                    key={img.id}
                                    type="button"
                                    onClick={() => setSelectedImage(img)}
                                    className={`relative group aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                                        selectedImage?.id === img.id
                                            ? 'border-[#1D5394] ring-2 ring-[#1D5394]/30'
                                            : 'border-transparent hover:border-[#DDE2E8]'
                                    }`}
                                >
                                    <Image
                                        src={img.url}
                                        alt={img.alt_text || img.filename}
                                        className="w-full h-full object-cover"
                                        width={150}
                                        height={150}
                                        unoptimized
                                    />
                                    {selectedImage?.id === img.id && (
                                        <div className="absolute inset-0 bg-[#1D5394]/20 flex items-center justify-center">
                                            <div className="w-8 h-8 bg-[#1D5394] rounded-full flex items-center justify-center">
                                                <Check size={16} className="text-white" />
                                            </div>
                                        </div>
                                    )}
                                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <p className="text-white text-xs truncate">
                                            {img.alt_text || img.original_name || img.filename}
                                        </p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Pagination */}
                {(page > 1 || hasMore) && (
                    <div className="flex items-center justify-center gap-3 px-4 py-3 border-t border-[#E8ECF0] flex-shrink-0">
                        <button
                            type="button"
                            onClick={() => handlePageChange(page - 1)}
                            disabled={page <= 1}
                            className="p-2 hover:bg-[#F0F4F8] rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronLeft size={18} />
                        </button>
                        <span className="text-sm text-[#5A6A7E]">Strona {page}</span>
                        <button
                            type="button"
                            onClick={() => handlePageChange(page + 1)}
                            disabled={!hasMore}
                            className="p-2 hover:bg-[#F0F4F8] rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronRight size={18} />
                        </button>
                    </div>
                )}

                {/* Footer */}
                <div className="p-4 border-t border-[#E8ECF0] flex justify-between items-center flex-shrink-0">
                    {selectedImage ? (
                        <div className="flex items-center gap-3 text-sm text-[#5A6A7E]">
                            <Image
                                src={selectedImage.url}
                                alt="Selected"
                                className="w-10 h-10 rounded object-cover"
                                width={40}
                                height={40}
                                unoptimized
                            />
                            <span className="truncate max-w-[200px]">
                                {selectedImage.alt_text ||
                                    selectedImage.original_name ||
                                    selectedImage.filename}
                            </span>
                        </div>
                    ) : (
                        <span className="text-sm text-[#8FA0B4]">Wybierz zdjęcie z galerii</span>
                    )}
                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg transition-colors"
                        >
                            Anuluj
                        </button>
                        <button
                            type="button"
                            onClick={handleConfirm}
                            disabled={!selectedImage}
                            className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50"
                        >
                            <Check size={16} />
                            Wybierz
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
