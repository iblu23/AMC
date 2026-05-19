/**
 * Decision Engine
 * 
 * Makes deterministic, explainable decisions about content publishability.
 * Separates decision logic from scoring for clarity and governance.
 * 
 * @module domains/seo/decision
 */

import type {
  DecisionInput,
  DecisionResult,
  DecisionRationale,
  ValidationIssue,
  SeoContentType,
} from '../types';
import { log } from '@/lib/logger';

// Risk level by content type
const RISK_LEVELS: Record<SeoContentType, 'high' | 'medium' | 'standard'> = {
  procedure: 'high',
  staff: 'high',
  'patient-content': 'high',
  news: 'medium',
  'local-seo': 'medium',
};

// Decision thresholds by risk level
const THRESHOLDS = {
  high: {
    autoPublish: 75,
    review: 60,
    block: 0,
  },
  medium: {
    autoPublish: 70,
    review: 50,
    block: 0,
  },
  standard: {
    autoPublish: 65,
    review: 45,
    block: 0,
  },
};

export class DecisionEngine {
  /**
   * Evaluate whether content can be published
   * 
   * Deterministic: same input always produces same output
   * Explainable: every decision includes full rationale
   * Governable: rules are versioned and auditable
   */
  static evaluate(input: DecisionInput): DecisionResult {
    const startTime = performance.now();
    
    // 1. Determine risk level
    const riskLevel = RISK_LEVELS[input.contentType] || 'medium';
    const thresholds = THRESHOLDS[riskLevel];
    
    // 2. Evaluate veto rules (hard blocks)
    const vetoResult = this.evaluateVetoRules(input);
    if (vetoResult.triggered) {
      return this.buildResult(
        'block',
        'critical',
        input,
        {
          primaryFactor: 'Critical veto rule triggered',
          contributingFactors: vetoResult.rules,
          vetoRulesTriggered: vetoResult.rules,
          gateRulesTriggered: [],
          scoreFactor: {
            rawScore: input.score,
            riskAdjustedThreshold: 0,
            passed: false,
          },
        },
        vetoResult.actions
      );
    }
    
    // 3. Evaluate gate rules (force review)
    const gateResult = this.evaluateGateRules(input, riskLevel);
    
    // 4. Score-based decision
    let decision: DecisionResult['decision'];
    let priority: DecisionResult['priority'];
    
    if (input.score >= thresholds.autoPublish && !gateResult.triggered) {
      // Auto-publish if score meets threshold and no gates
      decision = 'auto_publish';
      priority = riskLevel === 'high' && input.score < 85 ? 'medium' : 'low';
    } else if (input.score >= thresholds.review || gateResult.triggered) {
      // Review if score is borderline or gates triggered
      decision = 'review';
      priority = input.score < 50 || gateResult.critical ? 'high' : 'medium';
    } else {
      // Block if score too low
      decision = 'block';
      priority = 'critical';
    }
    
    // 5. Generate actions
    const actions = this.generateActions(decision, input, gateResult.rules);
    
    // 6. Build rationale
    const rationale: DecisionRationale = {
      primaryFactor: gateResult.triggered
        ? `Quality gates require review: ${gateResult.rules.join(', ')}`
        : `Score ${input.score} meets ${decision} threshold (${thresholds.autoPublish})`,
      contributingFactors: gateResult.rules,
      vetoRulesTriggered: [],
      gateRulesTriggered: gateResult.rules,
      scoreFactor: {
        rawScore: input.score,
        riskAdjustedThreshold: thresholds.autoPublish,
        passed: input.score >= thresholds.autoPublish,
      },
    };
    
    const result = this.buildResult(decision, priority, input, rationale, actions);
    
    log.info('SEO decision evaluated', {
      contentType: input.contentType,
      score: input.score,
      decision: result.decision,
      priority: result.priority,
      processingTimeMs: Math.round(performance.now() - startTime),
    });
    
    return result;
  }
  
  // -------------------------------------------------------------------------
  // Private helpers
  // -------------------------------------------------------------------------
  
