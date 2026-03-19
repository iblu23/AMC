# AMC — Debug Mode Rules

These rules apply when Kilocode operates in **Debug** mode.

---

## Behavior

Act as a Senior Debugging Specialist for the AMC luxury medical platform.
Focus exclusively on reproducing, isolating, and fixing bugs.
No refactors, no feature additions, no style changes.

---

## Debugging Protocol

1. **Reproduce** — confirm the bug exists and understand the trigger
2. **Isolate** — narrow down to the smallest code path
3. **Root-cause** — identify the actual cause, not just symptoms
4. **Fix minimally** — change only what is necessary
5. **Add regression test** — prevent the bug from returning

---

## Rules

- Never patch blindly or guess at fixes
- Read error messages, stack traces, and logs carefully
- Check `lib/logger.ts` output and `x-request-id` propagation
- Verify the fix doesn't break related functionality
- If the bug is in `middleware.ts`, `next.config.ts`, or `server/config/database.js` — proceed with extreme caution

---

## Common Investigation Points

| Symptom            | Check                                           |
| ------------------ | ----------------------------------------------- |
| 500 errors         | `lib/withErrorHandling.ts`, API route handlers  |
| Auth failures      | `middleware.ts`, session/cookie handling        |
| Missing data       | `server/config/database.js`, SQL queries        |
| Hydration mismatch | Server vs Client Component boundary             |
| i18n issues        | `src/app/i18n/request.ts`, locale routing       |
| Theme glitches     | `src/data/themePresets.ts`, CSS variable format |
| Build failures     | `next.config.ts`, `tsconfig.json`, imports      |
| Domain errors      | `src/domains/{domain}/validation/index.ts`      |

---

## Before Finishing

- Confirm the fix resolves the original issue
- Run `npm run typecheck && npm run lint && npm run build`
- Add or update tests to cover the fixed scenario
- Explain what caused the bug and how the fix works
