/**
 * Unified SEO Engine - Core Types
 * 
 * Foundation types for the consolidated SEO system.
 * Follows AMC 21-system mesh architecture.
 * 
 * @module domains/seo/types
 * @version 2.0.0
 */

// ============================================================================
// Content Types
// ============================================================================

export type SeoContentType = 'procedure' | 'news' | 'staff' | 'local-seo' | 'patient-content';

export interface ContentTypeData {
  type: SeoContentType;
  [key: string]: unknown;
}

export interface ProcedureTypeData extends ContentTypeData {
  type: 'procedure';
  treatment?: {
    about_procedure?: string;
    indications?: string;
    effects?: string;
    preparation?: string;
    aftercare?: string;
  };
  hasFaq: boolean;
  faqModule?: Array<{ question: string; answer: string }>;
  physicianIds?: number[];
}

export interface NewsTypeData extends ContentTypeData {
  type: 'news';
  publishDate?: string;
  category?: string;
  authorId?: number;
}

export interface StaffTypeData extends ContentTypeData {
  type: 'staff';
  specialization?: string;
  title?: string;
  bio?: string;
}

// ============================================================================
// Engine Input/Output
// ============================================================================

export interface SeoEngineInput {
  // Core metadata
  metaTitle: string;
  metaDescription: string;
  seoKeywords: string;
  slug: string;
  canonicalUrl: string;
  
  // Open Graph
  ogTitle: string;
  ogDescription: string;
  ogImageUrl?: string;
  
  // Content
  h1?: string;
  content: string;
  wordCount?: number;
  
  // Media
  hasImage: boolean;
  imageAlt?: string;
  
  // Schema
  schemaMarkup?: unknown;
  expectedSchemaTypes?: string[];
  
  // Hreflang
  locales?: string[];
  hreflangOverrides?: unknown;
  
  // Type-specific data
  typeData: ProcedureTypeData | NewsTypeData | StaffTypeData | ContentTypeData;
  
  // Profile configuration
  profile: SeoEngineProfile;
  
  // Context for debugging
  source?: {
    entityId: number;
    entityType: string;
    locale: string;
  };
}

export interface SeoEngineResult {
  score: number;
  tier: 'excellent' | 'good' | 'fair' | 'poor' | 'critical';
  issues: ValidationIssue[];
  suggestions: string[];
  breakdown: Record<string, number>;
  canPublish: boolean;
  decision?: DecisionResult;
  meta: {
    profile: string;
    processingTimeMs: number;
    signalsExtracted: number;
    validatorsRun: number;
    engineVersion: string;
  };
}

// ============================================================================
// Profile System
// ============================================================================

export interface SeoEngineProfile {
  id: SeoContentType;
  weights: ProfileWeights;
  thresholds: ProfileThresholds;
  enabledValidators: string[];
  requiredFields: string[];
  schemaConfig?: SchemaConfig;
  riskLevel: 'high' | 'medium' | 'standard';
}

export interface ProfileWeights {
  metaTitle: number;
  metaDescription: number;
  h1: number;
  slug: number;
  schema: number;
  hreflang: number;
  contentQuality: number;
  readability: number;
  keywordOptimization: number;
  [key: string]: number;
}

export interface ProfileThresholds {
  green: number;
  yellow: number;
  publish: number;
  publishDraft: number;
}

export interface SchemaConfig {
  requiredTypes: string[];
  recommendedTypes: string[];
  requiredFields?: string[];
}

// ============================================================================
// Validation System
// ============================================================================

export interface ValidationIssue {
  id: string;
  code: string;
  severity: 'critical' | 'warning' | 'info';
  field: string;
  message: string;
  recommendation: string;
  blocksPublish?: boolean;
  autoFixable?: boolean;
  fixAction?: string;
  
  // Evidence for explainability
  evidence?: {
    currentValue: unknown;
    expectedValue?: unknown;
    threshold?: number;
  };
}

export interface ExtractedSignals {
  // Length signals
  titleLength: number;
  descriptionLength: number;
  slugLength: number;
  contentLength: number;
  
