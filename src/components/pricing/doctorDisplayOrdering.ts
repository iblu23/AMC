import type { DoctorPrice } from '@/lib/pricing/unifiedProcedureGrouping';

function normalizeDoctorName(name: string): string {
    return name
        .toLocaleLowerCase('pl-PL')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function isPriorityDoctor(name: string): boolean {
    return normalizeDoctorName(name).includes('artur sliwinski');
}

export function sortDoctorsForDisplay(doctorPrices: readonly DoctorPrice[]): DoctorPrice[] {
    return [...doctorPrices].sort((left, right) => {
        const leftIsPriority = isPriorityDoctor(left.staffName);
        const rightIsPriority = isPriorityDoctor(right.staffName);

        if (leftIsPriority !== rightIsPriority) {
            return leftIsPriority ? -1 : 1;
        }

        return left.staffName.localeCompare(right.staffName, 'pl', { sensitivity: 'base' });
    });
}
