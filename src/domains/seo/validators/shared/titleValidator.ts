/**
 * Title Validator
 * 
 * Shared validation logic for SEO meta titles across all content types.
 * Consolidates logic from procedureSeo.ts, staffSeo.ts, news/seo-utils.ts
 * 
 * @module domains/seo/validators/shared
 */

import { ValidationIssue, ExtractedSignals, SeoEngineInput, SEO_LIMITS } from '../../types';

export function validateTitle(
  input: SeoEngineInput,
  signals: ExtractedSignals
): ValidationIssue | null {
  const { metaTitle } = input;
  const length = signals.titleLength;
  
  // Critical: Missing title
  if (!metaTitle || length === 0) {
    return {
      id: 'title-missing',
      code: 'missing_meta_title',
      severity: 'critical',
      field: 'metaTitle',
      message: 'Meta title is required',
      recommendation: 'Add a descriptive meta title (50-60 characters)',
      blocksPublish: true,
      evidence: {
        currentValue: metaTitle,
        expectedValue: '50-60 character descriptive title',
      },
    };
  }
  
  // Warning: Too short
  if (length < SEO_LIMITS.title.min) {
    return {
      id: 'title-short',
      code: 'meta_title_too_short',
      severity: 'warning',
      field: 'metaTitle',
      message: `Meta title is too short (${length}/${SEO_LIMITS.title.min} min)`,
      recommendation: `Expand to at least ${SEO_LIMITS.title.optimal} characters for better visibility in search results`,
      blocksPublish: false,
      evidence: {
        currentValue: length,
        expectedValue: SEO_LIMITS.title.optimal,
        threshold: SEO_LIMITS.title.min,
      },
    };
  }
  
  // Warning: Too long (will be truncated in SERP)
  if (length > SEO_LIMITS.title.max) {
    return {
      id: 'title-long',
      code: 'meta_title_too_long',
      severity: 'warning',
      field: 'metaTitle',
      message: `Meta title may be truncated (${length}/${SEO_LIMITS.title.max} max)`,
      recommendation: 'Shorten to 50-60 characters to prevent truncation in search results',
      blocksPublish: false,
      evidence: {
        currentValue: length,
        expectedValue: SEO_LIMITS.title.max,
        threshold: SEO_LIMITS.title.max,
      },
    };
  }
  
  // Info: Could be optimized
  if (length < SEO_LIMITS.title.optimal) {
    return {
      id: 'title-suboptimal',
      code: 'meta_title_suboptimal',
      severity: 'info',
      field: 'metaTitle',
      message: `Meta title is acceptable but could be longer (${length}/${SEO_LIMITS.title.optimal} optimal)`,
      recommendation: 'Consider expanding to 50-60 characters for optimal SERP display',
      blocksPublish: false,
      evidence: {
        currentValue: length,
        expectedValue: SEO_LIMITS.title.optimal,
      },
    };
  }
  
  // Check for keyword stuffing (multiple pipes or dashes)
  const separatorCount = (metaTitle.match(/[|\-]/g) || []).length;
  if (separatorCount > 2) {
    return {
      id: 'title-stuffing',
      code: 'meta_title_keyword_stuffing',
      severity: 'warning',
      field: 'metaTitle',
      message: 'Meta title may contain keyword stuffing',
      recommendation: 'Use natural language with 1-2 relevant keywords maximum',
      blocksPublish: false,
      evidence: {
        currentValue: separatorCount,
        expectedValue: '<= 2 separators',
      },
    };
  }
  
  return null;
}

export function scoreTitle(signals: ExtractedSignals): number {
  const length = signals.titleLength;
  
  if (length === 0) return 0;
  if (length < SEO_LIMITS.title.min) return 30;
  if (length > SEO_LIMITS.title.max) return 50;
  if (length >= SEO_LIMITS.title.optimal && length <= SEO_LIMITS.title.max) return 100;
  return 75;
}
