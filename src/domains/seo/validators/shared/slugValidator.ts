/**
 * Slug Validator
 * 
 * Shared validation logic for URL slugs.
 * Consolidates logic from procedureSeo.ts, seoValidation.ts, seoSentinel.ts
 * 
 * @module domains/seo/validators/shared
 */

import { ValidationIssue, ExtractedSignals, SeoEngineInput, SEO_LIMITS } from '../../types';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const POLISH_CHAR_MAP: Record<string, string> = {
  'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n',
  'ó': 'o', 'ś': 's', 'ź': 'z', 'ż': 'z',
  'Ą': 'A', 'Ć': 'C', 'Ę': 'E', 'Ł': 'L', 'Ń': 'N',
  'Ó': 'O', 'Ś': 'S', 'Ź': 'Z', 'Ż': 'Z',
};

export function validateSlug(
  input: SeoEngineInput,
  signals: ExtractedSignals
): ValidationIssue | null {
  const { slug } = input;
  const length = signals.slugLength;
  
  // Critical: Missing slug
  if (!slug || length === 0) {
    return {
      id: 'slug-missing',
      code: 'missing_slug',
      severity: 'critical',
      field: 'slug',
      message: 'URL slug is required',
      recommendation: 'Generate a URL-friendly slug from the content title',
      blocksPublish: true,
      autoFixable: true,
      fixAction: 'generate-from-title',
      evidence: {
        currentValue: slug,
        expectedValue: 'lowercase-words-separated-by-hyphens',
      },
    };
  }
  
  // Critical: Invalid format
  if (!SLUG_REGEX.test(slug)) {
    const issues: string[] = [];
    if (/[A-Z]/.test(slug)) issues.push('contains uppercase');
    if (/[ ]/.test(slug)) issues.push('contains spaces');
    if (/[_]/.test(slug)) issues.push('contains underscores');
    if (/[^a-z0-9\-]/.test(slug)) issues.push('contains special characters');
    
    return {
      id: 'slug-invalid',
      code: 'invalid_slug_format',
      severity: 'critical',
      field: 'slug',
      message: `URL slug has invalid format: ${issues.join(', ')}`,
      recommendation: 'Use only lowercase letters, numbers, and hyphens',
      blocksPublish: true,
      autoFixable: true,
      fixAction: 'normalize-slug',
      evidence: {
        currentValue: slug,
        expectedValue: 'lowercase-with-hyphens-only',
      },
    };
  }
  
  // Warning: Too short
  if (length < SEO_LIMITS.slug.min) {
    return {
      id: 'slug-short',
      code: 'slug_too_short',
      severity: 'warning',
      field: 'slug',
      message: `URL slug is very short (${length} chars)`,
      recommendation: 'Use a more descriptive slug (3+ words) for better SEO',
      blocksPublish: false,
      evidence: {
        currentValue: length,
        expectedValue: SEO_LIMITS.slug.min,
      },
    };
  }
  
  // Warning: Too long
  if (length > SEO_LIMITS.slug.max) {
    return {
      id: 'slug-long',
      code: 'slug_too_long',
      severity: 'warning',
      field: 'slug',
      message: `URL slug is very long (${length}/${SEO_LIMITS.slug.max} chars)`,
      recommendation: 'Shorten the slug to improve readability and shareability',
      blocksPublish: false,
      evidence: {
        currentValue: length,
        expectedValue: SEO_LIMITS.slug.max,
      },
    };
  }
  
  // Info: Double hyphens
  if (slug.includes('--')) {
    return {
      id: 'slug-double-hyphen',
      code: 'slug_double_hyphen',
      severity: 'info',
      field: 'slug',
      message: 'URL slug contains double hyphens',
      recommendation: 'Remove duplicate hyphens for cleaner URLs',
      blocksPublish: false,
      autoFixable: true,
      fixAction: 'remove-double-hyphens',
      evidence: {
        currentValue: slug,
        expectedValue: slug.replace(/--+/g, '-'),
      },
    };
  }
  
  // Info: Trailing hyphen
  if (slug.endsWith('-')) {
    return {
      id: 'slug-trailing-hyphen',
      code: 'slug_trailing_hyphen',
      severity: 'info',
      field: 'slug',
      message: 'URL slug ends with a hyphen',
      recommendation: 'Remove trailing hyphen',
      blocksPublish: false,
      autoFixable: true,
      fixAction: 'trim-trailing-hyphen',
      evidence: {
        currentValue: slug,
        expectedValue: 'Slug without trailing hyphen',
      },
    };
  }
  
  return null;
}

export function scoreSlug(signals: ExtractedSignals): number {
  const length = signals.slugLength;
  
  if (length === 0) return 0;
  if (length < SEO_LIMITS.slug.min) return 40;
  if (length > SEO_LIMITS.slug.max) return 60;
  return 100;
}

export function generateSlug(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-zA-Z0-9\-]/g, '')
    .toLowerCase()
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, SEO_LIMITS.slug.max);
}

export function transliteratePolish(text: string): string {
  return text
    .split('')
    .map(char => POLISH_CHAR_MAP[char] || char)
    .join('');
}
