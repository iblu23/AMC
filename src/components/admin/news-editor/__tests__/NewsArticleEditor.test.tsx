import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import {
    generateSlug,
    calculateSeoScore,
    calculateFleschKincaid,
    calculateKeywordDensity,
    countWords,
    suggestKeywordVariations,
    stripHtml,
    getReadabilityLabel,
} from '@/domains/news/seo-utils';
import { newsPostFormSchema } from '@/domains/news/validation';

// ----------------------------------------------------------------
// 1. SEO Utility Tests
// ----------------------------------------------------------------

describe('generateSlug', () => {
    it('converts title to lowercase hyphenated slug', () => {
        expect(generateSlug('Hello World Article')).toBe('hello-world-article');
    });

    it('handles Polish diacritical characters', () => {
        expect(generateSlug('Życie w mieście ćwiczenia')).toBe('zycie-w-miescie-cwiczenia');
    });

    it('strips leading/trailing hyphens', () => {
        expect(generateSlug('--hello--')).toBe('hello');
    });

    it('truncates to 100 chars max', () => {
        const long = 'a'.repeat(200);
        expect(generateSlug(long).length).toBeLessThanOrEqual(100);
    });

    it('handles German umlauts', () => {
        expect(generateSlug('Über die Ästhetik')).toBe('uber-die-asthetik');
    });
});

describe('stripHtml', () => {
    it('removes all HTML tags and collapses whitespace', () => {
        expect(stripHtml('<p>Hello <strong>World</strong></p>')).toBe('Hello World');
    });

    it('returns empty string for empty input', () => {
        expect(stripHtml('')).toBe('');
    });
});

describe('countWords', () => {
    it('counts words in plain text', () => {
        expect(countWords('Hello world foo bar')).toBe(4);
    });

    it('counts words in HTML content', () => {
        expect(countWords('<p>Hello <b>world</b> today</p>')).toBe(3);
    });

    it('returns 0 for empty string', () => {
        expect(countWords('')).toBe(0);
    });
});

describe('calculateFleschKincaid', () => {
    it('returns 0 for empty content', () => {
        expect(calculateFleschKincaid('')).toBe(0);
    });

    it('returns a score between 0 and 100', () => {
        const text =
            'The cat sat on the mat. The dog ran in the park. Birds fly in the sky. Fish swim in the sea.';
        const score = calculateFleschKincaid(text);
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(100);
    });

    it('gives higher score for simpler text', () => {
        const simple = 'The cat sat. The dog ran. The bird flew. The fish swam. I like cake.';
        const complex =
            'Unprecedented methodological considerations necessitate comprehensive environmental infrastructure evaluation.';
        expect(calculateFleschKincaid(simple)).toBeGreaterThan(calculateFleschKincaid(complex));
    });
});

describe('getReadabilityLabel', () => {
    it('returns correct labels for score ranges', () => {
        expect(getReadabilityLabel(85)).toBe('Very Easy');
        expect(getReadabilityLabel(65)).toBe('Easy');
        expect(getReadabilityLabel(45)).toBe('Standard');
        expect(getReadabilityLabel(25)).toBe('Difficult');
        expect(getReadabilityLabel(10)).toBe('Very Difficult');
    });
});

describe('calculateKeywordDensity', () => {
    it('returns 0 when keyword is empty', () => {
        expect(calculateKeywordDensity('some content here', '')).toBe(0);
    });

    it('returns 0 when content is empty', () => {
        expect(calculateKeywordDensity('', 'keyword')).toBe(0);
    });

    it('calculates correct density for single keyword', () => {
        const content = 'botox is great. botox treatment works. botox results are amazing.';
        const density = calculateKeywordDensity(content, 'botox');
        expect(density).toBeGreaterThan(0);
        expect(density).toBeLessThanOrEqual(100);
    });

    it('detects keyword stuffing above 2%', () => {
        // 5 occurrences in ~20 words = 25%
        const stuffed = 'botox botox botox botox botox some other words here today now.';
        const density = calculateKeywordDensity(stuffed, 'botox');
        expect(density).toBeGreaterThan(2);
    });
});

