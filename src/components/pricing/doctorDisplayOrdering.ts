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

function doctorIdentityKey(doctorPrice: DoctorPrice): string {
    if (doctorPrice.staffId != null) {
        return `id:${doctorPrice.staffId}`;
    }

    return `name:${normalizeDoctorName(doctorPrice.staffName)}`;
}

export function dedupeDoctorsForDisplay(doctorPrices: readonly DoctorPrice[]): DoctorPrice[] {
    const byDoctor = new Map<string, DoctorPrice>();

    for (const doctorPrice of doctorPrices) {
        const identityKey = doctorIdentityKey(doctorPrice);
        const existing = byDoctor.get(identityKey);

        if (!existing || doctorPrice.pricePln < existing.pricePln) {
            byDoctor.set(identityKey, doctorPrice);
        }
    }

    return Array.from(byDoctor.values());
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
