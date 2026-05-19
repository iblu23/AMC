/**
 * Local SEO Profile
 * 
 * Local business content with location-specific requirements.
 * 
 * @module domains/seo/profiles
 */

import type { SeoEngineProfile } from '../types';
import { baseProfile } from './baseProfile';

export const localSeoProfile: SeoEngineProfile = {
  id: 'local-seo',
  
  weights: {
    ...baseProfile.weights,
    metaTitle: 14,
    metaDescription: 14,
    h1: 10,
    slug: 10,
    schema: 23,
    hreflang: 23,
    contentQuality: 8,
    aggregateRating: 4,
    focusKeywordCluster: 2,
  },
  
  thresholds: {
    green: 82,
    yellow: 55,
    publish: 80,
    publishDraft: 65,
  },
  
  enabledValidators: [
    ...baseProfile.enabledValidators,
    'localBusinessSchema',
    'addressPresent',
    'phonePresent',
    'hoursPresent',
    'geoCoordinates',
    'aggregateRating',
  ],
  
  requiredFields: [
    ...baseProfile.requiredFields,
    'schemaMarkup',
  ],
  
  schemaConfig: {
    requiredTypes: ['LocalBusiness', 'MedicalClinic'],
    recommendedTypes: ['Organization', 'Place'],
    requiredFields: ['@id', 'name', 'address', 'telephone'],
  },
  
  riskLevel: 'medium',
};