describe('suggestKeywordVariations', () => {
    it('returns empty array for empty keyword', () => {
        expect(suggestKeywordVariations('')).toEqual([]);
    });

    it('returns up to 5 suggestions for single word', () => {
        const suggestions = suggestKeywordVariations('botox');
        expect(suggestions.length).toBeGreaterThan(0);
        expect(suggestions.length).toBeLessThanOrEqual(5);
    });

    it('returns variations for multi-word keywords', () => {
        const suggestions = suggestKeywordVariations('lip filler');
        expect(suggestions.length).toBeGreaterThan(0);
        expect(suggestions.some((s) => s.includes('lip'))).toBe(true);
    });
});

// ----------------------------------------------------------------
// 2. SEO Score Calculation Tests
// ----------------------------------------------------------------

describe('calculateSeoScore', () => {
    const baseValues = {
        title: 'Best Botox Treatment in Warsaw',
        slug: 'best-botox-treatment-warsaw',
        excerpt: 'Learn about the best botox treatments available in Warsaw.',
        content:
            '<p>Botox treatment is one of the most popular aesthetic procedures. ' +
            'Botox can help reduce wrinkles. Many patients choose botox for its effectiveness. ' +
            'The best botox clinics offer safe procedures.</p>'.repeat(20),
        imageUrl: 'https://example.com/image.jpg',
        imageAlt: 'Best botox treatment results',
        isPublished: false,
        isFeatured: false,
        seo: {
            seoTitle: 'Best Botox Treatment in Warsaw | AMC',
            metaDescription:
                'Discover premium botox treatment in Warsaw. Expert doctors, safe procedures.',
            focusKeyword: 'botox treatment',
            ogTitle: 'Best Botox Treatment in Warsaw',
            ogDescription: 'Premium botox treatment at AMC Vision clinic.',
            ogImageUrl: 'https://example.com/og.jpg',
            schemaType: 'NewsArticle' as const,
            twitterTitle: 'Best Botox Treatment',
            twitterDescription: 'Botox treatment at AMC Vision.',
        },
        headings: [
            { id: 'h1', level: 1 as const, text: 'Botox Treatment Guide' },
            { id: 'h2', level: 2 as const, text: 'Benefits of Botox' },
        ],
    };

    it('returns score between 0 and 100', () => {
        const result = calculateSeoScore(baseValues);
        expect(result.overall).toBeGreaterThanOrEqual(0);
        expect(result.overall).toBeLessThanOrEqual(100);
    });

    it('gives high score for well-optimized content', () => {
        const result = calculateSeoScore(baseValues);
        expect(result.overall).toBeGreaterThanOrEqual(50);
    });

    it('gives low score when SEO fields are empty', () => {
        const result = calculateSeoScore({
            ...baseValues,
            seo: {
                seoTitle: '',
                metaDescription: '',
                focusKeyword: '',
                ogTitle: '',
                ogDescription: '',
                ogImageUrl: '',
                schemaType: 'NewsArticle',
                twitterTitle: '',
                twitterDescription: '',
            },
            content: '',
            imageUrl: '',
            imageAlt: '',
        });
        expect(result.overall).toBeLessThan(30);
    });

    it('returns breakdown items', () => {
        const result = calculateSeoScore(baseValues);
        expect(result.breakdown.length).toBeGreaterThan(0);
        for (const item of result.breakdown) {
            expect(item).toHaveProperty('id');
            expect(item).toHaveProperty('label');
            expect(item).toHaveProperty('score');
            expect(item).toHaveProperty('maxScore');
            expect(item).toHaveProperty('status');
            expect(item).toHaveProperty('suggestion');
        }
    });

    it('warns on keyword stuffing', () => {
        const stuffed = {
            ...baseValues,
            content: 'botox treatment '.repeat(100),
            seo: { ...baseValues.seo, focusKeyword: 'botox treatment' },
        };
        const result = calculateSeoScore(stuffed);
        const densityItem = result.breakdown.find((b) => b.id === 'kw-density');
        expect(densityItem?.status).toBe('warning');
    });
});

// ----------------------------------------------------------------
// 3. Zod Validation Tests
// ----------------------------------------------------------------

