/**
 * News Profile
 * 
 * Standard informational content with moderate requirements.
 * 
 * @module domains/seo/profiles
 */

import type { SeoEngineProfile } from '../types';
import { baseProfile } from './baseProfile';

export const newsProfile: SeoEngineProfile = {
  id: 'news',
  
  weights: {
    ...baseProfile.weights,
    metaTitle: 18,
    metaDescription: 18,
    h1: 12,
    slug: 14,
    schema: 24,
    hreflang: 14,
    contentQuality: 12,
    readability: 12,
    keywordOptimization: 8,
    publishDate: 5,
    authorAuthority: 5,
  },
  
  thresholds: {
    green: 80,
    yellow: 52,
    publish: 75,
    publishDraft: 62,
  },
  
  enabledValidators: [
    ...baseProfile.enabledValidators,
    'publishDatePresent',
    'authorPresent',
    'articleSchema',
  ],
  
  requiredFields: baseProfile.requiredFields,
  
  schemaConfig: {
    requiredTypes: ['NewsArticle'],
    recommendedTypes: ['Article', 'BlogPosting'],
  },
  
  riskLevel: 'medium',
};
