/**
 * SEO Engine Profiles
 * 
 * Content-type specific configurations for the unified SEO engine.
 * Migrated and consolidated from seoSentinelProfiles.ts
 * 
 * @module domains/seo/profiles
 */

import type { SeoEngineProfile, SeoContentType } from '../types';
import { procedureProfile } from './procedureProfile';
import { newsProfile } from './newsProfile';
import { staffProfile } from './staffProfile';
import { localSeoProfile } from './localSeoProfile';
import { patientContentProfile } from './patientContentProfile';

export * from './baseProfile';

// Registry of all profiles
export const profiles: Record<SeoContentType, SeoEngineProfile> = {
  procedure: procedureProfile,
  news: newsProfile,
  staff: staffProfile,
  'local-seo': localSeoProfile,
  'patient-content': patientContentProfile,
};

/**
 * Get profile configuration for a content type
 */
export function getProfile(contentType: SeoContentType): SeoEngineProfile {
  return profiles[contentType] ?? procedureProfile;
}

/**
 * Get all available profiles
 */
export function getAllProfiles(): SeoEngineProfile[] {
  return Object.values(profiles);
}

/**
 * Check if a content type has a dedicated profile
 */
export function hasProfile(contentType: string): contentType is SeoContentType {
  return contentType in profiles;
}
