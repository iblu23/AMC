import type { ProcedureEditorFormData } from '@/features/procedures/procedureEditorFormState';
import type { Staff } from '@/services/adminApi/types';

/**
 * Optional clinic snippets for FAQ AI (Phase 5).
 * Surgeon names are intentionally omitted from the prompt; FAQs use Art Medical Center / AMC voice.
 */
export function buildProcedureFaqClinicContext(
    _formData: ProcedureEditorFormData,
    _staffList: Staff[]
): { pricingSummary: string; surgeonsSummary: string } {
    return {
        pricingSummary: '',
        surgeonsSummary: '',
    };
}
