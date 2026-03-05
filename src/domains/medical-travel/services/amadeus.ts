import type { AmadeusFlightOfferSummary } from '@/server/integrations/amadeus/sandboxClient';

export interface MedicalTravelFlightOffersRequest {
    originLocationCode: string;
    destinationLocationCode: string;
    departureDate: string;
    returnDate?: string;
    adults?: number;
    travelClass?: 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS' | 'FIRST';
    nonStop?: boolean;
    max?: number;
}

type FlightOffersResponse = {
    success: boolean;
    data?: AmadeusFlightOfferSummary[];
    error?: string;
};

export async function fetchMedicalTravelFlightOffers(
    query: MedicalTravelFlightOffersRequest,
    init?: RequestInit
): Promise<AmadeusFlightOfferSummary[]> {
    const params = new URLSearchParams({
        originLocationCode: query.originLocationCode,
        destinationLocationCode: query.destinationLocationCode,
        departureDate: query.departureDate,
        adults: String(query.adults ?? 1),
        max: String(query.max ?? 5),
    });

    if (query.returnDate) {
        params.set('returnDate', query.returnDate);
    }

    if (query.travelClass) {
        params.set('travelClass', query.travelClass);
    }

    if (typeof query.nonStop === 'boolean') {
        params.set('nonStop', String(query.nonStop));
    }

    const response = await fetch(`/api/medical-travel/flight-offers?${params.toString()}`, {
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
        error: 'Invalid response from flight offers API',
    }))) as FlightOffersResponse;

    if (!response.ok || !payload.success || !payload.data) {
        throw new Error(payload.error ?? `Flight offers API error (${response.status})`);
    }

    return payload.data;
}
