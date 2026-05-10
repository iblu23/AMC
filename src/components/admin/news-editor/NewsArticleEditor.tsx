'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
    Save,
    Rocket,
    Loader2,
    Sparkles,
    ChevronDown,
    ChevronUp,
    AlertCircle,
    CheckCircle,
    ArrowLeft,
    Wand2,
    ShieldAlert,
    RotateCcw,
} from 'lucide-react';
import { newsPostFormSchema, type NewsPostFormValues } from '@/domains/news/validation';
import { DEFAULT_SEO, type HeadingItem } from '@/domains/news/types';
import {
    generateSlug,
    calculateSeoScore,
    calculateFleschKincaid,
    getReadabilityLabel,
    getReadabilityColor,
    calculateKeywordDensity,
    countWords,
    suggestKeywordVariations,
    generateSeoSuggestions,
    buildKeywordAutofill,
    improveReadabilityHtml,
} from '@/domains/news/seo-utils';
import SerpPreview from '@/components/admin/news-editor/SerpPreview';
import SocialPreview from '@/components/admin/news-editor/SocialPreview';
import SeoScorePanel from '@/components/admin/news-editor/SeoScorePanel';
import SeoSentinel from '@/components/admin/SeoSentinel';
import { BlockEditor } from '@/components/admin/news-editor/block-editor';
import HeadingPlanner from '@/components/admin/news-editor/HeadingPlanner';
import ImageOptimizer from '@/components/admin/news-editor/ImageOptimizer';
import NewsTranslationPanel, {
    type TranslationStatus,
} from '@/components/admin/news-editor/NewsTranslationPanel';
import { buildSeoSentinelReport, type SeoSentinelInput } from '@/lib/seoSentinel';

interface NewsArticleEditorProps {
    articleId?: string;
}

interface ApiNewsResponse {
    id: number;
    title: string;
    slug: string;
    excerpt?: string;
    content: string;
    image_url?: string;
    image_alt?: string;
    author_id?: number;
    author_name?: string;
    is_published: boolean | number;
    is_featured?: boolean | number;
    published_at?: string;
    created_at: string;
    updated_at: string;
    seo?: {
        seoTitle?: string;
        metaDescription?: string;
        focusKeyword?: string;
        ogTitle?: string;
        ogDescription?: string;
        ogImageUrl?: string;
        schemaType?: 'NewsArticle' | 'Article';
        twitterTitle?: string;
        twitterDescription?: string;
    };
    seo_metadata?: {
        seoTitle?: string;
        metaDescription?: string;
        focusKeyword?: string;
        ogTitle?: string;
        ogDescription?: string;
        ogImageUrl?: string;
        schemaType?: 'NewsArticle' | 'Article';
        twitterTitle?: string;
        twitterDescription?: string;
    };
    headings?: HeadingItem[];
}

type EditorSection = 'seo' | 'content' | 'social' | 'headings' | 'image' | 'translations';

type RequirementId =
    | 'hasFocusKeyword'
    | 'slugIncludesKeyword'
    | 'seoTitleHasKeyword'
    | 'metaHasKeyword'
    | 'contentLengthOk'
    | 'densityOk'
    | 'hasFeaturedImage'
    | 'hasImageAlt'
    | 'imageAltHasKeyword'
    | 'ogComplete'
    | 'ogTitleHasKeyword'
    | 'ogDescHasKeyword'
    | 'readabilityOk';

interface RequirementRow {
    id: RequirementId;
    label: string;
    severity: 'critical' | 'recommended';
    met: boolean;
}

async function fetchArticle(id: string): Promise<ApiNewsResponse> {
    const res = await fetch(`/api/news/${id}`, {
        headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
        throw new Error(`Failed to fetch article: ${res.status}`);
    }
    const json = await res.json();
    return json.data ?? json;
}

async function saveArticle(
    payload: {
        id?: number;
        title: string;
        slug: string;
        excerpt: string;
        content: string;
        image_url?: string;
        image_alt?: string;
        is_published: boolean;
        is_featured?: boolean;
        author_id?: number;
        seo: NewsPostFormValues['seo'];
        headings: HeadingItem[];
    },
    existingSlug?: string
): Promise<ApiNewsResponse> {
    const url = existingSlug ? `/api/news/${existingSlug}` : '/api/news';
    const method = existingSlug ? 'PUT' : 'POST';

    const body = {
        title: payload.title,
        slug: payload.slug,
        excerpt: payload.excerpt || null,
        content: payload.content,
        image_url: payload.image_url || null,
        is_published: payload.is_published,
        is_featured: payload.is_featured || false,
        author_id: payload.author_id ?? null,
        seo: payload.seo,
        headings: payload.headings,
        image_alt: payload.image_alt,
    };

    const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Save failed' }));
        throw new Error(err.error || 'Failed to save article');
    }

    const json = await res.json();
    return json.data ?? json;
}

function mapApiToForm(data: ApiNewsResponse): NewsPostFormValues {
    const seo = data.seo ?? data.seo_metadata;
    return {
        title: data.title,
        slug: data.slug,
        excerpt: data.excerpt ?? '',
        content: data.content,
        imageUrl: data.image_url ?? '',
        imageAlt: data.image_alt ?? '',
        isPublished: Boolean(data.is_published),
        isFeatured: Boolean(data.is_featured),
        authorId: data.author_id,
        seo: {
            seoTitle: seo?.seoTitle ?? '',
            metaDescription: seo?.metaDescription ?? '',
            focusKeyword: seo?.focusKeyword ?? '',
            ogTitle: seo?.ogTitle ?? '',
            ogDescription: seo?.ogDescription ?? '',
            ogImageUrl: seo?.ogImageUrl ?? '',
            schemaType: seo?.schemaType ?? 'NewsArticle',
            twitterTitle: seo?.twitterTitle ?? '',
            twitterDescription: seo?.twitterDescription ?? '',
        },
        headings: data.headings ?? [],
    };
}

