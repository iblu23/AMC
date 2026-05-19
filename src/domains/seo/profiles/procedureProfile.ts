/**
 * Procedure Profile
 * 
 * High-risk medical YMYL content requiring stricter validation.
 * 
 * @module domains/seo/profiles
 */

import type { SeoEngineProfile } from '../types';
import { baseProfile } from './baseProfile';

export const procedureProfile: SeoEngineProfile = {
  id: 'procedure',
  
  weights: {
    ...baseProfile.weights,
    metaTitle: 20,
    metaDescription: 20,
    h1: 15,
    slug: 15,
    schema: 30,
    hreflang: 0,
    contentQuality: 15,
    // Procedure-specific weights
    faqCompleteness: 15,
    physicianAssociation: 15,
    structuredSections: 10,
  },
  
  thresholds: {
    green: 82,
    yellow: 55,
    publish: 74,
    publishDraft: 64,
  },
  
  enabledValidators: [
    ...baseProfile.enabledValidators,
    'faqRequired',
    'faqCount',
    'faqAnswerLength',
    'physicianLinked',
    'structuredSectionsPresent',
    'medicalDisclaimer',
  ],
  
  requiredFields: [
    ...baseProfile.requiredFields,
    'canonicalUrl',
    'schemaMarkup',
  ],
  
  schemaConfig: {
    requiredTypes: ['MedicalProcedure'],
    recommendedTypes: ['FAQPage', 'Physician'],
    requiredFields: ['@id', 'name', 'description', 'medicalSpecialty'],
  },
  
  riskLevel: 'high',
};
