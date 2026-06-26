import type { z } from 'zod';

/**
 * AMC Platform Plugin SDK
 *
 * Shared types, manifest schema, slot registry, and lifecycle contracts
 * for plugins extending the AMC Platform master codebase.
 */

export interface PluginManifest {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  minPlatformVersion: string;
  plan: 'essential' | 'professional' | 'enterprise' | 'optional';
  provides: {
    apiRoutes?: Array<{ method: string; path: string; file: string }>;
    adminPages?: Array<{ path: string; labelKey: string; icon: string; requiredPermission?: string }>;
    components?: Array<{ slot: string; component: string; lazy: boolean }>;
    databaseMigrations?: string[];
    eventHandlers?: Array<{ event: string; handler: string }>;
    schemas?: string[];
  };
  requires?: {
    platform: string;
    plugins?: string[];
    env?: string[];
  };
  configSchema?: z.ZodTypeAny;
}

export const SLOTS = {
  MARKETING_FOOTER: 'marketing-footer',
  CHAT_WIDGET: 'chat-widget',
  ADMIN_SIDEBAR: 'admin-sidebar',
  ADMIN_DASHBOARD_WIDGETS: 'admin-dashboard-widgets',
  PROCEDURE_DETAIL_EXTRA: 'procedure-detail-extra',
  PATIENT_PORTAL_EXTRA: 'patient-portal-extra',
  HOME_HERO_OVERLAY: 'home-hero-overlay',
  MARKETING_HEADER_EXTRA: 'marketing-header-extra',
  CONTACT_FORM_AFTER: 'contact-form-after',
} as const;

export type Slot = (typeof SLOTS)[keyof typeof SLOTS];

export interface LoadedPlugin {
  id: string;
  manifest: PluginManifest;
  module: unknown;
}

export interface PluginRegistryEntry {
  tenantId: string;
  pluginId: string;
  isEnabled: boolean;
  config: Record<string, unknown>;
  installedVersion: string;
  installedAt: Date;
}

export type PlatformEvent =
  | 'booking:created'
  | 'booking:confirmed'
  | 'patient:created'
  | 'contact:received'
  | 'content:published'
  | 'admin:login'
  | 'tenant:configUpdated'
  | 'seo:metadata';

export interface EventPayload<T = unknown> {
  event: PlatformEvent;
  tenantId: string;
  payload: T;
  emittedAt: Date;
}
