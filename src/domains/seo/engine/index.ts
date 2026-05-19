/**
 * Unified SEO Engine
 * 
 * Single source of truth for all SEO validation and scoring.
 * Replaces fragmented validation across procedureSeo.ts, staffSeo.ts, news-utils.ts, etc.
 * 
 * @module domains/seo/engine
 * @version 2.0.0
 */

import type {
  SeoEngineInput,
  SeoEngineResult,
  SeoEngineOptions,
  SeoContentType,
  ExtractedSignals,
  ValidationIssue,
  ScoreResult,
} from '../types';

import { extractSignals, validate, calculateScore } from './pipeline';
import { procedureAdapter, newsAdapter, staffAdapter } from './adapters';
import type { ProcedureInput, NewsInput, StaffInput } from './adapters';

export type { ProcedureInput, NewsInput, StaffInput };

export class SEOEngine {
  static readonly VERSION = '2.0.0';
  
  /**
   * Main entry point - unified SEO analysis for any content type
   */
  static async run(options: SeoEngineOptions): Promise<SeoEngineResult> {
    const startTime = performance.now();
    
    // 1. Normalize input via type adapter
    const canonicalInput = this.adaptInput(options);
    
    // 2. Extract signals
    const signals = extractSignals(canonicalInput);
    
    // 3. Validate
    const issues = validate(canonicalInput, signals);
    
    // 4. Calculate score
    const score = calculateScore(canonicalInput, signals, issues);
    
    // 5. Generate suggestions from issues
    const suggestions = this.generateSuggestions(issues);
    
    // 6. Build breakdown
    const breakdown = this.buildBreakdown(score);
    
    // 7. Determine publishability
    const canPublish = this.checkPublishable(issues, score, canonicalInput.profile);
    
    const processingTime = Math.round(performance.now() - startTime);
    
    return {
      score: score.overall,
      tier: score.tier,
      issues,
      suggestions,
      breakdown,
      canPublish,
      meta: {
        profile: canonicalInput.profile.id,
        processingTimeMs: processingTime,
        signalsExtracted: Object.keys(signals).length,
        validatorsRun: canonicalInput.profile.enabledValidators.length,
        engineVersion: this.VERSION,
      },
    };
  }
  
  /**
   * Batch processing for bulk operations
   */
  static async runBatch(
    items: SeoEngineOptions[]
  ): Promise<SeoEngineResult[]> {
    return Promise.all(items.map(item => this.run(item)));
  }
  
  /**
   * Quick score check without full validation
   */
  static quickScore(content: string, keywords: string): number {
    const signals: Partial<ExtractedSignals> = {
      wordCount: content.split(/\s+/).filter(w => w.length > 0).length,
      keywordDensity: this.calculateQuickDensity(content, keywords),
    };
    
    return Math.round(
      (signals.wordCount || 0) > 300 ? 70 : 50
    );
  }
  
  // -------------------------------------------------------------------------
  // Private helpers
  // -------------------------------------------------------------------------
  
  private static adaptInput(options: SeoEngineOptions): SeoEngineInput {
    const { type, content, locale = 'pl' } = options;
    
    switch (type) {
      case 'procedure':
        return procedureAdapter(content as ProcedureInput, locale);
      case 'news':
        return newsAdapter(content as NewsInput, locale);
      case 'staff':
        return staffAdapter(content as StaffInput, locale);
      default:
        throw new Error(`Unsupported content type: ${type}`);
    }
  }
  
  private static generateSuggestions(issues: ValidationIssue[]): string[] {
    const criticalAndWarnings = issues.filter(
      i => i.severity === 'critical' || i.severity === 'warning'
    );
    
    return criticalAndWarnings
      .map(i => i.recommendation)
      .filter((suggestion, index, self) => 
        // Deduplicate
        self.indexOf(suggestion) === index
      )
      .slice(0, 5); // Limit to top 5
  }
  
  private static buildBreakdown(score: ScoreResult): Record<string, number> {
    return {
      overall: score.overall,
      ...score.dimensionScores,
      penalty: score.penalty,
    };
  }
  
  private static checkPublishable(
    issues: ValidationIssue[],
    score: ScoreResult,
    profile: { thresholds: { publish: number }; riskLevel: string }
  ): boolean {
    const blockingIssues = issues.filter(i => i.blocksPublish);
    const meetsScoreThreshold = score.overall >= profile.thresholds.publish;
    
    // For high-risk content, require higher score
    if (profile.riskLevel === 'high') {
      return meetsScoreThreshold && blockingIssues.length === 0 && score.overall >= 75;
    }
    
    return meetsScoreThreshold && blockingIssues.length === 0;
  }
  
  private static calculateQuickDensity(content: string, keywords: string): number {
    if (!content || !keywords) return 0;
    
    const keywordList = keywords.toLowerCase().split(',').map(k => k.trim()).filter(Boolean);
    const textLower = content.toLowerCase();
    const words = textLower.split(/\s+/).filter(w => w.length > 0);
    
    if (words.length === 0 || keywordList.length === 0) return 0;
    
    let occurrences = 0;
    for (const keyword of keywordList) {
      const regex = new RegExp(keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      const matches = textLower.match(regex);
      if (matches) occurrences += matches.length;
    }
    
    return (occurrences / words.length) * 100;
  }
}

// Singleton export for convenience
export const seoEngine = SEOEngine;

// Re-export types for consumers
export type {
  SeoEngineInput,
  SeoEngineResult,
  SeoEngineOptions,
  SeoContentType,
} from '../types';
