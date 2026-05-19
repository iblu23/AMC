/**
 * SEO Validation API Route
 * 
 * Unified endpoint for SEO validation across all content types.
 * Supports both legacy and new engine via feature flags.
 * 
 * @route POST /api/seo/validate
 * @version 2.0.0
 */

import { NextRequest, NextResponse } from 'next/server';
import { SEOEngine, DecisionEngine } from '../../../../domains/seo';
import { shouldUseNewEngine } from '../../../../config/featureFlags';
import { log } from '../../../../lib/logger';

export interface ValidateRequest {
  contentType: 'procedure' | 'news' | 'staff';
  content: unknown;
  locale?: string;
  options?: {
    includeDecision?: boolean;
    shadowMode?: boolean;
  };
}

export async function POST(request: NextRequest) {
  try {
    const body: ValidateRequest = await request.json();
    const { contentType, content, locale = 'pl', options = {} } = body;
    
    // Validate required fields
    if (!contentType || !content) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: contentType, content' },
        { status: 400 }
      );
    }
    
    // Get content ID for canary routing
    const contentId = (content as { id?: number }).id || 0;
    
    // Check if we should use new engine
    const useNewEngine = await shouldUseNewEngine(contentType, contentId);
    
    if (useNewEngine) {
      // Use unified SEOEngine
      const result = await SEOEngine.run({
        type: contentType,
        content,
        locale,
        enableDecisionEngine: options.includeDecision ?? true,
      });
      
      // Add decision if requested
      if (options.includeDecision && !result.decision) {
        const decisionInput = {
          score: result.score,
          tier: result.tier,
          issues: result.issues,
          contentType,
          metadata: {
            hasSchema: result.breakdown.schema > 0,
            schemaValid: !result.issues.some((i: { code: string }) => i.code === 'invalid_schema'),
            wordCount: result.meta.signalsExtracted,
            hasPhysician: result.breakdown.physicianAssociation === 100,
            faqCount: result.breakdown.faqCompleteness || 0,
            lastAssessedAt: new Date().toISOString(),
            assessedBy: 'seo-engine-v2',
          },
        };
        
        result.decision = DecisionEngine.evaluate(decisionInput);
      }
      
      log.info('SEO validation (v2)', {
        contentType,
        contentId,
        score: result.score,
        decision: result.decision?.decision,
      });
      
      return NextResponse.json({
        success: true,
        data: result,
        meta: {
          engine: 'unified',
          version: SEOEngine.VERSION,
        },
      });
    } else {
      // Legacy path - would delegate to existing validation
      return NextResponse.json(
        { 
          success: false, 
          error: 'Legacy engine not available in this endpoint',
          hint: 'Use /api/seo/validate-legacy for old engine',
        },
        { status: 501 }
      );
    }
  } catch (error) {
    log.error('SEO validation failed', { error });
    
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
