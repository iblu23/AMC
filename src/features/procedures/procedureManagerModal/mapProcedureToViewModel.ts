import type { Procedure } from '@/services/adminApi';

import { createTempId, defaultProcedureManagerViewModel, defaultRuntimeFieldSchema } from './defaults';
import type { DynamicFieldDefinition, EditorialStatus, ProcedureManagerViewModel } from './types';

function asEditorialStatus(v: unknown): EditorialStatus {
    const allowed: EditorialStatus[] = [
        'draft',
        'in_review',
        'approved',
        'scheduled',
        'published',
        'archived',
    ];
    return typeof v === 'string' && (allowed as string[]).includes(v)
        ? (v as EditorialStatus)
        : 'draft';
}

/**
 * Maps API {@link Procedure} into {@link ProcedureManagerViewModel} for the manager modal.
 */
export function mapProcedureToViewModel(procedure: Procedure): ProcedureManagerViewModel {
    const treatment = procedure.treatment;

    return {
        title: procedure.name ?? '',
        objective: treatment?.objective ?? procedure.description ?? '',
        scope: treatment?.scope ?? '',
        prerequisites:
            treatment?.prerequisites && treatment.prerequisites.length > 0
                ? treatment.prerequisites
                : [''],
        outputs:
            treatment?.workflow_outputs && treatment.workflow_outputs.length > 0
                ? treatment.workflow_outputs.map((item) => item.name)
                : [''],
        steps:
            treatment?.workflow_steps && treatment.workflow_steps.length > 0
                ? [...treatment.workflow_steps]
                      .sort((a, b) => a.order - b.order)
                      .map((step) => ({
                          id: step.id,
                          order: step.order,
                          title: step.title,
                          description: step.description ?? undefined,
                          details: step.details ?? undefined,
                      }))
                : [
                      {
                          id: createTempId(),
                          order: 0,
                          title: '',
                          description: '',
                          details: '',
                      },
                  ],
        inputs:
            treatment?.workflow_inputs && treatment.workflow_inputs.length > 0
                ? treatment.workflow_inputs.map((item) => ({
                      id: item.id,
                      name: item.name,
                      type: item.type,
                      required: item.required,
                      default: String(item.default ?? ''),
                  }))
                : [
                      {
                          id: createTempId(),
                          name: '',
                          type: 'text',
                          required: false,
                          default: '',
                      },
                  ],
        rolesAndResponsibilities:
            treatment?.workflow_responsibilities && treatment.workflow_responsibilities.length > 0
                ? treatment.workflow_responsibilities.map((item) => item.summary)
                : [''],
        approvals:
            treatment?.workflow_approvals && treatment.workflow_approvals.length > 0
                ? treatment.workflow_approvals.map((item) => item.note ?? item.status)
                : [''],
        dependencies:
            treatment?.workflow_dependencies && treatment.workflow_dependencies.length > 0
                ? treatment.workflow_dependencies.map(
                      (item) => item.note ?? String(item.procedureId)
                  )
                : [''],
        attachments:
            treatment?.workflow_attachments?.map((item) => ({
                id: item.id,
                name: item.name,
                url: item.url,
                mimeType: item.mimeType ?? undefined,
                safe: item.safe,
            })) ?? [],
        runtimeFieldSchema:
            (treatment?.custom_field_definitions as DynamicFieldDefinition[] | undefined) ??
            defaultRuntimeFieldSchema,
        runtimeFieldValues: treatment?.runtime_field_values ?? {},
        durationMinutes: procedure.duration_minutes ?? defaultProcedureManagerViewModel.durationMinutes,
        estimatedPrice: procedure.price ?? 0,
        priceText: procedure.price_text ?? '',
        editorialStatus: asEditorialStatus(treatment?.editorial_status),
        isActive: procedure.is_active ?? true,
    };
}
