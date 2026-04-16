# TreatmentProcedureModal Acceptance Criteria

1. Modal opens from a provided trigger element and maps the selected treatment into `ModalState`.
2. Content is grouped into Overview, Details, Safety, and Additional sections with visible separators and consistent spacing.
3. Translation resolution follows: current locale -> `pl` -> `en` -> local default string.
4. Localized treatment field values (name, summary, indications, dosage, route, duration, contraindications, side effects, notes, media alt/caption) follow the same locale fallback order.
5. Modal is keyboard accessible: initial focus enters dialog, Tab and Shift+Tab remain trapped, Escape closes modal.
6. Focus returns to the trigger element after closing.
7. Dialog includes semantic ARIA attributes: `role="dialog"`, `aria-modal`, `aria-labelledby`, `aria-describedby`.
8. Layout adapts across mobile and desktop without horizontal scroll at 320px viewport width.
9. Visual style uses translucent blur backdrop, gradient overlay, soft shadow depth, and elevated card separation.
10. Heavy media section can be lazy-loaded when `lazyLoadHeavyContent` is true.
