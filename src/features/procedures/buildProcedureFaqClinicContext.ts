import type { ProcedureEditorFormData } from '@/features/procedures/procedureEditorFormState';
import type { Staff } from '@/services/adminApi/types';

/**
 * Builds optional clinic snippets for FAQ AI (Phase 5). Only facts present in authoring state.
 */
export function buildProcedureFaqClinicContext(
    formData: ProcedureEditorFormData,
    staffList: Staff[]
): { pricingSummary: string; surgeonsSummary: string } {
    const assigned = staffList.filter((m) => formData.staff_ids.includes(m.id));

    const surgeonsSummary =
        assigned.length === 0
            ? ''
            : assigned
                  .map((m) => {
                      const bits = [
                          m.name,
                          m.title,
                          m.specialization || m.specialties,
                          typeof m.total_surgeries === 'number' && m.total_surgeries > 0
                              ? `${m.total_surgeries}+ procedures listed in clinic directory`
                              : '',
                      ].filter(Boolean);
                      return bits.join(' — ');
                  })
                  .join('\n');

    return {
        pricingSummary: '',
        surgeonsSummary,
    };
}
