import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { adminApi, type GallerySection, type GallerySectionPhoto } from '../../services/adminApi';
import {
    Upload,
    Trash2,
    ChevronDown,
    ChevronUp,
    GripVertical,
    Image as ImageIcon,
    CheckSquare,
    Square,
    XCircle,
} from 'lucide-react';
import SectionBackgroundsManager from './SectionBackgroundsManager';
import SaveStatusBar from '../../components/admin/SaveStatusBar';
import { resolveMediaUrl } from '../../utils/mediaUrl';

function getPhotoUrl(url: string): string {
    return resolveMediaUrl(url);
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
    const [sectionStatus, setSectionStatus] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);
    const [selectMode, setSelectMode] = useState(false);
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [deleting, setDeleting] = useState(false);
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
            setSectionStatus({ type: 'success', message: `Przesłano ${files.length} zdjęć` });
            setTimeout(() => setSectionStatus(null), 4000);
        } catch (error) {
            console.error('Upload failed:', error);
            setSectionStatus({ type: 'error', message: 'Nie udało się przesłać zdjęć' });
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
            setSelectedIds((prev) => {
                const next = new Set(prev);
                next.delete(photoId);
                return next;
            });
            onRefresh();
            setSectionStatus({ type: 'success', message: 'Zdjęcie usunięte' });
            setTimeout(() => setSectionStatus(null), 4000);
        } catch (error) {
            console.error('Delete failed:', error);
            setSectionStatus({ type: 'error', message: 'Nie udało się usunąć zdjęcia' });
        }
    };

    const toggleSelect = (photoId: number) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(photoId)) {
                next.delete(photoId);
            } else {
                next.add(photoId);
            }
            return next;
        });
    };

    const selectAll = () => setSelectedIds(new Set(photos.map((p) => p.id)));
    const deselectAll = () => setSelectedIds(new Set());

    const handleDeleteSelected = async () => {
        if (selectedIds.size === 0) return;
        if (!confirm(`Czy na pewno chcesz usunąć ${selectedIds.size} zaznaczonych zdjęć?`)) return;

        setDeleting(true);
        let deletedCount = 0;
        let failedCount = 0;

        for (const photoId of selectedIds) {
            try {
                await adminApi.deleteSectionPhoto(section.section_key, photoId);
                deletedCount++;
            } catch {
                failedCount++;
            }
        }

        setPhotos((prev) =>
            prev.filter((p) =>
                !selectedIds.has(p.id) || failedCount > 0 ? !selectedIds.has(p.id) || false : true
            )
        );
        await loadPhotos();
        setSelectedIds(new Set());
        setSelectMode(false);
        setDeleting(false);
        onRefresh();

        if (failedCount === 0) {
            setSectionStatus({ type: 'success', message: `Usunięto ${deletedCount} zdjęć` });
        } else {
            setSectionStatus({
                type: 'error',
                message: `Usunięto ${deletedCount}, nie udało się: ${failedCount}`,
            });
        }
        setTimeout(() => setSectionStatus(null), 4000);
    };

    const exitSelectMode = () => {
        setSelectMode(false);
        setSelectedIds(new Set());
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
        <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] border border-[#DDE2E8] overflow-hidden">
            {/* Section Header */}
            <button
                onClick={() => setExpanded(!expanded)}
                className="w-full flex items-center justify-between p-5 hover:bg-[#F7F9FB] transition-colors"
            >
                <div className="flex items-center gap-3">
                    <ImageIcon size={24} className="text-[#1D5394]" />
                    <div className="text-left">
                        <h3 className="text-lg font-semibold text-[#1A2332]">{section.title}</h3>
                        <p className="text-sm text-[#5A6A7E]">
                            {section.description} · {section.photo_count || 0} zdjęć
                        </p>
                    </div>
                </div>
                {expanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>

            {/* Expanded Content */}
            {expanded && (
                <div className="border-t p-5 space-y-4">
                    {/* Upload & Select Controls */}
                    <div className="flex items-center justify-between flex-wrap gap-3">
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
                                disabled={uploading || selectMode}
                                className="flex items-center gap-2 px-4 py-2.5 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50"
                            >
                                <Upload size={16} />
                                {uploading ? 'Przesyłanie...' : 'Dodaj zdjęcia'}
                            </button>
                            <span className="text-sm text-[#8FA0B4]">
                                Max 10 plików na raz, JPEG/PNG/WebP
                            </span>
                        </div>
                        {photos.length > 0 && !selectMode && (
                            <button
                                onClick={() => setSelectMode(true)}
                                className="flex items-center gap-2 px-3 py-2 text-sm text-[#5A6A7E] border border-[#DDE2E8] rounded-lg hover:bg-[#F7F9FB] transition-colors"
                            >
                                <CheckSquare size={15} />
                                Zaznacz do usunięcia
                            </button>
                        )}
                    </div>

                    {/* Multi-select toolbar */}
                    {selectMode && (
                        <div className="flex items-center justify-between gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-lg">
                            <div className="flex items-center gap-3">
                                <span className="text-sm font-medium text-red-800">
                                    Zaznaczono: {selectedIds.size} / {photos.length}
                                </span>
                                <button
                                    onClick={selectAll}
                                    className="text-xs px-2.5 py-1 bg-white border border-red-200 rounded hover:bg-red-50 text-red-700 transition-colors"
                                >
                                    Zaznacz wszystkie
                                </button>
                                <button
                                    onClick={deselectAll}
                                    disabled={selectedIds.size === 0}
                                    className="text-xs px-2.5 py-1 bg-white border border-red-200 rounded hover:bg-red-50 text-red-700 transition-colors disabled:opacity-40"
                                >
                                    Odznacz wszystkie
                                </button>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={handleDeleteSelected}
                                    disabled={selectedIds.size === 0 || deleting}
                                    className="flex items-center gap-1.5 px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                                >
                                    <Trash2 size={14} />
                                    {deleting
                                        ? 'Usuwanie...'
                                        : `Usuń zaznaczone (${selectedIds.size})`}
                                </button>
                                <button
                                    onClick={exitSelectMode}
                                    disabled={deleting}
                                    className="p-2 text-[#5A6A7E] hover:text-[#5A6A7E] hover:bg-white rounded-lg transition-colors disabled:opacity-50"
                                    title="Anuluj zaznaczanie"
                                >
                                    <XCircle size={18} />
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Status feedback */}
                    {sectionStatus && (
                        <div
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm ${
                                sectionStatus.type === 'success'
                                    ? 'bg-green-50 text-green-700 border border-green-200'
                                    : 'bg-red-50 text-red-700 border border-red-200'
                            }`}
                        >
                            {sectionStatus.message}
                        </div>
                    )}

                    {/* Photo Grid */}
                    {loading ? (
                        <div className="flex justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]"></div>
                        </div>
                    ) : photos.length === 0 ? (
                        <div className="text-center py-8 text-[#8FA0B4]">
                            <ImageIcon size={48} className="mx-auto mb-2 opacity-30" />
                            <p>Brak zdjęć w tej sekcji</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                            {photos.map((photo, idx) => (
                                <div
                                    key={photo.id}
                                    className={`group relative aspect-square rounded-lg overflow-hidden bg-[#F0F4F8] border-2 cursor-pointer transition-all ${
                                        selectMode && selectedIds.has(photo.id)
                                            ? 'border-red-500 ring-2 ring-red-300'
                                            : 'border-[#DDE2E8]'
                                    }`}
                                    onClick={selectMode ? () => toggleSelect(photo.id) : undefined}
                                >
                                    <Image
                                        src={getPhotoUrl(photo.url)}
                                        alt={photo.alt_text || photo.original_name}
                                        className={`w-full h-full object-cover transition-opacity ${selectMode && selectedIds.has(photo.id) ? 'opacity-70' : ''}`}
                                        fill
                                        sizes="(max-width: 768px) 50vw, 20vw"
                                        unoptimized
                                    />
                                    {/* Select mode checkbox */}
                                    {selectMode && (
                                        <div className="absolute top-2 right-2 z-10">
                                            {selectedIds.has(photo.id) ? (
                                                <CheckSquare
                                                    size={22}
                                                    className="text-red-600 drop-shadow-md"
                                                />
                                            ) : (
                                                <Square
                                                    size={22}
                                                    className="text-white drop-shadow-md"
                                                />
                                            )}
                                        </div>
                                    )}
                                    {/* Overlay controls (hidden in select mode) */}
                                    {!selectMode && (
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
                                    )}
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
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [creating, setCreating] = useState(false);
    const [newSection, setNewSection] = useState({ section_key: '', title: '', description: '' });
    const [createError, setCreateError] = useState('');
    const [saveStatus, setSaveStatus] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);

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

    const handleCreateSection = async (e: React.FormEvent) => {
        e.preventDefault();
        setCreateError('');

        if (!newSection.section_key.trim() || !newSection.title.trim()) {
            setCreateError('Klucz sekcji i tytuł są wymagane');
            return;
        }

        // Validate section_key format (lowercase, underscores only)
        if (!/^[a-z][a-z0-9_]*$/.test(newSection.section_key)) {
            setCreateError('Klucz sekcji może zawierać tylko małe litery, cyfry i podkreślenia');
            return;
        }

        setCreating(true);
        try {
            await adminApi.createGallerySection({
                section_key: newSection.section_key,
                title: newSection.title,
                description: newSection.description || undefined,
            });
            setNewSection({ section_key: '', title: '', description: '' });
            setShowCreateForm(false);
            await loadSections();
            setSaveStatus({ type: 'success', message: 'Sekcja utworzona' });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (err) {
            setCreateError(err instanceof Error ? err.message : 'Nie udało się utworzyć sekcji');
        } finally {
            setCreating(false);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center py-16">
                <div className="animate-spin rounded-full h-10 w-10 border-2 border-[#E2E6EA] border-t-[#1D5394]"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-[#1A2332]">Zarządzanie Galeriami</h2>
                    <p className="text-[#5A6A7E] mt-1">
                        Zarządzaj zdjęciami zespołu na stronie głównej i w galerii, oraz pozostałe
                        sekcje
                    </p>
                </div>
                <button
                    onClick={() => setShowCreateForm(!showCreateForm)}
                    className="px-4 py-2.5 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors flex items-center gap-2 text-sm font-medium"
                >
                    {showCreateForm ? 'Anuluj' : '+ Dodaj sekcję'}
                </button>
            </div>

            {/* Create Section Form */}
            {showCreateForm && (
                <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] border border-[#DDE2E8] p-5">
                    <h3 className="text-lg font-semibold text-[#1A2332] mb-4">
                        Nowa sekcja galerii
                    </h3>
                    {createError && (
                        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                            {createError}
                        </div>
                    )}
                    <form onSubmit={handleCreateSection} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Klucz sekcji
                                </label>
                                <input
                                    type="text"
                                    value={newSection.section_key}
                                    onChange={(e) =>
                                        setNewSection({
                                            ...newSection,
                                            section_key: e.target.value,
                                        })
                                    }
                                    placeholder="np. wnetrza_kliniki"
                                    required
                                    className="w-full px-3 py-2 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                                />
                                <p className="mt-1 text-xs text-[#8FA0B4]">
                                    Tylko małe litery, cyfry i podkreślenia
                                </p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Tytuł
                                </label>
                                <input
                                    type="text"
                                    value={newSection.title}
                                    onChange={(e) =>
                                        setNewSection({ ...newSection, title: e.target.value })
                                    }
                                    placeholder="np. Wnętrza Kliniki"
                                    required
                                    className="w-full px-3 py-2 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                Opis (opcjonalny)
                            </label>
                            <input
                                type="text"
                                value={newSection.description}
                                onChange={(e) =>
                                    setNewSection({ ...newSection, description: e.target.value })
                                }
                                placeholder="Krótki opis sekcji"
                                className="w-full px-3 py-2 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={creating}
                            className="px-5 py-2.5 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50 text-sm font-medium"
                        >
                            {creating ? 'Tworzenie...' : 'Utwórz sekcję'}
                        </button>
                    </form>
                </div>
            )}

            {/* Section Background Images */}
            <SectionBackgroundsManager />

            {/* Page-Specific Gallery Sections */}
            <div className="space-y-6">
                <div className="border-b pb-2">
                    <h3 className="text-lg font-semibold text-[#1A2332]">
                        Galerie przypisane do stron
                    </h3>
                    <p className="text-sm text-[#5A6A7E] mt-1">
                        Zdjęcia wyświetlane na konkretnych stronach serwisu
                    </p>
                </div>

                {/* Home Page Team Section */}
                {sections
                    .filter((s) => s.section_key === 'home_team')
                    .map((section) => (
                        <div key={section.section_key} className="space-y-4">
                            <div className="bg-[#EAF1FB] border border-[#DDE2E8] rounded-xl p-4">
                                <h3 className="text-lg font-semibold text-[#1A2332] mb-1">
                                    Zdjęcia Zespołu na Stronie Głównej
                                </h3>
                                <p className="text-sm text-[#1D5394]">
                                    Te zdjęcia wyświetlają się w karuzeli na stronie głównej (sekcja
                                    &quot;Nasz Zespół&quot;)
                                </p>
                            </div>
                            <SectionEditor section={section} onRefresh={loadSections} />
                        </div>
                    ))}

                {/* Home Page Featured Gallery */}
                {sections
                    .filter((s) => s.section_key === 'home_featured')
                    .map((section) => (
                        <div key={section.section_key} className="space-y-4">
                            <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4">
                                <h3 className="text-lg font-semibold text-indigo-900 mb-1">
                                    Wyróżniona Galeria — Strona Główna
                                </h3>
                                <p className="text-sm text-indigo-700">
                                    Interaktywna galeria zdjęć wyświetlana obok sekcji &quot;O
                                    nas&quot; na stronie głównej
                                </p>
                            </div>
                            <SectionEditor section={section} onRefresh={loadSections} />
                        </div>
                    ))}

                {/* Our Center Gallery */}
                {sections
                    .filter((s) => s.section_key === 'our_center')
                    .map((section) => (
                        <div key={section.section_key} className="space-y-4">
                            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                                <h3 className="text-lg font-semibold text-emerald-900 mb-1">
                                    Galeria — Nasze Centrum
                                </h3>
                                <p className="text-sm text-emerald-700">
                                    Zdjęcia prezentowane na stronie &quot;Nasze Centrum&quot; w
                                    sekcji technologii
                                </p>
                            </div>
                            <SectionEditor section={section} onRefresh={loadSections} />
                        </div>
                    ))}
            </div>

            {/* Gallery Page Sections */}
            <div className="space-y-6">
                <div className="border-t pt-6">
                    <h3 className="text-lg font-semibold text-[#1A2332] mb-2">Sekcje Galerii</h3>
                    <p className="text-sm text-[#5A6A7E] mb-4">
                        Zdjęcia wyświetlane na stronie /galeria w poszczególnych sekcjach
                    </p>
                </div>
                <div className="space-y-4">
                    {sections
                        .filter(
                            (s) =>
                                !['home_team', 'home_featured', 'our_center'].includes(
                                    s.section_key
                                )
                        )
                        .map((section) => (
                            <SectionEditor
                                key={section.section_key}
                                section={section}
                                onRefresh={loadSections}
                            />
                        ))}
                </div>
            </div>

            {sections.length === 0 && (
                <div className="text-center py-16 text-[#8FA0B4]">
                    <p>Brak sekcji galerii. Uruchom serwer, aby zasiać domyślne sekcje.</p>
                </div>
            )}

            <SaveStatusBar
                hasChanges={false}
                saving={creating}
                onSave={() => {}}
                successMessage={saveStatus?.type === 'success' ? saveStatus.message : undefined}
                errorMessage={saveStatus?.type === 'error' ? saveStatus.message : undefined}
            />
        </div>
    );
}
