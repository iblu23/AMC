---
name: antigravity-orchestrator
description: Principal-level skill for orchestrating browser, search, and terminal sub-agents to ensure premium quality, security, and visual excellence on the AMC platform.
---

# AntiGravity Orchestrator Skill

Use this skill when performing complex tasks that require visual verification, deep research, or multi-step validation.

## Orchestration Protocols

### 1. Visual Validation (UI/UX)
Whenever you modify UI components or styles:
1.  **Plan**: Draft the UI change in a `walkthrough` artifact.
2.  **Apply**: Implement the changes.
3.  **Validate**: 
    - Call `browser_subagent` to navigate to the affected page.
    - Check for Glassmorphism adherence (Layer 0-5).
    - Verify responsiveness and accessibility.
4.  **Evidence**: Document the browser results in the final walkthrough.

### 2. Research & Documentation (Search)
Whenever you encounter unfamiliar patterns or dependencies:
1.  **Search**: Use `search_web` to find the latest documentation and security advisories.
2.  **Check**: Cross-reference with `ai-docs/` to ensure architectural alignment.
3.  **Update**: If patterns change, update the relevant `ai-docs/` file.

### 3. Integrated Verification (Terminal)
After any implementation:
1.  **Run**: `npm run typecheck && npm run lint`.
2.  **Fix**: Address all issues synchronously.
3.  **Build**: Ensure `npm run build` succeeds if the task involves architectural changes.

## Tool Utilization Guidelines

- **Browser Sub-Agent Task Format**: 
  "Navigate to [URL], verify the [Component Name] adheres to luxury design standards, check for backdrop blurs and gradient borders. Confirm no FOUC."
- **Search Query Format**: 
  "best practices for [Standard/Library] in Next.js 15 App Router luxury medical app"

## Domain Alignment
Ensure all domain-driven modules follow the `src/domains/{domain}` structure with strict validation and typing.
