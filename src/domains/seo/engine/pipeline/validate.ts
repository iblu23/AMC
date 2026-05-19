/**
 * Validation Pipeline Stage
 * 
 * Orchestrates all validators to check content against SEO requirements.
 * 
 * @module domains/seo/engine/pipeline
 */

import type { SeoEngineInput, ExtractedSignals, ValidationIssue } from '../../types';
import {
  validateTitle,
  validateDescription,
  validateSlug,
  validateReadability,
  validateKeywords,
} from '../../validators/shared';

// Registry of shared validators
const sharedValidators: Record<string, Function> = {
  title: validateTitle,
  description: validateDescription,
  slug: validateSlug,
  readability: validateReadability,
  keywords: validateKeywords,
  h1: validateH1,
  canonical: validateCanonical,
  imageAlt: validateImageAlt,
  schema: validateSchema,
};

export function validate(
  input: SeoEngineInput,
  signals: ExtractedSignals
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const { enabledValidators } = input.profile;
  
  // Run shared validators
  for (const validatorId of enabledValidators) {
    const validator = sharedValidators[validatorId];
    if (validator) {
      try {
        const result = validator(input, signals);
        if (result) {
          if (Array.isArray(result)) {
            issues.push(...result);
          } else {
            issues.push(result);
          }
        }
      } catch (e) {
        // Log validator error but don't fail the whole process
        console.error(`Validator ${validatorId} failed:`, e);
      }
    }
  }
  
  // Run profile-specific validators
  const profileIssues = runProfileSpecificValidators(input, signals);
  issues.push(...profileIssues);
  
  // Sort by severity
  return sortIssuesBySeverity(issues);
}

function runProfileSpecificValidators(
  input: SeoEngineInput,
  signals: ExtractedSignals
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const { enabledValidators } = input.profile;
  
  // Procedure-specific validators
  if (input.profile.id === 'procedure') {
    if (enabledValidators.includes('faqRequired')) {
      const faqIssue = validateFaqRequirement(input, signals);
      if (faqIssue) issues.push(faqIssue);
    }
    
    if (enabledValidators.includes('physicianLinked')) {
      const physicianIssue = validatePhysicianAssociation(input, signals);
      if (physicianIssue) issues.push(physicianIssue);
    }
  }
  
  // Staff-specific validators
  if (input.profile.id === 'staff') {
    if (enabledValidators.includes('physicianSchema')) {
      const schemaIssue = validatePhysicianSchema(input, signals);
      if (schemaIssue) issues.push(schemaIssue);
    }
  }
  
  return issues;
}

// Additional shared validators not exported from shared/index.ts

function validateH1(input: SeoEngineInput, signals: ExtractedSignals): ValidationIssue | null {
  if (!input.h1 || input.h1.length === 0) {
    return {
      id: 'h1-missing',
      code: 'missing_h1',
      severity: 'critical',
      field: 'h1',
      message: 'H1 heading is required',
      recommendation: 'Add an H1 heading that describes the main topic',
      blocksPublish: true,
    };
  }
  
  if (input.h1.length > 70) {
    return {
      id: 'h1-long',
      code: 'h1_too_long',
      severity: 'warning',
      field: 'h1',
      message: `H1 heading is very long (${input.h1.length} chars)`,
      recommendation: 'Shorten H1 to under 70 characters for readability',
      blocksPublish: false,
    };
  }
  
  return null;
}

function validateCanonical(input: SeoEngineInput, signals: ExtractedSignals): ValidationIssue | null {
  if (!input.canonicalUrl || input.canonicalUrl.length === 0) {
    return {
      id: 'canonical-missing',
      code: 'missing_canonical',
      severity: 'warning',
      field: 'canonicalUrl',
      message: 'Canonical URL not set',
      recommendation: 'Set canonical URL to prevent duplicate content issues',
      blocksPublish: false,
      autoFixable: true,
      fixAction: 'generate-from-slug',
    };
  }
  
  if (!input.canonicalUrl.startsWith('/') && !input.canonicalUrl.startsWith('http')) {
    return {
      id: 'canonical-invalid',
      code: 'invalid_canonical',
      severity: 'warning',
      field: 'canonicalUrl',
      message: 'Canonical URL format may be invalid',
      recommendation: 'Use absolute URL (https://...) or root-relative path (/path)',
      blocksPublish: false,
    };
  }
  
  return null;
}

