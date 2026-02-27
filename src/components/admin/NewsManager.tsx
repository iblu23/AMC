import { useState, useEffect } from 'react';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import { adminApi, type NewsArticle } from '../../services/adminApi';
import { Plus, Edit2, Trash2, X, Save, Upload, Eye, EyeOff, Sparkles } from 'lucide-react';
import TranslationTabs from '../../components/admin/TranslationTabs';
import AIFormFillButton from '../../components/admin/AIFormFillButton';
import SaveStatusBar from '../../components/admin/SaveStatusBar';

export default function NewsManager() {
    const router = useRouter();
    const params = useParams<{ locale?: string }>();
    const locale = typeof params?.locale === 'string' ? params.locale : 'pl';
    const [news, setNews] = useState<NewsArticle[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingNews, setEditingNews] = useState<NewsArticle | null>(null);
    const [formData, setFormData] = useState({
        title: '',
        excerpt: '',
        content: '',
        is_published: false,
    });
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);

    useEffect(() => {
        loadNews();
    }, []);

    const loadNews = async () => {
        try {
            const PAGE_SIZE = 50;
            const allNews = await adminApi.fetchAllPages<NewsArticle>((page) =>
                adminApi.getNews(page, PAGE_SIZE, false)
            );
            setNews(allNews);
        } catch (error) {
            console.error('Failed to load news:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (article: NewsArticle) => {
        setEditingNews(article);
        setFormData({
            title: article.title,
            excerpt: article.excerpt || '',
            content: article.content,
            is_published: Boolean(article.is_published),
        });
        setImagePreview(article.image_url || null);
        setShowForm(true);
    };

    const handleOpenAdvancedEditor = (article?: NewsArticle) => {
        if (article?.slug) {
            router.push(`/${locale}/admin/news/${article.slug}/edit`);
            return;
        }

        router.push(`/${locale}/admin/news/create`);
    };

    const handleNew = () => {
        setEditingNews(null);
        setFormData({ title: '', excerpt: '', content: '', is_published: false });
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
            let uploadedImageUrl: string | null = null;

            if (imageFile) {
                const uploadResult = await adminApi.uploadImage(imageFile, 'news');
                if (uploadResult.success && uploadResult.data) {
                    uploadedImageUrl = uploadResult.data.url;
                } else {
                    setSaveStatus({ type: 'error', message: 'Nie udało się przesłać zdjęcia' });
                    setSaving(false);
                    return;
                }
            }

            const data = new FormData();
            data.append('title', formData.title);
            data.append('excerpt', formData.excerpt);
            data.append('content', formData.content);
            data.append('is_published', formData.is_published ? 'true' : 'false');

            const finalImageUrl = uploadedImageUrl ?? imagePreview;
            if (finalImageUrl) {
                data.append('image_url', finalImageUrl);
            }

            if (editingNews) {
                await adminApi.updateNews(editingNews.id, data);
            } else {
                await adminApi.createNews(data);
            }

            setShowForm(false);
            setImageFile(null);
            loadNews();
            setSaveStatus({
                type: 'success',
                message: editingNews ? 'Artykuł zaktualizowany' : 'Artykuł utworzony',
            });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error) {
            const msg = error instanceof Error ? error.message : 'Nie udało się zapisać artykułu';
            setSaveStatus({ type: 'error', message: msg });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Czy na pewno chcesz usunąć ten artykuł?')) return;

        try {
            await adminApi.deleteNews(id);
            loadNews();
            setSaveStatus({ type: 'success', message: 'Artykuł usunięty' });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error) {
            console.error('Failed to delete news:', error);
            setSaveStatus({ type: 'error', message: 'Nie udało się usunąć artykułu' });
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
                    Zarządzanie aktualnościami
                </h2>
                <button
                    onClick={handleNew}
                    className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors text-sm sm:text-base"
                >
                    <Plus size={18} /> Nowy artykuł
                </button>
                <button
                    onClick={() => handleOpenAdvancedEditor()}
                    className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-[#F0F4F8] text-[#1A2332] rounded-lg hover:bg-[#E8ECF0] transition-colors text-sm sm:text-base"
                >
                    <Sparkles size={16} /> Nowy edytor
                </button>
            </div>

            {/* News List */}
            <div className="grid gap-4">
                {news.map((article) => (
                    <div
                        key={article.id}
                        className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-4"
                    >
                        <div className="flex items-start gap-3 sm:gap-4">
                            <div className="w-16 h-12 sm:w-24 sm:h-16 rounded-lg bg-gray-200 overflow-hidden flex-shrink-0">
                                {article.image_url ? (
                                    <Image
                                        src={article.image_url}
                                        alt={article.title}
                                        className="w-full h-full object-cover"
                                        width={192}
                                        height={128}
                                        unoptimized
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-[#8FA0B4] text-xs">
                                        Brak
                                    </div>
                                )}
                            </div>
                            <div className="flex-1 min-w-0">
                                <h3 className="font-semibold text-[#1A2332] text-sm sm:text-base truncate">
                                    {article.title}
                                </h3>
                                <p className="text-xs sm:text-sm text-[#5A6A7E] line-clamp-2">
                                    {article.excerpt || article.content.substring(0, 100)}
                                </p>
                                <p className="text-xs text-[#8FA0B4] mt-1">
                                    {article.published_at
                                        ? new Date(article.published_at).toLocaleDateString('pl-PL')
                                        : 'Nie opublikowano'}
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t">
                            <span
                                className={`px-2 py-1 text-xs rounded-full flex items-center gap-1 ${article.is_published ? 'bg-[#EAF6EF] text-[#0F7A52]' : 'bg-[#F0F4F8] text-[#5A6A7E]'}`}
                            >
                                {article.is_published ? <Eye size={12} /> : <EyeOff size={12} />}
                                {article.is_published ? 'Opublikowany' : 'Szkic'}
                            </span>
                            <div className="flex-1" />
                            <button
                                onClick={() => handleEdit(article)}
                                className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors"
                            >
                                <Edit2 size={18} />
                            </button>
                            <button
                                onClick={() => handleOpenAdvancedEditor(article)}
                                className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors"
                                title="Otwórz zaawansowany edytor"
                            >
                                <Sparkles size={18} />
                            </button>
                            <button
                                onClick={() => handleDelete(article.id)}
                                className="p-2 text-[#8FA0B4] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            >
                                <Trash2 size={18} />
                            </button>
                        </div>
                    </div>
                ))}

                {news.length === 0 && (
                    <div className="text-center py-12 text-[#5A6A7E]">
                        Brak artykułów. Kliknij "Nowy artykuł" aby dodać pierwszy.
                    </div>
                )}
            </div>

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
                    <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                        <div className="p-6 border-b flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <h3 className="text-xl font-bold">
                                    {editingNews ? 'Edytuj artykuł' : 'Nowy artykuł'}
                                </h3>
                                <AIFormFillButton
                                    formType="news"
                                    onFill={(data) => {
                                        setFormData((prev) => ({
                                            ...prev,
                                            title: String(data.title || prev.title),
                                            excerpt: String(data.excerpt || prev.excerpt),
                                            content: String(data.content || prev.content),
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
                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-2">
                                    Zdjęcie główne
                                </label>
                                <div className="flex items-center gap-4">
                                    <div className="w-40 h-24 rounded-lg bg-gray-200 overflow-hidden flex-shrink-0">
                                        {imagePreview ? (
                                            <Image
                                                src={imagePreview}
                                                alt="Preview"
                                                className="w-full h-full object-cover"
                                                width={320}
                                                height={192}
                                                unoptimized
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-[#8FA0B4]">
                                                <Upload size={24} />
                                            </div>
                                        )}
                                    </div>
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
                                    Tytuł *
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

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Krótki opis
                                </label>
                                <textarea
                                    value={formData.excerpt}
                                    onChange={(e) =>
                                        setFormData({ ...formData, excerpt: e.target.value })
                                    }
                                    rows={2}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    placeholder="Krótki opis wyświetlany na liście artykułów..."
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Treść *
                                </label>
                                <textarea
                                    value={formData.content}
                                    onChange={(e) =>
                                        setFormData({ ...formData, content: e.target.value })
                                    }
                                    required
                                    rows={10}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent font-mono text-sm"
                                    placeholder="Treść artykułu..."
                                />
                            </div>

                            <div className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    id="is_published"
                                    checked={formData.is_published}
                                    onChange={(e) =>
                                        setFormData({ ...formData, is_published: e.target.checked })
                                    }
                                    className="w-4 h-4 text-[#1D5394] rounded focus:ring-[#1D5394]"
                                />
                                <label
                                    htmlFor="is_published"
                                    className="text-sm font-medium text-[#5A6A7E]"
                                >
                                    Opublikuj artykuł
                                </label>
                            </div>

                            {/* Translations */}
                            <TranslationTabs
                                entityType="news"
                                entityId={editingNews?.id ?? null}
                                fields={[
                                    { key: 'title', label: 'Tytuł', type: 'text' },
                                    { key: 'excerpt', label: 'Krótki opis', type: 'textarea' },
                                    { key: 'content', label: 'Treść', type: 'textarea' },
                                ]}
                                sourceValues={{
                                    title: formData.title,
                                    excerpt: formData.excerpt,
                                    content: formData.content,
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
