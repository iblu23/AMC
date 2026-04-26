'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import {
    Plus,
    GripVertical,
    Trash2,
    Image as ImageIcon,
    Type,
    Video,
    Layout,
    BarChart3,
    MousePointer2,
    Link as LinkIcon,
    ChevronRight,
    Save,
    Rocket,
    Eye,
    Sparkles,
    FileText,
    Clock,
    AlertCircle,
    CheckCircle,
    Smartphone,
    Monitor,
    X,
    Upload,
    Loader2,
    PlusCircle,
} from 'lucide-react';
import { Facebook, Twitter } from '@/components/icons/BrandIcons';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { adminApi } from '@/services/adminApi';
import { logger } from '@/lib/client-logger';
import { resolveFeaturedImageFromBlocks } from './imageFallback';
import {
    calculateSeoScore as calculateRichSeoScore,
    calculateKeywordDensity,
    countWords,
    calculateFleschKincaid,
    suggestKeywordVariations,
    getReadabilityLabel,
    getReadabilityColor,
} from '@/domains/news/seo-utils';
import { DEFAULT_SEO, type NewsSeoMetadata } from '@/domains/news/types';

// Lazy load SEO previews as one editor bundle when the SEO tab needs them.
const SerpPreview = dynamic(
    () =>
        import('@/components/admin/news-editor/NewsSeoPreviewBundle').then(
            (module) => module.SerpPreview
        ),
    {
        ssr: false,
        loading: () => <div className="animate-pulse bg-gray-100 rounded-lg h-32" />,
    }
);
const SocialPreview = dynamic(
    () =>
        import('@/components/admin/news-editor/NewsSeoPreviewBundle').then(
            (module) => module.SocialPreview
        ),
    {
        ssr: false,
        loading: () => <div className="animate-pulse bg-gray-100 rounded-lg h-32" />,
    }
);
const SeoScorePanel = dynamic(
    () =>
        import('@/components/admin/news-editor/NewsSeoPreviewBundle').then(
            (module) => module.SeoScorePanel
        ),
    {
        ssr: false,
        loading: () => <div className="animate-pulse bg-gray-100 rounded-lg h-24" />,
    }
);
// import toast, { Toaster } from "react-hot-toast";
// Note: Toast library not found in project, using local notifications or console for now.

// --- Types ---

export type BlockType = 'text' | 'image' | 'video' | 'embed' | 'gallery' | 'poll' | 'cta';

export interface BlockContent {
    text: string;
    url: string;
    alt: string;
    caption: string;
    subtitleTags: boolean;
    images: Array<{
        url: string;
        alt: string;
    }>;
    question: string;
    options: string[];
    label: string;
    provider: string;
}

export interface Block {
    id: string;
    type: BlockType;
    content: BlockContent;
    settings?: Record<string, unknown>;
}

const createDefaultBlockContent = (): BlockContent => ({
    text: '',
    url: '',
    alt: '',
    caption: '',
    subtitleTags: false,
    images: [],
    question: '',
    options: [],
    label: '',
    provider: '',
});

export interface NewsContent {
    title: string;
    slug: string;
    excerpt: string;
    blocks: Block[];
    imageUrl?: string;
    authorId?: number;
    isPublished: boolean;
    publishedAt?: string;
    platforms: {
        twitter: boolean;
        facebook: boolean;
        linkedin: boolean;
    };
}

// --- Block Component Shell ---

interface SortableBlockHookProps {
    id: string;
    children: React.ReactNode;
    onRemove: () => void;
    type: BlockType;
}

const SortableBlock = ({ id, children, onRemove, type }: SortableBlockHookProps) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id,
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 50 : 0,
        opacity: isDragging ? 0.5 : 1,
    };

    return (
        <div ref={setNodeRef} style={style} className="group relative mb-4">
            <div className="flex items-start gap-2">
                <div
                    {...attributes}
                    {...listeners}
                    className="mt-4 p-2 cursor-grab active:cursor-grabbing text-[#8FA0B4] hover:text-[#1D5394] transition-colors bg-[#F7F9FB] rounded-lg border border-[#E2E6EA]"
                >
                    <GripVertical size={18} />
                </div>

                <div className="flex-1 bg-white border border-[#E2E6EA] rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                    <div className="px-4 py-2 bg-[#F7F9FB] border-b border-transparent flex justify-between items-center">
                        <span className="text-[10px] font-bold text-[#8FA0B4] uppercase tracking-wider flex items-center gap-1.5">
                            {type === 'text' && <Type size={12} />}
                            {type === 'image' && <ImageIcon size={12} />}
                            {type === 'video' && <Video size={12} />}
                            {type === 'gallery' && <Layout size={12} />}
                            {type === 'poll' && <BarChart3 size={12} />}
                            {type === 'cta' && <MousePointer2 size={12} />}
                            {type === 'embed' && <LinkIcon size={12} />}
                            {type}
                        </span>
                        <button
                            onClick={onRemove}
                            className="p-1.5 text-[#8FA0B4] hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                            <Trash2 size={14} />
                        </button>
                    </div>
                    <div className="p-4">{children}</div>
                </div>
            </div>
        </div>
    );
};

// --- Specialized Block Renderers ---

