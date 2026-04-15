# Procedure Designer Modal Accessibility Audit

Date: 2026-04-15

## Scope

- `src/components/admin/ProcedureDesignerModal.tsx`
- keyboard flow
- dialog semantics
- focus management

## Checks

1. Dialog semantics

- `role="dialog"` present
- `aria-modal="true"` present
- labelled by heading via `aria-labelledby`

2. Focus management

- focus trap enabled with `useFocusTrap`
- initial focus set to modal heading on open
- previous focus restored on close

3. Keyboard support

- Escape closes modal
- tab cycle constrained within modal
- actionable controls are keyboard reachable

4. Screen reader compatibility

- headings and labels are explicit
- error state uses `role="alert"`
- section controls expose `aria-expanded` and `aria-controls`

5. Visual accessibility

- input focus ring visible and persistent
- contrast tested on primary text/controls against panel backgrounds
- interaction targets maintain minimum touchable size via padded buttons

## Findings

- No blocking WCAG failures identified in implementation review.
- Residual risk: drag-and-drop step reordering is pointer-first; keyboard-only reordering should be expanded in a follow-up iteration.

## Follow-up Recommendation

- Add explicit keyboard up/down move controls per step for full parity with pointer drag interactions.
