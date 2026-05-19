/**
 * Feature Flags
 * 
 * Controls rollout of Unified SEO Engine and related features.
 * Supports gradual migration with instant rollback capability.
 * 
 * @module config/featureFlags
 * @version 1.0.0
 */

export type FeatureFlagValue = boolean | number | string;

export interface FeatureFlag {
  key: string;
  default: FeatureFlagValue;
  description: string;
  environment?: string[];
  rollout?: {
    type: 'boolean' | 'gradual' | 'user_segment';
    stages?: number[];
  };
}

// Flag definitions
export const FEATURE_FLAGS = {
  // Core engine migration
  USE_NEW_SEO_ENGINE: {
    key: 'useNewSeoEngine',
    default: false,
    description: 'Use unified SEOEngine instead of legacy validation',
    rollout: {
      type: 'gradual',
      stages: [0, 0.05, 0.25, 0.50, 1.0],
    },
  },
  
  // Decision engine
  USE_DECISION_ENGINE: {
    key: 'useDecisionEngine',
    default: false,
    description: 'Use DecisionEngine for automated publish/block decisions',
    dependsOn: ['useNewSeoEngine'],
  },
  
  // Shadow mode (run both, compare)
  SEO_ENGINE_SHADOW_MODE: {
    key: 'seoEngineShadowMode',
    default: false,
    description: 'Run new engine alongside legacy, log comparisons',
  },
  
  // Content type specific rollouts
  USE_NEW_ENGINE_PROCEDURES: {
    key: 'useNewEngineProcedures',
    default: false,
    description: 'Use new engine for procedure content',
    dependsOn: ['useNewSeoEngine'],
  },
  
  USE_NEW_ENGINE_NEWS: {
    key: 'useNewEngineNews',
    default: false,
    description: 'Use new engine for news content',
    dependsOn: ['useNewSeoEngine'],
  },
  
  USE_NEW_ENGINE_STAFF: {
    key: 'useNewEngineStaff',
    default: false,
    description: 'Use new engine for staff content',
    dependsOn: ['useNewSeoEngine'],
  },
  
  // UI simplification
  USE_SIMPLIFIED_SEO_UI: {
    key: 'useSimplifiedSeoUi',
    default: false,
    description: 'Use 5-panel UI instead of 12-panel',
    dependsOn: ['useNewSeoEngine', 'useDecisionEngine'],
  },
  
  // Learning layer
  ENABLE_SEO_LEARNING: {
    key: 'enableSeoLearning',
    default: false,
    description: 'Enable automated learning from SEO patterns',
    dependsOn: ['useNewSeoEngine'],
  },
} as const;

export type FeatureFlagKey = keyof typeof FEATURE_FLAGS;

// Feature flag service interface
export interface FeatureFlagService {
  getValue(key: FeatureFlagKey): Promise<FeatureFlagValue>;
  setValue(key: FeatureFlagKey, value: FeatureFlagValue): Promise<void>;
  getAll(): Promise<Record<FeatureFlagKey, FeatureFlagValue>>;
}

// Simple environment-based implementation
class EnvironmentFeatureFlags implements FeatureFlagService {
  async getValue(key: FeatureFlagKey): Promise<FeatureFlagValue> {
    const flag = FEATURE_FLAGS[key];
    const envValue = process.env[flag.key.toUpperCase()];
    
    if (envValue === undefined) {
      return flag.default;
    }
    
    // Parse environment value
    if (envValue === 'true') return true;
    if (envValue === 'false') return false;
    if (!isNaN(Number(envValue))) return Number(envValue);
    return envValue;
  }
  
  async setValue(key: FeatureFlagKey, value: FeatureFlagValue): Promise<void> {
    // In production, this would update a database or feature flag service
    console.log(`[FeatureFlag] ${key} = ${value}`);
  }
  
  async getAll(): Promise<Record<FeatureFlagKey, FeatureFlagValue>> {
    const result: Partial<Record<FeatureFlagKey, FeatureFlagValue>> = {};
    
    for (const key of Object.keys(FEATURE_FLAGS) as FeatureFlagKey[]) {
      result[key] = await this.getValue(key);
    }
    
    return result as Record<FeatureFlagKey, FeatureFlagValue>;
  }
}

// Export singleton instance
export const featureFlags = new EnvironmentFeatureFlags();

// Helper to check if a flag is enabled
export async function isEnabled(key: FeatureFlagKey): Promise<boolean> {
  const value = await featureFlags.getValue(key);
  return value === true || value === 1;
}

// Helper for gradual rollouts
export async function shouldUseNewEngine(
  contentType: 'procedure' | 'news' | 'staff',
  contentId: number
): Promise<boolean> {
  const globalEnabled = await isEnabled('USE_NEW_SEO_ENGINE');
  if (!globalEnabled) return false;
  
  // Check content-type specific flag
  const typeFlagMap = {
    procedure: 'USE_NEW_ENGINE_PROCEDURES',
    news: 'USE_NEW_ENGINE_NEWS',
    staff: 'USE_NEW_ENGINE_STAFF',
  } as const;
  
  const typeEnabled = await isEnabled(typeFlagMap[contentType]);
  if (!typeEnabled) return false;
  
  // Deterministic hashing for gradual rollout
  const rolloutPercentage = await featureFlags.getValue('USE_NEW_SEO_ENGINE');
  if (typeof rolloutPercentage !== 'number') return false;
  
  // Simple hash of contentId
  const hash = (contentId * 31) % 100;
  return hash < (rolloutPercentage * 100);
}
