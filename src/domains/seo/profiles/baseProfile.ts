/**
 * Base Profile
 * 
 * Shared configuration defaults for all content types.
 * Extended by specific content type profiles.
 * 
 * @module domains/seo/profiles
 */

import type { SeoEngineProfile, ProfileWeights, ProfileThresholds } from '../types';

export const baseWeights: ProfileWeights = {
  metaTitle: 15,
  metaDescription: 15,
  h1: 10,
  slug: 10,
  schema: 20,
  hreflang: 20,
  contentQuality: 10,
  readability: 10,
  keywordOptimization: 10,
};

export const baseThresholds: ProfileThresholds = {
  green: 80,
  yellow: 50,
  publish: 70,
  publishDraft: 60,
};

export const baseEnabledValidators = [
  'title',
  'description',
  'slug',
  'readability',
  'keywords',
  'h1',
  'schema',
  'imageAlt',
  'canonical',
];

export const baseRequiredFields = [
  'metaTitle',
  'metaDescription',
  'slug',
  'h1',
];

export const baseProfile: Omit<SeoEngineProfile, 'id'> = {
  weights: baseWeights,
  thresholds: baseThresholds,
  enabledValidators: baseEnabledValidators,
  requiredFields: baseRequiredFields,
  riskLevel: 'medium',
};