export default function NewsArticleEditor({ articleId }: NewsArticleEditorProps) {
    const queryClient = useQueryClient();
    const params = useParams<{ locale?: string }>();
    const adminLocale =
        typeof params?.locale === 'string' && /^(pl|en|de)$/i.test(params.locale)
            ? (params.locale.toLowerCase() as 'pl' | 'en' | 'de')
            : 'pl';
    const router = useRouter();
    const isEditMode = Boolean(articleId && articleId !== 'new');

    const [expandedSections, setExpandedSections] = useState<Record<EditorSection, boolean>>({
        seo: true,
        content: true,
        social: false,
        headings: false,
        image: true,
        translations: true,
    });
    const [translationStatus, setTranslationStatus] = useState<TranslationStatus | null>(null);
    const [slugEdited, setSlugEdited] = useState(false);
    const [seoEdited, setSeoEdited] = useState(false);
    const [saveMessage, setSaveMessage] = useState<{
        type: 'success' | 'error';
        text: string;
    } | null>(null);
    const [optimizing, setOptimizing] = useState(false);
    const [enhancing, setEnhancing] = useState(false);
    const [improvingReadability, setImprovingReadability] = useState(false);
    const [hreflangInjected, setHreflangInjected] = useState(false);
    const [overriddenRequirements, setOverriddenRequirements] = useState<Set<RequirementId>>(
        () => new Set()
    );
    const [persistedSlug, setPersistedSlug] = useState<string | undefined>(
        isEditMode ? articleId : undefined
    );

    const {
        data: existingArticle,
        isLoading: loadingArticle,
        error: loadError,
    } = useQuery({
        queryKey: ['news-article', articleId],
        queryFn: () => fetchArticle(articleId!),
        enabled: isEditMode,
        staleTime: 30_000,
    });

    const {
        control,
        register,
        handleSubmit,
        watch,
        getValues,
        setValue,
        reset,
        formState: { errors, isDirty },
    } = useForm<NewsPostFormValues>({
        // standardSchemaResolver bridges Zod v4 Standard Schema to react-hook-form
        resolver: standardSchemaResolver(newsPostFormSchema) as never,
        defaultValues: {
            title: '',
            slug: '',
            excerpt: '',
            content: '',
            imageUrl: '',
            imageAlt: '',
            isPublished: false,
            isFeatured: false,
            seo: { ...DEFAULT_SEO },
            headings: [],
        },
    });

    // Only reset form on initial data load — not on subsequent refetches
    // that would overwrite unsaved user edits
    const hasInitialized = useRef(false);
    useEffect(() => {
        if (existingArticle && !hasInitialized.current) {
            reset(mapApiToForm(existingArticle));
            setSlugEdited(true);
            hasInitialized.current = true;
        }
    }, [existingArticle, reset]);

    const watchAll = watch();
    const title = watchAll.title ?? '';
    const slug = watchAll.slug ?? '';
    const content = watchAll.content ?? '';
    const focusKeyword = watchAll.seo?.focusKeyword ?? '';
    const seoTitle = watchAll.seo?.seoTitle ?? '';
    const metaDescription = watchAll.seo?.metaDescription ?? '';
    const excerpt = watchAll.excerpt ?? '';
    const imageUrl = watchAll.imageUrl ?? '';
    const imageAlt = watchAll.imageAlt ?? '';
    const ogTitle = watchAll.seo?.ogTitle ?? '';
    const ogDescription = watchAll.seo?.ogDescription ?? '';
    const ogImageUrl = watchAll.seo?.ogImageUrl ?? '';

    useEffect(() => {
        if (title && !slugEdited && !focusKeyword?.trim()) {
            setValue('slug', generateSlug(title), { shouldValidate: true });
        }
    }, [title, slugEdited, focusKeyword, setValue]);

    useEffect(() => {
        if (title && !seoTitle && !focusKeyword?.trim()) {
            setValue('seo.seoTitle', title.slice(0, 60));
        }
    }, [title, seoTitle, focusKeyword, setValue]);

    useEffect(() => {
        const keyword = focusKeyword?.trim();
        if (!keyword || seoEdited) return;

        const autofill = buildKeywordAutofill({
            focusKeyword: keyword,
            title,
            excerpt,
            imageUrl,
        });

        if (!slugEdited) {
            setValue('slug', autofill.slug, { shouldValidate: true, shouldDirty: true });
        }
        if (!seoTitle?.trim()) {
            setValue('seo.seoTitle', autofill.seoTitle, { shouldDirty: true });
        }
        if (!metaDescription?.trim()) {
            setValue('seo.metaDescription', autofill.metaDescription, { shouldDirty: true });
        }
        if (!ogTitle?.trim()) {
            setValue('seo.ogTitle', autofill.ogTitle, { shouldDirty: true });
        }
        if (!ogDescription?.trim()) {
            setValue('seo.ogDescription', autofill.ogDescription, { shouldDirty: true });
        }
        if (!ogImageUrl?.trim() && imageUrl?.trim()) {
            setValue('seo.ogImageUrl', autofill.ogImageUrl, { shouldDirty: true });
        }
        if (!watchAll.seo.twitterTitle?.trim()) {
            setValue('seo.twitterTitle', autofill.twitterTitle, { shouldDirty: true });
        }
        if (!watchAll.seo.twitterDescription?.trim()) {
            setValue('seo.twitterDescription', autofill.twitterDescription, { shouldDirty: true });
        }
        if (!imageAlt?.trim() && imageUrl?.trim()) {
            setValue('imageAlt', autofill.imageAlt, { shouldDirty: true });
        }
    }, [
        excerpt,
        focusKeyword,
        imageAlt,
        imageUrl,
        metaDescription,
        ogDescription,
        ogImageUrl,
        ogTitle,
        seoEdited,
        seoTitle,
        setValue,
        slugEdited,
        title,
        watchAll.seo.twitterDescription,
        watchAll.seo.twitterTitle,
    ]);

    const seoScore = useMemo(() => calculateSeoScore(watchAll), [watchAll]);
    const readability = useMemo(() => calculateFleschKincaid(content), [content]);
    const wordCount = useMemo(() => countWords(content), [content]);
    const keywordDensity = useMemo(
        () => calculateKeywordDensity(content, focusKeyword),
        [content, focusKeyword]
    );
    const keywordVariations = useMemo(() => suggestKeywordVariations(focusKeyword), [focusKeyword]);
    const keywordSlugToken = useMemo(
        () =>
            (focusKeyword || '')
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, ''),
        [focusKeyword]
    );

    const generatedNewsSchemaMarkup = useMemo(
        () =>
            JSON.stringify(
                {
                    '@context': 'https://schema.org',
                    '@type': watchAll.seo.schemaType || 'NewsArticle',
                    headline: title || 'Untitled article',
                    description: watchAll.seo.metaDescription || excerpt || '',
                    datePublished: existingArticle?.published_at || new Date().toISOString(),
                    url: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://artmedicalcenter.com'}/news/${slug || 'article-slug'}`,
                },
                null,
                2
            ),
        [
            existingArticle?.published_at,
            excerpt,
            slug,
            title,
            watchAll.seo.metaDescription,
            watchAll.seo.schemaType,
        ]
    );

    const newsSentinelInput = useMemo<SeoSentinelInput>(
        () => ({
            profile: 'news',
            isDraft: !watchAll.isPublished,
            metaTitle: watchAll.seo.seoTitle,
            metaDescription: watchAll.seo.metaDescription,
            h1: title,
            slug,
            canonicalUrl: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://artmedicalcenter.com'}/news/${slug || 'article-slug'}`,
            schemaMarkup: generatedNewsSchemaMarkup,
            schemaExpectedTypes: [watchAll.seo.schemaType || 'NewsArticle'],
            requireSchema: true,
            locales: ['pl', 'en', 'de'],
        }),
        [
            generatedNewsSchemaMarkup,
            slug,
            title,
            watchAll.isPublished,
            watchAll.seo.metaDescription,
            watchAll.seo.schemaType,
            watchAll.seo.seoTitle,
        ]
    );

    const handleInjectHreflangEverywhere = useCallback(async () => {
        const report = buildSeoSentinelReport(newsSentinelInput);
        try {
            await navigator.clipboard.writeText(report.hreflangSnippet);
            setHreflangInjected(true);
            window.setTimeout(() => setHreflangInjected(false), 1800);
        } catch {
            setHreflangInjected(false);
        }
    }, [newsSentinelInput]);

    const requirements = useMemo(() => {
        const keyword = (focusKeyword || '').trim().toLowerCase();
        const densityOk = keywordDensity >= 0.5 && keywordDensity <= 3;
        const slugIncludesKeyword = keywordSlugToken ? slug.includes(keywordSlugToken) : false;
        const seoTitleHasKeyword = keyword
            ? (seoTitle || '').toLowerCase().includes(keyword)
            : false;
        const metaHasKeyword = keyword
            ? (metaDescription || '').toLowerCase().includes(keyword)
            : false;
        const ogTitleHasKeyword = keyword ? (ogTitle || '').toLowerCase().includes(keyword) : false;
        const ogDescHasKeyword = keyword
            ? (ogDescription || '').toLowerCase().includes(keyword)
            : false;
        const imageAltHasKeyword = keyword ? imageAlt.toLowerCase().includes(keyword) : false;
        const readabilityOk = readability >= 45;

        return {
            hasFocusKeyword: keyword.length > 0,
            contentLengthOk: wordCount >= 600,
            densityOk,
            slugIncludesKeyword,
            seoTitleHasKeyword,
            metaHasKeyword,
            ogComplete: Boolean(ogTitle && ogDescription && ogImageUrl),
            ogTitleHasKeyword,
            ogDescHasKeyword,
            hasFeaturedImage: Boolean(imageUrl),
            hasImageAlt: Boolean(imageAlt),
            imageAltHasKeyword,
            readabilityOk,
        };
    }, [
        focusKeyword,
        imageAlt,
        imageUrl,
        keywordDensity,
        keywordSlugToken,
        metaDescription,
        ogDescription,
        ogImageUrl,
        ogTitle,
        readability,
        seoTitle,
        slug,
        wordCount,
    ]);

    const requirementChecklist = useMemo<RequirementRow[]>(
        () => [
            {
                id: 'hasFocusKeyword',
                label: 'Set a focus keyword first',
                severity: 'critical',
                met: requirements.hasFocusKeyword,
            },
            {
                id: 'slugIncludesKeyword',
                label: 'Slug must include focus keyword',
                severity: 'recommended',
                met: requirements.slugIncludesKeyword,
            },
            {
                id: 'seoTitleHasKeyword',
                label: 'SEO title must include focus keyword',
                severity: 'recommended',
                met: requirements.seoTitleHasKeyword,
            },
            {
                id: 'metaHasKeyword',
                label: 'Meta description must include focus keyword',
                severity: 'recommended',
                met: requirements.metaHasKeyword,
            },
            {
                id: 'contentLengthOk',
                label: 'Article must contain at least 600 words',
                severity: 'recommended',
                met: requirements.contentLengthOk,
            },
            {
                id: 'densityOk',
                label: 'Keyword density should stay between 0.5% and 3%',
                severity: 'recommended',
                met: requirements.densityOk,
            },
            {
                id: 'hasFeaturedImage',
                label: 'Featured image is required',
                severity: 'critical',
                met: requirements.hasFeaturedImage,
            },
            {
                id: 'hasImageAlt',
                label: 'Featured image alt text is required',
                severity: 'critical',
                met: requirements.hasImageAlt,
            },
            {
                id: 'imageAltHasKeyword',
                label: 'Image alt must include focus keyword',
                severity: 'recommended',
                met: requirements.imageAltHasKeyword,
            },
            {
                id: 'ogComplete',
                label: 'Open Graph title, description and image are required',
                severity: 'critical',
                met: requirements.ogComplete,
            },
            {
                id: 'ogTitleHasKeyword',
                label: 'OG title must include focus keyword',
                severity: 'recommended',
                met: requirements.ogTitleHasKeyword,
            },
            {
                id: 'ogDescHasKeyword',
                label: 'OG description must include focus keyword',
                severity: 'recommended',
                met: requirements.ogDescHasKeyword,
            },
            {
                id: 'readabilityOk',
                label: 'Improve readability score to at least 45',
                severity: 'recommended',
                met: requirements.readabilityOk,
            },
        ],
        [requirements]
    );

    const missingRequirementRows = useMemo(
        () => requirementChecklist.filter((r) => !r.met),
        [requirementChecklist]
    );

    const activeOverrides = useMemo(
        () => missingRequirementRows.filter((r) => overriddenRequirements.has(r.id)),
        [missingRequirementRows, overriddenRequirements]
    );

    const toggleRequirementOverride = useCallback((id: RequirementId) => {
        if (id === 'ogComplete') {
            return;
        }

        setOverriddenRequirements((prev) => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    }, []);

    const resetRequirementOverrides = useCallback(() => {
        setOverriddenRequirements(new Set());
    }, []);

    const mutation = useMutation({
        mutationFn: (data: NewsPostFormValues) =>
            saveArticle(
                {
                    id: existingArticle?.id,
                    title: data.title,
                    slug: data.slug,
                    excerpt: data.excerpt,
                    content: data.content,
                    image_url: data.imageUrl || undefined,
                    image_alt: data.imageAlt || undefined,
                    is_published: data.isPublished,
                    is_featured: data.isFeatured,
                    author_id: data.authorId,
                    seo: data.seo,
                    headings: data.headings,
                },
                persistedSlug ?? (isEditMode ? (existingArticle?.slug ?? articleId) : undefined)
            ),
        onSuccess: (savedArticle) => {
            if (savedArticle?.slug) {
                setPersistedSlug(savedArticle.slug);
                if (!articleId) {
                    router.replace(
                        `/${adminLocale}/admin/news/create?edit=${encodeURIComponent(savedArticle.slug)}`
                    );
                }
            }
            queryClient.invalidateQueries({ queryKey: ['news-article'] });
            setSaveMessage({ type: 'success', text: 'Article saved successfully' });
            setTimeout(() => setSaveMessage(null), 4000);
        },
        onError: (error: Error) => {
            setSaveMessage({ type: 'error', text: error.message });
        },
    });

    const onSubmit = handleSubmit((data) => mutation.mutate(data as NewsPostFormValues));

    const handleSaveWithPublishState = useCallback(
        (isPublished: boolean) => {
            setValue('isPublished', isPublished, { shouldDirty: true, shouldTouch: true });
            void handleSubmit(
                (data) => {
                    mutation.mutate({ ...data, isPublished } as NewsPostFormValues);
                },
                (formErrors) => {
                    const firstKey = Object.keys(formErrors)[0] as
                        | keyof typeof formErrors
                        | undefined;
                    const firstError = firstKey ? formErrors[firstKey] : undefined;
                    const message =
                        (firstError && 'message' in firstError
                            ? String(firstError.message)
                            : null) ?? 'Please fix form errors before saving';
                    setSaveMessage({ type: 'error', text: message });
                    setTimeout(() => setSaveMessage(null), 5000);
                }
            )();
        },
        [handleSubmit, mutation, setValue]
    );

    const handleOptimizeSeo = useCallback(async () => {
        setOptimizing(true);
        try {
            const values = getValues();
            const seo = values.seo ?? { ...DEFAULT_SEO };
            const suggestions = generateSeoSuggestions({
                ...values,
                seo,
                headings: values.headings ?? [],
            });
            const currentTitle = values.title;

            if (!seo.seoTitle && currentTitle) {
                setValue('seo.seoTitle', currentTitle.slice(0, 60), { shouldDirty: true });
            }
            if (!seo.ogTitle && currentTitle) {
                setValue('seo.ogTitle', currentTitle.slice(0, 95), { shouldDirty: true });
            }
            if (!seo.twitterTitle && currentTitle) {
                setValue('seo.twitterTitle', currentTitle.slice(0, 70), { shouldDirty: true });
            }
            if (!values.excerpt && seo.metaDescription) {
                setValue('excerpt', seo.metaDescription, { shouldDirty: true });
            }
            if (!seo.ogDescription && seo.metaDescription) {
                setValue('seo.ogDescription', seo.metaDescription, { shouldDirty: true });
            }
            if (!seo.twitterDescription && seo.metaDescription) {
                setValue('seo.twitterDescription', seo.metaDescription, { shouldDirty: true });
            }
            if (!seo.ogImageUrl && values.imageUrl) {
                setValue('seo.ogImageUrl', values.imageUrl, { shouldDirty: true });
            }

            if (suggestions.length > 0) {
                setSaveMessage({
                    type: 'success',
                    text: `Applied auto-fixes. Remaining: ${suggestions.slice(0, 3).join('; ')}`,
                });
                setTimeout(() => setSaveMessage(null), 6000);
            } else {
                setSaveMessage({ type: 'success', text: 'SEO is already well optimized!' });
                setTimeout(() => setSaveMessage(null), 3000);
            }
        } catch {
            setSaveMessage({
                type: 'error',
                text: 'SEO optimization failed — please try again',
            });
            setTimeout(() => setSaveMessage(null), 5000);
        } finally {
            setOptimizing(false);
        }
    }, [getValues, setValue]);

    const handleAiEnhance = useCallback(async () => {
        const values = getValues();
        const currentContent = values.content;
        const currentTitle = values.title;
        if (!currentContent || currentContent.trim().length < 50) {
            setSaveMessage({
                type: 'error',
                text: 'Content must have at least 50 characters before enhancing',
            });
            setTimeout(() => setSaveMessage(null), 4000);
            return;
        }

        setEnhancing(true);
        setSaveMessage(null);

        try {
            const plainContent = currentContent.replace(/<[^>]+>/g, '').trim();
            const res = await fetch('/api/chatbot/message', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: `Enhance and improve the following article. Title: "${currentTitle}"\n\nContent:\n${plainContent}`,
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
                    setValue('content', draft.content, { shouldDirty: true });
                }
                if (draft.title && draft.title.trim()) {
                    setValue('title', draft.title.trim(), { shouldDirty: true });
                }
                if (draft.excerpt && draft.excerpt.trim()) {
                    setValue('excerpt', draft.excerpt.trim(), { shouldDirty: true });
                }

                setSaveMessage({
                    type: 'success',
                    text: 'Article enhanced by AI — review changes before saving',
                });
                setTimeout(() => setSaveMessage(null), 6000);
            } else {
                setSaveMessage({
                    type: 'error',
                    text: data.error || 'AI enhancement failed — please try again',
                });
                setTimeout(() => setSaveMessage(null), 5000);
            }
        } catch {
            setSaveMessage({
                type: 'error',
                text: 'AI service unavailable — please try again later',
            });
            setTimeout(() => setSaveMessage(null), 5000);
        } finally {
            setEnhancing(false);
        }
    }, [adminLocale, getValues, setValue]);

    const handleImproveReadability = useCallback(() => {
        const current = getValues('content');
        if (!current?.trim()) return;

        setImprovingReadability(true);
        try {
            const improved = improveReadabilityHtml(current);
            setValue('content', improved, { shouldDirty: true, shouldValidate: true });
            setSaveMessage({
                type: 'success',
                text: 'Readability improved — review and keep keyword naturally distributed.',
            });
            setTimeout(() => setSaveMessage(null), 4500);
        } finally {
            setImprovingReadability(false);
        }
    }, [getValues, setValue]);

    const toggleSection = (section: EditorSection) => {
        setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
    };

    if (loadingArticle) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            </div>
        );
    }

    if (loadError) {
        return (
            <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
                <AlertCircle className="h-12 w-12 text-red-500" />
                <p className="text-lg text-red-600 dark:text-red-400">
                    Failed to load article: {(loadError as Error).message}
                </p>
                <Link
                    href="/admin"
                    className="text-sm text-blue-600 underline hover:text-blue-800 dark:text-blue-400"
                >
                    Return to Admin
                </Link>
            </div>
        );
    }

    return (
        <form onSubmit={onSubmit} className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
            {/* Header */}
            <div className="mb-6 flex flex-col gap-4 border-b border-gray-200 pb-4 dark:border-gray-700 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => router.back()}
                        className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800"
                        aria-label="Back to admin"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 sm:text-2xl">
                        {isEditMode ? 'Edit Article' : 'New Article'}
                    </h1>
                    {isDirty && (
                        <span className="rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-medium text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400">
                            Unsaved
                        </span>
                    )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => void handleInjectHreflangEverywhere()}
                        className="px-3 py-1.5 rounded-full border border-[#CEA277]/30 bg-gradient-to-r from-[#CEA277]/5 to-[#CEA277]/10 text-xs text-[#2D202C] inline-flex items-center gap-1.5 hover:from-[#CEA277]/10 hover:to-[#CEA277]/20 transition-all"
                    >
                        <Sparkles className="h-3.5 w-3.5 text-[#CEA277]" />
                        {hreflangInjected
                            ? 'Hreflang Injectjon everywhere ✓'
                            : 'Hreflang Injectjon everywhere'}
                    </button>
                    <button
                        type="button"
                        onClick={handleOptimizeSeo}
                        disabled={optimizing}
                        className="flex items-center gap-1.5 rounded-md bg-purple-50 px-3 py-2 text-sm font-medium text-purple-700 hover:bg-purple-100 disabled:opacity-50 dark:bg-purple-900/30 dark:text-purple-300 dark:hover:bg-purple-900/50"
                        aria-label="Optimize SEO automatically"
                    >
                        {optimizing ? (
                            <Loader2 size={14} className="animate-spin" />
                        ) : (
                            <Sparkles size={14} />
                        )}
                        Optimize SEO
                    </button>
                    <button
                        type="button"
                        onClick={handleAiEnhance}
                        disabled={enhancing || !content || content.trim().length < 50}
                        className="flex items-center gap-1.5 rounded-md bg-amber-50 px-3 py-2 text-sm font-medium text-amber-700 hover:bg-amber-100 disabled:opacity-40 disabled:cursor-not-allowed dark:bg-amber-900/30 dark:text-amber-300 dark:hover:bg-amber-900/50"
                        aria-label="Enhance article content with AI"
                        title={
                            !content || content.trim().length < 50
                                ? 'Write content first before enhancing'
                                : 'AI Enhance — improve writing quality, grammar, and structure'
                        }
                    >
                        {enhancing ? (
                            <Loader2 size={14} className="animate-spin" />
                        ) : (
                            <Wand2 size={14} />
                        )}
                        AI Enhance
                    </button>
                    <button
                        type="button"
                        onClick={handleImproveReadability}
                        disabled={improvingReadability || !content || content.trim().length < 50}
                        className="flex items-center gap-1.5 rounded-md bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-emerald-900/30 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
                    >
                        {improvingReadability ? (
                            <Loader2 size={14} className="animate-spin" />
                        ) : (
                            <Sparkles size={14} />
                        )}
                        Improve Readability
                    </button>
                    <button
                        type="button"
                        onClick={() => handleSaveWithPublishState(false)}
                        disabled={mutation.isPending}
                        className="flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                    >
                        <Save size={14} />
                        Save Draft
                    </button>
                    <button
                        type="button"
                        onClick={() => handleSaveWithPublishState(true)}
                        disabled={mutation.isPending}
                        className="flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-600"
                    >
                        {mutation.isPending ? (
                            <Loader2 size={14} className="animate-spin" />
                        ) : (
                            <Rocket size={14} />
                        )}
                        Publish
                    </button>
                    {/* Translation status indicator */}
                    {translationStatus && (
                        <span
                            className={`ml-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                                translationStatus.allComplete
                                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                    : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                            }`}
                            title={
                                translationStatus.allComplete
                                    ? 'All translations complete (EN + DE)'
                                    : `EN: ${translationStatus.en.filled}/${translationStatus.en.total}, DE: ${translationStatus.de.filled}/${translationStatus.de.total}`
                            }
                        >
                            {translationStatus.allComplete
                                ? 'i18n ✓'
                                : `i18n ${translationStatus.en.filled + translationStatus.de.filled}/${translationStatus.en.total + translationStatus.de.total}`}
                        </span>
                    )}
                </div>
            </div>

            <div className="mb-4 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
                <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    <span>Live SEO Meter</span>
                    <span
                        className={
                            seoScore.overall >= 70
                                ? 'text-green-600 dark:text-green-400'
                                : seoScore.overall >= 40
                                  ? 'text-yellow-600 dark:text-yellow-400'
                                  : 'text-red-600 dark:text-red-400'
                        }
                    >
                        {seoScore.overall}/100
                    </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                    <div
                        className={`h-full transition-all duration-500 ${seoScore.overall >= 70 ? 'bg-green-500' : seoScore.overall >= 40 ? 'bg-yellow-500' : 'bg-red-500'}`}
                        style={{ width: `${seoScore.overall}%` }}
                    />
                </div>
            </div>

            {missingRequirementRows.length > 0 && (
                <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                    <div className="mb-2 flex items-start justify-between gap-3">
                        <div>
                            <p className="font-semibold">SEO checklist</p>
                            <p className="mt-0.5 text-xs text-amber-700/90 dark:text-amber-300/80">
                                Advisory only — these items do not block publishing. Resolve each
                                item or use the override toggle to acknowledge a deliberate
                                exception.
                            </p>
                        </div>
                        {activeOverrides.length > 0 && (
                            <button
                                type="button"
                                onClick={resetRequirementOverrides}
                                className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white/60 px-2 py-1 text-xs font-medium text-amber-800 hover:bg-white dark:border-amber-700 dark:bg-amber-900/40 dark:text-amber-200 dark:hover:bg-amber-900/60"
                            >
                                <RotateCcw size={12} />
                                Reset overrides ({activeOverrides.length})
                            </button>
                        )}
                    </div>

                    <ul className="mt-2 space-y-1.5">
                        {missingRequirementRows.map((row) => {
                            const overridden = overriddenRequirements.has(row.id);
                            const inputId = `seo-override-${row.id}`;
                            return (
                                <li
                                    key={row.id}
                                    className={`flex items-start gap-3 rounded-md border px-3 py-2 transition-colors ${
                                        overridden
                                            ? 'border-amber-200/60 bg-amber-100/40 dark:border-amber-700/40 dark:bg-amber-900/20'
                                            : 'border-transparent bg-white/40 dark:bg-amber-900/10'
                                    }`}
                                >
                                    <input
                                        id={inputId}
                                        type="checkbox"
                                        checked={overridden}
                                        disabled={row.id === 'ogComplete'}
                                        onChange={() => toggleRequirementOverride(row.id)}
                                        className="mt-0.5 h-4 w-4 flex-shrink-0 rounded border-amber-400 text-amber-600 focus:ring-amber-500"
                                        aria-label={`Manually override: ${row.label}`}
                                    />
                                    <label
                                        htmlFor={inputId}
                                        className="flex-1 cursor-pointer text-sm leading-5"
                                    >
                                        <span
                                            className={
                                                overridden
                                                    ? 'text-amber-700/80 line-through decoration-amber-500/60 dark:text-amber-300/70'
                                                    : 'text-amber-900 dark:text-amber-100'
                                            }
                                        >
                                            {row.label}
                                        </span>
                                        {row.severity === 'critical' && !overridden && (
                                            <span className="ml-2 inline-flex items-center gap-0.5 rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-red-700 dark:bg-red-900/40 dark:text-red-300">
                                                Critical
                                            </span>
                                        )}
                                        {row.id === 'ogComplete' && (
                                            <span className="ml-2 inline-flex items-center gap-0.5 rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-red-700 dark:bg-red-900/40 dark:text-red-300">
                                                Required
                                            </span>
                                        )}
                                        {overridden && (
                                            <span className="ml-2 inline-flex items-center gap-0.5 rounded-full bg-amber-200/80 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-800 dark:bg-amber-700/60 dark:text-amber-100">
                                                Manual override
                                            </span>
                                        )}
                                    </label>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}

            {activeOverrides.length > 0 && (
                <div
                    role="status"
                    className="mb-4 flex items-start gap-2 rounded-lg border border-orange-300 bg-orange-50 p-3 text-sm text-orange-800 dark:border-orange-700 dark:bg-orange-900/30 dark:text-orange-200"
                >
                    <ShieldAlert size={16} className="mt-0.5 flex-shrink-0" />
                    <div>
                        <p className="font-semibold">
                            {activeOverrides.length} SEO check
                            {activeOverrides.length === 1 ? '' : 's'} manually overridden
                        </p>
                        <p className="mt-0.5 text-xs">
                            Review the strikethrough item
                            {activeOverrides.length === 1 ? '' : 's'} above before publishing. SEO
                            checks are advisory only and do not block publishing.
                        </p>
                    </div>
                </div>
            )}

            {/* Save message */}
            {saveMessage && (
                <div
                    role="alert"
                    className={`mb-4 flex items-center gap-2 rounded-lg px-4 py-3 text-sm font-medium ${
                        saveMessage.type === 'success'
                            ? 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                            : 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                    }`}
                >
                    {saveMessage.type === 'success' ? (
                        <CheckCircle size={16} />
                    ) : (
                        <AlertCircle size={16} />
                    )}
                    {saveMessage.text}
                </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Main Column */}
                <div className="space-y-6 lg:col-span-2">
                    {/* Title + Slug */}
                    <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
                        <div className="space-y-4">
                            <div>
                                <label
                                    htmlFor="article-title"
                                    className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300"
                                >
                                    Article Title
                                </label>
                                <input
                                    id="article-title"
                                    type="text"
                                    {...register('title')}
                                    placeholder="Enter your article title…"
                                    className="w-full rounded-md border border-gray-200 bg-white px-3 py-2.5 text-lg font-semibold text-gray-900 placeholder-gray-400 focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                                    aria-invalid={errors.title ? 'true' : 'false'}
                                />
                                {errors.title && (
                                    <p className="mt-1 text-xs text-red-500" role="alert">
                                        {errors.title.message}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label
                                    htmlFor="article-slug"
                                    className="mb-1 flex items-center justify-between text-sm font-medium text-gray-700 dark:text-gray-300"
                                >
                                    <span>URL Slug</span>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSlugEdited(false);
                                            setValue('slug', generateSlug(title), {
                                                shouldValidate: true,
                                            });
                                        }}
                                        className="text-xs text-blue-600 hover:underline dark:text-blue-400"
                                    >
                                        Auto-generate
                                    </button>
                                </label>
                                <div className="flex items-center gap-0 rounded-md border border-gray-200 bg-white dark:border-gray-600 dark:bg-gray-800">
                                    <span className="flex-shrink-0 border-r border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-400 dark:border-gray-600 dark:bg-gray-700">
                                        /news/
                                    </span>
                                    <input
                                        id="article-slug"
                                        type="text"
                                        {...register('slug', {
                                            onChange: () => setSlugEdited(true),
                                        })}
                                        placeholder="article-slug"
                                        className="w-full bg-transparent px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none dark:text-gray-100"
                                        aria-invalid={errors.slug ? 'true' : 'false'}
                                    />
                                </div>
                                {errors.slug && (
                                    <p className="mt-1 text-xs text-red-500" role="alert">
                                        {errors.slug.message}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label
                                    htmlFor="article-excerpt"
                                    className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300"
                                >
                                    Excerpt
                                </label>
                                <textarea
                                    id="article-excerpt"
                                    {...register('excerpt')}
                                    rows={5}
                                    placeholder="Brief summary of the article (used for cards & meta fallback)…"
                                    className="w-full resize-y rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                                />
                            </div>
                        </div>
                    </div>

                    {/* SEO Section */}
                    <CollapsibleSection
                        title="SEO Settings"
                        section="seo"
                        expanded={expandedSections.seo}
                        onToggle={toggleSection}
                    >
                        <div className="space-y-4">
                            <div>
                                <label
                                    htmlFor="seo-title"
                                    className="mb-1 flex items-center justify-between text-sm font-medium text-gray-700 dark:text-gray-300"
                                >
                                    <span>SEO Title</span>
                                    <CharCounter current={seoTitle?.length ?? 0} max={60} />
                                </label>
                                <input
                                    id="seo-title"
                                    type="text"
                                    {...register('seo.seoTitle', {
                                        onChange: () => setSeoEdited(true),
                                    })}
                                    placeholder="SEO-optimized page title (60 chars max)"
                                    maxLength={60}
                                    className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                                />
                                {errors.seo?.seoTitle && (
                                    <p className="mt-1 text-xs text-red-500" role="alert">
                                        {errors.seo.seoTitle.message}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="meta-description"
                                    className="mb-1 flex items-center justify-between text-sm font-medium text-gray-700 dark:text-gray-300"
                                >
                                    <span>Meta Description</span>
                                    <CharCounter current={metaDescription?.length ?? 0} max={160} />
                                </label>
                                <textarea
                                    id="meta-description"
                                    {...register('seo.metaDescription', {
                                        onChange: () => setSeoEdited(true),
                                    })}
                                    rows={6}
                                    maxLength={160}
                                    placeholder="Compelling meta description for search results (160 chars max)"
                                    className="w-full resize-y rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="focus-keyword"
                                    className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300"
                                >
                                    Focus Keyword
                                </label>
                                <input
                                    id="focus-keyword"
                                    type="text"
                                    {...register('seo.focusKeyword', {
                                        onChange: () => {
                                            setSeoEdited(false);
                                            setSlugEdited(false);
                                        },
                                    })}
                                    placeholder="Primary keyword to optimize for"
                                    className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                                />
                                {focusKeyword && (
                                    <div className="mt-2 space-y-2">
                                        <div className="flex flex-wrap gap-2">
                                            <span className="text-xs text-gray-500">
                                                Density:{' '}
                                                <span
                                                    className={
                                                        keywordDensity > 2
                                                            ? 'font-semibold text-red-500'
                                                            : keywordDensity > 0
                                                              ? 'font-semibold text-green-600'
                                                              : 'text-gray-400'
                                                    }
                                                >
                                                    {keywordDensity}%
                                                </span>
                                                {keywordDensity > 2 && (
                                                    <span className="ml-1 text-red-500">
                                                        (Keyword stuffing risk!)
                                                    </span>
                                                )}
                                            </span>
                                        </div>
                                        {keywordVariations.length > 0 && (
                                            <div>
                                                <p className="text-xs text-gray-400">
                                                    Suggested variations:
                                                </p>
                                                <div className="mt-1 flex flex-wrap gap-1">
                                                    {keywordVariations.map((v) => (
                                                        <span
                                                            key={v}
                                                            className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600 dark:bg-gray-700 dark:text-gray-300"
                                                        >
                                                            {v}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="schema-type"
                                    className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300"
                                >
                                    Schema.org Type
                                </label>
                                <select
                                    id="schema-type"
                                    {...register('seo.schemaType')}
                                    className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                                >
                                    <option value="NewsArticle">NewsArticle</option>
                                    <option value="Article">Article</option>
                                </select>
                            </div>

                            <SerpPreview
                                title={seoTitle || title}
                                slug={slug}
                                description={metaDescription || watchAll.excerpt}
                            />
                        </div>
                    </CollapsibleSection>

                    {/* Content Section */}
                    <CollapsibleSection
                        title="Article Content"
                        section="content"
                        expanded={expandedSections.content}
                        onToggle={toggleSection}
                        badge={
                            <span className="text-xs text-gray-400">
                                {wordCount} words
                                {readability > 0 && (
                                    <>
                                        {' · '}
                                        <span className={getReadabilityColor(readability)}>
                                            {getReadabilityLabel(readability)} ({readability})
                                        </span>
                                    </>
                                )}
                            </span>
                        }
                    >
                        <Controller
                            name="content"
                            control={control}
                            render={({ field }) => (
                                <BlockEditor
                                    value={field.value}
                                    onChange={field.onChange}
                                    focusKeyword={focusKeyword}
                                />
                            )}
                        />
                        {errors.content && (
                            <p className="mt-1 text-xs text-red-500" role="alert">
                                {errors.content.message}
                            </p>
                        )}
                    </CollapsibleSection>

                    {/* Headings Section */}
                    <CollapsibleSection
                        title="Heading Structure (H1-H6)"
                        section="headings"
                        expanded={expandedSections.headings}
                        onToggle={toggleSection}
                    >
                        <Controller
                            name="headings"
                            control={control}
                            render={({ field }) => (
                                <HeadingPlanner
                                    headings={field.value}
                                    onChange={field.onChange}
                                    focusKeyword={focusKeyword}
                                />
                            )}
                        />
                    </CollapsibleSection>

                    {/* Social Sharing Section */}
                    <CollapsibleSection
                        title="Open Graph & Social"
                        section="social"
                        expanded={expandedSections.social}
                        onToggle={toggleSection}
                    >
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="og-title"
                                        className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300"
                                    >
                                        OG Title
                                    </label>
                                    <input
                                        id="og-title"
                                        type="text"
                                        {...register('seo.ogTitle', {
                                            onChange: () => setSeoEdited(true),
                                        })}
                                        maxLength={95}
                                        required
                                        aria-required="true"
                                        placeholder="Open Graph title"
                                        className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                                    />
                                </div>
                                <div>
                                    <label
                                        htmlFor="og-image"
                                        className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300"
                                    >
                                        OG Image URL
                                    </label>
                                    <input
                                        id="og-image"
                                        type="url"
                                        {...register('seo.ogImageUrl', {
                                            onChange: () => setSeoEdited(true),
                                        })}
                                        required
                                        aria-required="true"
                                        placeholder="https://…/og-image.jpg"
                                        className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                                    />
                                </div>
                            </div>
                            <div>
                                <label
                                    htmlFor="og-description"
                                    className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300"
                                >
                                    OG Description
                                </label>
                                <textarea
                                    id="og-description"
                                    {...register('seo.ogDescription', {
                                        onChange: () => setSeoEdited(true),
                                    })}
                                    rows={5}
                                    maxLength={200}
                                    required
                                    aria-required="true"
                                    placeholder="Description for Facebook sharing"
                                    className="w-full resize-y rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                                />
                            </div>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="twitter-title"
                                        className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300"
                                    >
                                        Twitter Title
                                    </label>
                                    <input
                                        id="twitter-title"
                                        type="text"
                                        {...register('seo.twitterTitle')}
                                        maxLength={70}
                                        placeholder="Twitter card title"
                                        className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                                    />
                                </div>
                                <div>
                                    <label
                                        htmlFor="twitter-description"
                                        className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300"
                                    >
                                        Twitter Description
                                    </label>
                                    <input
                                        id="twitter-description"
                                        type="text"
                                        {...register('seo.twitterDescription')}
                                        maxLength={200}
                                        placeholder="Twitter card description"
                                        className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                                    />
                                </div>
                            </div>

                            <SocialPreview
                                ogTitle={watchAll.seo.ogTitle || title}
                                ogDescription={watchAll.seo.ogDescription || watchAll.excerpt}
                                ogImageUrl={watchAll.seo.ogImageUrl || watchAll.imageUrl}
                                twitterTitle={
                                    watchAll.seo.twitterTitle || watchAll.seo.ogTitle || title
                                }
                                twitterDescription={
                                    watchAll.seo.twitterDescription ||
                                    watchAll.seo.ogDescription ||
                                    watchAll.excerpt
                                }
                            />
                        </div>
                    </CollapsibleSection>
                </div>

                {/* Sidebar */}
                <div className="space-y-6">
                    <SeoSentinel input={newsSentinelInput} />

                    <SeoScorePanel score={seoScore} />

                    <CollapsibleSection
                        title="Featured Image"
                        section="image"
                        expanded={expandedSections.image}
                        onToggle={toggleSection}
                    >
                        <Controller
                            name="imageUrl"
                            control={control}
                            render={({ field: urlField }) => (
                                <Controller
                                    name="imageAlt"
                                    control={control}
                                    render={({ field: altField }) => (
                                        <ImageOptimizer
                                            imageUrl={urlField.value}
                                            imageAlt={altField.value}
                                            onImageUrlChange={urlField.onChange}
                                            onImageAltChange={altField.onChange}
                                            focusKeyword={focusKeyword}
                                        />
                                    )}
                                />
                            )}
                        />
                    </CollapsibleSection>

                    {/* Translations Section */}
                    <CollapsibleSection
                        title="Translations (EN / DE)"
                        section="translations"
                        expanded={expandedSections.translations}
                        onToggle={toggleSection}
                        badge={
                            translationStatus && (
                                <span
                                    className={`text-xs px-1.5 py-0.5 rounded-full ${
                                        translationStatus.allComplete
                                            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                            : translationStatus.en.filled +
                                                    translationStatus.de.filled >
                                                0
                                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                              : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
                                    }`}
                                >
                                    {translationStatus.allComplete
                                        ? 'Complete'
                                        : `${translationStatus.en.filled + translationStatus.de.filled}/${translationStatus.en.total + translationStatus.de.total}`}
                                </span>
                            )
                        }
                    >
                        <NewsTranslationPanel
                            entityId={existingArticle?.id ?? null}
                            sourceValues={{
                                title: watchAll.title,
                                excerpt: watchAll.excerpt,
                                content: watchAll.content,
                            }}
                            onTranslationStatusChange={setTranslationStatus}
                        />
                    </CollapsibleSection>

                    {/* Publish status */}
                    <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
                        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                            Status
                        </h3>
                        <label className="flex cursor-pointer items-center gap-3">
                            <input
                                type="checkbox"
                                {...register('isPublished')}
                                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                Published
                            </span>
                        </label>
                        <label className="mt-3 flex cursor-pointer items-center gap-3">
                            <input
                                type="checkbox"
                                {...register('isFeatured')}
                                className="h-4 w-4 rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                            />
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                Featured (Show on Homepage)
                            </span>
                        </label>
                        {isEditMode && existingArticle?.published_at && (
                            <p className="mt-2 text-xs text-gray-400">
                                Published:{' '}
                                {new Date(existingArticle.published_at).toLocaleDateString('pl-PL')}
                            </p>
                        )}
                    </div>

                    {/* Quick stats */}
                    <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
                        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                            Content Stats
                        </h3>
                        <dl className="space-y-2 text-sm">
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Words</dt>
                                <dd className="font-medium text-gray-900 dark:text-gray-100">
                                    {wordCount}
                                </dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Readability</dt>
                                <dd className={`font-medium ${getReadabilityColor(readability)}`}>
                                    {readability > 0
                                        ? `${readability} (${getReadabilityLabel(readability)})`
                                        : '—'}
                                </dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Keyword density</dt>
                                <dd
                                    className={`font-medium ${keywordDensity > 2 ? 'text-red-500' : 'text-gray-900 dark:text-gray-100'}`}
                                >
                                    {focusKeyword ? `${keywordDensity}%` : '—'}
                                </dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Headings</dt>
                                <dd className="font-medium text-gray-900 dark:text-gray-100">
                                    {watchAll.headings.length}
                                </dd>
                            </div>
                        </dl>
                    </div>
                </div>
            </div>
        </form>
    );
}

function CharCounter({ current, max }: { current: number; max: number }) {
    const remaining = max - current;
    const color =
        remaining < 0
            ? 'text-red-500'
            : remaining < 10
              ? 'text-yellow-600 dark:text-yellow-400'
              : 'text-gray-400';
    return (
        <span
            className={`text-xs tabular-nums ${color}`}
            aria-label={`${current} of ${max} characters used`}
        >
            {current}/{max}
        </span>
    );
}

function CollapsibleSection({
    title,
    section,
    expanded,
    onToggle,
    badge,
    children,
}: {
    title: string;
    section: EditorSection;
    expanded: boolean;
    onToggle: (s: EditorSection) => void;
    badge?: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <div className="rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
            <button
                type="button"
                onClick={() => onToggle(section)}
                className="flex w-full items-center justify-between px-4 py-3 text-left"
                aria-expanded={expanded}
                aria-controls={`section-${section}`}
            >
                <div className="flex items-center gap-3">
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300">
                        {title}
                    </h2>
                    {badge}
                </div>
                {expanded ? (
                    <ChevronUp size={16} className="text-gray-400" />
                ) : (
                    <ChevronDown size={16} className="text-gray-400" />
                )}
            </button>
            {expanded && (
                <div
                    id={`section-${section}`}
                    className="border-t border-gray-200 p-4 dark:border-gray-700"
                >
                    {children}
                </div>
            )}
        </div>
    );
}
