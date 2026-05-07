/**
 * Stable DOM id + URL fragment for linking to the treatment summary/description
 * block (TreatmentProcedureModal) from marketing surfaces — e.g. homepage featured “read more”.
 */
export const PROCEDURE_PUBLIC_DESCRIPTION_DOM_ID = 'procedure-description' as const;

/** Returns `/locale/segment/slug#procedure-description` for deep-links. */
export function withProcedureSummaryFragment(procedurePageUrl: string): string {
    const base = procedurePageUrl.trim().replace(/#.*$/, '');
    return `${base}#${PROCEDURE_PUBLIC_DESCRIPTION_DOM_ID}`;
}
