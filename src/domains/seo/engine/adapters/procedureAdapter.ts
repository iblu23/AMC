/**
 * Procedure Adapter
 * 
 * Transforms procedure entity data into canonical SEO engine input.
 * 
 * @module domains/seo/engine/adapters
 */

import type { SeoEngineInput, ProcedureTypeData, SeoEngineProfile } from '../../types';
import { getProfile } from '../../profiles';
import { generateSlug } from '../../validators/shared';

export interface ProcedureInput {
  id: number;
  name: string;
  slug?: string;
  description?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  canonicalUrl?: string;
  ogTitle?: string;
  ogDescription?: string;
  imageUrl?: string;
  imageAlt?: string;
  schemaMarkup?: unknown;
  treatment?: {
    about_procedure?: string;
    indications?: string;
    effects?: string;
    preparation?: string;
    aftercare?: string;
  };
  faqModule?: Array<{ question: string; answer: string }>;
  physicianIds?: number[];
  locales?: string[];
}

export function procedureAdapter(
  input: ProcedureInput,
  locale: string = 'pl'
): SeoEngineInput {
  // Extract full text from all content fields
  const textFragments = [
    input.description,
    input.treatment?.about_procedure,
    input.treatment?.indications,
    input.treatment?.effects,
    input.treatment?.preparation,
    input.treatment?.aftercare,
    ...(input.faqModule?.map(faq => `${faq.question} ${faq.answer}`) || []),
  ].filter(Boolean);
  
  const fullContent = textFragments.join(' ');
  const slug = input.slug || generateSlug(input.name);
  
  const typeData: ProcedureTypeData = {
    type: 'procedure',
    treatment: input.treatment,
    hasFaq: (input.faqModule?.length || 0) > 0,
    faqModule: input.faqModule,
    physicianIds: input.physicianIds,
  };
  
  const profile = getProfile('procedure');
  
  return {
    metaTitle: input.seoTitle || input.name,
    metaDescription: input.seoDescription || input.description || '',
    seoKeywords: input.seoKeywords || '',
    slug,
    canonicalUrl: input.canonicalUrl || `/zabiegi/${slug}`,
    ogTitle: input.ogTitle || input.seoTitle || input.name,
    ogDescription: input.ogDescription || input.seoDescription || '',
    ogImageUrl: input.imageUrl,
    h1: input.name,
    content: fullContent,
    hasImage: !!input.imageUrl,
    imageAlt: input.imageAlt,
    schemaMarkup: input.schemaMarkup,
    expectedSchemaTypes: ['MedicalProcedure', 'FAQPage'],
    locales: input.locales || ['pl', 'en', 'de'],
    typeData,
    profile,
    source: {
      entityId: input.id,
      entityType: 'procedure',
      locale,
    },
  };
}
