/**
 * News Adapter
 * 
 * Transforms news/article entity data into canonical SEO engine input.
 * 
 * @module domains/seo/engine/adapters
 */

import type { SeoEngineInput, NewsTypeData, SeoEngineProfile } from '../../types';
import { getProfile } from '../../profiles';
import { generateSlug } from '../../validators/shared';

export interface NewsInput {
  id: number;
  title: string;
  slug?: string;
  excerpt?: string;
  content?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  canonicalUrl?: string;
  ogTitle?: string;
  ogDescription?: string;
  featuredImageUrl?: string;
  featuredImageAlt?: string;
  schemaMarkup?: unknown;
  publishDate?: string;
  category?: string;
  authorId?: number;
  authorName?: string;
  locales?: string[];
}

export function newsAdapter(
  input: NewsInput,
  locale: string = 'pl'
): SeoEngineInput {
  const textFragments = [
    input.excerpt,
    input.content,
  ].filter(Boolean);
  
  const fullContent = textFragments.join(' ');
  const slug = input.slug || generateSlug(input.title);
  
  const typeData: NewsTypeData = {
    type: 'news',
    publishDate: input.publishDate,
    category: input.category,
    authorId: input.authorId,
  };
  
  const profile = getProfile('news');
  
  return {
    metaTitle: input.seoTitle || input.title,
    metaDescription: input.seoDescription || input.excerpt || '',
    seoKeywords: input.seoKeywords || '',
    slug,
    canonicalUrl: input.canonicalUrl || `/aktualnosci/${slug}`,
    ogTitle: input.ogTitle || input.seoTitle || input.title,
    ogDescription: input.ogDescription || input.seoDescription || input.excerpt || '',
    ogImageUrl: input.featuredImageUrl,
    h1: input.title,
    content: fullContent,
    hasImage: !!input.featuredImageUrl,
    imageAlt: input.featuredImageAlt,
    schemaMarkup: input.schemaMarkup,
    expectedSchemaTypes: ['NewsArticle', 'Article'],
    locales: input.locales || ['pl', 'en', 'de'],
    typeData,
    profile,
    source: {
      entityId: input.id,
      entityType: 'news',
      locale,
    },
  };
}
