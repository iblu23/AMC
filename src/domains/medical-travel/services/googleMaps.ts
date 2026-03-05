export interface MedicalTravelRouteEstimate {
    originAddress: string;
    destinationAddress: string;
    distanceMeters: number;
    distanceText: string;
    durationSeconds: number;
    durationText: string;
}

type RouteEstimateResponse = {
    success: boolean;
    data?: MedicalTravelRouteEstimate;
    error?: string;
};

export async function fetchMedicalTravelRouteEstimate(
    origin: string,
    destination: string,
    init?: RequestInit
): Promise<MedicalTravelRouteEstimate> {
    const params = new URLSearchParams({ origin, destination });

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