describe('newsPostFormSchema', () => {
    it('validates a minimal valid form', () => {
        const result = newsPostFormSchema.safeParse({
            title: 'Test Botox Article',
            slug: 'botox-test-article',
            excerpt: 'Detailed article about botox best practices and outcomes.',
            content: `<p>${'This medical article explains preparation, recovery, and safe treatment pathways for patients. '.repeat(90)} botox guidance is included for relevance.</p>`,
            imageUrl: 'https://example.com/image.jpg',
            imageAlt: 'Botox featured image',
            isPublished: false,
            headings: [],
            seo: {
                seoTitle: 'Botox test article and practical guide',
                metaDescription:
                    'Botox treatment insights for patients, including safety notes, expected outcomes, and practical recommendations for informed decisions.',
                focusKeyword: 'botox',
                ogTitle: 'Botox social preview title',
                ogDescription: 'Botox social description for sharing and engagement.',
                ogImageUrl: 'https://example.com/og.jpg',
                schemaType: 'NewsArticle',
                twitterTitle: '',
                twitterDescription: '',
            },
        });
        expect(result.success).toBe(true);
    });

    it('rejects empty title', () => {
        const result = newsPostFormSchema.safeParse({
            title: '',
            slug: 'test',
            excerpt: '',
            content: 'content',
            imageUrl: '',
            imageAlt: '',
            isPublished: false,
            headings: [],
            seo: {
                seoTitle: '',
                metaDescription: '',
                focusKeyword: '',
                ogTitle: '',
                ogDescription: '',
                ogImageUrl: '',
                schemaType: 'NewsArticle',
                twitterTitle: '',
                twitterDescription: '',
            },
        });
        expect(result.success).toBe(false);
    });

    it('rejects invalid slug format', () => {
        const result = newsPostFormSchema.safeParse({
            title: 'Test',
            slug: 'Invalid Slug With Spaces',
            excerpt: '',
            content: 'content',
            imageUrl: '',
            imageAlt: '',
            isPublished: false,
            headings: [],
            seo: {
                seoTitle: '',
                metaDescription: '',
                focusKeyword: '',
                ogTitle: '',
                ogDescription: '',
                ogImageUrl: '',
                schemaType: 'NewsArticle',
                twitterTitle: '',
                twitterDescription: '',
            },
        });
        expect(result.success).toBe(false);
    });

    it('accepts valid schema types', () => {
        for (const schemaType of ['NewsArticle', 'Article'] as const) {
            const result = newsPostFormSchema.safeParse({
                title: 'Botox Test',
                slug: 'botox-test',
                excerpt: '',
                content: `<p>${'This detailed guide explains clinical consultation steps, aftercare, contraindications, and realistic outcomes for patient education. '.repeat(80)} botox appears naturally in the article context.</p>`,
                imageUrl: 'https://example.com/image.jpg',
                imageAlt: 'Botox image alt',
                isPublished: false,
                headings: [],
                seo: {
                    seoTitle: 'Botox guide for patients',
                    metaDescription:
                        'Botox guide for patients with clear steps, preparation advice, and post-procedure expectations for better decisions and outcomes.',
                    focusKeyword: 'botox',
                    ogTitle: 'Botox guide social title',
                    ogDescription: 'Botox guide social description for preview.',
                    ogImageUrl: 'https://example.com/og.jpg',
                    schemaType,
                    twitterTitle: '',
                    twitterDescription: '',
                },
            });
            expect(result.success).toBe(true);
        }
    });
});

// ----------------------------------------------------------------
// 4. Component Render Tests
// ----------------------------------------------------------------

describe('SerpPreview', () => {
    it('renders SERP preview with title and description', async () => {
        const SerpPreview = (await import('@/components/admin/news-editor/SerpPreview')).default;

        render(
            <SerpPreview
                title="My Article Title"
                slug="my-article"
                description="This is a description."
            />
        );

        expect(screen.getByText('Google SERP Preview')).toBeInTheDocument();
        expect(screen.getByText('My Article Title')).toBeInTheDocument();
        expect(screen.getByText('This is a description.')).toBeInTheDocument();
        expect(screen.getByText('amc-vision.pl/news/my-article')).toBeInTheDocument();
    });

    it('shows truncation warning for long titles', async () => {
        const SerpPreview = (await import('@/components/admin/news-editor/SerpPreview')).default;

        render(<SerpPreview title={'A'.repeat(65)} slug="test" description="Desc" />);

        expect(screen.getByText('(truncated)')).toBeInTheDocument();
    });
});

