# Procedure Manager Glass Modal — accessibility & cross-browser QA

Use this checklist before release. Target: **WCAG 2.1 AA** for the modal chrome and form controls.

## Keyboard

- [ ] **Tab** moves focus through interactive elements in logical order (header → fields → preview → actions).
- [ ] **Shift+Tab** reverses order; focus **wraps** inside the dialog (focus trap).
- [ ] **Escape** closes the modal and returns focus to the triggering control.
- [ ] **Space** toggles checkboxes; **Enter** activates focused buttons (native behavior).
- [ ] No keyboard trap outside the dialog while open (body scroll locked).

## Screen readers

- [ ] Dialog has `role="dialog"`, `aria-modal="true"`, `aria-labelledby` pointing to the title id.
- [ ] Primary error uses `role="alert"` and `aria-live="assertive"` when present.
- [ ] Loading skeleton container exposes `aria-busy` / `aria-live="polite"` where implemented.
- [ ] Icon-only close button has **`aria-label`** (“Close procedure manager”).
- [ ] Groups use `role="group"` with `aria-label` or visible headings where appropriate.

## Visual / contrast

- [ ] Text meets **4.5:1** minimum against adjacent background for normal text; **3:1** for large text / UI components where applicable.
- [ ] Focus indicators visible: plum ring (`--pm-focus-ring`) on inputs and buttons.
- [ ] `prefers-reduced-motion`: skeleton shimmer disabled; avoid essential motion-only cues.

## Touch & mobile

- [ ] Buttons and inputs meet **44×44px** minimum touch targets (`--pm-touch-min`, padding on `.pm-btn-*`).
- [ ] No horizontal overflow at 320px width; modal scrolls vertically.
- [ ] **Landscape**: content remains scrollable; header and actions reachable.

## Cross-browser (manual)

| Browser        | Desktop | Mobile / WebView |
| -------------- | ------- | ---------------- |
| Chrome (latest)| [ ]     | [ ]              |
| Edge (latest)  | [ ]     | [ ]              |
| Firefox        | [ ]     | [ ]              |
| Safari (macOS) | [ ]     | [ ]              |
| Safari iOS     | —       | [ ]              |

### Backdrop-filter degradation

- [ ] With `backdrop-filter` **disabled** or unsupported: overlay uses **opaque** fallback (`@supports not` path); text remains readable.

## Data integrity

- [ ] Controlled `ProcedureManagerViewModel` does not drop fields on edit cycles.
- [ ] Save path sends `duration_minutes`, `is_active`, and `treatment` JSON consistent with form state.

## Regression automation

- Run: `npx vitest run src/components/admin/__tests__/ProcedureDesignerModal.test.tsx`
