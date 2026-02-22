---
description: Principal-level engineering workflows for architecture, performance, and security audits on the AMC platform.
---

# AMC Engineering Workflows

## Architecture Decision Workflow
1. **Analyze**: Read `ai-docs/architecture.md` and current code.
2. **Search**: Find existing patterns in `src/domains/**`.
3. **Plan**: Propose minimal changes that preserve existing conventions.
4. **Validate**: Ensure no large rewrites or new heavy dependencies.

## Performance Tuning Workflow
// turbo
1. **Audit**: Run `npm run lighthouse` or equivalent performance check.
2. **Optimize**: Implement lazy loading, SSR/ISR improvements, or bundle reduction.
3. **Verify**: Ensure Lighthouse score ≥ 90 and load time < 2s.

## Security Hardening Workflow
1. **Input Validation**: Use Zod or similar for all API inputs.
2. **Sanitization**: Ensure all outputs are sanitized.
3. **Compliance**: Verify against HIPAA-style standards (PII redaction in logs).

## Incident Response (Production Fix)
1. **Reproduce**: Isolate the issue in dev/staging.
2. **Fix**: Implement the minimal safe fix.
3. **Test**: Add a regression test before deployment.

## Mandatory Check
// turbo
1. Run `npm run typecheck`
// turbo
2. Run `npm run lint`
// turbo
3. Run `npm run build`
