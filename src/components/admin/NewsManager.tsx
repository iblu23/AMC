import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import { adminApi, type NewsArticle } from '../../services/adminApi';
import { Plus, Edit2, Trash2, Eye, EyeOff } from 'lucide-react';
import SaveStatusBar from '../../components/admin/SaveStatusBar';

export default function NewsManager() {
    const router = useRouter();
    const params = useParams<{ locale?: string }>();
    const locale = typeof params?.locale === 'string' ? params.locale : 'pl';

    const [news, setNews] = useState<NewsArticle[]>([]);
    const [loading, setLoading] = useState(true);
    const [saveStatus, setSaveStatus] = useState<{
        type: 'success' | 'error';
            <div className="grid gap-4">
                {news.map((article) => {
                    const previewImage = resolvePreviewImage(article);

                    return (
                        <div
                            key={article.id}
                            className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-4"
                        >
                            <div className="flex items-start gap-3 sm:gap-4">
                                <div className="w-16 h-12 sm:w-24 sm:h-16 rounded-lg bg-gray-200 overflow-hidden flex-shrink-0">
                                    {previewImage ? (
                                        <Image
                                            src={previewImage}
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
                                            ? new Date(article.published_at).toLocaleDateString(
                                                  'pl-PL'
                                              )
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
                                    onClick={() => handleOpenEditor(article)}
                                    className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors"
                                    title="Edytuj artykuł"
                                >
                                    <Edit2 size={18} />
                                </button>
                                <button
                                    onClick={() => handleDelete(article.id)}
                                    className="p-2 text-[#8FA0B4] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        </div>
                    );
                })}
                </h2>
                <button
                    onClick={() => handleOpenEditor()}
                    className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors text-sm sm:text-base"
                >
                    <Plus size={18} /> Nowy artykuł
                </button>
            </div>

            <div className="grid gap-4">
                {news.map((article) =>
                    (() => {
                        const previewImage = resolvePreviewImage(article);
                        return (
                            <div
                                key={article.id}
                                className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-4"
                            >
                                <div className="flex items-start gap-3 sm:gap-4">
                                    <div className="w-16 h-12 sm:w-24 sm:h-16 rounded-lg bg-gray-200 overflow-hidden flex-shrink-0">
                                        {previewImage ? (
                                            <Image
                                                src={previewImage}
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
                                                ? new Date(article.published_at).toLocaleDateString(
                                                      'pl-PL'
                                                  )
                                                : 'Nie opublikowano'}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t">
                                    <span
                                        className={`px-2 py-1 text-xs rounded-full flex items-center gap-1 ${article.is_published ? 'bg-[#EAF6EF] text-[#0F7A52]' : 'bg-[#F0F4F8] text-[#5A6A7E]'}`}
                                    >
                                        {article.is_published ? (
                                            <Eye size={12} />
                                        ) : (
                                            <EyeOff size={12} />
                                        )}
                                        {article.is_published ? 'Opublikowany' : 'Szkic'}
                                    </span>
                                    <div className="flex-1" />
                                    <button
                                        onClick={() => handleOpenEditor(article)}
                                        className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors"
                                        title="Edytuj artykuł"
                                    >
                                        <Edit2 size={18} />
                                    </button>
                                    <button
                                        onClick={() => handleDelete(article.id)}
                                        className="p-2 text-[#8FA0B4] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </div>
                        );
                    })()
                )}

                {news.length === 0 && (
                    <div className="text-center py-12 text-[#5A6A7E]">
                        Brak artykułów. Kliknij "Nowy artykuł" aby dodać pierwszy.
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
