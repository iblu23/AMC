/**
 * Prompt 20010 — Phase 12 final system integration (canonical spec text for agents and reviews).
 * Repository name: PHASE12 / prompt 20010.
 */
export const PROMPT_20010_PHASE12_INTEGRATION = `
PHASE 12 — FINAL SYSTEM INTEGRATION (Production-Ready) — Prompt 20010

OBJECTIVE
Deliver a production-ready end-to-end path: Editor (draft) → AI orchestration → SEO Validator → Publishing gate,
with explicit contracts, idempotent readiness checks, observability, security, tests, and operations runbooks.

MODULE BOUNDARIES
1) Editor: captures procedure draft, structured sections, workflow (editorial_status), SEO fields, snapshots for rollback.
2) AI: sequential orchestration (Phases 3–6) via /api/ai/procedure-content-generator; abortable; fingerprint-based staleness.
3) Validator: validateProcedureSeo (shared rules with proceduresService publish checks).
4) Publishing: create/update procedure with editorial_status; blocked on critical SEO + score threshold + optional override.

DATA FLOW (SEQUENTIAL)
Draft save → optional AI run → Validator report → Publishing decision (server enforces same gates).

REST
POST /api/admin/procedures/integration-readiness — JSON body per integrationReadinessRequestSchema; response mirrors ProcedureIntegrationResult (sanitized).

IDEMPOTENCY
Readiness evaluation is idempotent for identical validation inputs and fingerprints; safe to retry.

FAILURE MODES
- Validator critical → publishing blocked.
- Publish target published|scheduled with score < threshold and no override → blocked.
- Orchestration completed earlier but topic fingerprint drift → AI stale; end-to-end readiness false until re-run or snapshot restore.

OBSERVABILITY
correlationId per evaluation; structured logs: subsystem procedure-integration, readinessFingerprint, endToEndReady.

SECURITY
Admin JWT (settings:manage) on integration-readiness; AI routes use requireSettingsAdmin; no raw content in audit buffer.

ACCEPTANCE
End-to-end readiness aligns with editor + server; tests pass; logs include correlation without PII content payloads.
`.trim();
