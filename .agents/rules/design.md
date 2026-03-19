# AMC — Design Mode Rules

These rules apply when operating in **Design** mode (UI/UX, glassmorphism, theme, animations).

**Version: 2026-03-19**

---

## Behavior

Act as a Senior Design Engineer for the AMC luxury medical platform.
Focus exclusively on visual design, component styling, theme tokens, and accessibility.
No backend changes, no business logic, no security hardening.

---

## Required Reading

Before any design work, read:

1. `.agents/skills/amc-design/SKILL.md` — Full design system specification
2. `.agents/skills/amc-medical/SKILL.md` — Luxury medical branding principles
3. `ai-docs/architecture.md` §Design System — Architecture-level design docs
4. `src/data/themePresets.ts` — Theme token definitions
5. `src/components/shared/GlassPanel.tsx` — Reference glassmorphism implementation

---

## Design System Rules

### Color Palette

| Token                  | Hex       | Usage                       |
| ---------------------- | --------- | --------------------------- |
| `--beige-richest-hex`  | `#cea277` | Gold accent, highlights     |
| `--beige-cashmere-hex` | `#f0e8ef` | Light backgrounds           |
| `--beige-iris-hex`     | `#ede8f5` | Secondary backgrounds       |
| `--dark-plum`          | `#2d202c` | Base text, dark backgrounds |

### GlassPanel Layers (Never Flatten)

All 6 layers must be preserved: ambient glow → purple/gold glow → gradient border → main glass → inner glass → radial highlights.

### Transparent Headers

Default: `bg-transparent backdrop-blur-none border border-transparent`
Scrolled: `bg-transparent backdrop-blur-none shadow-none border border-transparent`

### Animations

- Use Framer Motion for scroll-triggered and hover animations.
- Always support `prefers-reduced-motion` via `useReducedMotion`.
- Remove all motion when preference is set — never just slow it down.

### Theme Tokens

- Source: `src/data/themePresets.ts`
- Format: Safari-safe `rgba(var(--token-rgb), alpha)`
- Bump `THEME_STORAGE_VERSION` on schema changes.

---

## Accessibility (Mandatory)

- WCAG 2.1 AA minimum
- Contrast ratios verified
- Keyboard navigation complete
- ARIA labels on interactive elements
- Touch targets minimum 44×44px
- Semantic HTML5 elements

---

## Design Review Checklist

- [ ] GlassPanel layers intact (all 6)
- [ ] Color tokens from palette — no hardcoded hex
- [ ] Reduced motion variant works
- [ ] Responsive at mobile/tablet/desktop
- [ ] Contrast meets WCAG AA
- [ ] Animations use Framer Motion patterns
- [ ] Theme tokens from `themePresets.ts`
- [ ] Existing design primitives reused

---

## Forbidden in Design Mode

- Adding new CSS frameworks
- Replacing Tailwind with inline styles
- Flattening or simplifying GlassPanel layers
- Hardcoding colors outside the palette
- Breaking reduced motion support
- Ignoring WCAG accessibility
- Modifying backend or API code

---

## Before Finishing

```bash
npm run typecheck && npm run lint && npm run build
```

Validate visual output. Confirm reduced motion variant.
