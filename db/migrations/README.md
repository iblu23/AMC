# Migration Governance

This folder is the auditable control plane for schema releases.

## Three Layers

1. Schema lifecycle
    - Typed schema lives in `src/db/schema.ts`.
    - Executable migrations live in `drizzle/`.
    - Rollback assets for the latest release live in `db/migrations/rollbacks/`.
2. Ingestion and writes
    - Runtime write paths such as `src/app/api/visits/route.ts` are insert/update only.
    - Application code must not execute DDL.
3. Reporting and reads
    - Read paths such as `src/app/api/dashboard/analytics/route.ts` aggregate from migrated tables only.
    - Reporting code must assume schema is provisioned before rollout.

## Naming Standard

- Drizzle migration files: `NNNN_snake_case.sql`
- Rollback files: `<drizzle-tag>.sql`
- Governance companions in this folder: `YYYYMMDD_##_<scope>.sql|md`

## Release Gates

Run these gates before merging schema-affecting analytics changes:

1. `npm run db:lint`
2. `npm run db:migrate:dry-run`
3. `npm run test:analytics-platform`
4. `npm run db:rollback:rehearse`

`db:migrate:dry-run` is executed against an ephemeral CI PostgreSQL instance. The migration must apply cleanly and pass `npm run db:validate`.

## Freeze Policy

- No ad-hoc DDL may be merged in runtime application code.
- No schema bootstrap logic may run inside route handlers, repositories, or services.
- All schema changes must ship through `src/db/schema.ts`, `drizzle/`, and a matching rollback file for the latest migration.

## Cutover

1. Merge migration and rollback assets.
2. Run the migration gates in CI.
3. Apply migrations before deploying application instances.
4. Deploy application code only after migrated schema is available.

## Rollback

1. Execute the latest rollback file in `db/migrations/rollbacks/` against the release candidate database.
2. Verify the annotated table assertions.
3. Re-run `npm run db:migrate` to confirm forward recovery.
