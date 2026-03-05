export interface MedicalTravelRouteEstimate {
    originAddress: string;
    destinationAddress: string;
    distanceMeters: number;
    distanceText: string;
    baseDurationSeconds: number;
    baseDurationText: string;
    bufferedDurationSeconds: number;
    bufferedDurationText: string;
    safetyBufferMinutes: number;
    mobilityProfile: 'standard' | 'limited-mobility' | 'wheelchair-required' | 'medical-assisted';
    directions: {
        summary: string;
        polyline: string;
        mapsUrl: string;
        steps: Array<{
            instruction: string;
            distanceText: string;
            durationText: string;
        }>;
    } | null;
}

type RouteEstimateResponse = {
    success: boolean;
    data?: MedicalTravelRouteEstimate;
    error?: string;
};

export async function fetchMedicalTravelRouteEstimate(
    origin: string,
    destination: string,
    mobility:
        | 'standard'
        | 'limited-mobility'
        | 'wheelchair-required'
        | 'medical-assisted' = 'standard',
    init?: RequestInit
): Promise<MedicalTravelRouteEstimate> {
    const params = new URLSearchParams({ origin, destination, mobility });

    const response = await fetch(`/api/medical-travel/maps/route-estimate?${params.toString()}`, {
        method: 'GET',
        cache: 'no-store',
        headers: {
            'Content-Type': 'application/json',
            ...(init?.headers ?? {}),
        },
        ...init,
    });

    const payload = (await response.json().catch(() => ({
        success: false,
        error: 'Invalid response from route estimate API',
    }))) as RouteEstimateResponse;

    if (!response.ok || !payload.success || !payload.data) {
        throw new Error(payload.error ?? `Route estimate API error (${response.status})`);
    }

    return payload.data;
}

export function getStreetViewImageUrl(location: string): string {
    const params = new URLSearchParams({ location });
    return `/api/medical-travel/maps/street-view?${params.toString()}`;
}

export function getStaticRouteImageUrl(
    origin: string,
    destination: string,
    polyline?: string
): string {
    const params = new URLSearchParams({ origin, destination });
    if (polyline) {
        params.set('polyline', polyline);
    }
    return `/api/medical-travel/maps/static-route?${params.toString()}`;
}