describe('SeoScorePanel', () => {
    it('renders score and breakdown items', async () => {
        const SeoScorePanel = (await import('@/components/admin/news-editor/SeoScorePanel'))
            .default;

        const score = {
            overall: 72,
            breakdown: [
                {
                    id: 'seo-title',
                    label: 'SEO Title',
                    score: 10,
                    maxScore: 10,
                    status: 'good' as const,
                    suggestion: 'SEO title contains focus keyword',
                },
                {
                    id: 'meta-desc',
                    label: 'Meta Description',
                    score: 6,
                    maxScore: 10,
                    status: 'warning' as const,
                    suggestion: 'Include focus keyword in meta description',
                },
            ],
        };

        render(<SeoScorePanel score={score} />);

        expect(screen.getByText('SEO Score')).toBeInTheDocument();
        expect(screen.getByText('72')).toBeInTheDocument();
        expect(screen.getByText('SEO Title')).toBeInTheDocument();
        expect(screen.getByText('Meta Description')).toBeInTheDocument();
        expect(screen.getByText('10/10')).toBeInTheDocument();
        expect(screen.getByText('6/10')).toBeInTheDocument();
    });
});

describe('SocialPreview', () => {
    it('renders Facebook and Twitter tabs', async () => {
        const SocialPreview = (await import('@/components/admin/news-editor/SocialPreview'))
            .default;

        render(
            <SocialPreview
                ogTitle="OG Title"
                ogDescription="OG Description"
                ogImageUrl=""
                twitterTitle="Twitter Title"
                twitterDescription="Twitter Description"
            />
        );

        expect(screen.getByText('Facebook')).toBeInTheDocument();
        expect(screen.getByText('Twitter/X')).toBeInTheDocument();
        expect(screen.getByText('OG Title')).toBeInTheDocument();
    });

    it('switches between Facebook and Twitter previews', async () => {
        const SocialPreview = (await import('@/components/admin/news-editor/SocialPreview'))
            .default;
        const user = userEvent.setup();

        render(
            <SocialPreview
                ogTitle="FB Title"
                ogDescription="FB Description"
                ogImageUrl=""
                twitterTitle="TW Title"
                twitterDescription="TW Description"
            />
        );

        expect(screen.getByText('FB Title')).toBeInTheDocument();

        await user.click(screen.getByText('Twitter/X'));
        await waitFor(() => {
            expect(screen.getByText('TW Title')).toBeInTheDocument();
        });
    });
});

describe('HeadingPlanner', () => {
    it('renders add button and empty state', async () => {
        const HeadingPlanner = (await import('@/components/admin/news-editor/HeadingPlanner'))
            .default;

        render(<HeadingPlanner headings={[]} onChange={vi.fn()} focusKeyword="test" />);

        expect(screen.getByText('Heading Structure')).toBeInTheDocument();
        expect(screen.getByLabelText('Add heading')).toBeInTheDocument();
    });

    it('calls onChange when adding a heading', async () => {
        const HeadingPlanner = (await import('@/components/admin/news-editor/HeadingPlanner'))
            .default;
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(<HeadingPlanner headings={[]} onChange={onChange} focusKeyword="" />);

        await user.click(screen.getByLabelText('Add heading'));
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith(
            expect.arrayContaining([expect.objectContaining({ level: 2, text: '' })])
        );
    });
});

describe('ImageOptimizer', () => {
    it('shows keyword warning when alt text missing keyword', async () => {
        const ImageOptimizer = (await import('@/components/admin/news-editor/ImageOptimizer'))
            .default;

        render(
            <ImageOptimizer
                imageUrl="https://example.com/img.jpg"
                imageAlt="A photo"
                onImageUrlChange={vi.fn()}
                onImageAltChange={vi.fn()}
                focusKeyword="botox"
            />
        );

        expect(screen.getByText(/Add keyword/)).toBeInTheDocument();
    });

    it('shows success when alt text contains keyword', async () => {
        const ImageOptimizer = (await import('@/components/admin/news-editor/ImageOptimizer'))
            .default;

        render(
            <ImageOptimizer
                imageUrl="https://example.com/img.jpg"
                imageAlt="Botox treatment results"
                onImageUrlChange={vi.fn()}
                onImageAltChange={vi.fn()}
                focusKeyword="botox"
            />
        );

        expect(screen.getByText('✓ Contains keyword')).toBeInTheDocument();
    });
});
