/**
 * Readability Validator
 * 
 * Shared validation logic for content readability.
 * Implements Flesch-Kincaid inspired scoring for Polish/English content.
 * Consolidates logic from procedureSeo.ts, news/seo-utils.ts, seoQuality.ts
 * 
 * @module domains/seo/validators/shared
 */

import { ValidationIssue, ExtractedSignals, SeoEngineInput } from '../../types';

export function validateReadability(
  input: SeoEngineInput,
  signals: ExtractedSignals
): ValidationIssue | null {
  const { wordCount, avgSentenceLength, longWordRatio } = signals;
  
  // Critical: No content
  if (wordCount === 0) {
    return {
      id: 'readability-no-content',
      code: 'missing_content',
      severity: 'critical',
      field: 'content',
      message: 'No content to analyze',
      recommendation: 'Add substantial content for SEO and user value',
      blocksPublish: true,
      evidence: {
        currentValue: 0,
        expectedValue: '300+ words',
      },
    };
  }
  
  // Warning: Very short content
  if (wordCount < 100) {
    return {
      id: 'readability-too-short',
      code: 'content_too_short',
      severity: 'warning',
      field: 'content',
      message: `Content is very short (${wordCount} words)`,
      recommendation: 'Expand to at least 300 words for medical/procedure content',
      blocksPublish: false,
      evidence: {
        currentValue: wordCount,
        expectedValue: 300,
        threshold: 100,
      },
    };
  }
  
  // Calculate readability score
  const readabilityScore = calculateReadabilityScore(signals);
  
  // Warning: Poor readability
  if (readabilityScore < 40) {
    return {
      id: 'readability-poor',
      code: 'poor_readability',
      severity: 'warning',
      field: 'content',
      message: 'Content may be difficult to read',
      recommendation: 'Shorten sentences and use simpler words',
      blocksPublish: false,
      evidence: {
        currentValue: readabilityScore,
        expectedValue: '>= 60',
        threshold: 40,
      },
    };
  }
  
  // Info: Could be improved
  if (readabilityScore < 60) {
    return {
      id: 'readability-fair',
      code: 'fair_readability',
      severity: 'info',
      field: 'content',
      message: 'Readability is acceptable but could be improved',
      recommendation: 'Consider breaking up long sentences',
      blocksPublish: false,
      evidence: {
        currentValue: readabilityScore,
        expectedValue: '>= 60',
      },
    };
  }
  
  return null;
}

export function scoreReadability(signals: ExtractedSignals): number {
  const { wordCount, avgSentenceLength, longWordRatio } = signals;
  
  if (wordCount === 0) return 0;
  if (wordCount < 50) return 30;
  
  let score = 100;
  
  // Penalize long sentences
  if (avgSentenceLength > 30) score -= 30;
  else if (avgSentenceLength > 25) score -= 20;
  else if (avgSentenceLength > 20) score -= 10;
  
  // Penalize complex words
  if (longWordRatio > 0.3) score -= 20;
  else if (longWordRatio > 0.25) score -= 15;
  else if (longWordRatio > 0.2) score -= 10;
  
  // Penalize very short content
  if (wordCount < 100) score -= 15;
  else if (wordCount < 200) score -= 5;
  
  return Math.max(0, Math.min(100, score));
}

function calculateReadabilityScore(signals: ExtractedSignals): number {
  return scoreReadability(signals);
}

// Text analysis utilities
export function countWords(text: string): number {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter(w => w.length > 0).length;
}

export function countSentences(text: string): number {
  if (!text) return 0;
  return text.split(/[.!?]+/).filter(s => s.trim().length > 0).length;
}

export function calculateAvgSentenceLength(text: string): number {
  const words = countWords(text);
  const sentences = countSentences(text);
  return sentences > 0 ? words / sentences : 0;
}

export function calculateLongWordRatio(text: string): number {
  if (!text) return 0;
  const words = text.toLowerCase().split(/\s+/).filter(w => w.length > 0);
  if (words.length === 0) return 0;
  const longWords = words.filter(w => w.length > 6).length;
  return longWords / words.length;
}

export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