function validateImageAlt(input: SeoEngineInput, signals: ExtractedSignals): ValidationIssue | null {
  if (!input.hasImage) return null;
  
  if (!input.imageAlt || input.imageAlt.length === 0) {
    return {
      id: 'image-alt-missing',
      code: 'missing_image_alt',
      severity: 'warning',
      field: 'imageAlt',
      message: 'Image is missing alt text',
      recommendation: 'Add descriptive alt text for accessibility and SEO',
      blocksPublish: false,
    };
  }
  
  if (input.imageAlt.length < 5) {
    return {
      id: 'image-alt-short',
      code: 'image_alt_too_short',
      severity: 'info',
      field: 'imageAlt',
      message: 'Image alt text is very short',
      recommendation: 'Expand alt text to be more descriptive (5-125 characters)',
      blocksPublish: false,
    };
  }
  
  return null;
}

function validateSchema(input: SeoEngineInput, signals: ExtractedSignals): ValidationIssue | null {
  const { schemaErrors, schemaTypes } = signals;
  
  if (schemaErrors.length > 0) {
    return {
      id: 'schema-invalid',
      code: 'invalid_schema',
      severity: 'critical',
      field: 'schemaMarkup',
      message: `Schema markup has errors: ${schemaErrors.join(', ')}`,
      recommendation: 'Fix JSON-LD syntax errors',
      blocksPublish: true,
    };
  }
  
  if (input.expectedSchemaTypes && input.expectedSchemaTypes.length > 0) {
    const hasExpected = input.expectedSchemaTypes.some(type => 
      schemaTypes.includes(type)
    );
    
    if (!hasExpected) {
      return {
        id: 'schema-missing-type',
        code: 'missing_expected_schema',
        severity: 'warning',
        field: 'schemaMarkup',
        message: `Expected schema type not found: ${input.expectedSchemaTypes.join(' or ')}`,
        recommendation: `Add ${input.expectedSchemaTypes[0]} schema markup`,
        blocksPublish: false,
      };
    }
  }
  
  return null;
}

// Profile-specific validators

function validateFaqRequirement(input: SeoEngineInput, signals: ExtractedSignals): ValidationIssue | null {
  const faqCount = signals.faqCount || 0;
  const minFaq = 3;
  
  if (faqCount < minFaq) {
    return {
      id: 'faq-insufficient',
      code: 'insufficient_faq',
      severity: 'critical',
      field: 'faqModule',
      message: `Only ${faqCount} FAQ items (minimum ${minFaq})`,
      recommendation: `Add ${minFaq - faqCount} more FAQ items to help patients`,
      blocksPublish: true,
    };
  }
  
  return null;
}

function validatePhysicianAssociation(input: SeoEngineInput, signals: ExtractedSignals): ValidationIssue | null {
  const hasPhysician = signals.hasPhysicianAssociation;
  
  if (!hasPhysician) {
    return {
      id: 'physician-missing',
      code: 'missing_physician_association',
      severity: 'critical',
      field: 'physicianIds',
      message: 'No physician associated with this procedure',
      recommendation: 'Associate a qualified physician for medical credibility',
      blocksPublish: true,
    };
  }
  
  return null;
}

function validatePhysicianSchema(input: SeoEngineInput, signals: ExtractedSignals): ValidationIssue | null {
  const hasPhysicianSchema = signals.schemaTypes.includes('Physician');
  
  if (!hasPhysicianSchema) {
    return {
      id: 'physician-schema-missing',
      code: 'missing_physician_schema',
      severity: 'warning',
      field: 'schemaMarkup',
      message: 'Staff member missing Physician schema',
      recommendation: 'Add Physician schema markup for medical authority',
      blocksPublish: false,
    };
  }
  
  return null;
}

function sortIssuesBySeverity(issues: ValidationIssue[]): ValidationIssue[] {
  const severityOrder = { critical: 0, warning: 1, info: 2 };
  
  return issues.sort((a, b) => {
    const severityDiff = severityOrder[a.severity] - severityOrder[b.severity];
    if (severityDiff !== 0) return severityDiff;
    
    // Secondary sort: blocking issues first
    if (a.blocksPublish && !b.blocksPublish) return -1;
    if (!a.blocksPublish && b.blocksPublish) return 1;
    
    return 0;
  });
}
