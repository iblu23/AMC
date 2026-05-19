/**
 * Description Validator
 * 
 * Shared validation logic for SEO meta descriptions.
 * Consolidates logic from multiple legacy files.
 * 
 * @module domains/seo/validators/shared
 */

import { ValidationIssue, ExtractedSignals, SeoEngineInput, SEO_LIMITS } from '../../types';

export function validateDescription(
  input: SeoEngineInput,
  signals: ExtractedSignals
): ValidationIssue | null {
  const { metaDescription } = input;
  const length = signals.descriptionLength;
  
  // Critical: Missing description
  if (!metaDescription || length === 0) {
    return {
      id: 'description-missing',
      code: 'missing_meta_description',
      severity: 'critical',
      field: 'metaDescription',
      message: 'Meta description is required',
      recommendation: 'Add a compelling meta description (150-160 characters)',
      blocksPublish: true,
      evidence: {
        currentValue: metaDescription,
        expectedValue: '150-160 character compelling description',
      },
    };
  }
  
  // Warning: Too short
  if (length < SEO_LIMITS.description.min) {
    return {
      id: 'description-short',
      code: 'meta_description_too_short',
      severity: 'warning',
      field: 'metaDescription',
      message: `Meta description is too short (${length}/${SEO_LIMITS.description.min} min)`,
      recommendation: `Expand to ${SEO_LIMITS.description.optimal}+ characters for better search visibility`,
      blocksPublish: false,
      evidence: {
        currentValue: length,
        expectedValue: SEO_LIMITS.description.optimal,
        threshold: SEO_LIMITS.description.min,
      },
    };
  }
  
  // Warning: Too long
  if (length > SEO_LIMITS.description.max) {
    return {
      id: 'description-long',
      code: 'meta_description_too_long',
      severity: 'warning',
      field: 'metaDescription',
      message: `Meta description will be truncated (${length}/${SEO_LIMITS.description.max} max)`,
      recommendation: 'Shorten to 150-160 characters for optimal display',
      blocksPublish: false,
      evidence: {
        currentValue: length,
        expectedValue: SEO_LIMITS.description.max,
        threshold: SEO_LIMITS.description.max,
      },
    };
  }
  
  // Check for duplicate content indicator
  if (metaDescription.toLowerCase().includes('lorem ipsum')) {
    return {
      id: 'description-placeholder',
      code: 'meta_description_placeholder',
      severity: 'critical',
      field: 'metaDescription',
      message: 'Meta description contains placeholder text',
      recommendation: 'Replace placeholder text with actual content description',
      blocksPublish: true,
      evidence: {
        currentValue: 'Contains "lorem ipsum"',
        expectedValue: 'Original, relevant description',
      },
    };
  }
  
  // Check keyword presence (if keywords provided)
  const keywords = input.seoKeywords?.toLowerCase().split(',').map(k => k.trim()).filter(Boolean) || [];
  const descLower = metaDescription.toLowerCase();
  const hasKeyword = keywords.some(kw => descLower.includes(kw));
  
  if (keywords.length > 0 && !hasKeyword) {
    return {
      id: 'description-no-keyword',
      code: 'meta_description_no_keyword',
      severity: 'warning',
      field: 'metaDescription',
      message: 'Meta description does not contain target keywords',
      recommendation: `Include one of: ${keywords.slice(0, 3).join(', ')}`,
      blocksPublish: false,
      evidence: {
        currentValue: 'No keywords found',
        expectedValue: keywords.slice(0, 3),
      },
    };
  }
  
  return null;
}

export function scoreDescription(signals: ExtractedSignals): number {
  const length = signals.descriptionLength;
  
  if (length === 0) return 0;
  if (length < SEO_LIMITS.description.min) return 30;
  if (length > SEO_LIMITS.description.max) return 50;
  if (length >= SEO_LIMITS.description.optimal && length <= SEO_LIMITS.description.max) return 100;
  return 75;
}
