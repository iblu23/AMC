/**
 * SEO Domain - Unified Engine
 * 
 * Single source of truth for all SEO validation and scoring.
 * 
 * @module domains/seo
 * @version 2.0.0
 */

// Core engine
export { SEOEngine, seoEngine } from './engine';
export type { ProcedureInput, NewsInput, StaffInput } from './engine';

// Core types
export type {
  SeoEngineInput,
  SeoEngineResult,
  SeoEngineOptions,
  SeoContentType,
  SeoEngineProfile,
  ValidationIssue,
  DecisionResult,
  ExtractedSignals,
} from './types';

// Profiles
export { getProfile, getAllProfiles, hasProfile } from './profiles';

// Validators
export {
  validateTitle,
  validateDescription,
  validateSlug,
  validateReadability,
  validateKeywords,
  scoreTitle,
  scoreDescription,
  scoreSlug,
  scoreReadability,
  scoreKeywords,
  generateSlug,
} from './validators/shared';

// Monitoring
export { compareResults, runWithShadowMode } from './monitoring/shadowMode';

// Decision Engine
export { DecisionEngine, decisionEngine } from './decision';

// Backward compatibility (deprecated)
export {
  validateProcedureSeo,
  calculateSeoScore,
} from './compat';
