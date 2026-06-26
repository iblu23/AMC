# AMC Platform Plugins

This directory contains optional, tenant-activatable plugins for the AMC Platform master codebase.

## Conventions

Each plugin lives in `plugins/{plugin-id}/` and contains:

- `manifest.ts` — exports a `PluginManifest` from `@amc-platform/plugin-sdk`.
- `routes/` — API route handlers (mirrors `src/app/api/` conventions).
- `components/` — React components for UI slots.
- `hooks/` — plugin-specific hooks.
- `services/` — plugin-specific server services.
- `migrations/` — database migration files (SQL or Drizzle).

## Available Slots

Slots are defined in `packages/plugin-sdk/src/index.ts`:

- `marketing-footer`
- `chat-widget`
- `admin-sidebar`
- `admin-dashboard-widgets`
- `procedure-detail-extra`
- `patient-portal-extra`
- `home-hero-overlay`
- `marketing-header-extra`
- `contact-form-after`

## Lifecycle

1. The platform loads the plugin registry for the current tenant.
2. Enabled plugins are loaded at runtime.
3. Plugin event handlers subscribe to the platform event bus.
4. UI components are rendered into declared slots via lazy loading.

## Creating a Plugin

See `docs/architecture/PLUGINS.md` for the full plugin development guide.
