export interface NewsSeoMetadata {
    seoTitle: string;
    metaDescription: string;
    focusKeyword: string;
    ogTitle: string;
    ogDescription: string;
    ogImageUrl: string;
    schemaType: 'NewsArticle' | 'Article';
    twitterTitle: string;
    twitterDescription: string;
}

export interface HeadingItem {
    id: string;
    level: 1 | 2 | 3 | 4 | 5 | 6;
    text: string;
}

export interface NewsPost {
    id: number;
    title: string;
    slug: string;
    excerpt: string;
    content: string;
    imageUrl?: string;
    imageAlt?: string;
    authorId?: number;
    authorName?: string;
    isPublished: boolean;
    publishedAt?: string;
    createdAt: string;
    updatedAt: string;
    seo: NewsSeoMetadata;
    headings: HeadingItem[];
}

export interface NewsPostFormData {
    title: string;
    slug: string;
    excerpt: string;
    content: string;
    imageUrl: string;
    imageAlt: string;
    isPublished: boolean;
    authorId?: number;
    seo: NewsSeoMetadata;
    headings: HeadingItem[];
}

export interface SeoScoreItem {
    id: string;
    label: string;
    score: number;
    maxScore: number;
    status: 'good' | 'warning' | 'error';
    suggestion: string;
}

export interface SeoScore {
    overall: number;
    breakdown: SeoScoreItem[];
}

export interface NewsContentPayload {
    body: string;
    seo: NewsSeoMetadata;
    headings: HeadingItem[];
    imageAlt?: string;
}

export const DEFAULT_SEO: NewsSeoMetadata = {
    seoTitle: '',
    metaDescription: '',
    focusKeyword: '',
    ogTitle: '',
    ogDescription: '',
    ogImageUrl: '',
    schemaType: 'NewsArticle',
    twitterTitle: '',
    twitterDescription: '',
};

export const EMPTY_FORM_DATA: NewsPostFormData = {
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    imageUrl: '',
    imageAlt: '',
    isPublished: false,
    seo: { ...DEFAULT_SEO },
    headings: [],
};
