/** Medical Travel Orchestration — Input Validation */

import type {
    MedicalAssessmentData,
    DestinationSelectionData,
    TemporalPlanningData,
    MobilityMappingData,
    RecoveryTimelineData,
    PatientProfile,
} from '../types';

export interface ValidationResult {
    valid: boolean;
    errors: Record<string, string>;
}

const ICD10_PATTERN = /^[A-Z]\d{2}(\.\d{1,4})?$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[\d\s-]{7,20}$/;

function createResult(errors: Record<string, string>): ValidationResult {
    return { valid: Object.keys(errors).length === 0, errors };
}

export function validatePatientProfile(data: Partial<PatientProfile>): ValidationResult {
    const errors: Record<string, string> = {};

    if (!data.firstName?.trim()) errors.firstName = 'validation.required';
    if (!data.lastName?.trim()) errors.lastName = 'validation.required';
    if (!data.dateOfBirth) errors.dateOfBirth = 'validation.required';
    if (!data.nationality?.trim()) errors.nationality = 'validation.required';

    if (data.email && !EMAIL_PATTERN.test(data.email)) {
        errors.email = 'validation.invalidEmail';
    }
    if (data.phone && !PHONE_PATTERN.test(data.phone)) {
        errors.phone = 'validation.invalidPhone';
    }

    if (
        data.mobilityClassification &&
        !(
            [
                'fully-mobile',
                'limited-mobility',
                'wheelchair-required',
                'stretcher-required',
                'post-surgical-restricted',
            ] as string[]
        ).includes(data.mobilityClassification)
    ) {
        errors.mobilityClassification = 'validation.invalidMobilityClass';
    }

    if (
        data.privacyLevel &&
        !(['standard', 'enhanced', 'maximum-discretion'] as string[]).includes(data.privacyLevel)
    ) {
        errors.privacyLevel = 'validation.invalidPrivacyLevel';
    }

    return createResult(errors);
}

export function validateMedicalAssessment(data: Partial<MedicalAssessmentData>): ValidationResult {
    const errors: Record<string, string> = {};

    if (!data.primaryProcedure) {
        errors.primaryProcedure = 'validation.required';
    } else {
        if (!data.primaryProcedure.icd10Code) {
            errors['primaryProcedure.icd10Code'] = 'validation.required';
        } else if (!ICD10_PATTERN.test(data.primaryProcedure.icd10Code)) {
            errors['primaryProcedure.icd10Code'] = 'validation.invalidICD10';
        }

        if (!data.primaryProcedure.name?.trim()) {
            errors['primaryProcedure.name'] = 'validation.required';
        }
    }

    if (!data.urgencyLevel) {
        errors.urgencyLevel = 'validation.required';
    }

    if (data.additionalProcedures) {
        for (let i = 0; i < data.additionalProcedures.length; i++) {
            const proc = data.additionalProcedures[i];
            if (proc.icd10Code && !ICD10_PATTERN.test(proc.icd10Code)) {
                errors[`additionalProcedures[${i}].icd10Code`] = 'validation.invalidICD10';
            }
        }
    }

    return createResult(errors);
}

export function validateDestinationSelection(
    data: Partial<DestinationSelectionData>
): ValidationResult {
    const errors: Record<string, string> = {};

    if (!data.selectedClinic) {
        errors.selectedClinic = 'validation.required';
    } else {
        if (!data.selectedClinic.id) errors['selectedClinic.id'] = 'validation.required';

        const activeAccreditations = data.selectedClinic.accreditations?.filter(
            (a) => a.status === 'active'
        );
        if (!activeAccreditations?.length) {
            errors['selectedClinic.accreditations'] = 'validation.noActiveAccreditation';
        }
    }

    return createResult(errors);
}

export function validateTemporalPlanning(data: Partial<TemporalPlanningData>): ValidationResult {
    const errors: Record<string, string> = {};

    if (!data.preferredDateRange?.start || !data.preferredDateRange?.end) {
        errors.preferredDateRange = 'validation.required';
    } else {
        const start = new Date(data.preferredDateRange.start);
        const end = new Date(data.preferredDateRange.end);
        const now = new Date();

        if (start < now) errors['preferredDateRange.start'] = 'validation.pastDate';
        if (end <= start) errors['preferredDateRange.end'] = 'validation.endBeforeStart';
    }

    if (data.preOpDays !== undefined && data.preOpDays < 0) {
        errors.preOpDays = 'validation.nonNegative';
    }

    if (data.postOpDays !== undefined && data.postOpDays < 1) {
        errors.postOpDays = 'validation.minOne';
    }

    return createResult(errors);
}

export function validateMobilityMapping(data: Partial<MobilityMappingData>): ValidationResult {
    const errors: Record<string, string> = {};

    if (!data.flightPlan) {
        errors.flightPlan = 'validation.required';
    } else {
        if (!data.flightPlan.outbound?.segments?.length) {
            errors['flightPlan.outbound'] = 'validation.required';
        }
        if (!data.flightPlan.return?.segments?.length) {
            errors['flightPlan.return'] = 'validation.required';
        }
    }

    if (!data.accommodation) {
        errors.accommodation = 'validation.required';
    } else {
        if (!data.accommodation.property?.id) {
            errors['accommodation.property'] = 'validation.required';
        }
        if (
            data.accommodation.property?.distanceToClinic &&
            !data.accommodation.property.distanceToClinic.withinThreshold
        ) {
            errors['accommodation.distance'] = 'validation.distanceExceedsThreshold';
        }
    }

    return createResult(errors);
}

export function validateRecoveryTimeline(data: Partial<RecoveryTimelineData>): ValidationResult {
    const errors: Record<string, string> = {};

    if (!data.phases?.length) {
        errors.phases = 'validation.required';
    }

    if (!data.emergencyProtocol) {
        errors.emergencyProtocol = 'validation.required';
    } else {
        if (!data.emergencyProtocol.localEmergencyNumber) {
            errors['emergencyProtocol.localEmergencyNumber'] = 'validation.required';
        }
        if (!data.emergencyProtocol.clinicEmergencyLine) {
            errors['emergencyProtocol.clinicEmergencyLine'] = 'validation.required';
        }
    }

    return createResult(errors);
}

export function validatePhase(phase: string, data: Record<string, unknown>): ValidationResult {
    switch (phase) {
        case 'medical-assessment':
            return validateMedicalAssessment(data as Partial<MedicalAssessmentData>);
        case 'destination-selection':
            return validateDestinationSelection(data as Partial<DestinationSelectionData>);
        case 'temporal-planning':
            return validateTemporalPlanning(data as Partial<TemporalPlanningData>);
        case 'mobility-mapping':
            return validateMobilityMapping(data as Partial<MobilityMappingData>);
        case 'recovery-timeline':
            return validateRecoveryTimeline(data as Partial<RecoveryTimelineData>);
        default:
            return { valid: false, errors: { phase: 'validation.unknownPhase' } };
    }
}
