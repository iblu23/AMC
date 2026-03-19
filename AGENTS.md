# AMC Agent Configuration

Agent rules and subagent orchestration for the AMC luxury medical platform. Mirrored from Copilot (`.github/copilot-instructions.md`) and Kilocode (`.kilocode/rules/`).

---

## Primary Agent: AMC AGENT

Principal-level full-stack engineer that safely designs, builds, audits, optimizes, secures, tests, and deploys the AMC platform.

**Source**: `.claude/agents/AMC AGENT.agent.md` (Claude), `.cursor/rules/amc-vision.mdc` (Cursor)

---

## Mode-Specific Rules

Apply the appropriate rule when switching context:

| Mode        | Cursor Rule                     | When to Use                              |
| ----------- | ------------------------------- | ---------------------------------------- |
| Code        | `.cursor/rules/code.mdc`        | Feature development, bug fixes           |
| Architect   | `.cursor/rules/architect.mdc`   | Planning, design, architecture proposals |
| Debug       | `.cursor/rules/debug.mdc`       | Bug investigation and fixing             |
| Review      | `.cursor/rules/review.mdc`      | Code review, analysis                    |
| Security    | `.cursor/rules/security.mdc`    | Security hardening, vulnerability fixes  |
| Design      | `.cursor/rules/design.mdc`      | Glassmorphism, UI components, theme      |
| Performance | `.cursor/rules/performance.mdc` | LCP, INP, FPS, bundle size, caching      |
| Antigravity | `.cursor/rules/antigravity.mdc` | Physics simulation, 3D research module   |

---

## Domain Skills

Load the relevant skill before working in its domain:

| Skill                    | Path                                                                                 | When to Use                                     |
| ------------------------ | ------------------------------------------------------------------------------------ | ----------------------------------------------- |
| amc-engineering          | `.cursor/skills/amc-engineering/SKILL.md`                                            | Architecture, SSR/ISR, performance, DB, testing |
| amc-design               | `.cursor/skills/amc-design/SKILL.md`                                                 | Glassmorphism, UI components, theme, animations |
| amc-medical              | `.cursor/skills/amc-medical-skill/SKILL.md` or `.agents/skills/amc-medical/SKILL.md` | Luxury medical UX, branding, accessibility      |
| amc-security             | `.cursor/skills/amc-security/SKILL.md`                                               | WAF, auth, compliance, threat modeling          |
| antigravity-orchestrator | `.cursor/skills/antigravity-orchestrator/SKILL.md`                                   | Multi-step tasks, visual validation, research   |

---

## Subagent / Orchestrator Rules (Antigravity)

For complex multi-step tasks requiring visual verification or deep research:

**Source**: `.agents/antigravity-rules.md`

### Orchestration Protocol

1. **Browser Sub-Agent**: UI changes → verify visual layout, accessibility, Glassmorphism adherence
2. **Search Sub-Agent**: Unfamiliar dependencies → find best practices, security advisories
3. **Terminal**: Code changes → `npm run typecheck && npm run lint && npm run build`

### Visual Validation Policy

1. Mockup/Plan → Implement → Verify (browser check) → Refine
2. Compare against design system (GlassPanel Layers 0–5)
3. Check for FOUC, reduced motion support

---

## Rules Sync

External rules stay aligned via:

```bash
npm run rules:sync   # Sync .github/copilot-instructions.md → .kilocode/rules/amc.md
npm run rules:check  # Verify no drift
```