const ImageBlock = ({
    block,
    updateBlock,
}: {
    block: Block;
    updateBlock: (content: BlockContent) => void;
}) => {
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        setProgress(0);

        try {
            const result = await adminApi.uploadImage(file, undefined, undefined, (p: number) =>
                setProgress(p)
            );
            if (result.success && result.data) {
                updateBlock({
                    ...block.content,
                    url: result.data.url,
                    alt: result.data.alt_text || '',
                });
                logger.info('News image uploaded successfully');
            } else {
                logger.error('Image upload failed in news editor', { error: result.error });
            }
        } catch (error) {
            logger.error('Image upload threw in news editor', { error });
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="space-y-4">
            {block.content.url ? (
                <div className="relative group rounded-xl overflow-hidden border border-[#E2E6EA]">
                    <Image
                        src={block.content.url}
                        alt={block.content.alt}
                        width={1200}
                        height={800}
                        className="w-full h-auto max-h-[500px] object-contain bg-gray-50"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                        <label className="p-2 bg-white text-[#1D5394] rounded-lg cursor-pointer hover:bg-gray-100 transition-colors">
                            <Upload size={18} />
                            <input
                                type="file"
                                className="hidden"
                                accept="image/*"
                                onChange={handleFileChange}
                            />
                        </label>
                        <button
                            onClick={() => updateBlock({ ...block.content, url: '' })}
                            className="p-2 bg-white text-red-500 rounded-lg hover:bg-gray-100 transition-colors"
                        >
                            <Trash2 size={18} />
                        </button>
                    </div>
                </div>
            ) : (
                <label className="flex flex-col items-center justify-center py-12 border-2 border-dashed border-[#E2E6EA] rounded-2xl hover:bg-[#F7F9FB] transition-all cursor-pointer group">
                    {uploading ? (
                        <div className="flex flex-col items-center gap-3">
                            <Loader2 size={32} className="text-[#1D5394] animate-spin" />
                            <span className="text-xs font-bold text-[#1D5394]">{progress}%</span>
                        </div>
                    ) : (
                        <>
                            <div className="p-4 bg-[#EAF1FB] text-[#1D5394] rounded-full group-hover:scale-110 transition-transform mb-4">
                                <ImageIcon size={32} />
                            </div>
                            <span className="text-sm font-bold text-[#5A6A7E]">
                                Kliknij aby wgrać zdjęcie
                            </span>
                            <span className="text-[10px] text-[#8FA0B4] mt-1 uppercase tracking-widest">
                                JPG, PNG, WebP do 5MB
                            </span>
                        </>
                    )}
                    <input
                        type="file"
                        className="hidden"
                        accept="image/*"
                        onChange={handleFileChange}
                        disabled={uploading}
                    />
                </label>
            )}

            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-[10px] font-bold text-[#8FA0B4] uppercase mb-1.5 tracking-wider">
                        Alt text (SEO)
                    </label>
                    <input
                        type="text"
                        value={block.content.alt}
                        onChange={(e) => updateBlock({ ...block.content, alt: e.target.value })}
                        placeholder="Opisz co jest na zdjęciu..."
                        className="w-full px-4 py-2 bg-[#F7F9FB] border border-[#E2E6EA] rounded-xl text-xs focus:ring-2 focus:ring-[#1D5394] transition-all"
                    />
                </div>
                <div>
                    <label className="block text-[10px] font-bold text-[#8FA0B4] uppercase mb-1.5 tracking-wider">
                        Podpis
                    </label>
                    <input
                        type="text"
                        value={block.content.caption}
                        onChange={(e) => updateBlock({ ...block.content, caption: e.target.value })}
                        placeholder="Podpis pod zdjęciem..."
                        className="w-full px-4 py-2 bg-[#F7F9FB] border border-[#E2E6EA] rounded-xl text-xs focus:ring-2 focus:ring-[#1D5394] transition-all"
                    />
                </div>
            </div>
        </div>
    );
};

const VideoBlock = ({
    block,
    updateBlock,
}: {
    block: Block;
    updateBlock: (content: BlockContent) => void;
}) => {
    return (
        <div className="space-y-4">
            <div className="flex gap-2">
                <div className="flex-1">
                    <label className="block text-[10px] font-bold text-[#8FA0B4] uppercase mb-1.5 tracking-wider">
                        URL Wideo (YouTube / Vimeo)
                    </label>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={block.content.url}
                            onChange={(e) => updateBlock({ ...block.content, url: e.target.value })}
                            placeholder="https://www.youtube.com/watch?v=..."
                            className="flex-1 px-4 py-2 bg-[#F7F9FB] border border-[#E2E6EA] rounded-xl text-xs focus:ring-2 focus:ring-[#1D5394] transition-all"
                        />
                    </div>
                </div>
            </div>

            {block.content.url && (
                <div className="aspect-video rounded-xl overflow-hidden bg-black flex items-center justify-center border border-[#E2E6EA]">
                    <span className="text-white/40 text-xs font-bold uppercase tracking-[0.2em] flex flex-col items-center gap-2">
                        <Video size={32} />
                        Podgląd wideo
                    </span>
                </div>
            )}

            <div className="flex items-center gap-3 p-3 bg-[#F7F9FB] rounded-xl border border-[#E2E6EA]">
                <div className="flex-1">
                    <h4 className="text-xs font-bold text-[#1A2332]">Generuj napisy AI</h4>
                    <p className="text-[10px] text-[#8FA0B4]">
                        Automatycznie wygeneruj transkrypcję dla tego wideo
                    </p>
                </div>
                <input
                    type="checkbox"
                    checked={block.content.subtitleTags}
                    onChange={(e) =>
                        updateBlock({ ...block.content, subtitleTags: e.target.checked })
                    }
                    className="w-4 h-4 text-[#1D5394] rounded focus:ring-[#1D5394] transition-all"
                />
            </div>
        </div>
    );
};

const GalleryBlock = ({
    block,
    updateBlock,
}: {
    block: Block;
    updateBlock: (content: BlockContent) => void;
}) => {
    const [uploading, setUploading] = useState(false);

    const handleFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;

        setUploading(true);
        try {
            const results = await adminApi.uploadImages(files);
            if (results.success && results.data) {
                const newImages = results.data.map((r) => ({ url: r.url, alt: r.alt_text || '' }));
                updateBlock({ ...block.content, images: [...block.content.images, ...newImages] });
                logger.info('News gallery images uploaded', { count: files.length });
            }
        } catch (error) {
            logger.error('Gallery upload failed in news editor', { error });
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-4 gap-2">
                {block.content.images.map((img, idx: number) => (
                    <div
                        key={idx}
                        className="relative aspect-square rounded-lg overflow-hidden border border-[#E2E6EA] group"
                    >
                        <Image
                            src={img.url}
                            alt={img.alt || ''}
                            fill
                            sizes="(max-width: 768px) 25vw, 160px"
                            className="w-full h-full object-cover"
                        />
                        <button
                            onClick={() => {
                                const newImgs = [...block.content.images];
                                newImgs.splice(idx, 1);
                                updateBlock({ ...block.content, images: newImgs });
                            }}
                            className="absolute top-1 right-1 p-1 bg-white/80 text-red-500 rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            <Trash2 size={12} />
                        </button>
                    </div>
                ))}
                <label className="aspect-square flex flex-col items-center justify-center border-2 border-dashed border-[#E2E6EA] rounded-lg hover:bg-[#F7F9FB] cursor-pointer transition-all">
                    {uploading ? (
                        <Loader2 size={16} className="animate-spin text-[#1D5394]" />
                    ) : (
                        <>
                            <PlusCircle size={16} className="text-[#8FA0B4]" />
                            <span className="text-[10px] font-bold text-[#8FA0B4] mt-1">DODAJ</span>
                        </>
                    )}
                    <input
                        type="file"
                        className="hidden"
                        multiple
                        accept="image/*"
                        onChange={handleFilesChange}
                        disabled={uploading}
                    />
                </label>
            </div>
        </div>
    );
};

const EmbedBlock = ({
    block,
    updateBlock,
}: {
    block: Block;
    updateBlock: (content: BlockContent) => void;
}) => {
    return (
        <div className="space-y-4">
            <div>
                <label className="block text-[10px] font-bold text-[#8FA0B4] uppercase mb-1.5 tracking-wider">
                    URL do osadzenia (Instagram, TikTok, Twitter)
                </label>
                <input
                    type="text"
                    value={block.content.url}
                    onChange={(e) => updateBlock({ ...block.content, url: e.target.value })}
                    placeholder="Wlej link do postu..."
                    className="w-full px-4 py-2.5 bg-[#F7F9FB] border border-[#E2E6EA] rounded-xl text-xs focus:ring-2 focus:ring-[#1D5394]"
                />
            </div>
            {block.content.url && (
                <div className="py-12 bg-gray-50 rounded-xl border border-[#E2E6EA] flex flex-col items-center justify-center text-[#8FA0B4] gap-2">
                    <LinkIcon size={24} />
                    <span className="text-[10px] font-bold uppercase tracking-widest">
                        Podgląd elementu osadzonego
                    </span>
                    <span className="text-[9px] max-w-[200px] text-center truncate">
                        {block.content.url}
                    </span>
                </div>
            )}
        </div>
    );
};

const PollBlock = ({
    block,
    updateBlock,
}: {
    block: Block;
    updateBlock: (content: BlockContent) => void;
}) => {
    return (
        <div className="space-y-4">
            <div>
                <label className="block text-[10px] font-bold text-[#8FA0B4] uppercase mb-1.5 tracking-wider">
                    Pytanie ankiety
                </label>
                <input
                    type="text"
                    value={block.content.question}
                    onChange={(e) => updateBlock({ ...block.content, question: e.target.value })}
                    placeholder="Np. Który zabieg najbardziej Cię interesuje?"
                    className="w-full px-4 py-2.5 bg-[#F7F9FB] border border-[#E2E6EA] rounded-xl text-xs focus:ring-2 focus:ring-[#1D5394] font-bold"
                />
            </div>
            <div className="space-y-2">
                {block.content.options.map((opt: string, idx: number) => (
                    <div key={idx} className="flex gap-2">
                        <input
                            type="text"
                            value={opt}
                            onChange={(e) => {
                                const newOpts = [...block.content.options];
                                newOpts[idx] = e.target.value;
                                updateBlock({ ...block.content, options: newOpts });
                            }}
                            placeholder={`Opcja ${idx + 1}`}
                            className="flex-1 px-4 py-2 bg-white border border-[#E2E6EA] rounded-xl text-xs focus:ring-2 focus:ring-[#1D5394]"
                        />
                        <button
                            onClick={() => {
                                const newOpts = block.content.options.filter(
                                    (_, i: number) => i !== idx
                                );
                                updateBlock({ ...block.content, options: newOpts });
                            }}
                            className="p-2 text-red-400 hover:text-red-600"
                        >
                            <Trash2 size={14} />
                        </button>
                    </div>
                ))}
                <button
                    onClick={() =>
                        updateBlock({ ...block.content, options: [...block.content.options, ''] })
                    }
                    className="w-full py-2 border-2 border-dotted border-[#E2E6EA] text-[#8FA0B4] rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-[#F7F9FB] transition-all"
                >
                    + Dodaj opcję
                </button>
            </div>
        </div>
    );
};

const CTABlock = ({
    block,
    updateBlock,
}: {
    block: Block;
    updateBlock: (content: BlockContent) => void;
}) => {
    return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-[10px] font-bold text-[#8FA0B4] uppercase mb-1.5 tracking-wider">
                        Tekst przycisku
                    </label>
                    <input
                        type="text"
                        value={block.content.label}
                        onChange={(e) => updateBlock({ ...block.content, label: e.target.value })}
                        className="w-full px-4 py-2.5 bg-white border border-[#E2E6EA] rounded-xl text-xs font-bold"
                    />
                </div>
                <div>
                    <label className="block text-[10px] font-bold text-[#8FA0B4] uppercase mb-1.5 tracking-wider">
                        Link docelowy
                    </label>
                    <input
                        type="text"
                        value={block.content.url}
                        onChange={(e) => updateBlock({ ...block.content, url: e.target.value })}
                        placeholder="https://..."
                        className="w-full px-4 py-2.5 bg-white border border-[#E2E6EA] rounded-xl text-xs"
                    />
                </div>
            </div>
            <div className="flex justify-center p-4">
                <button className="px-8 py-3 bg-[#1D5394] text-white rounded-full font-bold shadow-lg shadow-[#1D5394]/20">
                    {block.content.label}
                </button>
            </div>
        </div>
    );
};

const INITIAL_BLOCKS: Block[] = [
    {
        id: '1',
        type: 'text',
        content: {
            ...createDefaultBlockContent(),
            text: 'Witaj w nowym edytorze blokowym Art Medical Center.',
        },
    },
];

const createBlockId = (): string => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return Math.random().toString(36).slice(2, 11);
};

const htmlToBlocks = (html: string): Block[] => {
    if (!html?.trim() || typeof window === 'undefined') {
        return INITIAL_BLOCKS;
    }

    const container = window.document.createElement('div');
    container.innerHTML = html;
    const blocks: Block[] = [];

    const pushTextBlock = (text: string) => {
        const normalized = text.replace(/\s+/g, ' ').trim();
        if (!normalized) return;

        blocks.push({
            id: createBlockId(),
            type: 'text',
            content: {
                ...createDefaultBlockContent(),
                text: normalized,
            },
        });
    };

    Array.from(container.children).forEach((node) => {
        const tagName = node.tagName.toLowerCase();
        const el = node as HTMLElement;
        const dataType = el.dataset?.type;

        // Poll blocks
        if (dataType === 'poll' || el.classList.contains('news-poll')) {
            const question = el.dataset.question || '';
            let options: string[] = [];
            try {
                options = JSON.parse(el.dataset.options || '[]');
            } catch {
                options = Array.from(el.querySelectorAll('.news-poll-option'))
                    .map((opt) => opt.textContent?.trim() || '')
                    .filter(Boolean);
            }
            if (question && options.length > 0) {
                blocks.push({
                    id: createBlockId(),
                    type: 'poll',
                    content: {
                        ...createDefaultBlockContent(),
                        question,
                        options,
                    },
                });
                return;
            }
        }

        // Embed/Video blocks
        if (dataType === 'embed' || dataType === 'video' || el.classList.contains('news-embed')) {
            const url = el.dataset.url || '';
            if (url) {
                blocks.push({
                    id: createBlockId(),
                    type: dataType === 'video' ? 'video' : 'embed',
                    content: {
                        ...createDefaultBlockContent(),
                        url,
                    },
                });
                return;
            }
        }

        // Gallery blocks
        if (dataType === 'gallery' || el.classList.contains('news-gallery')) {
            const images = Array.from(el.querySelectorAll('img')).map((img) => ({
                url: img.getAttribute('src') || '',
                alt: img.getAttribute('alt') || '',
            }));
            if (images.length > 0) {
                blocks.push({
                    id: createBlockId(),
                    type: 'gallery',
                    content: {
                        ...createDefaultBlockContent(),
                        images,
                    },
                });
                return;
            }
        }

        // CTA blocks
        if (dataType === 'cta' || el.classList.contains('news-cta')) {
            const link = el.querySelector('a');
            if (link) {
                blocks.push({
                    id: createBlockId(),
                    type: 'cta',
                    content: {
                        ...createDefaultBlockContent(),
                        url: link.getAttribute('href') || '',
                        label: link.textContent?.trim() || '',
                    },
                });
                return;
            }
        }

        if (tagName === 'figure') {
            const image = node.querySelector('img');
            if (image?.getAttribute('src')) {
                blocks.push({
                    id: createBlockId(),
                    type: 'image',
                    content: {
                        ...createDefaultBlockContent(),
                        url: image.getAttribute('src') || '',
                        alt: image.getAttribute('alt') || '',
                        caption: node.querySelector('figcaption')?.textContent?.trim() || '',
                    },
                });
                return;
            }
        }

        if (tagName === 'img' && node.getAttribute('src')) {
            blocks.push({
                id: createBlockId(),
                type: 'image',
                content: {
                    ...createDefaultBlockContent(),
                    url: node.getAttribute('src') || '',
                    alt: node.getAttribute('alt') || '',
                    caption: '',
                },
            });
            return;
        }

        if (tagName === 'ul' || tagName === 'ol') {
            const listText = Array.from(node.querySelectorAll('li'))
                .map((li) => li.textContent?.trim() || '')
                .filter(Boolean)
                .join('\n');
            pushTextBlock(listText);
            return;
        }

        pushTextBlock(node.textContent || '');
    });

    if (blocks.length > 0) {
        return blocks;
    }

    const plainText = container.textContent?.replace(/\s+/g, ' ').trim() || '';
    if (!plainText) {
        return INITIAL_BLOCKS;
    }

    return [
        {
            id: createBlockId(),
            type: 'text',
            content: {
                ...createDefaultBlockContent(),
                text: plainText,
            },
        },
    ];
};

