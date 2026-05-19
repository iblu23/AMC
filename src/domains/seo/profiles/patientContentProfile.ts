/**
 * Patient Content Profile
 * 
 * Patient education materials with health information.
 * 
 * @module domains/seo/profiles
 */

import type { SeoEngineProfile } from '../types';
import { baseProfile } from './baseProfile';

export const patientContentProfile: SeoEngineProfile = {
  id: 'patient-content',
  
  weights: {
    ...baseProfile.weights,
    metaTitle: 20,
    metaDescription: 20,
    h1: 15,
    slug: 15,
    schema: 15,
    hreflang: 15,
    contentQuality: 15,
    readability: 15,
    medicalAccuracy: 10,
  },
  
  thresholds: {
    green: 78,
    yellow: 50,
    publish: 68,
    publishDraft: 58,
  },
  
  enabledValidators: [
    ...baseProfile.enabledValidators,
    'medicalDisclaimer',
    'physicianReviewed',
    'clearLanguage',
    'actionableSteps',
    'faqPresent',
  ],
  
  requiredFields: baseProfile.requiredFields,
  
  schemaConfig: {
    requiredTypes: ['MedicalWebPage'],
    recommendedTypes: ['FAQPage', 'HowTo'],
  },
  
  riskLevel: 'high',
};
