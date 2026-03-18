import type { LocationAdminPayload, LocationEntityType } from '@/services/adminApi';

export type ViewMode = 'grid' | 'trash';
export type DevicePreview = 'desktop' | 'tablet' | 'mobile';

export const ENTITY_TYPES = [
    { value: '', label: 'All types' },
    { value: 'procedure', label: 'Procedures' },
    { value: 'staff', label: 'Team' },
    { value: 'news', label: 'News' },
    { value: 'patient_content', label: 'Patient Content' },
] as const;

export const AI_STATUSES = [
    { value: '', label: 'All statuses' },
    { value: 'pending', label: 'Pending' },
    { value: 'generating', label: 'Generating' },
    { value: 'review_required', label: 'Review Required' },
    { value: 'approved', label: 'Approved' },
    { value: 'published', label: 'Published' },
    { value: 'rejected', label: 'Rejected' },
] as const;

export const ITEMS_PER_PAGE = 50;

export const LOCATION_TYPES: Array<{ value: LocationEntityType; label: string }> = [
    { value: 'city', label: 'City' },
    { value: 'region', label: 'Region' },
    { value: 'country', label: 'Country' },
    { value: 'metro_area', label: 'Metro Area' },
    { value: 'district', label: 'District' },
];

export const INITIAL_LOCATION_FORM: LocationAdminPayload = {
    name: '',
    slug: '',
    type: 'city',
    country: '',
    countryCode: 'PL',
    region: '',
    regionCode: '',
    postalCode: '',
    latitude: undefined,
    longitude: undefined,
    population: undefined,
    distanceFromClinicKm: undefined,
    isActive: true,
    isPrimary: false,
    orderIndex: 0,
    metaTitle: '',
    metaDescription: '',
    seoKeywords: '',
    parkingInfo: '',
    publicTransportInfo: '',
    accommodationInfo: '',
    localInsurancePartners: [],
    nearbyLandmarks: [],
};

export function statusColor(status: string): string {
    switch (status) {
        case 'published':
        case 'approved':
            return 'bg-emerald-100 text-emerald-700';
        case 'review_required':
            return 'bg-amber-100 text-amber-700';
        case 'pending':
        case 'generating':
            return 'bg-blue-100 text-blue-700';
        case 'rejected':
            return 'bg-red-100 text-red-700';
        default:
            return 'bg-gray-100 text-gray-600';
    }
}

export function formatDate(date: string | null): string {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('pl-PL', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export function formatEntityTypeLabel(entityType: string): string {
    const normalized = entityType.toLowerCase();
    if (normalized === 'staff') return 'Team';
    if (normalized === 'patient_content') return 'Patient Content';
    return normalized.replace('_', ' ');
}