// --- Main Page Component ---

export default function NewsCreatePage() {
    const params = useParams<{ locale?: string }>();
    const adminLocale =
        typeof params?.locale === 'string' && /^(pl|en|de)$/i.test(params.locale)
            ? (params.locale.toLowerCase() as 'pl' | 'en' | 'de')
            : 'pl';

    const router = useRouter();
    const searchParams = useSearchParams();
    const editSlug = searchParams.get('edit')?.trim() || '';
    const isEditMode = editSlug.length > 0;
    const [content, setContent] = useState<NewsContent>({
        title: '',
        slug: '',
        excerpt: '',
        blocks: INITIAL_BLOCKS,
        isPublished: false,
        platforms: { twitter: false, facebook: false, linkedin: false },
    });
    const [viewMode, setViewMode] = useState<'edit' | 'preview'>('edit');
    const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
    const [isAiPanelOpen, setIsAiPanelOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [lastSaved, setLastSaved] = useState<Date | null>(null);
    const [isEnhancing, setIsEnhancing] = useState(false);
    const [savedArticleSlug, setSavedArticleSlug] = useState<string | null>(null);
    const [isLoadingExisting, setIsLoadingExisting] = useState(isEditMode);
    const [existingLoadError, setExistingLoadError] = useState<string | null>(null);
    const [checklistError, setChecklistError] = useState<string | null>(null);
    const [seoData, setSeoData] = useState<NewsSeoMetadata>({ ...DEFAULT_SEO });
    const [sidebarTab, setSidebarTab] = useState<'meta' | 'seo' | 'social'>('meta');
    const contentRef = useRef(content);
    const isSavingRef = useRef(false);

    // AI Assistant State
    const [aiMessage, setAiMessage] = useState('');
    const [aiHistory, setAiHistory] = useState<
        Array<{ role: 'user' | 'assistant'; content: string }>
    >([]);
    const [isAiLoading, setIsAiLoading] = useState(false);
    const aiMessagesEndRef = useRef<HTMLDivElement | null>(null);

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const blocksToHtmlRef = useRef<(blocks: Block[]) => string>(() => '');

    // Rich SEO metrics derived from block content for the SEO panel
    const blockTextForSeo = content.blocks
        .filter((b) => b.type === 'text' && b.content.text.trim())
        .map((b) => `<p>${b.content.text}</p>`)
        .join('\n');
    const blockWordCount = countWords(blockTextForSeo);
    const blockReadability = calculateFleschKincaid(blockTextForSeo);
    const blockKeywordDensity = calculateKeywordDensity(blockTextForSeo, seoData.focusKeyword);
    const blockKeywordVariations = suggestKeywordVariations(seoData.focusKeyword);
    const richSeoScore = calculateRichSeoScore({
        title: content.title,
        slug: content.slug,
        excerpt: content.excerpt,
        content: blockTextForSeo,
        imageUrl: content.imageUrl ?? '',
        imageAlt: '',
        isPublished: content.isPublished,
        seo: seoData,
        headings: [],
    });

    const keywordSlugToken = useMemo(
        () =>
            (seoData.focusKeyword || '')
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, ''),
        [seoData.focusKeyword]
    );

    const featuredImageForChecklist = useMemo(
        () => resolveFeaturedImageFromBlocks(content.blocks),
        [content.blocks]
    );

    const checklistRequirements = useMemo(() => {
        const keyword = (seoData.focusKeyword || '').trim().toLowerCase();
        const densityOk = blockKeywordDensity >= 0.5 && blockKeywordDensity <= 3;
        const slugIncludesKeyword = keywordSlugToken
            ? content.slug.includes(keywordSlugToken)
            : false;
        const seoTitleHasKeyword = keyword
            ? (seoData.seoTitle || '').toLowerCase().includes(keyword)
            : false;
        const metaHasKeyword = keyword
            ? (seoData.metaDescription || '').toLowerCase().includes(keyword)
            : false;
        const ogTitleHasKeyword = keyword
            ? (seoData.ogTitle || '').toLowerCase().includes(keyword)
            : false;
        const ogDescHasKeyword = keyword
            ? (seoData.ogDescription || '').toLowerCase().includes(keyword)
            : false;
        const featuredAlt = (featuredImageForChecklist.imageAlt || '').toLowerCase();
        const imageAltHasKeyword = keyword ? featuredAlt.includes(keyword) : false;
        const readabilityOk = blockReadability >= 45;

        return {
            hasFocusKeyword: keyword.length > 0,
            contentLengthOk: blockWordCount >= 600,
            densityOk,
            slugIncludesKeyword,
            seoTitleHasKeyword,
            metaHasKeyword,
            ogComplete: Boolean(seoData.ogTitle && seoData.ogDescription && seoData.ogImageUrl),
            ogTitleHasKeyword,
            ogDescHasKeyword,
            hasFeaturedImage: Boolean(content.imageUrl || featuredImageForChecklist.imageUrl),
            hasImageAlt: Boolean(featuredImageForChecklist.imageAlt),
            imageAltHasKeyword,
            readabilityOk,
        };
    }, [
        blockKeywordDensity,
        blockReadability,
        blockWordCount,
        content.imageUrl,
        content.slug,
        featuredImageForChecklist.imageAlt,
        featuredImageForChecklist.imageUrl,
        keywordSlugToken,
        seoData.focusKeyword,
        seoData.metaDescription,
        seoData.ogDescription,
        seoData.ogImageUrl,
        seoData.ogTitle,
        seoData.seoTitle,
    ]);

    const checklistItems = useMemo(
        () => [
            {
                key: 'focus',
                label: 'Set focus keyword',
                done: checklistRequirements.hasFocusKeyword,
            },
            {
                key: 'slug',
                label: 'Slug must include focus keyword',
                done: checklistRequirements.slugIncludesKeyword,
            },
            {
                key: 'seo-title',
                label: 'SEO title must include focus keyword',
                done: checklistRequirements.seoTitleHasKeyword,
            },
            {
                key: 'meta',
                label: 'Meta description must include focus keyword',
                done: checklistRequirements.metaHasKeyword,
            },
            {
                key: 'length',
                label: 'Article must contain at least 600 words',
                done: checklistRequirements.contentLengthOk,
            },
            {
                key: 'density',
                label: 'Keyword density should stay between 0.5% and 3%',
                done: checklistRequirements.densityOk,
            },
            {
                key: 'featured-image',
                label: 'Featured image is required',
                done: checklistRequirements.hasFeaturedImage,
            },
            {
                key: 'image-alt',
                label: 'Featured image alt text is required',
                done: checklistRequirements.hasImageAlt,
            },
            {
                key: 'image-alt-kw',
                label: 'Image alt must include focus keyword',
                done: checklistRequirements.imageAltHasKeyword,
            },
            {
                key: 'og-complete',
                label: 'Open Graph title, description and image are required',
                done: checklistRequirements.ogComplete,
            },
            {
                key: 'og-title-kw',
                label: 'OG title must include focus keyword',
                done: checklistRequirements.ogTitleHasKeyword,
            },
            {
                key: 'og-desc-kw',
                label: 'OG description must include focus keyword',
                done: checklistRequirements.ogDescHasKeyword,
            },
            {
                key: 'readability',
                label: 'Readability score must be at least 45',
                done: checklistRequirements.readabilityOk,
            },
        ],
        [checklistRequirements]
    );

    const missingRequirements = useMemo(
        () => checklistItems.filter((item) => !item.done).map((item) => item.label),
        [checklistItems]
    );

    const canSubmit = missingRequirements.length === 0;
    const hasDraftEssentials = useMemo(() => {
        const hasTitle = Boolean(content.title.trim());
        const hasSlug = Boolean(content.slug.trim());
        const hasContent = blockWordCount > 0;
        return hasTitle && hasSlug && hasContent;
    }, [blockWordCount, content.slug, content.title]);

    useEffect(() => {
        if (!isEditMode) {
            setIsLoadingExisting(false);
            setExistingLoadError(null);
            return;
        }

        let cancelled = false;

        const loadExistingArticle = async () => {
            setIsLoadingExisting(true);
            setExistingLoadError(null);

            try {
                const response = await fetch(`/api/news/${encodeURIComponent(editSlug)}`);
                const result = await response.json().catch(() => null);

                if (!response.ok || !result?.success || !result?.data) {
                    throw new Error('Nie udało się załadować artykułu');
                }

                const article = result.data as {
                    title: string;
                    slug: string;
                    excerpt?: string;
                    content: string;
                    image_url?: string;
                    author_id?: number;
                    is_published?: boolean | number;
                    published_at?: string;
                    seo?: Partial<NewsSeoMetadata>;
                    seo_metadata?: Partial<NewsSeoMetadata>;
                };

                if (cancelled) return;

                const loadedSeo = article.seo ?? article.seo_metadata;
                if (loadedSeo) {
                    setSeoData({ ...DEFAULT_SEO, ...loadedSeo });
                }

                setContent((prev) => ({
                    ...prev,
                    title: article.title || prev.title,
                    slug: article.slug || editSlug,
                    excerpt: article.excerpt || '',
                    blocks: htmlToBlocks(article.content || ''),
                    imageUrl: article.image_url,
                    authorId: article.author_id,
                    isPublished: Boolean(article.is_published),
                    publishedAt: article.published_at,
                }));

                setSavedArticleSlug(article.slug || editSlug);
            } catch (error) {
                if (cancelled) return;
                setExistingLoadError(
                    error instanceof Error ? error.message : 'Nie udało się załadować artykułu'
                );
            } finally {
                if (!cancelled) {
                    setIsLoadingExisting(false);
                }
            }
        };

        void loadExistingArticle();

        return () => {
            cancelled = true;
        };
    }, [editSlug, isEditMode]);

    const requestAiDraft = async (topic: string, appendHistory = true) => {
        const promptTopic = topic.trim();
        if (!promptTopic || isAiLoading) return;

        const newHistory = appendHistory
            ? [...aiHistory, { role: 'user' as const, content: promptTopic }]
            : aiHistory;

        if (appendHistory) {
            setAiHistory(newHistory);
            setAiMessage('');
        }

        setIsAiLoading(true);

        try {
            const res = await fetch('/api/chatbot/message', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: `Wygeneruj kompletny artykuł medyczny na podstawie tytułu/tematu: ${promptTopic}`,
                    conversationHistory: newHistory,
                    mode: 'news_draft',
                    source: 'admin',
                    locale: adminLocale,
                }),
            });
            const data = await res.json();
            if (data.success && data.data) {
                setAiHistory((prev) => [...prev, { role: 'assistant', content: data.data.reply }]);

                const draft = data.data.draft as
                    | { title?: string; excerpt?: string; content?: string }
                    | undefined;

                if (draft?.content) {
                    const paragraphs = String(draft.content)
                        .split(/\n\s*\n/)
                        .map((text) => text.trim())
                        .filter(Boolean);

                    const generatedBlocks: Block[] =
                        paragraphs.length > 0
                            ? paragraphs.map((text, index) => ({
                                  id: `ai-${Date.now()}-${index}`,
                                  type: 'text',
                                  content: {
                                      ...createDefaultBlockContent(),
                                      text,
                                  },
                              }))
                            : [
                                  {
                                      id: `ai-${Date.now()}-0`,
                                      type: 'text',
                                      content: {
                                          ...createDefaultBlockContent(),
                                          text: String(draft.content),
                                      },
                                  },
                              ];

                    setContent((prev) => ({
                        ...prev,
                        title: draft.title?.trim() || prev.title || promptTopic,
                        excerpt: draft.excerpt?.trim() || prev.excerpt,
                        blocks: generatedBlocks,
                    }));
                }
            }
        } catch (error) {
            logger.error('AI draft generation failed in news editor', { error });
        } finally {
            setIsAiLoading(false);
        }
    };

    const handleSendAiMessage = async () => {
        if (!aiMessage.trim()) return;
        await requestAiDraft(aiMessage, true);
    };

    const handleAiEnhance = async () => {
        const textBlocks = content.blocks.filter((b) => b.type === 'text' && b.content.text.trim());
        if (textBlocks.length === 0) return;

        setIsEnhancing(true);
        try {
            const fullText = textBlocks.map((b) => b.content.text.trim()).join('\n\n');
            const res = await fetch('/api/chatbot/message', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: `Enhance and improve the following article. Title: "${content.title}"\n\nContent:\n${fullText}`,
                    mode: 'article_enhance',
                    source: 'admin',
                    locale: adminLocale,
                }),
            });
            const data = await res.json();
            if (data.success && data.data?.draft) {
                const draft = data.data.draft as {
                    title?: string;
                    excerpt?: string;
                    content?: string;
                };
                if (draft.content) {
                    const paragraphs = String(draft.content)
                        .split(/\n\s*\n/)
                        .map((text) => text.trim())
                        .filter(Boolean);

                    const enhancedBlocks: Block[] = paragraphs.map((text, index) => ({
                        id: `enhanced-${Date.now()}-${index}`,
                        type: 'text' as const,
                        content: { ...createDefaultBlockContent(), text },
                    }));

                    const nonTextBlocks = content.blocks.filter((b) => b.type !== 'text');
                    setContent((prev) => ({
                        ...prev,
                        title: draft.title?.trim() || prev.title,
                        excerpt: draft.excerpt?.trim() || prev.excerpt,
                        blocks: [...enhancedBlocks, ...nonTextBlocks],
                    }));
                }
            }
        } catch {
            // Enhancement failed silently
        } finally {
            setIsEnhancing(false);
        }
    };

    // Keep contentRef in sync for auto-save
    useEffect(() => {
        contentRef.current = content;
    }, [content]);

    // Auto-save: persist draft every 30s when content has a title
    const autoSaveDraft = useCallback(async () => {
        const c = contentRef.current;
        if (isSavingRef.current || !c.title || !c.slug) return;
        isSavingRef.current = true;
        try {
            const featuredImage = resolveFeaturedImageFromBlocks(c.blocks);
            const htmlContent = blocksToHtmlRef.current(c.blocks);
            const payload = {
                title: c.title,
                excerpt:
                    c.excerpt ||
                    (c.blocks
                        .find((b) => b.type === 'text' && b.content.text.trim())
                        ?.content.text.trim()
                        .slice(0, 220) ??
                        null),
                content: htmlContent,
                image_url: c.imageUrl || featuredImage.imageUrl,
                image_alt: featuredImage.imageAlt,
                author_id: c.authorId ?? null,
                is_published: false,
            };

            if (savedArticleSlug) {
                const res = await fetch(`/api/news/${savedArticleSlug}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload),
                });
                const result = await res.json().catch(() => null);
                if (result?.success) setLastSaved(new Date());
            } else {
                const res = await fetch('/api/news', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload),
                });
                const result = await res.json().catch(() => null);
                if (result?.success && result.data?.slug) {
                    setSavedArticleSlug(result.data.slug);
                    setLastSaved(new Date());
                }
            }
        } catch {
            // Auto-save failed silently; will retry next interval
        } finally {
            isSavingRef.current = false;
        }
    }, [savedArticleSlug]);

    useEffect(() => {
        const timer = setInterval(autoSaveDraft, 30000);
        return () => clearInterval(timer);
    }, [autoSaveDraft]);

    // Slug generation logic
    useEffect(() => {
        if (content.title && !content.slug) {
            const generatedSlug = content.title
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)+/g, '');
            setContent((prev) => ({ ...prev, slug: generatedSlug }));
        }
    }, [content.title]);

    // Auto-fill SEO title from article title when empty
    useEffect(() => {
        if (content.title && !seoData.seoTitle) {
            setSeoData((prev) => ({ ...prev, seoTitle: content.title.slice(0, 60) }));
        }
    }, [content.title, seoData.seoTitle]);

    // Auto-fill OG fields from SEO fields when empty
    useEffect(() => {
        const kw = seoData.focusKeyword.trim();
        if (!kw) return;
        setSeoData((prev) => ({
            ...prev,
            ogTitle: prev.ogTitle || prev.seoTitle || content.title.slice(0, 95),
            ogDescription:
                prev.ogDescription || prev.metaDescription || content.excerpt.slice(0, 200),
            twitterTitle: prev.twitterTitle || prev.seoTitle || content.title.slice(0, 70),
            twitterDescription:
                prev.twitterDescription || prev.metaDescription || content.excerpt.slice(0, 200),
        }));
    }, [seoData.focusKeyword]);

    useEffect(() => {
        if (!isAiPanelOpen) return;
        aiMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, [aiHistory, isAiLoading, isAiPanelOpen]);

    useEffect(() => {
        if (canSubmit && checklistError) {
            setChecklistError(null);
        }
    }, [canSubmit, checklistError]);

    const escapeHtml = (value: string): string =>
        value
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');

    const getVideoEmbedUrl = (url: string): string | null => {
        const ytMatch = url.match(
            /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]+)/
        );
        if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`;
        const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
        if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
        return null;
    };

    const getEmbedUrl = (url: string): string | null => {
        const videoEmbed = getVideoEmbedUrl(url);
        if (videoEmbed) return videoEmbed;
        const tiktokMatch = url.match(/tiktok\.com\/@[\w.-]+\/video\/(\d+)/);
        if (tiktokMatch) return `https://www.tiktok.com/embed/v2/${tiktokMatch[1]}`;
        return null;
    };

    const blocksToHtml = (blocks: Block[]): string => {
        return blocks
            .map((block) => {
                switch (block.type) {
                    case 'text':
                        return block.content.text
                            ? `<p>${escapeHtml(block.content.text).replace(/\n/g, '<br/>')}</p>`
                            : '';
                    case 'image':
                        if (!block.content.url) return '';
                        return `<figure class="article-figure"><img src="${escapeHtml(block.content.url)}" alt="${escapeHtml(block.content.alt || '')}" width="1600" height="900" loading="lazy" decoding="async"/>${block.content.caption ? `<figcaption>${escapeHtml(block.content.caption)}</figcaption>` : ''}</figure>`;
                    case 'video': {
                        if (!block.content.url) return '';
                        const embedUrl = getVideoEmbedUrl(block.content.url);
                        if (embedUrl) {
                            return `<div class="news-embed" data-type="video" data-url="${escapeHtml(block.content.url)}"><div class="news-embed-responsive"><iframe src="${escapeHtml(embedUrl)}" frameborder="0" allowfullscreen loading="lazy" width="560" height="315" title="Video"></iframe></div></div>`;
                        }
                        return `<p><a href="${escapeHtml(block.content.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(block.content.url)}</a></p>`;
                    }
                    case 'cta':
                        return block.content.url
                            ? `<div class="news-cta" data-type="cta"><a href="${escapeHtml(block.content.url)}" class="news-cta-button" target="_blank" rel="noopener noreferrer">${escapeHtml(block.content.label || block.content.url)}</a></div>`
                            : '';
                    case 'embed': {
                        if (!block.content.url) return '';
                        const embedSrc = getEmbedUrl(block.content.url);
                        if (embedSrc) {
                            return `<div class="news-embed" data-type="embed" data-url="${escapeHtml(block.content.url)}"><div class="news-embed-responsive"><iframe src="${escapeHtml(embedSrc)}" frameborder="0" allowfullscreen loading="lazy" width="560" height="315" title="Embedded content"></iframe></div></div>`;
                        }
                        return `<div class="news-embed" data-type="embed" data-url="${escapeHtml(block.content.url)}"><a href="${escapeHtml(block.content.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(block.content.url)}</a></div>`;
                    }
                    case 'poll': {
                        if (!block.content.question || block.content.options.length === 0)
                            return '';
                        const optionsJson = JSON.stringify(block.content.options.filter(Boolean));
                        return `<div class="news-poll" data-type="poll" data-question="${escapeHtml(block.content.question)}" data-options="${escapeHtml(optionsJson)}"><h4 class="news-poll-question">${escapeHtml(block.content.question)}</h4><div class="news-poll-options">${block.content.options
                            .filter(Boolean)
                            .map(
                                (opt, i) =>
                                    `<div class="news-poll-option" data-index="${i}">${escapeHtml(opt)}</div>`
                            )
                            .join('')}</div></div>`;
                    }
                    case 'gallery': {
                        if (!block.content.images || block.content.images.length === 0) return '';
                        const imgs = block.content.images
                            .map(
                                (img) =>
                                    `<figure class="news-gallery-item"><img src="${escapeHtml(img.url)}" alt="${escapeHtml(img.alt || '')}" loading="lazy" decoding="async" width="1200" height="1200"/></figure>`
                            )
                            .join('');
                        return `<div class="news-gallery" data-type="gallery">${imgs}</div>`;
                    }
                    default:
                        return '';
                }
            })
            .filter(Boolean)
            .join('\n');
    };

    // Keep blocksToHtml ref in sync for editor switching
    blocksToHtmlRef.current = blocksToHtml;

    const buildExcerptFallback = (blocks: Block[]): string | null => {
        const firstText = blocks.find(
            (block) => block.type === 'text' && block.content.text.trim()
        );
        if (!firstText) return null;
        return firstText.content.text.trim().slice(0, 220);
    };

    const handleSaveArticle = async (publish: boolean) => {
        if (!content.title || !content.slug) {
            logger.warn('News save attempted without title or slug');
            return;
        }

        if (!hasDraftEssentials) {
            setChecklistError('Draft requires title, slug and article content.');
            return;
        }

        if (publish && !canSubmit) {
            setChecklistError(
                `Complete SEO checklist before saving (${missingRequirements.length} remaining).`
            );
            return;
        }

        setChecklistError(null);
        setIsSaving(true);
        try {
            const featuredImage = resolveFeaturedImageFromBlocks(content.blocks);
            const htmlContent = blocksToHtml(content.blocks);
            const payload = {
                title: content.title,
                slug: content.slug,
                excerpt: content.excerpt || buildExcerptFallback(content.blocks),
                content: htmlContent,
                image_url: content.imageUrl || featuredImage.imageUrl,
                image_alt: featuredImage.imageAlt,
                author_id: content.authorId ?? null,
                is_published: publish,
                seo: seoData,
            };

            let response: Response;
            if (savedArticleSlug) {
                response = await fetch(`/api/news/${savedArticleSlug}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload),
                });
            } else {
                response = await fetch('/api/news', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload),
                });
            }

            const result = await response
                .json()
                .catch(() => ({ success: false, error: 'Nieprawidłowa odpowiedź serwera' }));

            if (result.success) {
                if (!savedArticleSlug && result.data?.slug) {
                    setSavedArticleSlug(result.data.slug);
                }
                setLastSaved(new Date());
                router.back();
            } else {
                setChecklistError(result.error || 'Failed to save article');
                logger.error('News publish failed with API error', { error: result.error });
            }
        } catch (error) {
            setChecklistError('Failed to save article');
            logger.error('News publish request failed', { error });
        } finally {
            setIsSaving(false);
        }
    };

    // Drag handles
    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (over && active.id !== over.id) {
            setContent((prev) => {
                const oldIndex = prev.blocks.findIndex((b) => b.id === active.id);
                const newIndex = prev.blocks.findIndex((b) => b.id === over.id);
                return { ...prev, blocks: arrayMove(prev.blocks, oldIndex, newIndex) };
            });
        }
    };

    const addBlock = (type: BlockType, index?: number) => {
        const newBlock: Block = {
            id: Math.random().toString(36).substr(2, 9),
            type,
            content: getInitialContent(type),
        };

        setContent((prev) => {
            const newBlocks = [...prev.blocks];
            if (typeof index === 'number') {
                newBlocks.splice(index + 1, 0, newBlock);
            } else {
                newBlocks.push(newBlock);
            }
            return { ...prev, blocks: newBlocks };
        });
    };

    const removeBlock = (id: string) => {
        setContent((prev) => ({
            ...prev,
            blocks: prev.blocks.filter((b) => b.id !== id),
        }));
    };

    const updateBlockContent = (id: string, newContent: BlockContent) => {
        setContent((prev) => ({
            ...prev,
            blocks: prev.blocks.map((b) => (b.id === id ? { ...b, content: newContent } : b)),
        }));
    };

    const getInitialContent = (type: BlockType): BlockContent => {
        const base = createDefaultBlockContent();
        switch (type) {
            case 'text':
                return { ...base, text: '' };
            case 'image':
                return { ...base, url: '', alt: '', caption: '' };
            case 'video':
                return { ...base, url: '', subtitleTags: false };
            case 'gallery':
                return { ...base, images: [] };
            case 'poll':
                return { ...base, question: '', options: ['', ''] };
            case 'cta':
                return { ...base, label: 'Dowiedz się więcej', url: '' };
            case 'embed':
                return { ...base, url: '', provider: '' };
            default:
                return base;
        }
    };

    return (
        <div className="min-h-screen bg-[#F4F6F8] flex flex-col h-screen overflow-hidden">
            {/* <Toaster position="top-right" /> */}

            {/* Top Header */}
            <header className="h-16 bg-white border-b border-transparent flex items-center justify-between px-6 flex-shrink-0 z-20">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => router.back()}
                        className="p-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-xl transition-colors"
                        aria-label="Powrót"
                    >
                        <X size={20} />
                    </button>
                    <div className="h-8 w-[1px] bg-[#E2E6EA] mx-2" />
                    <div>
                        <h1 className="text-lg font-bold text-[#1A2332]">
                            {content.title || (isEditMode ? 'Edytuj artykuł' : 'Nowy artykuł')}
                        </h1>
                        <p className="text-[10px] text-[#8FA0B4] font-medium tracking-wide uppercase">
                            {lastSaved
                                ? `Zapisano ${lastSaved.toLocaleTimeString('pl-PL')}`
                                : 'Niezapisane zmiany'}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <div className="flex bg-[#F0F4F8] p-1 rounded-xl mr-4">
                        <button
                            onClick={() => setViewMode('edit')}
                            className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all ${viewMode === 'edit' ? 'bg-white text-[#1D5394] shadow-sm' : 'text-[#8FA0B4]'}`}
                        >
                            Edytor
                        </button>
                        <button
                            onClick={() => setViewMode('preview')}
                            className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all ${viewMode === 'preview' ? 'bg-white text-[#1D5394] shadow-sm' : 'text-[#8FA0B4]'}`}
                        >
                            Podgląd
                        </button>
                    </div>

                    <button
                        onClick={() => setIsAiPanelOpen(!isAiPanelOpen)}
                        className="flex items-center gap-2 px-4 py-2 bg-[#EAF1FB] text-[#1D5394] rounded-xl hover:bg-[#DDE9F8] transition-colors text-sm font-semibold"
                    >
                        <Sparkles size={16} />
                        Asystent AI
                    </button>

                    <button
                        onClick={handleAiEnhance}
                        disabled={
                            isEnhancing ||
                            isAiLoading ||
                            content.blocks.filter((b) => b.type === 'text' && b.content.text.trim())
                                .length === 0
                        }
                        className="flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-700 rounded-xl hover:bg-amber-100 transition-colors text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
                        title={
                            content.blocks.filter((b) => b.type === 'text' && b.content.text.trim())
                                .length === 0
                                ? 'Napisz treść przed ulepszeniem'
                                : 'Ulepsz artykuł za pomocą AI'
                        }
                    >
                        {isEnhancing ? (
                            <Loader2 size={16} className="animate-spin" />
                        ) : (
                            <Sparkles size={16} />
                        )}
                        AI Enhance
                    </button>

                    <button className="flex items-center gap-2 px-4 py-2 border border-[#E2E6EA] text-[#5A6A7E] rounded-xl hover:bg-[#F0F4F8] transition-colors text-sm font-semibold">
                        <Eye size={16} />
                        Podgląd
                    </button>

                    <button
                        onClick={() => handleSaveArticle(true)}
                        disabled={isSaving || isLoadingExisting || !canSubmit}
                        className="flex items-center gap-2 px-6 py-2 bg-[#1D5394] text-white rounded-xl hover:bg-[#174680] shadow-lg shadow-[#1D5394]/20 transition-all text-sm font-bold disabled:opacity-50"
                        title={
                            !canSubmit
                                ? `Uzupełnij checklistę SEO (${missingRequirements.length})`
                                : undefined
                        }
                    >
                        {isSaving ? (
                            <Loader2 size={16} className="animate-spin" />
                        ) : (
                            <Rocket size={16} />
                        )}
                        Publikuj
                    </button>
                </div>
            </header>

            {existingLoadError && (
                <div className="mx-6 mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {existingLoadError}
                </div>
            )}

            {/* Main Area */}
            <div className="flex-1 flex overflow-hidden relative">
                {/* Left Sidebar - Meta / SEO / Social (3-tab) */}
                <aside className="w-80 bg-white border-r border-[#E2E6EA] flex flex-col overflow-hidden hidden lg:flex">
                    {/* Tab navigation */}
                    <div className="flex border-b border-transparent bg-[#F7F9FB] flex-shrink-0">
                        {(['meta', 'seo', 'social'] as const).map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setSidebarTab(tab)}
                                className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest transition-colors ${
                                    sidebarTab === tab
                                        ? 'text-[#1D5394] border-b-2 border-transparent bg-white'
                                        : 'text-[#8FA0B4] hover:text-[#5A6A7E]'
                                }`}
                            >
                                {tab === 'meta' ? 'Meta' : tab === 'seo' ? 'SEO' : 'Social'}
                            </button>
                        ))}
                    </div>

                    {/* Tab content */}
                    <div className="flex-1 overflow-y-auto p-5 space-y-5">
                        {/* ── META TAB ── */}
                        {sidebarTab === 'meta' && (
                            <>
                                <div>
                                    <label className="block text-[10px] font-bold text-[#8FA0B4] uppercase tracking-widest mb-2">
                                        Tytuł artykułu
                                    </label>
                                    <input
                                        type="text"
                                        value={content.title}
                                        onChange={(e) =>
                                            setContent({ ...content, title: e.target.value })
                                        }
                                        placeholder="Wpisz tytuł..."
                                        className="w-full px-3 py-2 bg-[#F7F9FB] border border-[#E2E6EA] rounded-xl text-sm focus:ring-2 focus:ring-[#1D5394] focus:border-transparent transition-all"
                                    />
                                    <button
                                        onClick={() => {
                                            setIsAiPanelOpen(true);
                                            requestAiDraft(content.title, true);
                                        }}
                                        disabled={isAiLoading || !content.title.trim()}
                                        className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-[#DDE9F8] bg-[#EAF1FB] text-[#1D5394] hover:bg-[#dbe8fa] transition-colors disabled:opacity-50"
                                    >
                                        {isAiLoading ? (
                                            <Loader2 size={12} className="animate-spin" />
                                        ) : (
                                            <Sparkles size={12} />
                                        )}
                                        Generuj z tytułu
                                    </button>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-[#8FA0B4] uppercase tracking-widest mb-2">
                                        Slug (URL)
                                    </label>
                                    <div className="flex items-center bg-[#F7F9FB] border border-[#E2E6EA] rounded-xl px-3 py-2">
                                        <span className="text-xs text-[#8FA0B4] mr-1">/news/</span>
                                        <input
                                            type="text"
                                            value={content.slug}
                                            onChange={(e) =>
                                                setContent({ ...content, slug: e.target.value })
                                            }
                                            placeholder="tytul-artykulu"
                                            className="flex-1 bg-transparent text-sm border-none p-0 focus:ring-0"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-[#8FA0B4] uppercase tracking-widest mb-2">
                                        Excerpt
                                    </label>
                                    <textarea
                                        value={content.excerpt}
                                        onChange={(e) =>
                                            setContent({ ...content, excerpt: e.target.value })
                                        }
                                        placeholder="Krótki opis artykułu..."
                                        rows={3}
                                        className="w-full px-3 py-2 bg-[#F7F9FB] border border-[#E2E6EA] rounded-xl text-sm resize-none focus:ring-2 focus:ring-[#1D5394] transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-[#8FA0B4] uppercase tracking-widest mb-2">
                                        Dystrybucja
                                    </label>
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between p-3 bg-[#F7F9FB] rounded-xl border border-[#E2E6EA]">
                                            <div className="flex items-center gap-2">
                                                <Twitter size={16} className="text-[#1DA1F2]" />
                                                <span className="text-xs font-semibold text-[#5A6A7E]">
                                                    Twitter
                                                </span>
                                            </div>
                                            <input
                                                type="checkbox"
                                                checked={content.platforms.twitter}
                                                onChange={(e) =>
                                                    setContent({
                                                        ...content,
                                                        platforms: {
                                                            ...content.platforms,
                                                            twitter: e.target.checked,
                                                        },
                                                    })
                                                }
                                                className="w-4 h-4 text-[#1D5394] rounded focus:ring-[#1D5394]"
                                            />
                                        </div>
                                        <div className="flex items-center justify-between p-3 bg-[#F7F9FB] rounded-xl border border-[#E2E6EA]">
                                            <div className="flex items-center gap-2">
                                                <Facebook size={16} className="text-[#1877F2]" />
                                                <span className="text-xs font-semibold text-[#5A6A7E]">
                                                    Facebook
                                                </span>
                                            </div>
                                            <input
                                                type="checkbox"
                                                checked={content.platforms.facebook}
                                                onChange={(e) =>
                                                    setContent({
                                                        ...content,
                                                        platforms: {
                                                            ...content.platforms,
                                                            facebook: e.target.checked,
                                                        },
                                                    })
                                                }
                                                className="w-4 h-4 text-[#1D5394] rounded focus:ring-[#1D5394]"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}

                        {/* ── SEO TAB ── */}
                        {sidebarTab === 'seo' && (
                            <>
                                <div>
                                    <label className="block text-[10px] font-bold text-[#8FA0B4] uppercase tracking-widest mb-2">
                                        Focus Keyword
                                    </label>
                                    <input
                                        type="text"
                                        value={seoData.focusKeyword}
                                        onChange={(e) =>
                                            setSeoData({
                                                ...seoData,
                                                focusKeyword: e.target.value,
                                            })
                                        }
                                        placeholder="Słowo kluczowe..."
                                        className="w-full px-3 py-2 bg-[#F7F9FB] border border-[#E2E6EA] rounded-xl text-sm focus:ring-2 focus:ring-[#1D5394] transition-all"
                                    />
                                    {seoData.focusKeyword && (
                                        <div className="mt-2 space-y-1.5">
                                            <p className="text-[10px] text-[#8FA0B4]">
                                                Gęstość:{' '}
                                                <span
                                                    className={
                                                        blockKeywordDensity > 2
                                                            ? 'text-red-500 font-bold'
                                                            : blockKeywordDensity > 0
                                                              ? 'text-[#0F7A52] font-bold'
                                                              : 'text-[#8FA0B4]'
                                                    }
                                                >
                                                    {blockKeywordDensity}%
                                                </span>
                                                {blockKeywordDensity > 2 && (
                                                    <span className="text-red-500"> · nadmiar</span>
                                                )}
                                            </p>
                                            {blockKeywordVariations.length > 0 && (
                                                <div className="flex flex-wrap gap-1">
                                                    {blockKeywordVariations.slice(0, 4).map((v) => (
                                                        <span
                                                            key={v}
                                                            className="text-[10px] px-1.5 py-0.5 bg-[#F0F4F8] text-[#5A6A7E] rounded-full"
                                                        >
                                                            {v}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <label className="mb-1 flex items-center justify-between text-[10px] font-bold text-[#8FA0B4] uppercase tracking-widest">
                                        <span>SEO Title</span>
                                        <span
                                            className={`tabular-nums text-[10px] ${(seoData.seoTitle?.length ?? 0) > 60 ? 'text-red-500' : 'text-[#8FA0B4]'}`}
                                        >
                                            {seoData.seoTitle?.length ?? 0}/60
                                        </span>
                                    </label>
                                    <input
                                        type="text"
                                        value={seoData.seoTitle}
                                        maxLength={60}
                                        onChange={(e) =>
                                            setSeoData({ ...seoData, seoTitle: e.target.value })
                                        }
                                        placeholder="Tytuł SEO (60 znaków)..."
                                        className="w-full px-3 py-2 bg-[#F7F9FB] border border-[#E2E6EA] rounded-xl text-sm focus:ring-2 focus:ring-[#1D5394] transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 flex items-center justify-between text-[10px] font-bold text-[#8FA0B4] uppercase tracking-widest">
                                        <span>Meta Description</span>
                                        <span
                                            className={`tabular-nums text-[10px] ${(seoData.metaDescription?.length ?? 0) > 160 ? 'text-red-500' : 'text-[#8FA0B4]'}`}
                                        >
                                            {seoData.metaDescription?.length ?? 0}/160
                                        </span>
                                    </label>
                                    <textarea
                                        value={seoData.metaDescription}
                                        maxLength={160}
                                        rows={3}
                                        onChange={(e) =>
                                            setSeoData({
                                                ...seoData,
                                                metaDescription: e.target.value,
                                            })
                                        }
                                        placeholder="Meta description (160 znaków)..."
                                        className="w-full px-3 py-2 bg-[#F7F9FB] border border-[#E2E6EA] rounded-xl text-sm resize-none focus:ring-2 focus:ring-[#1D5394] transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-[#8FA0B4] uppercase tracking-widest mb-2">
                                        Schema Type
                                    </label>
                                    <select
                                        value={seoData.schemaType}
                                        onChange={(e) =>
                                            setSeoData({
                                                ...seoData,
                                                schemaType: e.target.value as
                                                    | 'NewsArticle'
                                                    | 'Article',
                                            })
                                        }
                                        className="w-full px-3 py-2 bg-[#F7F9FB] border border-[#E2E6EA] rounded-xl text-sm focus:ring-2 focus:ring-[#1D5394] transition-all"
                                    >
                                        <option value="NewsArticle">NewsArticle</option>
                                        <option value="Article">Article</option>
                                    </select>
                                </div>
                                <SerpPreview
                                    title={seoData.seoTitle || content.title}
                                    slug={content.slug}
                                    description={seoData.metaDescription || content.excerpt}
                                />
                            </>
                        )}

                        {/* ── SOCIAL TAB ── */}
                        {sidebarTab === 'social' && (
                            <>
                                <div>
                                    <label className="mb-1 flex items-center justify-between text-[10px] font-bold text-[#8FA0B4] uppercase tracking-widest">
                                        <span>OG Title</span>
                                        <span
                                            className={`tabular-nums text-[10px] ${(seoData.ogTitle?.length ?? 0) > 95 ? 'text-red-500' : 'text-[#8FA0B4]'}`}
                                        >
                                            {seoData.ogTitle?.length ?? 0}/95
                                        </span>
                                    </label>
                                    <input
                                        type="text"
                                        value={seoData.ogTitle}
                                        maxLength={95}
                                        onChange={(e) =>
                                            setSeoData({ ...seoData, ogTitle: e.target.value })
                                        }
                                        placeholder="Open Graph title..."
                                        className="w-full px-3 py-2 bg-[#F7F9FB] border border-[#E2E6EA] rounded-xl text-sm focus:ring-2 focus:ring-[#1D5394] transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 flex items-center justify-between text-[10px] font-bold text-[#8FA0B4] uppercase tracking-widest">
                                        <span>OG Description</span>
                                        <span
                                            className={`tabular-nums text-[10px] ${(seoData.ogDescription?.length ?? 0) > 200 ? 'text-red-500' : 'text-[#8FA0B4]'}`}
                                        >
                                            {seoData.ogDescription?.length ?? 0}/200
                                        </span>
                                    </label>
                                    <textarea
                                        value={seoData.ogDescription}
                                        maxLength={200}
                                        rows={2}
                                        onChange={(e) =>
                                            setSeoData({
                                                ...seoData,
                                                ogDescription: e.target.value,
                                            })
                                        }
                                        placeholder="Open Graph description..."
                                        className="w-full px-3 py-2 bg-[#F7F9FB] border border-[#E2E6EA] rounded-xl text-sm resize-none focus:ring-2 focus:ring-[#1D5394] transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-[#8FA0B4] uppercase tracking-widest mb-2">
                                        OG Image URL
                                    </label>
                                    <input
                                        type="url"
                                        value={seoData.ogImageUrl}
                                        onChange={(e) =>
                                            setSeoData({
                                                ...seoData,
                                                ogImageUrl: e.target.value,
                                            })
                                        }
                                        placeholder="https://..."
                                        className="w-full px-3 py-2 bg-[#F7F9FB] border border-[#E2E6EA] rounded-xl text-sm focus:ring-2 focus:ring-[#1D5394] transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 flex items-center justify-between text-[10px] font-bold text-[#8FA0B4] uppercase tracking-widest">
                                        <span>Twitter Title</span>
                                        <span
                                            className={`tabular-nums text-[10px] ${(seoData.twitterTitle?.length ?? 0) > 70 ? 'text-red-500' : 'text-[#8FA0B4]'}`}
                                        >
                                            {seoData.twitterTitle?.length ?? 0}/70
                                        </span>
                                    </label>
                                    <input
                                        type="text"
                                        value={seoData.twitterTitle}
                                        maxLength={70}
                                        onChange={(e) =>
                                            setSeoData({
                                                ...seoData,
                                                twitterTitle: e.target.value,
                                            })
                                        }
                                        placeholder="Twitter card title..."
                                        className="w-full px-3 py-2 bg-[#F7F9FB] border border-[#E2E6EA] rounded-xl text-sm focus:ring-2 focus:ring-[#1D5394] transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 flex items-center justify-between text-[10px] font-bold text-[#8FA0B4] uppercase tracking-widest">
                                        <span>Twitter Description</span>
                                        <span className="tabular-nums text-[10px] text-[#8FA0B4]">
                                            {seoData.twitterDescription?.length ?? 0}/200
                                        </span>
                                    </label>
                                    <input
                                        type="text"
                                        value={seoData.twitterDescription}
                                        maxLength={200}
                                        onChange={(e) =>
                                            setSeoData({
                                                ...seoData,
                                                twitterDescription: e.target.value,
                                            })
                                        }
                                        placeholder="Twitter card description..."
                                        className="w-full px-3 py-2 bg-[#F7F9FB] border border-[#E2E6EA] rounded-xl text-sm focus:ring-2 focus:ring-[#1D5394] transition-all"
                                    />
                                </div>
                                <SocialPreview
                                    ogTitle={seoData.ogTitle || content.title}
                                    ogDescription={seoData.ogDescription || content.excerpt}
                                    ogImageUrl={seoData.ogImageUrl || content.imageUrl || ''}
                                    twitterTitle={
                                        seoData.twitterTitle || seoData.ogTitle || content.title
                                    }
                                    twitterDescription={
                                        seoData.twitterDescription ||
                                        seoData.ogDescription ||
                                        content.excerpt
                                    }
                                />
                            </>
                        )}
                    </div>

                    {/* Footer — stats + save draft */}
                    <div className="flex-shrink-0 p-4 border-t border-transparent bg-[#F7F9FB]">
                        <div className="flex items-center justify-between text-[10px] text-[#8FA0B4] mb-3">
                            <div className="flex items-center gap-1">
                                <Clock size={12} />
                                {Math.ceil(blockWordCount / 200) || 1} min
                            </div>
                            <div className="flex items-center gap-1">
                                <FileText size={12} />
                                {blockWordCount} słów
                            </div>
                            {blockReadability > 0 && (
                                <span
                                    className={`font-bold ${getReadabilityColor(blockReadability)}`}
                                >
                                    {getReadabilityLabel(blockReadability)}
                                </span>
                            )}
                        </div>
                        <button
                            onClick={() => handleSaveArticle(false)}
                            disabled={isSaving || isLoadingExisting || !hasDraftEssentials}
                            className="w-full py-2.5 bg-[#1D5394] text-white rounded-xl font-bold text-sm shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all disabled:opacity-50"
                            title={
                                !hasDraftEssentials
                                    ? 'Dodaj tytuł, slug i treść, aby zapisać szkic'
                                    : undefined
                            }
                        >
                            Zapisz jako szkic
                        </button>
                    </div>
                </aside>

                {/* Editor Central Canvas */}
                <main className="flex-1 bg-[#F4F6F8] overflow-y-auto p-8 lg:p-12 relative">
                    <div className="max-w-4xl mx-auto">
                        {viewMode === 'edit' ? (
                            <div className="space-y-6">
                                {/* News Title Header in canvas */}
                                <div className="mb-12">
                                    <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
                                        <SeoScorePanel score={richSeoScore} />

                                        <div className="rounded-lg border border-amber-200 bg-amber-50/80 p-4">
                                            <div className="mb-2 flex items-center justify-between">
                                                <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-800">
                                                    Enforcing Checklist
                                                </h3>
                                                <span className="text-xs font-semibold text-amber-700">
                                                    {
                                                        checklistItems.filter((item) => item.done)
                                                            .length
                                                    }
                                                    /{checklistItems.length}
                                                </span>
                                            </div>
                                            <ul className="space-y-1.5 max-h-40 overflow-auto pr-1">
                                                {checklistItems.map((item) => (
                                                    <li
                                                        key={item.key}
                                                        className="flex items-start gap-2 text-xs"
                                                    >
                                                        {item.done ? (
                                                            <CheckCircle
                                                                size={14}
                                                                className="mt-0.5 text-green-600"
                                                            />
                                                        ) : (
                                                            <AlertCircle
                                                                size={14}
                                                                className="mt-0.5 text-amber-600"
                                                            />
                                                        )}
                                                        <span
                                                            className={
                                                                item.done
                                                                    ? 'text-[#0F7A52]'
                                                                    : 'text-amber-800'
                                                            }
                                                        >
                                                            {item.label}
                                                        </span>
                                                    </li>
                                                ))}
                                            </ul>
                                            {!canSubmit && (
                                                <p className="mt-2 text-xs font-medium text-amber-700">
                                                    Complete all checklist items to enable Publish.
                                                </p>
                                            )}
                                            {checklistError && (
                                                <p className="mt-2 text-xs font-semibold text-red-600">
                                                    {checklistError}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <textarea
                                        value={content.title}
                                        onChange={(e) =>
                                            setContent({ ...content, title: e.target.value })
                                        }
                                        placeholder="Wpisz chwytliwy tytuł..."
                                        className="w-full bg-transparent border-none text-4xl lg:text-5xl font-black text-[#1A2332] focus:ring-0 p-0 resize-none overflow-hidden placeholder:text-gray-300"
                                        rows={2}
                                    />
                                    <textarea
                                        value={content.excerpt}
                                        onChange={(e) =>
                                            setContent({ ...content, excerpt: e.target.value })
                                        }
                                        placeholder="Krótki wstęp, który zainteresuje czytelnika..."
                                        className="w-full bg-transparent border-none text-xl text-[#5A6A7E] focus:ring-0 p-0 mt-4 resize-none overflow-hidden placeholder:text-gray-200 leading-relaxed font-medium"
                                        rows={2}
                                    />
                                </div>

                                <DndContext
                                    sensors={sensors}
                                    collisionDetection={closestCenter}
                                    onDragEnd={handleDragEnd}
                                >
                                    <SortableContext
                                        items={content.blocks.map((b) => b.id)}
                                        strategy={verticalListSortingStrategy}
                                    >
                                        {content.blocks.map((block, index) => (
                                            <React.Fragment key={block.id}>
                                                {/* Add button BEFORE first block is handled by canvas start, 
                            but we'll use a floating one BETWEEN blocks */}
                                                <div className="relative group/insert h-2 flex items-center justify-center -my-2 opacity-0 hover:opacity-100 transition-opacity z-10">
                                                    <div className="absolute inset-x-0 h-[1px] bg-[#1D5394]/30" />
                                                    <button
                                                        onClick={() => addBlock('text', index - 1)}
                                                        className="relative bg-[#1D5394] text-white p-1 rounded-full shadow-md scale-75 hover:scale-100 transition-all"
                                                    >
                                                        <Plus size={14} />
                                                    </button>
                                                </div>
                                                <SortableBlock
                                                    id={block.id}
                                                    type={block.type}
                                                    onRemove={() => removeBlock(block.id)}
                                                >
                                                    {block.type === 'text' && (
                                                        <textarea
                                                            value={block.content.text}
                                                            onChange={(e) =>
                                                                updateBlockContent(block.id, {
                                                                    ...block.content,
                                                                    text: e.target.value,
                                                                })
                                                            }
                                                            className="w-full border-none focus:ring-0 p-0 min-h-[100px] resize-none text-[#1A2332] leading-relaxed text-sm sm:text-base placeholder:text-gray-300"
                                                            placeholder="Wpisz teść lub użyj '/' aby wywołać menu..."
                                                        />
                                                    )}
                                                    {block.type === 'image' && (
                                                        <ImageBlock
                                                            block={block}
                                                            updateBlock={(newContent) =>
                                                                updateBlockContent(
                                                                    block.id,
                                                                    newContent
                                                                )
                                                            }
                                                        />
                                                    )}
                                                    {block.type === 'video' && (
                                                        <VideoBlock
                                                            block={block}
                                                            updateBlock={(newContent) =>
                                                                updateBlockContent(
                                                                    block.id,
                                                                    newContent
                                                                )
                                                            }
                                                        />
                                                    )}
                                                    {block.type === 'gallery' && (
                                                        <GalleryBlock
                                                            block={block}
                                                            updateBlock={(newContent) =>
                                                                updateBlockContent(
                                                                    block.id,
                                                                    newContent
                                                                )
                                                            }
                                                        />
                                                    )}
                                                    {block.type === 'poll' && (
                                                        <PollBlock
                                                            block={block}
                                                            updateBlock={(newContent) =>
                                                                updateBlockContent(
                                                                    block.id,
                                                                    newContent
                                                                )
                                                            }
                                                        />
                                                    )}
                                                    {block.type === 'cta' && (
                                                        <CTABlock
                                                            block={block}
                                                            updateBlock={(newContent) =>
                                                                updateBlockContent(
                                                                    block.id,
                                                                    newContent
                                                                )
                                                            }
                                                        />
                                                    )}
                                                    {block.type === 'embed' && (
                                                        <EmbedBlock
                                                            block={block}
                                                            updateBlock={(newContent) =>
                                                                updateBlockContent(
                                                                    block.id,
                                                                    newContent
                                                                )
                                                            }
                                                        />
                                                    )}
                                                </SortableBlock>
                                            </React.Fragment>
                                        ))}
                                    </SortableContext>
                                </DndContext>

                                {/* Bottom Add Block Bar */}
                                <div className="mt-12 p-6 bg-white border border-[#E2E6EA] rounded-2xl shadow-sm">
                                    <div className="text-center mb-6">
                                        <span className="text-[10px] font-bold text-[#8FA0B4] uppercase tracking-[0.2em]">
                                            Dodaj element do artykułu
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-4 sm:grid-cols-7 gap-3">
                                        <button
                                            onClick={() => addBlock('text')}
                                            className="flex flex-col items-center gap-2 p-3 hover:bg-[#F7F9FB] rounded-xl transition-all group"
                                        >
                                            <div className="p-3 bg-[#EAF1FB] text-[#1D5394] rounded-xl group-hover:scale-110 transition-transform">
                                                <Type size={20} />
                                            </div>
                                            <span className="text-[10px] font-bold text-[#5A6A7E]">
                                                Tekst
                                            </span>
                                        </button>
                                        <button
                                            onClick={() => addBlock('image')}
                                            className="flex flex-col items-center gap-2 p-3 hover:bg-[#F7F9FB] rounded-xl transition-all group"
                                        >
                                            <div className="p-3 bg-pink-50 text-pink-600 rounded-xl group-hover:scale-110 transition-transform">
                                                <ImageIcon size={20} />
                                            </div>
                                            <span className="text-[10px] font-bold text-[#5A6A7E]">
                                                Obraz
                                            </span>
                                        </button>
                                        <button
                                            onClick={() => addBlock('video')}
                                            className="flex flex-col items-center gap-2 p-3 hover:bg-[#F7F9FB] rounded-xl transition-all group"
                                        >
                                            <div className="p-3 bg-red-50 text-red-600 rounded-xl group-hover:scale-110 transition-transform">
                                                <Video size={20} />
                                            </div>
                                            <span className="text-[10px] font-bold text-[#5A6A7E]">
                                                Wideo
                                            </span>
                                        </button>
                                        <button
                                            onClick={() => addBlock('gallery')}
                                            className="flex flex-col items-center gap-2 p-3 hover:bg-[#F7F9FB] rounded-xl transition-all group"
                                        >
                                            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl group-hover:scale-110 transition-transform">
                                                <Layout size={20} />
                                            </div>
                                            <span className="text-[10px] font-bold text-[#5A6A7E]">
                                                Galeria
                                            </span>
                                        </button>
                                        <button
                                            onClick={() => addBlock('poll')}
                                            className="flex flex-col items-center gap-2 p-3 hover:bg-[#F7F9FB] rounded-xl transition-all group"
                                        >
                                            <div className="p-3 bg-purple-50 text-purple-600 rounded-xl group-hover:scale-110 transition-transform">
                                                <BarChart3 size={20} />
                                            </div>
                                            <span className="text-[10px] font-bold text-[#5A6A7E]">
                                                Ankieta
                                            </span>
                                        </button>
                                        <button
                                            onClick={() => addBlock('cta')}
                                            className="flex flex-col items-center gap-2 p-3 hover:bg-[#F7F9FB] rounded-xl transition-all group"
                                        >
                                            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl group-hover:scale-110 transition-transform">
                                                <MousePointer2 size={20} />
                                            </div>
                                            <span className="text-[10px] font-bold text-[#5A6A7E]">
                                                CTA
                                            </span>
                                        </button>
                                        <button
                                            onClick={() => addBlock('embed')}
                                            className="flex flex-col items-center gap-2 p-3 hover:bg-[#F7F9FB] rounded-xl transition-all group"
                                        >
                                            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl group-hover:scale-110 transition-transform">
                                                <LinkIcon size={20} />
                                            </div>
                                            <span className="text-[10px] font-bold text-[#5A6A7E]">
                                                Embed
                                            </span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="bg-white rounded-3xl shadow-2xl overflow-hidden min-h-[80vh]">
                                <div className="aspect-video bg-gray-100 flex items-center justify-center text-gray-300">
                                    <ImageIcon size={64} />
                                </div>
                                <div className="p-8 lg:p-16 max-w-3xl mx-auto">
                                    <h1 className="text-4xl lg:text-6xl font-black mb-8 leading-tight">
                                        {content.title || 'Bez tytułu'}
                                    </h1>
                                    <p className="text-xl text-[#5A6A7E] font-medium mb-12 leading-relaxed italic border-l-4 border-[#1D5394] pl-6">
                                        {content.excerpt || 'Brak wstępu.'}
                                    </p>
                                    <div className="space-y-8">
                                        {content.blocks.map((block) => (
                                            <div key={block.id}>
                                                {block.type === 'text' && (
                                                    <div className="prose prose-lg max-w-none text-[#1A2332] leading-relaxed whitespace-pre-wrap font-serif">
                                                        {block.content.text}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </main>

                {/* AI Sidebar - Floating */}
                <AnimatePresence>
                    {isAiPanelOpen && (
                        <motion.aside
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                            className="absolute right-0 top-0 bottom-0 w-96 bg-white border-l border-[#E2E6EA] shadow-2xl z-30 flex flex-col"
                        >
                            <div className="p-6 border-b border-transparent flex justify-between items-center bg-[#F7F9FB]">
                                <div className="flex items-center gap-2">
                                    <Sparkles size={20} className="text-[#1D5394]" />
                                    <h3 className="font-bold text-[#1A2332]">
                                        Asystent Hugging Face
                                    </h3>
                                </div>
                                <button
                                    onClick={() => setIsAiPanelOpen(false)}
                                    className="p-2 hover:bg-white rounded-xl transition-colors"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            <div className="flex-1 p-6 overflow-y-auto space-y-4">
                                {aiHistory.length === 0 && (
                                    <div className="p-4 bg-[#EAF1FB] rounded-2xl border border-[#DDE9F8]">
                                        <p className="text-sm text-[#1D5394] leading-relaxed font-medium">
                                            Witaj! Mogę pomóc Ci napisać artykuł, wygenerować obrazy
                                            lub zoptymalizować treść pod SEO. O czym piszemy
                                            dzisiaj?
                                        </p>
                                    </div>
                                )}

                                {aiHistory.map((msg, i) => (
                                    <div
                                        key={i}
                                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                                    >
                                        <div
                                            className={`max-w-[85%] p-3 rounded-2xl text-sm ${msg.role === 'user' ? 'bg-[#1D5394] text-white' : 'bg-gray-100 text-[#1A2332]'}`}
                                        >
                                            {msg.content}
                                        </div>
                                    </div>
                                ))}

                                {isAiLoading && (
                                    <div className="flex justify-start">
                                        <div className="bg-gray-100 p-3 rounded-2xl flex items-center gap-2">
                                            <Loader2
                                                size={14}
                                                className="animate-spin text-[#1D5394]"
                                            />
                                            <span className="text-[10px] font-bold text-[#8FA0B4] uppercase tracking-widest">
                                                AI myśli...
                                            </span>
                                        </div>
                                    </div>
                                )}

                                <div ref={aiMessagesEndRef} />
                            </div>

                            <div className="p-6 border-t border-transparent bg-white">
                                <div className="relative">
                                    <input
                                        type="text"
                                        value={aiMessage}
                                        onChange={(e) => setAiMessage(e.target.value)}
                                        onKeyDown={(e) =>
                                            e.key === 'Enter' && handleSendAiMessage()
                                        }
                                        placeholder="Zapytaj AI..."
                                        disabled={isAiLoading}
                                        className="w-full pl-4 pr-12 py-3 bg-[#F7F9FB] border border-[#E2E6EA] rounded-2xl text-sm focus:ring-2 focus:ring-[#1D5394] focus:border-transparent transition-all disabled:opacity-50"
                                    />
                                    <button
                                        onClick={handleSendAiMessage}
                                        disabled={isAiLoading}
                                        className="absolute right-2 top-1.5 p-1.5 bg-[#1D5394] text-white rounded-xl hover:bg-[#174680] transition-colors disabled:opacity-50"
                                    >
                                        <ChevronRight size={18} />
                                    </button>
                                </div>
                            </div>
                        </motion.aside>
                    )}
                </AnimatePresence>
            </div>

            {/* Mobile Nav Overlay */}
            <div className="lg:hidden fixed bottom-6 left-1/2 -translate-x-1/2 bg-[#1A2332]/90 backdrop-blur-md px-6 py-3 rounded-2xl flex items-center gap-6 shadow-2xl z-50 text-white border border-white/10">
                <button
                    onClick={() => setDevice('desktop')}
                    className={`p-2 rounded-xl transition-colors ${device === 'desktop' ? 'bg-[#1D5394] text-white' : 'text-gray-400'}`}
                >
                    <Monitor size={20} />
                </button>
                <button
                    onClick={() => setDevice('mobile')}
                    className={`p-2 rounded-xl transition-colors ${device === 'mobile' ? 'bg-[#1D5394] text-white' : 'text-gray-400'}`}
                >
                    <Smartphone size={20} />
                </button>
                <div className="h-6 w-[1px] bg-white/20 mx-2" />
                <button className="p-2 bg-[#1D5394] rounded-xl">
                    <Save size={20} />
                </button>
            </div>
        </div>
    );
}
