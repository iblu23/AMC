# Automatic Skill Routing — Context Reduction Layer

**Version:** 2026-03-30

This layer enables automatic selection of writing skills based on task intent, eliminating the need to manually specify skills in most requests. It reduces prompt complexity, cuts token usage, ensures consistent skill application, and improves output quality without additional prompt engineering.

---

## Table of Contents

1. [Overview](#overview)
2. [Execution Flow](#execution-flow)
3. [Skill Map](#skill-map)
4. [Intent Detection](#intent-detection)
5. [Matching Rules](#matching-rules)
6. [Fallback Behaviour](#fallback-behaviour)
7. [Constraints](#constraints)
8. [Examples](#examples)
9. [Output Behaviour](#output-behaviour)
10. [Registered Skills](#registered-skills)
11. [Future Enhancements](#future-enhancements)

---

## Overview

### Problem

Manual skill selection in every request adds token overhead and cognitive load:

```text
Reference:
  agent: conversion
  rules: tone, medical
  skills: headline-generator, cta-optimizer

Task:
Improve homepage hero section
```

### Solution

Omit `skills` — the system infers them from the task description:

```text
Reference:
  agent: conversion
  rules: tone, medical

Task:
Improve homepage hero section
```

The system detects `hero` → resolves `["headline-generator", "cta-optimizer"]` from the skill map and executes them automatically.

### Impact

| Metric                    | Before             | After         |
| ------------------------- | ------------------ | ------------- |
| Tokens per request        | Baseline           | 50–70% fewer  |
| Skill consistency         | Manual, varied     | Deterministic |
| Prompt engineering effort | Every request      | Near zero     |
| Output quality            | Operator-dependent | Standardised  |

---

## Execution Flow

```
1. Apply rules       → AI_SYSTEM_PROMPT.md + agent-specific rules
2. Load agent        → Select agent context (conversion, medical, assistant)
3. Detect intent     → Extract keywords from task description
4. Select skills     → Match keywords against ai-docs/skill-map/{agent}.json
5. Execute skills    → Run matched skills in sequence
6. Apply flow        → Post-processing if a flow is specified
```

### Preconditions

- `AI_SYSTEM_PROMPT.md` is always applied first (non-negotiable).
- Agent rules from `.github/copilot-instructions.md` and `AGENTS.md` remain in effect.
- Skill execution follows the guardrails defined in each skill's `SKILL.md`.

---

## Skill Map

Skill maps live in `ai-docs/skill-map/` as JSON files, one per agent role:

```
ai-docs/
  skill-map/
    conversion.json     # Conversion-focused tasks (headlines, CTAs, campaigns)
    medical.json        # Medical content tasks (FAQs, safety, compliance)
    assistant.json      # General mixed-intent tasks
```

### Schema

```json
{
    "_description": "Human-readable purpose of this map",
    "_agent": "agent-name",
    "_fallback": ["skill-id"],
    "keyword": ["skill-id", "skill-id"]
}
```

| Field          | Type       | Required | Purpose                                       |
| -------------- | ---------- | -------- | --------------------------------------------- |
| `_description` | `string`   | Yes      | Documents the map's scope                     |
| `_agent`       | `string`   | Yes      | Agent this map belongs to                     |
| `_fallback`    | `string[]` | Yes      | Default skills when no keywords match         |
| `{keyword}`    | `string[]` | Yes      | Intent keyword → array of skill IDs to invoke |

### File References

| Map                                          | Agent      | Fallback Skill       |
| -------------------------------------------- | ---------- | -------------------- |
| [conversion.json](skill-map/conversion.json) | conversion | `headline-generator` |
| [medical.json](skill-map/medical.json)       | medical    | `faq-generator`      |
| [assistant.json](skill-map/assistant.json)   | assistant  | `safety-validator`   |

---

## Intent Detection

Intent detection uses simple keyword extraction from the task description. No NLP libraries or embeddings are required.

### Algorithm

```
1. Lowercase the task description
2. Tokenise into words (split on whitespace and punctuation)
3. For each token, check if it exists as a key in the active skill map
4. Collect all matched skill arrays
5. Merge and deduplicate
6. If result is empty → use _fallback
7. Cap at 3 skills maximum
```

### Keyword Sources

Keywords are derived from:

- The user's explicit task description
- Section or component names mentioned in the request
- Action verbs that map to specific skill domains

---

## Matching Rules

These rules govern how keywords resolve to skills:

| Rule                              | Behaviour                                                         |
| --------------------------------- | ----------------------------------------------------------------- |
| **Exact match only**              | Only exact keyword hits count. No stemming, no fuzzy matching.    |
| **Multiple matches merge**        | If `hero` and `cta` both match, union their skill arrays.         |
| **Deduplication**                 | Duplicate skill IDs are removed after merging.                    |
| **Order preserved**               | Skills execute in the order they first appear in the merged list. |
| **Cap at 3**                      | Maximum 3 skills per request — excess skills are dropped.         |
| **No keyword → fallback**         | When zero keywords match, use the `_fallback` array.              |
| **Unknown agent → assistant map** | If the agent name has no map file, fall back to `assistant.json`. |

### Priority

When the same keyword appears in multiple maps (e.g., an assistant-mode request that could match conversion or medical keywords), use only the map for the active agent. Do not cross-reference maps.

---

## Fallback Behaviour

Every agent map defines a `_fallback` array. Fallbacks activate when:

- The task description contains no recognised keywords.
- All matched keywords resolve to empty arrays.
- The agent name has no corresponding map file.

| Agent      | Fallback Skill       | Rationale                                              |
| ---------- | -------------------- | ------------------------------------------------------ |
| conversion | `headline-generator` | Most conversion tasks involve headline-level copy      |
| medical    | `faq-generator`      | Most medical requests need patient-facing Q&A          |
| assistant  | `safety-validator`   | General tasks should at minimum pass compliance review |

---

## Constraints

These constraints are non-negotiable:

1. **Maximum 3 skills per request.** If intent detection resolves more than 3, keep the first 3 by order of appearance and discard the rest.
2. **No skill duplication.** Each skill executes exactly once per request.
3. **No invented skills.** Only skills defined in `.github/skills/` are valid. If a keyword maps to an undefined skill ID, that mapping is ignored.
4. **No cross-map resolution.** Use only the map that matches the active agent.
5. **Skill guardrails remain enforced.** Automatic selection does not bypass any guardrail defined in the skill's `SKILL.md`.
6. **`AI_SYSTEM_PROMPT.md` always applies first.** Skill routing never overrides the master system prompt.

---

## Examples

### Example 1: Hero Section Improvement

```text
Reference:
  agent: conversion
  rules: tone, medical

Task:
Improve homepage hero section
```

**Detection:**

| Token    | Match? | Skills                                    |
| -------- | ------ | ----------------------------------------- |
| improve  | No     | —                                         |
| homepage | Yes    | `["headline-generator", "cta-optimizer"]` |
| hero     | Yes    | `["headline-generator", "cta-optimizer"]` |
| section  | No     | —                                         |

**Merged skills:** `["headline-generator", "cta-optimizer"]`

**Execution:** `headline-generator` → `cta-optimizer`

---

### Example 2: Treatment FAQ

```text
Reference:
  agent: medical
  rules: tone, medical

Task:
Write patient FAQs for rhinoplasty procedure
```

**Detection:**

| Token       | Match? | Skills              |
| ----------- | ------ | ------------------- |
| write       | No     | —                   |
| patient     | Yes    | `["faq-generator"]` |
| faqs        | No     | —                   |
| faq         | No     | —                   |
| rhinoplasty | No     | —                   |
| procedure   | Yes    | `["faq-generator"]` |

**Merged skills:** `["faq-generator"]`

**Execution:** `faq-generator`

---

### Example 3: Mixed Intent

```text
Reference:
  agent: conversion
  rules: tone, medical

Task:
Improve CTA and hero section for the landing page
```

**Detection:**

| Token   | Match? | Skills                                    |
| ------- | ------ | ----------------------------------------- |
| improve | No     | —                                         |
| cta     | Yes    | `["cta-optimizer"]`                       |
| hero    | Yes    | `["headline-generator", "cta-optimizer"]` |
| landing | Yes    | `["headline-generator", "cta-optimizer"]` |
| page    | No     | —                                         |

**Merged skills:** `["cta-optimizer", "headline-generator"]`

**Execution:** `cta-optimizer` → `headline-generator`

---

### Example 4: Compliance Review

```text
Reference:
  agent: medical
  rules: tone, medical

Task:
Review treatment page copy for compliance
```

**Detection:**

| Token      | Match? | Skills                 |
| ---------- | ------ | ---------------------- |
| review     | Yes    | `["safety-validator"]` |
| treatment  | Yes    | `["faq-generator"]`    |
| page       | No     | —                      |
| copy       | No     | —                      |
| compliance | Yes    | `["safety-validator"]` |

**Merged skills:** `["safety-validator", "faq-generator"]`

**Execution:** `safety-validator` → `faq-generator`

---

### Example 5: No Match (Fallback)

```text
Reference:
  agent: conversion
  rules: tone, medical

Task:
Update the about page typography
```

**Detection:** No keywords match any entry in `conversion.json`.

**Fallback:** `["headline-generator"]`

**Execution:** `headline-generator`

---

## Output Behaviour

When skill routing is active, the AI:

- **Does not mention** which skills were selected.
- **Does not explain** the matching logic.
- **Does not list** detected keywords.
- **Only returns** the final polished output.

The routing layer is invisible to the end user. Skill selection metadata is internal context only.

---

## Registered Skills

These are the only valid skill IDs for skill-map values:

| Skill ID             | Path                                         | Domain                   |
| -------------------- | -------------------------------------------- | ------------------------ |
| `headline-generator` | `.github/skills/headline-generator/SKILL.md` | Short premium headlines  |
| `cta-optimizer`      | `.github/skills/cta-optimizer/SKILL.md`      | CTA button/banner copy   |
| `faq-generator`      | `.github/skills/faq-generator/SKILL.md`      | Patient treatment FAQs   |
| `safety-validator`   | `.github/skills/safety-validator/SKILL.md`   | Medical compliance audit |

Adding new skills requires:

1. Create the skill directory and `SKILL.md` under `.github/skills/{skill-id}/`.
2. Add keyword mappings to the relevant `ai-docs/skill-map/*.json` files.
3. Register the skill in `AI_WRITING_SKILLS.md` and `.github/copilot-instructions.md`.

---

### Agent Frameworks & Tooling

| Tool                           | Features / Notes                                                                   |
| ------------------------------ | ---------------------------------------------------------------------------------- |
| LangChain + LangGraph          | Multi-step workflows, retrieval-augmented generation, memory, graph orchestration. |
| CrewAI                         | Multi-agent collaboration: Researcher, Coder, Reviewer agents coordinate tasks.    |
| Microsoft AutoGen              | Multi-agent dialog framework with built-in coordination.                           |
| OpenAI Custom GPTs / Agents    | Rapid agent prototyping, API tool calls, and structured planning.                  |
| Orchestral AI                  | Cross-provider tool orchestration with deterministic execution.                    |
| Agent Lifecycle Toolkit (ALTK) | Handles lifecycle, monitoring, safety, pre/post-processing for production agents.  |

## Future Enhancements

These are optional upgrades for later iterations. Do not implement unless explicitly requested.

| Enhancement                    | Description                                                        |
| ------------------------------ | ------------------------------------------------------------------ |
| **Weighted scoring**           | Assign weight to keywords based on position and frequency          |
| **Context-aware ranking**      | Use surrounding context (page type, component) to rank skills      |
| **Usage analytics**            | Track which skills are invoked most to refine keyword coverage     |
| **Compound keyword matching**  | Match multi-word phrases (e.g., "hero section") as single keywords |
| **Skill chaining directives**  | Define explicit execution order when skills have dependencies      |
| **Per-locale skill overrides** | Different keyword maps for `pl`, `en`, `de` locale tasks           |

---

## Mental Model

```
Task → Intent Detection → Skill Selection → Skill Execution → Output
```

This replaces:

```
Task → Manual skill specification → Prompt engineering → Output
```

The goal is zero-config skill routing for every writing request in the AMC workspace.
