# AMC Platform — Monorepo Strategy

## Tooling

- **Package manager:** `pnpm` workspaces
- **Task orchestration:** `turbo` (Turborepo)
- **Module resolution:** ESNext + Node/Bundler

## Workspaces

```yaml
# pnpm-workspace.yaml
packages:
  - .
  - packages/*
  - plugins/*
```

| Workspace | Path | Responsibility |
|-------------|------|----------------|
| `amc-website-vision` | `.` | Main Next.js 15 application |
| `@amc-platform/plugin-sdk` | `packages/plugin-sdk/` | Plugin manifest types, slots, events |
| `@amc-platform/platform-config` | `packages/platform-config/` | TenantConfig Zod schemas, defaults |
| Plugin packages | `plugins/{plugin-id}/` | Optional plugin implementations |

## Dependency Management

- Use `workspace:*` for internal dependencies.
- Pin external dependencies in the root `package.json`.
- Avoid duplicating dependencies across workspaces.

## Turbo Pipelines

```json
{
  "tasks": {
    "lint": { "dependsOn": ["^lint"] },
    "typecheck": { "dependsOn": ["^typecheck"] },
    "build": { "dependsOn": ["^build", "typecheck", "lint"] },
    "test": { "dependsOn": ["^build"] }
  }
}
```

## Naming Conventions

| Category | Convention | Example |
|----------|------------|---------|
| Components | PascalCase | `BookingWidget.tsx` |
| Hooks | `use*` + camelCase | `useTenantConfig.ts` |
| API routes | `route.ts` in `src/app/api/**/` | `src/app/api/v1/staff/route.ts` |
| Express routes | `server/routes/` + `server/controllers/` | `server/routes/bookings.ts` |
| Services | camelCase noun | `bookingService.ts` |
| Repositories | camelCase noun + `.repository.ts` | `booking.repository.ts` |
| DTOs | PascalCase + `Dto` | `CreateStaffDto` |
| Files | kebab-case | `tenant-context.ts` |

## Boundaries

- `packages/platform-config` must not import app-specific code.
- `packages/plugin-sdk` must contain only types and constants.
- Plugins must not depend on each other except through declared `requires.plugins`.
- Core `src/` must not depend on plugin internals; only on plugin registry and slots.

## CI

Run affected tasks only:

```bash
pnpm turbo run build typecheck lint --filter=...[origin/main]
```
