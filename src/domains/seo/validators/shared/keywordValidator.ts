/**
 * Keyword Validator
 * 
 * Shared validation logic for keyword optimization.
 * Consolidates logic from procedureSeo.ts, news/seo-utils.ts, seoQuality.ts
 * 
 * @module domains/seo/validators/shared
 */

import { ValidationIssue, ExtractedSignals, SeoEngineInput, SEO_LIMITS } from '../../types';

export function validateKeywords(
  input: SeoEngineInput,
  signals: ExtractedSignals
): ValidationIssue | null {
  const { seoKeywords } = input;
  const { keywordDensity, keywordOccurrences } = signals;
  
  // Info: No keywords defined
  if (!seoKeywords || seoKeywords.trim().length === 0) {
    return {
      id: 'keywords-missing',
      code: 'missing_keywords',
      severity: 'info',
      field: 'seoKeywords',
      message: 'No target keywords defined',
      recommendation: 'Add 3-5 relevant keywords to guide content optimization',
      blocksPublish: false,
      evidence: {
        currentValue: 'none',
        expectedValue: '3-5 keywords',
      },
    };
  }
  
  const keywords = seoKeywords.split(',').map(k => k.trim()).filter(Boolean);
  
  // Warning: Too few keywords
  if (keywords.length < SEO_LIMITS.keywords.min) {
    return {
      id: 'keywords-few',
      code: 'too_few_keywords',
      severity: 'warning',
      field: 'seoKeywords',
      message: `Only ${keywords.length} keywords defined (${SEO_LIMITS.keywords.min} min)`,
      recommendation: `Add ${SEO_LIMITS.keywords.min - keywords.length} more relevant keywords`,
      blocksPublish: false,
      evidence: {
        currentValue: keywords.length,
        expectedValue: SEO_LIMITS.keywords.min,
        threshold: SEO_LIMITS.keywords.min,
      },
    };
  }
  
  // Warning: Too many keywords
  if (keywords.length > SEO_LIMITS.keywords.max) {
    return {
      id: 'keywords-many',
      code: 'too_many_keywords',
      severity: 'warning',
      field: 'seoKeywords',
      message: `${keywords.length} keywords defined (${SEO_LIMITS.keywords.max} max)`,
      recommendation: 'Focus on 5-10 most important keywords',
      blocksPublish: false,
      evidence: {
        currentValue: keywords.length,
        expectedValue: SEO_LIMITS.keywords.max,
        threshold: SEO_LIMITS.keywords.max,
      },
    };
  }
  
  // Critical: Keyword stuffing
  if (keywordDensity > SEO_LIMITS.keywordDensity.max) {
    return {
      id: 'keywords-stuffing',
      code: 'keyword_stuffing',
      severity: 'critical',
      field: 'content',
      message: `Keyword density too high (${keywordDensity.toFixed(1)}%)`,
      recommendation: 'Reduce keyword usage to avoid search engine penalties',
      blocksPublish: true,
      evidence: {
        currentValue: keywordDensity,
        expectedValue: SEO_LIMITS.keywordDensity.max,
        threshold: SEO_LIMITS.keywordDensity.max,
      },
    };
  }
  
  // Warning: Low density
  if (keywordDensity > 0 && keywordDensity < SEO_LIMITS.keywordDensity.min) {
    return {
      id: 'keywords-low-density',
      code: 'low_keyword_density',
      severity: 'warning',
      field: 'content',
      message: `Keyword density low (${keywordDensity.toFixed(1)}%)`,
      recommendation: 'Increase natural keyword usage in content',
      blocksPublish: false,
      evidence: {
        currentValue: keywordDensity,
        expectedValue: SEO_LIMITS.keywordDensity.optimal,
        threshold: SEO_LIMITS.keywordDensity.min,
      },
    };
  }
  
  // Check which keywords are missing from content
  const contentLower = input.content.toLowerCase();
  const missingKeywords = keywords.filter(kw => 
    !contentLower.includes(kw.toLowerCase())
  );
  
  if (missingKeywords.length > 0 && missingKeywords.length < keywords.length) {
    return {
      id: 'keywords-missing-in-content',
      code: 'keywords_not_in_content',
      severity: 'warning',
      field: 'content',
      message: `${missingKeywords.length} keywords not found in content`,
      recommendation: `Include: ${missingKeywords.slice(0, 2).join(', ')}`,
      blocksPublish: false,
      evidence: {
        currentValue: missingKeywords,
        expectedValue: 'All keywords in content',
      },
    };
  }
  
  return null;
}

export function scoreKeywords(signals: ExtractedSignals): number {
  const { keywordDensity } = signals;
  
  if (keywordDensity === 0) return 50;
  if (keywordDensity < SEO_LIMITS.keywordDensity.min) return 60;
  if (keywordDensity > SEO_LIMITS.keywordDensity.max) return 40;
  if (keywordDensity >= SEO_LIMITS.keywordDensity.optimal - 0.5 && 
      keywordDensity <= SEO_LIMITS.keywordDensity.optimal + 0.5) return 100;
  return 80;
}

export function calculateKeywordDensity(text: string, keywords: string): number {
  if (!text || !keywords) return 0;
  
  const keywordList = keywords
    .toLowerCase()
    .split(',')
    .map(k => k.trim())
    .filter(Boolean);
  
  if (keywordList.length === 0) return 0;
  
  const textLower = text.toLowerCase();
  const words = textLower.split(/\s+/).filter(w => w.length > 0);
  
  if (words.length === 0) return 0;
  
  let occurrences = 0;
  for (const keyword of keywordList) {
    const regex = new RegExp(keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    const matches = textLower.match(regex);
    if (matches) occurrences += matches.length;
  }
  
  return (occurrences / words.length) * 100;
}

export function countKeywordOccurrences(
  text: string, 
  keywords: string
): Record<string, number> {
  const result: Record<string, number> = {};
  
  if (!text || !keywords) return result;
  
  const keywordList = keywords
    .toLowerCase()
    .split(',')
    .map(k => k.trim())
    .filter(Boolean);
  
  const textLower = text.toLowerCase();
  
  for (const keyword of keywordList) {
    const regex = new RegExp(keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    const matches = textLower.match(regex);
    result[keyword] = matches ? matches.length : 0;
  }
  
  return result;
}
