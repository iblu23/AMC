import { useState, useEffect, useRef, useCallback } from 'react';
import { adminApi } from '../../services/adminApi';
import type { GallerySection, GallerySectionPhoto } from '../../services/adminApi';
import { Upload, Trash2, ChevronDown, ChevronUp, GripVertical, Image as ImageIcon } from 'lucide-react';
import SectionBackgroundsManager from './SectionBackgroundsManager';

function getPhotoUrl(url: string): string {
    if (url.startsWith('http')) return url;
    // For gallery-sections uploads, construct URL relative to server
    if (url.startsWith('/')) return url;
    return `/${url}`;
}

interface SectionEditorProps {
    section: GallerySection;
    onRefresh: () => void;
}

function SectionEditor({ section, onRefresh }: SectionEditorProps) {
    const [photos, setPhotos] = useState<GallerySectionPhoto[]>([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const loadPhotos = useCallback(async () => {
        try {
            setLoading(true);
            const response = await adminApi.getSectionPhotos(section.section_key);
            if (response.data) {
                setPhotos(response.data);
            }
        } catch (error) {
            console.error('Failed to load photos:', error);
        } finally {
            setLoading(false);
        }
    }, [section.section_key]);

    useEffect(() => {
        if (expanded) {
            loadPhotos();
        }
    }, [expanded, loadPhotos]);

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        setUploading(true);
        try {
            await adminApi.uploadSectionPhotos(section.section_key, Array.from(files));
            await loadPhotos();
            onRefresh();
        } catch (error) {
            console.error('Upload failed:', error);
            alert('Nie udało się przesłać zdjęć');
        } finally {
            setUploading(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleDelete = async (photoId: number) => {
        if (!confirm('Czy na pewno chcesz usunąć to zdjęcie?')) return;

        try {
            await adminApi.deleteSectionPhoto(section.section_key, photoId);
            setPhotos((prev) => prev.filter((p) => p.id !== photoId));
            onRefresh();
        } catch (error) {
            console.error('Delete failed:', error);
            alert('Nie udało się usunąć zdjęcia');
        }
    };

    const movePhoto = async (photoId: number, direction: 'up' | 'down') => {
        const idx = photos.findIndex((p) => p.id === photoId);
        if (idx === -1) return;
        if (direction === 'up' && idx === 0) return;
        if (direction === 'down' && idx === photos.length - 1) return;

        const newPhotos = [...photos];
        const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
        [newPhotos[idx], newPhotos[swapIdx]] = [newPhotos[swapIdx], newPhotos[idx]];
        setPhotos(newPhotos);

        try {
            await adminApi.reorderSectionPhotos(
                section.section_key,
                newPhotos.map((p) => p.id)
            );
        } catch (error) {
            console.error('Reorder failed:', error);
            await loadPhotos();
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            {/* Section Header */}
            <button
                onClick={() => setExpanded(!expanded)}
                className="w-full flex items-center justify-between p-5 hover:bg-gray-50 transition-colors"
            >
                <div className="flex items-center gap-3">
                    <ImageIcon size={24} className="text-purple-600" />
                    <div className="text-left">
                        <h3 className="text-lg font-semibold text-gray-900">{section.title}</h3>
                        <p className="text-sm text-gray-500">
                            {section.description} · {section.photo_count || 0} zdjęć
                        </p>
                    </div>
                </div>
                {expanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>

            {/* Expanded Content */}
            {expanded && (
                <div className="border-t p-5 space-y-4">
                    {/* Upload Button */}
                    <div className="flex items-center gap-3">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={handleUpload}
                            className="hidden"
                        />
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploading}
                            className="flex items-center gap-2 px-4 py-2.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50"
                        >
                            <Upload size={16} />
                            {uploading ? 'Przesyłanie...' : 'Dodaj zdjęcia'}
                        </button>
                        <span className="text-sm text-gray-400">
                            Max 10 plików na raz, JPEG/PNG/WebP
                        </span>
                    </div>

                    {/* Photo Grid */}
                    {loading ? (
                        <div className="flex justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
                        </div>
                    ) : photos.length === 0 ? (
                        <div className="text-center py-8 text-gray-400">
                            <ImageIcon size={48} className="mx-auto mb-2 opacity-30" />
                            <p>Brak zdjęć w tej sekcji</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                            {photos.map((photo, idx) => (
                                <div
                                    key={photo.id}
                                    className="group relative aspect-square rounded-lg overflow-hidden bg-gray-100 border border-gray-200"
                                >
                                    <img
                                        src={getPhotoUrl(photo.url)}
                                        alt={photo.alt_text || photo.original_name}
                                        className="w-full h-full object-cover"
                                        loading="lazy"
                                    />
                                    {/* Overlay controls */}
                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all duration-200 flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100">
                                        <button
                                            onClick={() => movePhoto(photo.id, 'up')}
                                            disabled={idx === 0}
                                            className="p-1.5 bg-white/90 rounded-md hover:bg-white disabled:opacity-30 transition-colors"
                                            title="Przesuń w lewo"
                                        >
                                            <GripVertical size={14} className="rotate-90" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(photo.id)}
                                            className="p-1.5 bg-red-500/90 text-white rounded-md hover:bg-red-600 transition-colors"
                                            title="Usuń"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                        <button
                                            onClick={() => movePhoto(photo.id, 'down')}
                                            disabled={idx === photos.length - 1}
                                            className="p-1.5 bg-white/90 rounded-md hover:bg-white disabled:opacity-30 transition-colors"
                                            title="Przesuń w prawo"
                                        >
                                            <GripVertical size={14} className="rotate-90" />
                                        </button>
                                    </div>
                                    {/* Order badge */}
                                    <div className="absolute top-1 left-1 bg-black/50 text-white text-[10px] px-1.5 py-0.5 rounded">
                                        {idx + 1}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default function GallerySectionsManager() {
    const [sections, setSections] = useState<GallerySection[]>([]);
    const [loading, setLoading] = useState(true);

    const loadSections = async () => {
        try {
            setLoading(true);
            const response = await adminApi.getGallerySections();
            if (response.data) {
                setSections(response.data);
            }
        } catch (error) {
            console.error('Failed to load gallery sections:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadSections();
    }, []);

    if (loading) {
        return (
            <div className="flex justify-center py-16">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-600"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-900">Zarządzanie Galeriami</h2>
                <p className="text-gray-500 mt-1">
                    Zarządzaj zdjęciami zespołu na stronie głównej i w galerii, oraz pozostałe sekcje
                </p>
            </div>

            {/* Section Background Images */}
            <SectionBackgroundsManager />

            {/* Home Page Team Section */}
            {sections.filter(s => s.section_key === 'home_team').map((section) => (
                <div key={section.section_key} className="space-y-4">
                    <div className="bg-purple-50 border border-purple-200 rounded-xl p-4">
                        <h3 className="text-lg font-semibold text-purple-900 mb-1">
                            Zdjęcia Zespołu na Stronie Głównej
                        </h3>
                        <p className="text-sm text-purple-700">
                            Te zdjęcia wyświetlają się w karuzeli na stronie głównej (sekcja "Nasz Zespół")
                        </p>
                    </div>
                    <SectionEditor
                        section={section}
                        onRefresh={loadSections}
                    />
                </div>
            ))}

            {/* Gallery Page Sections */}
            <div className="space-y-6">
                <div className="border-t pt-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Sekcje Galerii</h3>
                    <p className="text-sm text-gray-600 mb-4">
                        Zdjęcia wyświetlane na stronie /galeria w poszczególnych sekcjach
                    </p>
                </div>
                <div className="space-y-4">
                    {sections.filter(s => s.section_key !== 'home_team').map((section) => (
                        <SectionEditor
                            key={section.section_key}
                            section={section}
                            onRefresh={loadSections}
                        />
                    ))}
                </div>
            </div>

            {sections.length === 0 && (
                <div className="text-center py-16 text-gray-400">
                    <p>Brak sekcji galerii. Uruchom serwer, aby zasiać domyślne sekcje.</p>
                </div>
            )}
        </div>
    );
}
