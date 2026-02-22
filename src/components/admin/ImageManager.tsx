import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { adminApi, type GalleryImage } from '../../services/adminApi';
import { getImageUrl } from '../../services/galleryApi';
import { Upload, Trash2, X, Image as ImageIcon, FolderOpen } from 'lucide-react';
import SaveStatusBar from '../../components/admin/SaveStatusBar';

export default function ImageManager() {
    const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
    const MAX_UPLOAD_MB = 25;

    const [images, setImages] = useState<GalleryImage[]>([]);
    const [categories, setCategories] = useState<{ category: string; count: number }[]>([]);
    const [selectedCategory, setSelectedCategory] = useState<string | undefined>();
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [dragActive, setDragActive] = useState(false);
    const [selectedImage, setSelectedImage] = useState<GalleryImage | null>(null);
    const [saveStatus, setSaveStatus] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);

    const getErrorMessage = (error: unknown, fallback: string) => {
        if (error instanceof Error) {
            const message = error.message.replace(/^\d+\s+/, '').trim();
            if (message.length > 0) return message;
        }
        return fallback;
    };

    useEffect(() => {
        loadImages();
        loadCategories();
    }, [selectedCategory]);

    const loadImages = async () => {
        try {
            const PAGE_SIZE = 100;
            const allImages = await adminApi.fetchAllPages<GalleryImage>((page) =>
                adminApi.getImages(selectedCategory, page, PAGE_SIZE)
            );
            setImages(allImages);
        } catch (error) {
            console.error('Failed to load images:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadCategories = async () => {
        try {
            const response = await adminApi.getImageCategories();
            setCategories(response.data || []);
        } catch (error) {
            console.error('Failed to load categories:', error);
        }
    };

    const handleDrag = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    }, []);

    const handleDrop = useCallback(
        async (e: React.DragEvent) => {
            e.preventDefault();
            e.stopPropagation();
            setDragActive(false);

            const files = Array.from(e.dataTransfer.files).filter((file) =>
                file.type.startsWith('image/')
            );
            if (files.length > 0) {
                await uploadFiles(files);
            }
        },
        [selectedCategory]
    );

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (files.length > 0) {
            await uploadFiles(files);
        }
    };

    const uploadFiles = async (files: File[]) => {
        const oversizedFile = files.find((file) => file.size > MAX_UPLOAD_BYTES);
        if (oversizedFile) {
            setSaveStatus({
                type: 'error',
                message: `Plik ${oversizedFile.name} przekracza limit ${MAX_UPLOAD_MB}MB`,
            });
            return;
        }

        setUploading(true);
        setUploadProgress(0);
        try {
            if (files.length === 1) {
                await adminApi.uploadImage(
                    files[0],
                    selectedCategory || 'gallery',
                    undefined,
                    setUploadProgress
                );
            } else {
                await adminApi.uploadImages(
                    files,
                    selectedCategory || 'gallery',
                    setUploadProgress
                );
            }
            await Promise.all([loadImages(), loadCategories()]);
            setSaveStatus({
                type: 'success',
                message:
                    files.length === 1 ? 'Zdjęcie przesłane' : `Przesłano ${files.length} zdjęć`,
            });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error) {
            console.error('Failed to upload images:', error);
            setSaveStatus({
                type: 'error',
                message: getErrorMessage(error, 'Nie udało się przesłać zdjęć'),
            });
        } finally {
            setUploading(false);
            setUploadProgress(0);
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Czy na pewno chcesz usunąć to zdjęcie?')) return;

        try {
            await adminApi.deleteImage(id);
            await Promise.all([loadImages(), loadCategories()]);
            setSelectedImage(null);
            setSaveStatus({ type: 'success', message: 'Zdjęcie usunięte' });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error) {
            console.error('Failed to delete image:', error);
            setSaveStatus({
                type: 'error',
                message: getErrorMessage(error, 'Nie udało się usunąć zdjęcia'),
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
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-[#1A2332]">Galeria zdjęć</h2>
            </div>

            {/* Categories */}
            <div className="flex gap-2 mb-6 flex-wrap">
                <button
                    onClick={() => setSelectedCategory(undefined)}
                    className={`px-4 py-2 rounded-lg transition-colors ${!selectedCategory ? 'bg-[#1D5394] text-white' : 'bg-[#F0F4F8] hover:bg-[#E8ECF0] text-[#5A6A7E]'}`}
                >
                    Wszystkie
                </button>
                {categories.map((cat) => (
                    <button
                        key={cat.category}
                        onClick={() => setSelectedCategory(cat.category)}
                        className={`px-4 py-2 rounded-lg transition-colors flex items-center gap-2 ${selectedCategory === cat.category ? 'bg-[#1D5394] text-white' : 'bg-[#F0F4F8] hover:bg-[#E8ECF0] text-[#5A6A7E]'}`}
                    >
                        <FolderOpen size={16} />
                        {cat.category} ({cat.count})
                    </button>
                ))}
            </div>

            {/* Upload Area */}
            <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-8 mb-6 text-center transition-colors ${
                    dragActive
                        ? 'border-[#1D5394] bg-[#EAF1FB]'
                        : 'border-[#DDE2E8] hover:border-[#1D5394]'
                }`}
            >
                {uploading ? (
                    <div className="flex flex-col items-center gap-3 w-full max-w-md mx-auto">
                        <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]"></div>
                        <p className="text-[#5A6A7E]">Przesyłanie... {uploadProgress}%</p>
                        <div className="w-full h-2 bg-[#E8ECF0] rounded-full overflow-hidden">
                            <div
                                className="h-full bg-[#1D5394] transition-all duration-150"
                                style={{ width: `${uploadProgress}%` }}
                            />
                        </div>
                    </div>
                ) : (
                    <>
                        <Upload className="mx-auto h-12 w-12 text-[#8FA0B4] mb-4" />
                        <p className="text-[#5A6A7E] mb-2">Przeciągnij i upuść zdjęcia tutaj</p>
                        <p className="text-[#8FA0B4] text-sm mb-1">lub</p>
                        <p className="text-[#8FA0B4] text-xs mb-4">
                            JPEG/PNG/WebP/AVIF/TIFF, maks. {MAX_UPLOAD_MB}MB, rekomendowane min.
                            1600px szerokości
                        </p>
                        <label className="inline-block">
                            <span className="px-6 py-2 bg-[#1D5394] text-white rounded-lg cursor-pointer hover:bg-[#174680] transition-colors">
                                Wybierz pliki
                            </span>
                            <input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={handleFileSelect}
                                className="hidden"
                            />
                        </label>
                    </>
                )}
            </div>

            {/* Image Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {images.map((image) => (
                    <div
                        key={image.id}
                        onClick={() => setSelectedImage(image)}
                        className="aspect-square rounded-lg overflow-hidden bg-[#F0F4F8] cursor-pointer hover:ring-2 hover:ring-[#1D5394] transition-all group relative"
                    >
                        <Image
                            src={getImageUrl(image.url)}
                            alt={image.alt_text || image.original_name}
                            className="w-full h-full object-cover"
                            fill
                            sizes="(max-width: 768px) 50vw, 16vw"
                            unoptimized
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleDelete(image.id);
                                }}
                                className="opacity-0 group-hover:opacity-100 p-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition-all"
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    </div>
                ))}

                {images.length === 0 && (
                    <div className="col-span-full text-center py-12 text-[#5A6A7E]">
                        <ImageIcon className="mx-auto h-12 w-12 text-[#8FA0B4] mb-4" />
                        <p>Brak zdjęć w tej kategorii</p>
                    </div>
                )}
            </div>

            <SaveStatusBar
                hasChanges={false}
                saving={uploading}
                onSave={() => {}}
                successMessage={saveStatus?.type === 'success' ? saveStatus.message : undefined}
                errorMessage={saveStatus?.type === 'error' ? saveStatus.message : undefined}
            />

            {/* Image Preview Modal */}
            {selectedImage && (
                <div
                    className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
                    onClick={() => setSelectedImage(null)}
                >
                    <div
                        className="relative max-w-4xl max-h-[90vh]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            onClick={() => setSelectedImage(null)}
                            className="absolute -top-12 right-0 text-white hover:text-[#8FA0B4]"
                        >
                            <X size={24} />
                        </button>
                        <Image
                            src={getImageUrl(selectedImage.url)}
                            alt={selectedImage.alt_text || ''}
                            className="max-w-full max-h-[80vh] rounded-lg"
                            width={selectedImage.width || 1200}
                            height={selectedImage.height || 800}
                            unoptimized
                        />
                        <div className="mt-4 text-white text-sm">
                            <p>{selectedImage.original_name}</p>
                            <p className="text-[#8FA0B4]">
                                {selectedImage.width}x{selectedImage.height} •{' '}
                                {Math.round(selectedImage.size / 1024)}KB
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
