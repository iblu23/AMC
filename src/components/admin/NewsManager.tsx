import { useEffect, useState, useCallback, useMemo } from 'react';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import { adminApi, type NewsArticle } from '../../services/adminApi';
import {
    Plus,
    Edit2,
    Trash2,
    Eye,
    EyeOff,
    Search,
    User,
    Link2,
    BarChart3,
    Filter,
    Loader2,
} from 'lucide-react';
import SaveStatusBar from '../../components/admin/SaveStatusBar';

type FilterMode = 'all' | 'published' | 'draft';

export default function NewsManager() {
    const router = useRouter();
    const params = useParams<{ locale?: string }>();
    const locale = typeof params?.locale === 'string' ? params.locale : 'pl';

    const [news, setNews] = useState<NewsArticle[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterMode, setFilterMode] = useState<FilterMode>('all');
    const [togglingId, setTogglingId] = useState<number | null>(null);
    const [dateValues, setDateValues] = useState<Record<number, string>>({});
    const [savingDateId, setSavingDateId] = useState<number | null>(null);
    const [saveStatus, setSaveStatus] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);

    const toDateInputValue = useCallback((value?: string | null) => {
        if (!value) return '';

        const parsed = new Date(value);
        if (Number.isNaN(parsed.getTime())) return '';

        const year = parsed.getUTCFullYear();
        const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
        const day = String(parsed.getUTCDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }, []);

    const formatDisplayDate = useCallback((article: NewsArticle) => {
        const value = article.display_published_at || article.published_at;
        if (!value) return 'Nie ustawiono daty';

        return new Date(value).toLocaleDateString('pl-PL', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        });
    }, []);

    const loadNews = useCallback(async (showLoader = false) => {
        if (showLoader) {
            setLoading(true);
        }

        try {
            const pageSize = 50;
            const allNews = await adminApi.fetchAllPages<NewsArticle>((page) =>
                adminApi.getNews(page, pageSize, false)
            );
            setNews(allNews);
        } catch {
            setSaveStatus({ type: 'error', message: 'Nie udało się załadować artykułów' });
        } finally {
            if (showLoader) {
                setLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        void loadNews(true);
    }, [loadNews]);

    useEffect(() => {
        const refreshNewsList = () => {
            void loadNews(false);
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                refreshNewsList();
            }
        };

        window.addEventListener('focus', refreshNewsList);
        window.addEventListener('pageshow', refreshNewsList);
        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            window.removeEventListener('focus', refreshNewsList);
            window.removeEventListener('pageshow', refreshNewsList);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [loadNews]);

    useEffect(() => {
        setDateValues((prev) => {
            const next: Record<number, string> = {};
            for (const article of news) {
                next[article.id] =
                    prev[article.id] ?? toDateInputValue(article.display_published_at ?? null);
            }
            return next;
        });
    }, [news, toDateInputValue]);

    const filteredNews = useMemo(() => {
        let result = news;

        if (filterMode === 'published') {
            result = result.filter((a) => a.is_published);
        } else if (filterMode === 'draft') {
            result = result.filter((a) => !a.is_published);
        }

        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase().trim();
            result = result.filter(
                (a) =>
                    a.title.toLowerCase().includes(q) ||
                    a.slug.toLowerCase().includes(q) ||
                    a.excerpt?.toLowerCase().includes(q) ||
                    a.author_name?.toLowerCase().includes(q)
            );
        }

        return result;
    }, [news, filterMode, searchQuery]);

    const handleOpenEditor = useCallback(
        (article?: NewsArticle) => {
            if (article?.slug) {
                router.push(
                    `/${locale}/admin/news/create?edit=${encodeURIComponent(article.slug)}`
                );
                return;
            }
            router.push(`/${locale}/admin/news/create`);
        },
        [locale, router]
    );

    const hasCompleteOg = useCallback((article: NewsArticle): boolean => {
        const seo = article.seo_metadata;
        if (!seo) return false;
        return Boolean(seo.ogTitle && seo.ogDescription && seo.ogImageUrl);
    }, []);

    const handleTogglePublish = useCallback(
        async (article: NewsArticle) => {
            if (!article.is_published && !hasCompleteOg(article)) {
                setSaveStatus({
                    type: 'error',
                    message:
                        'Publikacja wymaga Open Graph: uzupełnij OG title, OG description i OG image URL w edytorze artykułu.',
                });
                return;
            }

            setTogglingId(article.id);
            try {
                const formData = new FormData();
                formData.append('is_published', article.is_published ? '0' : '1');
                await adminApi.updateNews(article.id, formData);
                setNews((prev) =>
                    prev.map((a) =>
                        a.id === article.id ? { ...a, is_published: !a.is_published } : a
                    )
                );
                setSaveStatus({
                    type: 'success',
                    message: article.is_published
                        ? 'Artykuł cofnięty do szkicu'
                        : 'Artykuł opublikowany',
                });
                setTimeout(() => setSaveStatus(null), 4000);
            } catch {
                setSaveStatus({ type: 'error', message: 'Nie udało się zmienić statusu' });
            } finally {
                setTogglingId(null);
            }
        },
        [hasCompleteOg]
    );

    const handleDelete = useCallback(async (id: number) => {
        if (!confirm('Czy na pewno chcesz usunąć ten artykuł?')) return;

        try {
            await adminApi.deleteNews(id);
            await loadNews(false);
            setSaveStatus({ type: 'success', message: 'Artykuł usunięty' });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch {
            setSaveStatus({ type: 'error', message: 'Nie udało się usunąć artykułu' });
        }
    }, []);

    const handleSaveDisplayDate = useCallback(
        async (article: NewsArticle) => {
            setSavingDateId(article.id);
            try {
                const formData = new FormData();
                formData.append('display_published_at', dateValues[article.id] || '');
                await adminApi.updateNews(article.id, formData);
                await loadNews(false);
                setSaveStatus({
                    type: 'success',
                    message: dateValues[article.id]
                        ? 'Data wpisu została zaktualizowana'
                        : 'Ręczna data została wyczyszczona',
                });
                setTimeout(() => setSaveStatus(null), 4000);
            } catch {
                setSaveStatus({ type: 'error', message: 'Nie udało się zapisać daty wpisu' });
            } finally {
                setSavingDateId(null);
            }
        },
        [dateValues, loadNews]
    );

    const resolvePreviewImage = (article: NewsArticle): string | undefined => {
        if (article.image_url) return article.image_url;
        const match = article.content?.match(/<img[^>]+src=["']([^"']+)["']/i);
        return match?.[1];
    };

    const hasSeo = (article: NewsArticle): boolean => {
        const seo = article.seo_metadata;
        if (!seo) return false;
        return Boolean(
            (seo.seoTitle || seo.metaDescription || seo.focusKeyword) &&
            seo.ogTitle &&
            seo.ogDescription &&
            seo.ogImageUrl
        );
    };

    const publishedCount = useMemo(() => news.filter((a) => a.is_published).length, [news]);
    const draftCount = useMemo(() => news.filter((a) => !a.is_published).length, [news]);

    if (loading) {
        return (
            <div className="space-y-4">
                <div className="flex justify-between items-center mb-6">
                    <div className="h-7 w-56 bg-gray-200 rounded animate-pulse" />
                    <div className="h-10 w-36 bg-gray-200 rounded-lg animate-pulse" />
                </div>
                {Array.from({ length: 3 }).map((_, i) => (
                    <div
                        key={i}
                        className="bg-white border border-[#E8ECF0] rounded-xl p-4 animate-pulse"
                    >
                        <div className="flex items-start gap-4">
                            <div className="w-24 h-16 rounded-lg bg-gray-200 flex-shrink-0" />
                            <div className="flex-1 space-y-2">
                                <div className="h-5 bg-gray-200 rounded w-3/4" />
                                <div className="h-3 bg-gray-100 rounded w-full" />
                                <div className="h-3 bg-gray-100 rounded w-1/2" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div>
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
                <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-[#1A2332]">
                        Zarządzanie aktualnościami
                    </h2>
                    <p className="text-sm text-[#8FA0B4] mt-1">
                        {news.length} artykułów · {publishedCount} opublikowanych · {draftCount}{' '}
                        szkiców
                    </p>
                </div>
                <button
                    onClick={() => handleOpenEditor()}
                    className="flex items-center gap-2 px-4 py-2.5 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] active:bg-[#12386B] transition-colors text-sm font-medium shadow-sm hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5394]/40 focus-visible:ring-offset-2"
                >
                    <Plus size={16} /> Nowy artykuł
                </button>
            </div>

            {/* Search and Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-3 mb-5">
                <div className="relative flex-1">
                    <Search
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8FA0B4] pointer-events-none"
                    />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Szukaj po tytule, slug, autorze…"
                        className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-[#E2E6EA] rounded-lg text-[#1A2332] placeholder-[#8FA0B4] focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/20 focus:outline-none transition-colors"
                        aria-label="Wyszukaj artykuły"
                    />
                </div>
                <div className="flex items-center gap-1.5 bg-white border border-[#E2E6EA] rounded-lg p-1">
                    <Filter size={14} className="text-[#8FA0B4] ml-2" />
                    {(['all', 'published', 'draft'] as FilterMode[]).map((mode) => (
                        <button
                            key={mode}
                            onClick={() => setFilterMode(mode)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                                filterMode === mode
                                    ? 'bg-[#1D5394] text-white shadow-sm'
                                    : 'text-[#5A6A7E] hover:bg-[#F0F4F8] hover:text-[#1A2332]'
                            }`}
                        >
                            {mode === 'all'
                                ? `Wszystkie (${news.length})`
                                : mode === 'published'
                                  ? `Opublikowane (${publishedCount})`
                                  : `Szkice (${draftCount})`}
                        </button>
                    ))}
                </div>
            </div>

            {/* Articles List */}
            <div className="grid gap-3">
                {filteredNews.map((article) => {
                    const previewImage = resolvePreviewImage(article);
                    const isToggling = togglingId === article.id;
                    const isOgComplete = hasCompleteOg(article);
                    const canPublishFromManager = article.is_published || isOgComplete;

                    return (
                        <div
                            key={article.id}
                            className="group bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.06)] hover:shadow-[0_4px_16px_rgba(45,65,90,0.1)] hover:border-[#D0D8E2] p-4 transition-all duration-200"
                        >
                            <div className="flex items-start gap-3 sm:gap-4">
                                {/* Thumbnail */}
                                <div
                                    className="w-20 h-14 sm:w-28 sm:h-[4.5rem] rounded-lg bg-gray-100 overflow-hidden flex-shrink-0 cursor-pointer ring-0 hover:ring-2 hover:ring-[#1D5394]/20 transition-all"
                                    onClick={() => handleOpenEditor(article)}
                                    role="button"
                                    tabIndex={0}
                                    aria-label={`Edytuj: ${article.title}`}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            handleOpenEditor(article);
                                        }
                                    }}
                                >
                                    {previewImage ? (
                                        <Image
                                            src={previewImage}
                                            alt={article.image_alt || article.title}
                                            className="w-full h-full object-cover"
                                            width={224}
                                            height={144}
                                            unoptimized
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-[#B8C4D0] text-xs">
                                            Brak zdjęcia
                                        </div>
                                    )}
                                </div>

                                {/* Content */}
                                <div className="flex-1 min-w-0">
                                    <h3
                                        className="font-semibold text-[#1A2332] text-sm sm:text-base truncate cursor-pointer hover:text-[#1D5394] transition-colors"
                                        onClick={() => handleOpenEditor(article)}
                                        role="button"
                                        tabIndex={0}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' || e.key === ' ') {
                                                e.preventDefault();
                                                handleOpenEditor(article);
                                            }
                                        }}
                                    >
                                        {article.title}
                                    </h3>
                                    <p className="text-xs sm:text-sm text-[#5A6A7E] line-clamp-2 mt-0.5">
                                        {article.excerpt || article.content?.substring(0, 120)}
                                    </p>

                                    {/* Metadata row */}
                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-[#8FA0B4]">
                                        <span>{formatDisplayDate(article)}</span>
                                        {article.author_name && (
                                            <span className="inline-flex items-center gap-1">
                                                <User size={11} />
                                                {article.author_name}
                                            </span>
                                        )}
                                        <span className="inline-flex items-center gap-1 font-mono text-[10px]">
                                            <Link2 size={10} />/{article.slug}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Actions row */}
                            <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-[#F0F4F8]">
                                {/* Status badge */}
                                <button
                                    onClick={() => handleTogglePublish(article)}
                                    disabled={isToggling || !canPublishFromManager}
                                    className={`px-2.5 py-1 text-xs rounded-full flex items-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 ${
                                        article.is_published
                                            ? 'bg-[#EAF6EF] text-[#0F7A52] hover:bg-[#D5EDDD] focus-visible:ring-[#0F7A52]/40'
                                            : 'bg-[#F0F4F8] text-[#5A6A7E] hover:bg-[#E2E8EF] focus-visible:ring-[#5A6A7E]/40'
                                    } ${isToggling ? 'opacity-60' : ''}`}
                                    title={
                                        !article.is_published && !canPublishFromManager
                                            ? 'Uzupełnij OG title, OG description i OG image URL w edytorze'
                                            : article.is_published
                                              ? 'Kliknij aby cofnąć do szkicu'
                                              : 'Kliknij aby opublikować'
                                    }
                                >
                                    {isToggling ? (
                                        <Loader2 size={12} className="animate-spin" />
                                    ) : article.is_published ? (
                                        <Eye size={12} />
                                    ) : (
                                        <EyeOff size={12} />
                                    )}
                                    {article.is_published ? 'Opublikowany' : 'Szkic'}
                                </button>

                                {/* SEO indicator */}
                                {hasSeo(article) && (
                                    <span
                                        className="px-2 py-1 text-[10px] rounded-full bg-[#EDE8F5] text-[#6B5CE7] flex items-center gap-1 font-medium"
                                        title="SEO skonfigurowane (wraz z Open Graph)"
                                    >
                                        <BarChart3 size={10} />
                                        SEO
                                    </span>
                                )}

                                {!article.is_published && !isOgComplete && (
                                    <span
                                        className="px-2 py-1 text-[10px] rounded-full bg-amber-100 text-amber-700 flex items-center gap-1 font-medium"
                                        title="Uzupełnij Open Graph w edytorze przed publikacją"
                                    >
                                        OG wymagane
                                    </span>
                                )}

                                <div className="flex items-center gap-2 rounded-lg border border-[#E2E6EA] bg-[#F7F9FB] px-2 py-1">
                                    <input
                                        type="date"
                                        value={dateValues[article.id] ?? ''}
                                        onChange={(event) =>
                                            setDateValues((prev) => ({
                                                ...prev,
                                                [article.id]: event.target.value,
                                            }))
                                        }
                                        className="rounded-md border border-[#D6DEE8] bg-white px-2 py-1 text-[11px] text-[#1A2332] focus:border-[#1D5394] focus:outline-none focus:ring-1 focus:ring-[#1D5394]/20"
                                        aria-label={`Ręczna data wpisu dla ${article.title}`}
                                    />
                                    <button
                                        onClick={() => void handleSaveDisplayDate(article)}
                                        disabled={savingDateId === article.id}
                                        className="rounded-md bg-white px-2 py-1 text-[11px] font-medium text-[#1D5394] transition-colors hover:bg-[#EAF1FB] disabled:opacity-60"
                                        title="Zapisz ręczną datę widoczną w managerze"
                                    >
                                        {savingDateId === article.id ? '...' : 'Zapisz datę'}
                                    </button>
                                </div>

                                <div className="flex-1" />

                                {/* Action buttons */}
                                <button
                                    onClick={() => handleOpenEditor(article)}
                                    className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5394]/40"
                                    title="Edytuj artykuł"
                                    aria-label={`Edytuj: ${article.title}`}
                                >
                                    <Edit2 size={16} />
                                </button>
                                <button
                                    onClick={() => handleDelete(article.id)}
                                    className="p-2 text-[#8FA0B4] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/40"
                                    title="Usuń artykuł"
                                    aria-label={`Usuń: ${article.title}`}
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                    );
                })}

                {/* Empty states */}
                {filteredNews.length === 0 && news.length > 0 && (
                    <div className="text-center py-12">
                        <Search size={36} className="mx-auto text-[#D0D8E2] mb-3" />
                        <p className="text-[#5A6A7E] font-medium">
                            Brak wyników dla &ldquo;{searchQuery}&rdquo;
                        </p>
                        <p className="text-sm text-[#8FA0B4] mt-1">
                            Spróbuj zmienić wyszukiwanie lub filtr
                        </p>
                        <button
                            onClick={() => {
                                setSearchQuery('');
                                setFilterMode('all');
                            }}
                            className="mt-3 text-sm text-[#1D5394] hover:underline"
                        >
                            Wyczyść filtry
                        </button>
                    </div>
                )}
                {news.length === 0 && (
                    <div className="text-center py-16">
                        <div className="w-16 h-16 rounded-full bg-[#F0F4F8] flex items-center justify-center mx-auto mb-4">
                            <Plus size={24} className="text-[#8FA0B4]" />
                        </div>
                        <p className="text-[#1A2332] font-medium text-lg">Brak artykułów</p>
                        <p className="text-sm text-[#8FA0B4] mt-1 mb-4">
                            Kliknij &ldquo;Nowy artykuł&rdquo; aby dodać pierwszy.
                        </p>
                        <button
                            onClick={() => handleOpenEditor()}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors text-sm font-medium"
                        >
                            <Plus size={16} /> Utwórz artykuł
                        </button>
                    </div>
                )}
            </div>

            <SaveStatusBar
                hasChanges={false}
                saving={false}
                onSave={() => {}}
                successMessage={saveStatus?.type === 'success' ? saveStatus.message : undefined}
                errorMessage={saveStatus?.type === 'error' ? saveStatus.message : undefined}
            />
        </div>
    );
}