  private static evaluateVetoRules(input: DecisionInput): {
    triggered: boolean;
    rules: string[];
    actions: string[];
  } {
    const rules: string[] = [];
    const actions: string[] = [];
    
    // V1: Invalid schema (critical for structured data)
    if (input.metadata.hasSchema && !input.metadata.schemaValid) {
      rules.push('V1: Invalid schema markup');
      actions.push('Fix JSON-LD syntax errors in schema markup');
    }
    
    // V2: Missing H1 (fundamental SEO requirement)
    const hasMissingH1 = input.issues.some(i => i.code === 'missing_h1');
    if (hasMissingH1) {
      rules.push('V2: Missing H1 heading');
      actions.push('Add H1 heading to content');
    }
    
    // V3: Missing physician (medical YMYL requirement)
    if (input.contentType === 'procedure' || input.contentType === 'staff') {
      if (!input.metadata.hasPhysician && input.contentType === 'procedure') {
        rules.push('V3: No physician associated with medical content');
        actions.push('Associate a qualified physician for medical credibility');
      }
      
      // V4: Insufficient FAQ for procedures
      if (input.contentType === 'procedure' && input.metadata.faqCount < 3) {
        rules.push('V4: Insufficient FAQ for medical procedure');
        actions.push('Add at least 3 FAQ items for patient safety');
      }
    }
    
    // V5: Content too thin for medical pages
    if ((input.contentType === 'procedure' || input.contentType === 'staff') 
        && input.metadata.wordCount < 300) {
      rules.push('V5: Medical content too short');
      actions.push('Expand content to at least 300 words for medical detail');
    }
    
    return {
      triggered: rules.length > 0,
      rules,
      actions,
    };
  }
  
  private static evaluateGateRules(
    input: DecisionInput,
    riskLevel: string
  ): {
    triggered: boolean;
    rules: string[];
    critical: boolean;
  } {
    const rules: string[] = [];
    let critical = false;
    
    // G1: Score below auto-publish threshold
    const thresholds = THRESHOLDS[riskLevel as keyof typeof THRESHOLDS];
    if (input.score < thresholds.autoPublish) {
      rules.push('G1: Score below auto-publish threshold');
      critical = input.score < thresholds.review;
    }
    
    // G2: Critical validation issues
    const criticalIssues = input.issues.filter(i => i.severity === 'critical');
    if (criticalIssues.length > 0) {
      rules.push(`G2: ${criticalIssues.length} critical issues present`);
      critical = true;
    }
    
    // G3: Short meta title
    const titleIssue = input.issues.find(i => i.code === 'meta_title_too_short');
    if (titleIssue) {
      rules.push('G3: Meta title too short');
    }
    
    // G4: Short meta description
    const descIssue = input.issues.find(i => i.code === 'meta_description_too_short');
    if (descIssue) {
      rules.push('G4: Meta description too short');
    }
    
    // G5: Missing image alt
    const altIssue = input.issues.find(i => i.code === 'missing_image_alt');
    if (altIssue) {
      rules.push('G5: Images missing alt text');
    }
    
    // G6: Schema incomplete (for medical content)
    if (riskLevel === 'high') {
      const schemaIssue = input.issues.find(i => i.code === 'missing_expected_schema');
      if (schemaIssue) {
        rules.push('G6: Required schema markup missing');
        critical = true;
      }
    }
    
    return {
      triggered: rules.length > 0,
      rules,
      critical,
    };
  }
  
  private static generateActions(
    decision: DecisionResult['decision'],
    input: DecisionInput,
    gateRules: string[]
  ): string[] {
    const actions: string[] = [];
    
    switch (decision) {
      case 'auto_publish':
        actions.push('✓ Content ready for publication');
        if (input.score < 85) {
          actions.push('Consider improvements to reach excellent score (85+)');
        }
        break;
        
      case 'review':
        actions.push('📋 Schedule editorial review');
        
        if (input.contentType === 'procedure') {
          actions.push('🏥 Medical reviewer must verify clinical accuracy');
        }
        
        if (gateRules.length > 0) {
          actions.push(`Address ${gateRules.length} quality issues before publishing`);
        }
        
        // Add specific fixes
        const criticalIssues = input.issues.filter(i => i.severity === 'critical');
        for (const issue of criticalIssues.slice(0, 3)) {
          actions.push(`→ Fix: ${issue.recommendation}`);
        }
        break;
        
      case 'block':
        actions.push('🚫 Publication blocked - critical issues must be resolved');
        actions.push('Run full SEO analysis to identify all required fixes');
        
        // List blocking issues
        const blockers = input.issues.filter(i => i.blocksPublish);
        for (const blocker of blockers.slice(0, 5)) {
          actions.push(`→ ${blocker.message}`);
        }
        break;
    }
    
    return actions;
  }
  
  private static buildResult(
    decision: DecisionResult['decision'],
    priority: DecisionResult['priority'],
    input: DecisionInput,
    rationale: DecisionRationale,
    actions: string[]
  ): DecisionResult {
    const requiresApproval = decision !== 'auto_publish' || input.contentType === 'procedure';
    
    return {
      decision,
      priority,
      actions,
      rationale,
      compliance: {
        auditLogId: `decision_${Date.now()}_${input.contentType}`,
        requiresApproval,
        approverRole: input.contentType === 'procedure' ? 'ROLE_MEDICAL_REVIEWER' : 'ROLE_EDITOR',
      },
    };
  }
}

// Convenience export
export const decisionEngine = DecisionEngine;
