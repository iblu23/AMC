import type { Staff } from '@/services/adminApi';

const STAFF_FORMDATA_EXCLUDED_KEYS = new Set<keyof Staff>(['id', 'created_at', 'updated_at']);

function appendStaffValue(formData: FormData, key: string, value: unknown) {
    if (value === undefined) {
        return;
    }

    if (value === null) {
        formData.append(key, '');
        return;
    }

    if (key === 'seo_data' && typeof value === 'object') {
        formData.append(key, JSON.stringify(value));
        return;
    }

    if (typeof value === 'boolean') {
        formData.append(key, value ? 'true' : 'false');
        return;
    }

    formData.append(key, String(value));
}

export function buildStaffUpdateFormData(member: Staff): FormData {
    const formData = new FormData();

    for (const [key, value] of Object.entries(member)) {
        if (STAFF_FORMDATA_EXCLUDED_KEYS.has(key as keyof Staff)) {
            continue;
        }

        appendStaffValue(formData, key, value);
    }

    return formData;
}

export function renumberStaffOrder(staffMembers: Staff[]): Staff[] {
    return staffMembers.map((member, index) => ({
        ...member,
        order_index: index,
    }));
}
