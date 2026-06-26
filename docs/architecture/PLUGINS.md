# AMC Platform — Plugin Architecture

## Overview

Plugins allow optional, high-value features to be enabled per tenant without bloating the core platform. The architecture follows a **manifest + registry + lifecycle + slots** pattern.

## Manifest

Every plugin exports a `PluginManifest` from `plugins/{plugin-id}/manifest.ts`:

```typescript
import type { PluginManifest } from '@amc-platform/plugin-sdk';

export const manifest: PluginManifest = {
  id: 'chatbot',
  name: 'AI Chatbot',
  version: '1.0.0',
  description: 'Public AI chatbot for patient inquiries',
  author: 'AMC Platform',
  minPlatformVersion: '0.1.0',
  plan: 'professional',
  provides: {
    apiRoutes: [
      { method: 'POST', path: '/api/chatbot/message', file: './routes/message.ts' },
    ],
    adminPages: [{ path: '/admin/chatbot', labelKey: 'admin.nav.chatbot', icon: 'Bot' }],
    components: [{ slot: 'chat-widget', component: 'ChatWidget', lazy: true }],
    eventHandlers: [{ event: 'contact:received', handler: 'onContact' }],
  },
};
```

## Registry

Plugin state is stored per tenant in the `plugin_registry` table:

| Column | Type |
|--------|------|
| tenant_id | UUID |
| plugin_id | TEXT |
| is_enabled | BOOLEAN |
| config | JSONB |
| installed_version | TEXT |
| installed_at | TIMESTAMPTZ |

## Lifecycle

1. Platform loads tenant config.
2. `loadPlugins(tenantId)` reads enabled plugins from the registry.
3. Plugin modules are imported dynamically.
4. Event handlers subscribe to the platform event bus.
5. UI slots are registered for lazy rendering.

## Slots

Slots are named injection points defined in `packages/plugin-sdk/src/index.ts`:

- `chat-widget`
- `admin-sidebar`
- `admin-dashboard-widgets`
- `procedure-detail-extra`
- `patient-portal-extra`
- `marketing-footer`
- `home-hero-overlay`
- `marketing-header-extra`
- `contact-form-after`

Core components render `<Slot name="chat-widget" />` where plugins can inject UI.

## Events

The platform emits typed events:

- `booking:created`
- `booking:confirmed`
- `patient:created`
- `contact:received`
- `content:published`
- `admin:login`
- `tenant:configUpdated`
- `seo:metadata`

Plugins can subscribe to any event. The event bus is synchronous local handlers; async worker queue is a future extension.

## Plugin Candidates

- `chatbot` — public AI chatbot
- `seo-command-center` — premium SEO tooling
- `medical-travel` — international patient wizard
- `gbp-sync` — Google Business Profile sync
- `three-d-background` — WebGL premium background
- `ai-form-fill` — AI-assisted content creation
- `currency-conversion` — multi-currency display
- `country-markets` — international satellite pages
- `review-automation` — post-visit review requests

## Extraction Plan

Phase 5 of the platform transformation extracts these features into `plugins/`. Until then, they remain in `src/` but are gated by `tenantConfig.features`.
