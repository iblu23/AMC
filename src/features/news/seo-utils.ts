import type { SeoScore, SeoScoreItem } from '@/domains/news/types';
import type { NewsPostFormValues } from '@/domains/news/validation';

export function stripHtml(html: string): string {
    return html
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

export function generateSlug(title: string): string {
    return title
        .toLowerCase()
        .replace(/[ąàáâãäå]/g, 'a')
        .replace(/[ęèéêë]/g, 'e')
        .replace(/[ìíîï]/g, 'i')
        .replace(/[ółòóôõö]/g, 'o')
        .replace(/[ùúûü]/g, 'u')
        .replace(/[ćç]/g, 'c')
        .replace(/[ńñ]/g, 'n')
        .replace(/[śš]/g, 's')
        .replace(/[źżž]/g, 'z')
        .replace(/[łľ]/g, 'l')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .substring(0, 100);
}

export function countWords(text: string): number {
    const stripped = stripHtml(text);
    if (!stripped) return 0;
    return stripped.split(/\s+/).filter(Boolean).length;
}

export function countSentences(text: string): number {
    const stripped = stripHtml(text);
    if (!stripped) return 0;
    return stripped.split(/[.!?]+/).filter((s) => s.trim().length > 0).length;
}

export function countSyllables(word: string): number {
    const w = word.toLowerCase().replace(/[^a-z]/g, '');
    if (w.length <= 3) return 1;
    const vowelGroups = w.match(/[aeiouy]+/g);
    let count = vowelGroups ? vowelGroups.length : 1;
    if (w.endsWith('e') && count > 1) count--;
    if (w.endsWith('le') && w.length > 3 && !/[aeiouy]/.test(w[w.length - 3])) count++;
    return Math.max(1, count);
}

export function calculateFleschKincaid(text: string): number {
    const plain = stripHtml(text);
    const words = plain.split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    const sentenceCount = countSentences(text);
    if (wordCount === 0 || sentenceCount === 0) return 0;

    const totalSyllables = words.reduce((sum, w) => sum + countSyllables(w), 0);
    const score =
        206.835 - 1.015 * (wordCount / sentenceCount) - 84.6 * (totalSyllables / wordCount);
    return Math.max(0, Math.min(100, Math.round(score * 10) / 10));
}

export function getReadabilityLabel(score: number): string {
    if (score >= 80) return 'Very Easy';
    if (score >= 60) return 'Easy';
    if (score >= 40) return 'Standard';
    if (score >= 20) return 'Difficult';
    return 'Very Difficult';
}

export function getReadabilityColor(score: number): string {
    if (score >= 60) return 'text-green-600 dark:text-green-400';
    if (score >= 40) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
}

export function calculateKeywordDensity(text: string, keyword: string): number {
    if (!keyword.trim() || !text.trim()) return 0;
    const plain = stripHtml(text).toLowerCase();
    const kw = keyword.toLowerCase().trim();
    const words = plain.split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    if (wordCount === 0) return 0;

    const regex = new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    const matches = plain.match(regex);
    const kwWordCount = kw.split(/\s+/).length;
    const occurrences = matches ? matches.length : 0;
    return Math.round(((occurrences * kwWordCount) / wordCount) * 10000) / 100;
}

export function suggestKeywordVariations(keyword: string): string[] {
    if (!keyword.trim()) return [];
    const kw = keyword.trim().toLowerCase();
    const words = kw.split(/\s+/);
    const suggestions: string[] = [];

    if (words.length > 1) {
        suggestions.push(words.join(' '));
        suggestions.push(words.reverse().join(' '));
        suggestions.push(`best ${kw}`);
        suggestions.push(`${kw} guide`);
        suggestions.push(`${kw} tips`);
    } else {
        suggestions.push(`${kw}s`);
        suggestions.push(`best ${kw}`);
        suggestions.push(`${kw} treatment`);
        suggestions.push(`${kw} procedure`);
        suggestions.push(`${kw} results`);
    }

    return [...new Set(suggestions)].slice(0, 5);
}

export function calculateSeoScore(values: NewsPostFormValues): SeoScore {
    const items: SeoScoreItem[] = [];
    const { title, content, excerpt, imageUrl, imageAlt, seo } = values;
    const keyword = seo.focusKeyword.toLowerCase().trim();
    const plainContent = stripHtml(content);
    const wordCount = countWords(content);

    // 1. SEO Title
    const seoTitle = seo.seoTitle || title;
    if (seoTitle.length > 0 && seoTitle.length <= 60) {
        const hasKw = keyword && seoTitle.toLowerCase().includes(keyword);
        items.push({
            id: 'seo-title',
            label: 'SEO Title',
            score: hasKw ? 10 : 7,
            maxScore: 10,
            status: hasKw ? 'good' : 'warning',
            suggestion: hasKw
                ? 'SEO title contains focus keyword'
                : 'Include focus keyword in SEO title',
        });
    } else if (seoTitle.length > 60) {
        items.push({
            id: 'seo-title',
            label: 'SEO Title',
            score: 4,
            maxScore: 10,
            status: 'warning',
            suggestion: `SEO title is ${seoTitle.length} chars — trim to 60`,
        });
    } else {
        items.push({
            id: 'seo-title',
            label: 'SEO Title',
            score: 0,
            maxScore: 10,
            status: 'error',
            suggestion: 'Add an SEO title',
        });
    }

    // 2. Meta Description
    const metaDesc = seo.metaDescription || excerpt;
    if (metaDesc.length > 0 && metaDesc.length <= 160) {
        const hasKw = keyword && metaDesc.toLowerCase().includes(keyword);
        items.push({
            id: 'meta-desc',
            label: 'Meta Description',
            score: hasKw ? 10 : 6,
            maxScore: 10,
            status: hasKw ? 'good' : 'warning',
            suggestion: hasKw
                ? 'Meta description contains focus keyword'
                : 'Include focus keyword in meta description',
        });
    } else if (metaDesc.length > 160) {
        items.push({
            id: 'meta-desc',
            label: 'Meta Description',
            score: 4,
            maxScore: 10,
            status: 'warning',
            suggestion: `Meta description is ${metaDesc.length} chars — trim to 160`,
        });
    } else {
        items.push({
            id: 'meta-desc',
            label: 'Meta Description',
            score: 0,
            maxScore: 10,
            status: 'error',
            suggestion: 'Add a meta description',
        });
    }

    // 3. Focus Keyword
    if (keyword) {
        items.push({
            id: 'keyword',
            label: 'Focus Keyword',
            score: 10,
            maxScore: 10,
            status: 'good',
            suggestion: 'Focus keyword is set',
        });
    } else {
        items.push({
            id: 'keyword',
            label: 'Focus Keyword',
            score: 0,
            maxScore: 10,
            status: 'error',
            suggestion: 'Set a focus keyword',
        });
    }

    // 4. Keyword in content
    if (keyword && plainContent) {
        const density = calculateKeywordDensity(content, keyword);
        if (density > 0 && density <= 2) {
            items.push({
                id: 'kw-density',
                label: 'Keyword Density',
                score: 10,
                maxScore: 10,
                status: 'good',
                suggestion: `Keyword density is ${density}% — optimal`,
            });
        } else if (density > 2) {
            items.push({
                id: 'kw-density',
                label: 'Keyword Density',
                score: 4,
                maxScore: 10,
                status: 'warning',
                suggestion: `Keyword density is ${density}% — reduce to avoid stuffing`,
            });
        } else {
            items.push({
                id: 'kw-density',
                label: 'Keyword Density',
                score: 2,
                maxScore: 10,
                status: 'error',
                suggestion: 'Keyword not found in content',
            });
        }
    } else if (!keyword) {
        items.push({
            id: 'kw-density',
            label: 'Keyword Density',
            score: 0,
            maxScore: 10,
            status: 'error',
            suggestion: 'Set a focus keyword first',
        });
    }

    // 5. Content length
    if (wordCount >= 600) {
        items.push({
            id: 'content-length',
            label: 'Content Length',
            score: 10,
            maxScore: 10,
            status: 'good',
            suggestion: `${wordCount} words — meets 600+ requirement`,
        });
    } else if (wordCount > 0) {
        items.push({
            id: 'content-length',
            label: 'Content Length',
            score: 3,
            maxScore: 10,
            status: 'error',
            suggestion: `Only ${wordCount} words — minimum is 600`,
        });
    } else {
        items.push({
            id: 'content-length',
            label: 'Content Length',
            score: 0,
            maxScore: 10,
            status: 'error',
            suggestion: 'Add article content',
        });
    }

    // 6. Slug
    if (values.slug) {
        const hasKw = keyword && values.slug.includes(keyword.replace(/\s+/g, '-'));
        items.push({
            id: 'slug',
            label: 'URL Slug',
            score: hasKw ? 10 : 6,
            maxScore: 10,
            status: hasKw ? 'good' : 'warning',
            suggestion: hasKw ? 'Slug contains focus keyword' : 'Include focus keyword in URL slug',
        });
    } else {
        items.push({
            id: 'slug',
            label: 'URL Slug',
            score: 0,
            maxScore: 10,
            status: 'error',
            suggestion: 'Generate a URL slug',
        });
    }

    // 7. Featured Image
    if (imageUrl) {
        const hasAlt = imageAlt.length > 0;
        const altHasKw = keyword && imageAlt.toLowerCase().includes(keyword);
        items.push({
            id: 'image',
            label: 'Featured Image',
            score: altHasKw ? 10 : hasAlt ? 7 : 4,
            maxScore: 10,
            status: altHasKw ? 'good' : hasAlt ? 'warning' : 'error',
            suggestion: altHasKw
                ? 'Image alt text contains keyword'
                : hasAlt
                  ? 'Add focus keyword to image alt text'
                  : 'Add alt text to featured image',
        });
    } else {
        items.push({
            id: 'image',
            label: 'Featured Image',
            score: 0,
            maxScore: 10,
            status: 'error',
            suggestion: 'Add a featured image',
        });
    }

    // 8. OG Data
    const hasOg =
        seo.ogTitle.length > 0 && seo.ogDescription.length > 0 && seo.ogImageUrl.length > 0;
    items.push({
        id: 'og',
        label: 'Open Graph',
        score: hasOg ? 10 : seo.ogTitle.length > 0 || seo.ogDescription.length > 0 ? 4 : 0,
        maxScore: 10,
        status: hasOg
            ? 'good'
            : seo.ogTitle.length > 0 || seo.ogDescription.length > 0
              ? 'warning'
              : 'error',
        suggestion: hasOg
            ? 'OG title, description and image are set'
            : 'Complete Open Graph title, description and image',
    });

    // 9. Readability
    if (wordCount >= 50) {
        const readability = calculateFleschKincaid(content);
        items.push({
            id: 'readability',
            label: 'Readability',
            score: readability >= 60 ? 10 : readability >= 40 ? 7 : 3,
            maxScore: 10,
            status: readability >= 60 ? 'good' : readability >= 40 ? 'warning' : 'error',
            suggestion: `Flesch-Kincaid score: ${readability} (${getReadabilityLabel(readability)})`,
        });
    }

    // 10. Keyword in first paragraph
    if (keyword && plainContent) {
        const firstParagraph = plainContent.substring(0, 200).toLowerCase();
        const hasKwInIntro = firstParagraph.includes(keyword);
        items.push({
            id: 'kw-intro',
            label: 'Keyword in Introduction',
            score: hasKwInIntro ? 10 : 0,
            maxScore: 10,
            status: hasKwInIntro ? 'good' : 'warning',
            suggestion: hasKwInIntro
                ? 'Focus keyword appears in introduction'
                : 'Add focus keyword to the first paragraph',
        });
    }

    const totalMax = items.reduce((s, i) => s + i.maxScore, 0);
    const totalScore = items.reduce((s, i) => s + i.score, 0);
    const overall = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : 0;

    return { overall, breakdown: items };
}

export function buildKeywordAutofill(input: {
    focusKeyword: string;
    title: string;
    excerpt: string;
    imageUrl?: string;
}): {
    slug: string;
    seoTitle: string;
    metaDescription: string;
    ogTitle: string;
    ogDescription: string;
    ogImageUrl: string;
    twitterTitle: string;
    twitterDescription: string;
    imageAlt: string;
} {
    const keyword = input.focusKeyword.trim();
    const titleBase = input.title.trim();
    const keywordTitle = titleBase.toLowerCase().includes(keyword.toLowerCase())
        ? titleBase
        : `${keyword} - ${titleBase || 'Article'}`;
    const seoTitle = keywordTitle.slice(0, 60);
    const metaDescriptionBase =
        input.excerpt.trim() ||
        `${keyword} guide with key insights, outcomes and practical recommendations.`;
    const metaDescription = metaDescriptionBase.toLowerCase().includes(keyword.toLowerCase())
        ? metaDescriptionBase.slice(0, 160)
        : `${keyword}: ${metaDescriptionBase}`.slice(0, 160);

    return {
        slug: generateSlug(`${keyword} ${titleBase}`),
        seoTitle,
        metaDescription,
        ogTitle: keywordTitle.slice(0, 95),
        ogDescription: metaDescription.slice(0, 200),
        ogImageUrl: input.imageUrl?.trim() ?? '',
        twitterTitle: seoTitle.slice(0, 70),
        twitterDescription: metaDescription.slice(0, 200),
        imageAlt: `${keyword} - featured image`,
    };
}

const REPLACEMENTS: Array<[RegExp, string]> = [
    [/utilize/gi, 'use'],
    [/facilitate/gi, 'help'],
    [/commence/gi, 'start'],
    [/approximately/gi, 'about'],
    [/subsequently/gi, 'then'],
    [/in order to/gi, 'to'],
];

export function improveReadabilityHtml(content: string): string {
    const plain = stripHtml(content);
    if (!plain) return content;

    let normalized = plain;
    for (const [pattern, replacement] of REPLACEMENTS) {
        normalized = normalized.replace(pattern, replacement);
    }

    const sentences = normalized
        .split(/(?<=[.!?])\s+/)
        .map((sentence) => sentence.trim())
        .filter(Boolean)
        .flatMap((sentence) => {
            if (sentence.length <= 160) return [sentence];
            return sentence
                .split(/,\s+/)
                .map((chunk) => chunk.trim())
                .filter(Boolean)
                .map((chunk, index) => (index === 0 ? chunk : `${chunk}.`));
        });

    return sentences.map((sentence) => `<p>${sentence}</p>`).join('\n');
}

export function generateSeoSuggestions(values: NewsPostFormValues): string[] {
    const score = calculateSeoScore(values);
    return score.breakdown.filter((item) => item.status !== 'good').map((item) => item.suggestion);
}
