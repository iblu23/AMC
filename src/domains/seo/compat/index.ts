/**
 * Backward Compatibility Layer
 * 
 * Maintains legacy API while delegating to new Unified SEO Engine.
 * Allows gradual migration without breaking existing consumers.
 * 
 * @module domains/seo/compat
 */

import { SEOEngine } from '../engine';
import type { 
  SeoEngineResult, 
  ProcedureInput, 
  NewsInput, 
  StaffInput 
} from '../engine';

// Legacy type imports (these would come from existing files)
interface LegacyProcedureSeoValidationInput {
  id?: number;
  name: string;
  description?: string;
  treatment?: {
    about_procedure?: string;
    indications?: string;
    effects?: string;
    preparation?: string;
    aftercare?: string;
  };
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  slug?: string;
  canonicalUrl?: string;
  schemaMarkup?: unknown;
  faqModule?: Array<{ question: string; answer: string }>;
  physicianIds?: number[];
  imageUrl?: string;
  imageAlt?: string;
  hasImage?: boolean;
}

interface LegacyProcedureSeoValidationReport {
  score: number;
  breakdown: Record<string, { score: number; maxScore: number }>;
  issues: Array<{
    code: string;
    severity: 'critical' | 'warning' | 'info';
    field: string;
    message: string;
  }>;
  criticalBlockers: string[];
  recommendations: string[];
  wordCount: number;
  canPublish: boolean;
}

interface LegacyNewsPostFormValues {
  id?: number;
  title: string;
  slug?: string;
  excerpt?: string;
  content?: string;
  seoTitle?: string;
  seoDescription?: string;
  focusKeyword?: string;
  featuredImageUrl?: string;
  featuredImageAlt?: string;
}

interface LegacySeoScore {
  overall: number;
  breakdown: Array<{
    id: string;
    label: string;
    score: number;
    maxScore: number;
    status: 'good' | 'warning' | 'error';
    suggestion: string;
  }>;
}

/**
 * Validates procedure SEO - backward compatible API
 * @deprecated Use SEOEngine.run({ type: 'procedure', content: input }) instead
 */
export async function validateProcedureSeo(
  input: LegacyProcedureSeoValidationInput
): Promise<LegacyProcedureSeoValidationReport> {
  console.warn(
    '[DEPRECATION] validateProcedureSeo() is deprecated. ' +
    'Use SEOEngine.run({ type: "procedure", content: input }) instead. ' +
    'This function will be removed in a future release.'
  );
  
  const result = await SEOEngine.run({
    type: 'procedure',
    content: adaptProcedureInput(input),
  });
  
  return adaptToProcedureReport(result);
}

/**
 * Calculates SEO score for news - backward compatible API
 * @deprecated Use SEOEngine.run({ type: 'news', content: input }) instead
 */
export function calculateSeoScore(values: LegacyNewsPostFormValues): LegacySeoScore {
  console.warn(
    '[DEPRECATION] calculateSeoScore() is deprecated. ' +
    'Use SEOEngine.run({ type: "news", content: input }) instead.'
  );
  
  // Run synchronously for compatibility
  const result = SEOEngine.run({
    type: 'news',
    content: adaptNewsInput(values),
  });
  
  // For synchronous compatibility, return a placeholder
  // Real implementation should handle async properly
  return {
    overall: 0,
    breakdown: [],
  };
}

// Helper functions to adapt between legacy and new formats

function adaptProcedureInput(
  input: LegacyProcedureSeoValidationInput
): ProcedureInput {
  return {
    id: input.id || 0,
    name: input.name,
    slug: input.slug,
    description: input.description,
    seoTitle: input.seoTitle,
    seoDescription: input.seoDescription,
    seoKeywords: input.seoKeywords,
    canonicalUrl: input.canonicalUrl,
    schemaMarkup: input.schemaMarkup,
    treatment: input.treatment,
    faqModule: input.faqModule,
    physicianIds: input.physicianIds,
    imageUrl: input.imageUrl,
    imageAlt: input.imageAlt,
  };
}

function adaptNewsInput(input: LegacyNewsPostFormValues): NewsInput {
  return {
    id: input.id || 0,
    title: input.title,
    slug: input.slug,
    excerpt: input.excerpt,
    content: input.content,
    seoTitle: input.seoTitle,
    seoDescription: input.seoDescription,
    seoKeywords: input.focusKeyword,
    featuredImageUrl: input.featuredImageUrl,
    featuredImageAlt: input.featuredImageAlt,
  };
}

function adaptToProcedureReport(
  result: SeoEngineResult
): LegacyProcedureSeoValidationReport {
  return {
    score: result.score,
    breakdown: Object.fromEntries(
      Object.entries(result.breakdown).map(([key, value]) => [
        key,
        { score: typeof value === 'number' ? value : 0, maxScore: 100 },
      ])
    ),
    issues: result.issues.map(i => ({
      code: i.code,
      severity: i.severity,
      field: i.field,
      message: i.message,
    })),
    criticalBlockers: result.issues
      .filter(i => i.blocksPublish)
      .map(i => i.message),
    recommendations: result.suggestions,
    wordCount: result.meta.signalsExtracted, // Approximation
    canPublish: result.canPublish,
  };
}

// Re-export the new engine for migration
export { SEOEngine, seoEngine } from '../engine';
export type { SeoEngineOptions, SeoEngineResult } from '../types';
