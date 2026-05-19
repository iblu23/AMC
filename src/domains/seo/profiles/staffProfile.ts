/**
 * Staff Profile
 * 
 * Medical authority content requiring physician credential validation.
 * 
 * @module domains/seo/profiles
 */

import type { SeoEngineProfile } from '../types';
import { baseProfile } from './baseProfile';

export const staffProfile: SeoEngineProfile = {
  id: 'staff',
  
  weights: {
    ...baseProfile.weights,
    metaTitle: 18,
    metaDescription: 18,
    h1: 14,
    slug: 12,
    schema: 38,
    hreflang: 0,
    contentQuality: 12,
    credentials: 15,
    specializations: 10,
  },
  
  thresholds: {
    green: 82,
    yellow: 55,
    publish: 74,
    publishDraft: 64,
  },
  
  enabledValidators: [
    ...baseProfile.enabledValidators,
    'physicianSchema',
    'credentialsPresent',
    'specializationListed',
    'affiliationsPresent',
    'photoPresent',
    'bioLength',
  ],
  
  requiredFields: [
    ...baseProfile.requiredFields,
    'schemaMarkup',
    'photoUrl',
  ],
  
  schemaConfig: {
    requiredTypes: ['Physician'],
    recommendedTypes: ['Person', 'MedicalBusiness'],
    requiredFields: ['@id', 'name', 'medicalSpecialty', 'jobTitle'],
  },
  
  riskLevel: 'high',
};
