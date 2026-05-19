/**
 * Staff Adapter
 * 
 * Transforms staff/physician entity data into canonical SEO engine input.
 * 
 * @module domains/seo/engine/adapters
 */

import type { SeoEngineInput, StaffTypeData, SeoEngineProfile } from '../../types';
import { getProfile } from '../../profiles';
import { generateSlug } from '../../validators/shared';

export interface StaffInput {
  id: number;
  name: string;
  slug?: string;
  title?: string;
  specialization?: string;
  bio?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  canonicalUrl?: string;
  ogTitle?: string;
  ogDescription?: string;
  photoUrl?: string;
  photoAlt?: string;
  schemaMarkup?: unknown;
  locales?: string[];
}

export function staffAdapter(
  input: StaffInput,
  locale: string = 'pl'
): SeoEngineInput {
  const fullContent = [
    input.bio,
    input.specialization,
    input.title,
  ].filter(Boolean).join(' ');
  
  const slug = input.slug || generateSlug(input.name);
  
  const typeData: StaffTypeData = {
    type: 'staff',
    specialization: input.specialization,
    title: input.title,
    bio: input.bio,
  };
  
  const profile = getProfile('staff');
  
  return {
    metaTitle: input.seoTitle || `${input.name} — ${input.title || 'Lekarz'}`,
    metaDescription: input.seoDescription || input.bio || '',
    seoKeywords: input.seoKeywords || [
      input.name,
      input.specialization,
      input.title,
      'lekarz',
      'Art Medical Center',
    ].filter(Boolean).join(', '),
    slug,
    canonicalUrl: input.canonicalUrl || `/zespol/${slug}`,
    ogTitle: input.ogTitle || input.seoTitle || input.name,
    ogDescription: input.ogDescription || input.seoDescription || input.bio || '',
    ogImageUrl: input.photoUrl,
    h1: input.name,
    content: fullContent,
    hasImage: !!input.photoUrl,
    imageAlt: input.photoAlt || `Zdjęcie ${input.name}`,
    schemaMarkup: input.schemaMarkup,
    expectedSchemaTypes: ['Physician', 'Person'],
    locales: input.locales || ['pl', 'en', 'de'],
    typeData,
    profile,
    source: {
      entityId: input.id,
      entityType: 'staff',
      locale,
    },
  };
}
