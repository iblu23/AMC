# Procedures API Contract (Modal Redesign)

## Version

- Contract version: `2026-04-15.procedures.v2`
- Backward compatibility: additive extension on existing `/api/procedures` routes
- Auth scope: unchanged (`admin` / `superadmin` for mutations)

## Envelope

All responses use:

```json
{
    "success": true,
    "data": {}
}
```

Error envelope:

```json
{
    "success": false,
    "error": "message"
}
```

## List Procedures

- `GET /api/procedures?lang=pl&search=&active_only=true`
- Auth: public

Response `data[]` includes:

- `id`, `name`, `slug`, `category`, `subcategory`
- `description`, `duration_minutes`, `is_active`, `is_featured`
- `created_at`, `updated_at`

## Get Procedure by ID or Slug

- `GET /api/procedures/{slugOrId}?lang=pl`
- Auth: public

Response `data` includes all base procedure fields plus:

- `steps[]`
- `assigned_staff[]`
- `treatment`

`treatment` runtime workflow extension:

```json
{
    "locale": "pl",
    "objective": "...",
    "scope": "...",
    "prerequisites": ["..."],
    "workflow_inputs": [
        {
            "id": "input-1",
            "name": "Patient consent",
            "type": "checkbox",
            "required": true,
            "default": null,
            "description": "Signed before admission"
        }
    ],
    "workflow_outputs": [
        {
            "id": "output-1",
            "name": "Discharge summary",
            "type": "document",
            "required": true,
            "description": "Issued post procedure"
        }
    ],
    "workflow_steps": [
        {
            "id": "step-1",
            "order": 0,
            "title": "Pre-op review",
            "description": "Checklist",
            "details": "Detailed notes",
            "roleId": "role-1"
        }
    ],
    "workflow_roles": [
        {
            "id": "role-1",
            "name": "Surgeon",
            "responsibilities": ["Final assessment"]
        }
    ],
    "workflow_responsibilities": [
        {
            "id": "resp-1",
            "roleId": "role-1",
            "summary": "Approve suitability"
        }
    ],
    "workflow_approvals": [
        {
            "id": "approval-1",
            "roleId": "role-1",
            "status": "pending",
            "note": "Awaiting review",
            "approvedAt": null,
            "approvedBy": null
        }
    ],
    "workflow_dependencies": [
        {
            "id": "dep-1",
            "procedureId": 14,
            "relation": "requires",
            "note": "Requires baseline consultation"
        }
    ],
    "workflow_attachments": [
        {
            "id": "att-1",
            "name": "Checklist.pdf",
            "url": "https://...",
            "mimeType": "application/pdf",
            "sizeBytes": 124000,
            "safe": true
        }
    ],
    "custom_field_definitions": [
        {
            "id": "cf-1",
            "key": "arrivalWindow",
            "label": "Arrival Window",
            "type": "text",
            "required": false,
            "condition": null,
            "children": []
        }
    ],
    "runtime_field_schema": {
        "layout": "multi-section"
    },
    "runtime_field_values": {
        "arrivalWindow": "08:00-09:00"
    },
    "workflow_version": 1,
    "editorial_status": "draft",
    "created_at": "...",
    "updated_at": "..."
}
```

## Create Procedure

- `POST /api/procedures`
- Auth: `admin|superadmin`
- Content type: `application/json` or `multipart/form-data`

Minimum payload:

```json
{
    "name": "Procedure name",
    "description": "Optional",
    "treatment": {
        "locale": "pl",
        "objective": "...",
        "workflow_steps": []
    }
}
```

## Update Procedure

- `PUT /api/procedures/{slugOrId}`
- Auth: `admin|superadmin`
- Content type: `application/json` or `multipart/form-data`

- Supports partial update for all base fields and `treatment` workflow extension.

## Delete Procedure

- `DELETE /api/procedures/{slugOrId}`
- Auth: `admin|superadmin`
- Semantics: soft archive in service logic.

## Versioning, Timestamps, and Audit

- `workflow_version` stored on `procedure_treatments`
- `created_at` and `updated_at` returned on procedures and treatment records
- workflow mutation snapshots persisted in `procedure_treatment_versions`
- workflow actions logged in `procedure_treatment_audit_logs`

## Security Requirements

- Mutation endpoints require `requireProceduresManage`
- Runtime schema payload validated with Zod in `src/server/validators/procedures.ts`
- Attachment URLs validated as absolute URLs; unsafe attachments rejected by validation and UI sanitization.