  // Quality signals
  wordCount: number;
  sentenceCount: number;
  avgSentenceLength: number;
  longWordRatio: number;
  keywordDensity: number;
  keywordOccurrences: Record<string, number>;
  
  // Structure signals
  hasH1: boolean;
  hasImage: boolean;
  hasImageAlt: boolean;
  hasCanonical: boolean;
  headingStructure: {
    h1: number;
    h2: number;
    h3: number;
    h4: number;
  };
  internalLinks: number;
  externalLinks: number;
  
  // Schema signals
  schemaTypes: string[];
  schemaCompleteness: number;
  schemaErrors: string[];
  hasSchemaAtId: boolean;
  
  // Type-specific signals
  hasPhysicianAssociation?: boolean;
  faqCount?: number;
  faqCompleteness?: number;
}

export type ValidatorFn = (
  input: SeoEngineInput,
  signals: ExtractedSignals
) => ValidationIssue | ValidationIssue[] | null;

// ============================================================================
// Decision Engine
// ============================================================================

export type Decision = 'auto_publish' | 'review' | 'block';
export type DecisionPriority = 'low' | 'medium' | 'high' | 'critical';

export interface DecisionResult {
  decision: Decision;
  priority: DecisionPriority;
  actions: string[];
  rationale: DecisionRationale;
  compliance: {
    auditLogId: string;
    requiresApproval: boolean;
    approverRole?: string;
  };
}

export interface DecisionRationale {
  primaryFactor: string;
  contributingFactors: string[];
  vetoRulesTriggered: string[];
  gateRulesTriggered: string[];
  scoreFactor: {
    rawScore: number;
    riskAdjustedThreshold: number;
    passed: boolean;
  };
}

export interface DecisionInput {
  score: number;
  tier: SeoEngineResult['tier'];
  issues: ValidationIssue[];
  contentType: SeoContentType;
  metadata: {
    hasSchema: boolean;
    schemaValid: boolean;
    wordCount: number;
    hasPhysician: boolean;
    faqCount: number;
    lastAssessedAt: string;
    assessedBy: string;
  };
}

// ============================================================================
// Score Calculation
// ============================================================================

export interface ScoreResult {
  overall: number;
  tier: SeoEngineResult['tier'];
  dimensionScores: Record<string, number>;
  penalty: number;
}

// ============================================================================
// Legacy Compatibility
// ============================================================================

export interface LegacySeoScore {
  overall: number;
  breakdown: Array<{
    id: string;
    label: string;
    score: number;
    maxScore: number;
    status: 'good' | 'warning' | 'error';
    suggestion: string;
  }>;
}

export interface LegacyValidationReport {
  score: number;
  breakdown: Record<string, { score: number; maxScore: number }>;
  issues: Array<{
    code: string;
    severity: 'critical' | 'warning' | 'info';
    field: string;
    message: string;
  }>;
  criticalBlockers: string[];
  recommendations: string[];
  canPublish: boolean;
}

// ============================================================================
// Engine Options
// ============================================================================

export interface SeoEngineOptions {
  type: SeoContentType;
  content: unknown;
  locale?: string;
  skipCache?: boolean;
  enableDecisionEngine?: boolean;
  shadowMode?: boolean;
  assessedBy?: string;
}

// ============================================================================
// Constants
// ============================================================================

export const SEO_LIMITS = {
  title: {
    min: 30,
    optimal: 50,
    max: 60,
  },
  description: {
    min: 80,
    optimal: 150,
    max: 160,
  },
  slug: {
    min: 3,
    optimal: 50,
    max: 75,
  },
  keywords: {
    min: 3,
    optimal: 5,
    max: 10,
  },
  content: {
    min: 300,
    optimal: 800,
  },
  keywordDensity: {
    min: 0.5,
    optimal: 1.5,
    max: 3.0,
  },
} as const;

export const SCORE_TIERS = {
  excellent: { min: 85, label: 'Excellent', color: 'green' },
  good: { min: 70, label: 'Good', color: 'blue' },
  fair: { min: 50, label: 'Fair', color: 'yellow' },
  poor: { min: 30, label: 'Poor', color: 'orange' },
  critical: { min: 0, label: 'Critical', color: 'red' },
} as const;
