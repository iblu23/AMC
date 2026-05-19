/**
 * Score Calculation Pipeline Stage
 * 
 * Calculates weighted SEO score from signals and issues.
 * 
 * @module domains/seo/engine/pipeline
 */

import type { SeoEngineInput, ExtractedSignals, ValidationIssue, ScoreResult } from '../../types';
import {
  scoreTitle,
  scoreDescription,
  scoreSlug,
  scoreReadability,
  scoreKeywords,
} from '../../validators/shared';

export function calculateScore(
  input: SeoEngineInput,
  signals: ExtractedSignals,
  issues: ValidationIssue[]
): ScoreResult {
  const { profile } = input;
  const { weights, thresholds } = profile;
  
  // Calculate dimension scores
  const dimensionScores: Record<string, number> = {
    metaTitle: scoreTitle(signals),
    metaDescription: scoreDescription(signals),
    slug: scoreSlug(signals),
    readability: scoreReadability(signals),
    keywordOptimization: scoreKeywords(signals),
    schema: signals.schemaCompleteness,
    h1: input.h1 ? 100 : 0,
    imageAlt: signals.hasImage ? (signals.hasImageAlt ? 100 : 30) : 50,
    canonical: signals.hasCanonical ? 100 : 30,
    contentQuality: calculateContentQualityScore(signals),
    // Type-specific dimensions
    ...(input.profile.id === 'procedure' && {
      faqCompleteness: signals.faqCompleteness || 0,
      physicianAssociation: signals.hasPhysicianAssociation ? 100 : 0,
    }),
  };
  
  // Calculate weighted sum
  let weightedSum = 0;
  let totalWeight = 0;
  
  for (const [dimension, weight] of Object.entries(weights)) {
    const score = dimensionScores[dimension] ?? 50;
    weightedSum += score * weight;
    totalWeight += weight;
  }
  
  const rawScore = totalWeight > 0 ? weightedSum / totalWeight : 0;
  
  // Apply penalties for critical/warning issues
  const penalty = calculateIssuePenalty(issues, profile.riskLevel);
  
  const finalScore = Math.max(0, Math.min(100, Math.round(rawScore - penalty)));
  
  return {
    overall: finalScore,
    tier: getScoreTier(finalScore, thresholds),
    dimensionScores,
    penalty,
  };
}

function calculateContentQualityScore(signals: ExtractedSignals): number {
  const { wordCount, headingStructure, internalLinks } = signals;
  
  let score = 50;
  
  // Word count scoring
  if (wordCount >= 800) score += 25;
  else if (wordCount >= 500) score += 15;
  else if (wordCount >= 300) score += 5;
  else if (wordCount < 100) score -= 20;
  
  // Heading structure
  if (headingStructure.h2 > 0) score += 10;
  if (headingStructure.h3 > 0) score += 5;
  
  // Internal linking
  if (internalLinks >= 3) score += 10;
  else if (internalLinks >= 1) score += 5;
  
  return Math.min(100, Math.max(0, score));
}

function calculateIssuePenalty(issues: ValidationIssue[], riskLevel: string): number {
  let penalty = 0;
  
  const criticalCount = issues.filter(i => i.severity === 'critical').length;
  const warningCount = issues.filter(i => i.severity === 'warning').length;
  
  // Base penalties
  penalty += criticalCount * 15;
  penalty += warningCount * 5;
  
  // Additional penalty for blocking issues
  const blockingCount = issues.filter(i => i.blocksPublish).length;
  if (blockingCount > 0) {
    penalty += blockingCount * 10;
  }
  
  // Risk-level multipliers
  if (riskLevel === 'high') {
    // Stricter penalties for medical content
    penalty *= 1.2;
  }
  
  // Cap penalty at 50 points
  return Math.min(50, penalty);
}

function getScoreTier(
  score: number,
  thresholds: { green: number; yellow: number; publish: number }
): ScoreResult['tier'] {
  if (score >= thresholds.green) return 'excellent';
  if (score >= thresholds.yellow) return 'good';
  if (score >= thresholds.publish - 20) return 'fair';
  if (score >= 30) return 'poor';
  return 'critical';
}
