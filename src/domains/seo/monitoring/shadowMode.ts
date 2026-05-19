/**
 * Shadow Mode Monitoring
 * 
 * Compares old vs new SEO engine results during migration.
 * Logs divergences for analysis without affecting production.
 * 
 * @module domains/seo/monitoring
 */

import { db } from '@/db/drizzle';
import { seoEngineResults } from '@/db/schema';
import type { SeoEngineResult } from '../types';

// Legacy result format (approximation)
interface LegacySeoResult {
  score: number;
  canPublish: boolean;
  issues: Array<{ code: string; severity: string }>;
}

export interface ComparisonResult {
  contentType: string;
  contentId: number;
  oldScore: number;
  newScore: number;
  scoreDiff: number;
  divergenceDetected: boolean;
  severity: 'none' | 'minor' | 'major' | 'critical';
  details: {
    oldIssueCount: number;
    newIssueCount: number;
    issueDiff: number;
    oldCanPublish: boolean;
    newCanPublish: boolean;
    publishDecisionChanged: boolean;
  };
}

/**
 * Compare legacy and new engine results
 */
export async function compareResults(
  contentType: string,
  contentId: number,
  oldResult: LegacySeoResult,
  newResult: SeoEngineResult
): Promise<ComparisonResult> {
  const scoreDiff = newResult.score - oldResult.score;
  const issueDiff = newResult.issues.length - oldResult.issues.length;
  
  // Determine severity
  let severity: ComparisonResult['severity'] = 'none';
  if (Math.abs(scoreDiff) > 10) severity = 'critical';
  else if (Math.abs(scoreDiff) > 5) severity = 'major';
  else if (Math.abs(scoreDiff) > 2 || issueDiff !== 0) severity = 'minor';
  
  const publishDecisionChanged = oldResult.canPublish !== newResult.canPublish;
  
  const comparison: ComparisonResult = {
    contentType,
    contentId,
    oldScore: oldResult.score,
    newScore: newResult.score,
    scoreDiff,
    divergenceDetected: severity !== 'none',
    severity,
    details: {
      oldIssueCount: oldResult.issues?.length || 0,
      newIssueCount: newResult.issues.length,
      issueDiff,
      oldCanPublish: oldResult.canPublish,
      newCanPublish: newResult.canPublish,
      publishDecisionChanged,
    },
  };
  
  // Log to database
  await logComparison(comparison, oldResult, newResult);
  
  // Alert on critical divergences
  if (severity === 'critical') {
    await alertCriticalDivergence(comparison);
  }
  
  return comparison;
}

/**
 * Log comparison to database
 */
async function logComparison(
  comparison: ComparisonResult,
  oldResult: LegacySeoResult,
  newResult: SeoEngineResult
): Promise<void> {
  try {
    await db.insert(seoEngineResults).values({
      contentType: comparison.contentType,
      contentId: comparison.contentId,
      oldScore: comparison.oldScore,
      newScore: comparison.newScore,
      scoreDiff: comparison.scoreDiff,
      oldIssues: oldResult.issues as unknown as Record<string, unknown>,
      newIssues: newResult.issues as unknown as Record<string, unknown>,
      divergenceDetected: comparison.divergenceDetected,
    });
  } catch (e) {
    console.error('Failed to log SEO engine comparison:', e);
  }
}

/**
 * Alert on critical divergence
 */
async function alertCriticalDivergence(
  comparison: ComparisonResult
): Promise<void> {
  const message = `
🚨 SEO Engine Critical Divergence Detected

Content: ${comparison.contentType}/${comparison.contentId}
Score Change: ${comparison.oldScore} → ${comparison.newScore} (${comparison.scoreDiff > 0 ? '+' : ''}${comparison.scoreDiff})
Publish Decision: ${comparison.details.oldCanPublish} → ${comparison.details.newCanPublish}

${comparison.details.publishDecisionChanged ? '⚠️ PUBLISH DECISION CHANGED' : ''}
  `;
  
  // Log to console (in production, send to Slack/PagerDuty)
  console.error(message);
  
  // TODO: Send to monitoring service
  // await sendAlert({
  //   severity: 'critical',
  //   service: 'seo-engine',
  //   message,
  // });
}

/**
 * Get divergence statistics
 */
export async function getDivergenceStats(
  contentType?: string,
  period: number = 7 // days
): Promise<{
  totalComparisons: number;
  divergenceRate: number;
  avgScoreDiff: number;
  criticalDivergences: number;
}> {
  // Query would go here
  // For now, return placeholder
  return {
    totalComparisons: 0,
    divergenceRate: 0,
    avgScoreDiff: 0,
    criticalDivergences: 0,
  };
}

/**
 * Run both engines and compare (for shadow mode)
 */
export async function runWithShadowMode<T extends { id: number }>(
  contentType: 'procedure' | 'news' | 'staff',
  content: T,
  legacyRunner: (content: T) => Promise<LegacySeoResult>,
  newRunner: (content: T) => Promise<SeoEngineResult>
): Promise<LegacySeoResult> {
  // Run legacy engine (primary)
  const oldResult = await legacyRunner(content);
  
  // Run new engine in background (shadow)
  try {
    const newResult = await newRunner(content);
    
    // Compare asynchronously (don't block)
    compareResults(contentType, content.id, oldResult, newResult)
      .catch(console.error);
  } catch (e) {
    // Shadow mode errors shouldn't affect production
    console.error('Shadow mode error:', e);
  }
  
  return oldResult;
}
