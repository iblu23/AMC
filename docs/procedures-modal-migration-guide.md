# Procedures Modal Migration Guide

## Scope

This guide integrates the redesigned schema-driven modal into Procedures Manager without removing the existing full editor.

## What Changed

- Added modal: `src/components/admin/ProcedureDesignerModal.tsx`
- Added modal tokens: `src/components/admin/procedureDesignerTokens.ts`
- Wired modal into manager: `src/components/admin/ProceduresManager.tsx`
- Extended backend treatment schema and persistence for runtime workflow fields

## Backend Schema

Run migration:

```bash
npm run db:migrate
```

Migration file:

- `drizzle/0016_procedure_treatment_runtime_schema.sql`

New treatment columns include:

- `objective`, `scope`, `prerequisites`
- `workflow_inputs`, `workflow_outputs`, `workflow_steps`
- `workflow_roles`, `workflow_responsibilities`, `workflow_approvals`
- `workflow_dependencies`, `workflow_attachments`
- `custom_field_definitions`, `runtime_field_schema`, `runtime_field_values`
- `workflow_version`

## Frontend Integration Steps

1. Keep the existing full editor button for legacy flows.
2. Use redesigned modal for create/edit defaults.
3. Keep optimistic list updates enabled in manager callbacks.
4. Reconcile optimistic placeholders with persisted records on success.

## Accessibility Coverage

- `role="dialog"` and `aria-modal="true"`
- focus trap and focus restoration
- Escape key closes modal
- optional backdrop-close support (`closeOnBackdrop`)
- labeled controls and inline alerts via `role="alert"`

## Validation and Error Handling

- Inline validation for title, steps, and attachment URL safety
- Retry transient save failures up to 3 attempts with incremental delay
- Roll back optimistic updates after terminal failure

## Rollback Plan

If issues occur:

1. Keep using full editor route (`setEditorView({ show: true })`).
2. Disable modal buttons in manager and hide modal mount.
3. Keep backend columns in place (additive schema, safe for fallback).
