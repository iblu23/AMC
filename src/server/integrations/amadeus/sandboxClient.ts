import { log } from '@/lib/logger';

const DEFAULT_AUTH_BASE_URL = 'https://test.api.amadeus.com';
const DEFAULT_API_BASE_URL = 'https://test.api.amadeus.com';

type TokenResponse = {
    access_token: string;
    token_type: string;
    expires_in: number;
};

type TokenCache = {
    value: string;
    expiresAt: number;
};

export interface AmadeusFlightOffersQuery {
    originLocationCode: string;
    destinationLocationCode: string;
    departureDate: string;
    returnDate?: string;
    adults: number;
    travelClass?: 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS' | 'FIRST';
    nonStop?: boolean;
    max?: number;
    requestId?: string;
}

export interface AmadeusFlightSegment {
    carrierCode: string;
    number: string;
    departure: {
        iataCode: string;
        at: string;
    };
    arrival: {
        iataCode: string;
        at: string;
    };
    duration: string;
}

export interface AmadeusFlightOfferSummary {
    id: string;
    source: string;
    oneWay: boolean;
    bookableSeats: number;
    itineraries: Array<{
        duration: string;
        segments: AmadeusFlightSegment[];
    }>;
    price: {
        currency: string;
        total: string;
        base?: string;
        grandTotal?: string;
    };
    validatingAirlineCodes: string[];
}

const tokenCache: TokenCache = {
    value: '',
    expiresAt: 0,
};

function getAmadeusConfig() {
    const clientId = process.env.AMADEUS_CLIENT_ID?.trim();
    const clientSecret = process.env.AMADEUS_CLIENT_SECRET?.trim();
    const authBaseUrl = process.env.AMADEUS_AUTH_BASE_URL?.trim() || DEFAULT_AUTH_BASE_URL;
    const apiBaseUrl = process.env.AMADEUS_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL;

    return {
        clientId,
        clientSecret,
        authBaseUrl,
        apiBaseUrl,
    };
}

export function isAmadeusConfigured(): boolean {
    const config = getAmadeusConfig();
    return Boolean(config.clientId && config.clientSecret);
}

async function getAccessToken(requestId?: string): Promise<string> {
    const now = Date.now();
    if (tokenCache.value && tokenCache.expiresAt > now + 10_000) {
        return tokenCache.value;
    }

    const { clientId, clientSecret, authBaseUrl } = getAmadeusConfig();

    if (!clientId || !clientSecret) {
        throw new Error('Amadeus credentials are not configured');
    }

    const response = await fetch(`${authBaseUrl}/v1/security/oauth2/token`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Accept: 'application/json',
        },
        body: new URLSearchParams({
            grant_type: 'client_credentials',
            client_id: clientId,
            client_secret: clientSecret,
        }),
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
        const body = await response.text().catch(() => '');
        log.warn('Amadeus token request failed', {
            route: '/server/integrations/amadeus/sandboxClient',
            requestId,
            status: response.status,
            upstream: body.slice(0, 500),
        });
        throw new Error('Failed to authenticate with Amadeus sandbox');
    }

    const tokenPayload = (await response.json()) as TokenResponse;

    const expiresInMs = Math.max(30, tokenPayload.expires_in - 30) * 1000;
    tokenCache.value = tokenPayload.access_token;
    tokenCache.expiresAt = now + expiresInMs;

    return tokenPayload.access_token;
}

export async function searchAmadeusFlightOffers(
    query: AmadeusFlightOffersQuery
): Promise<AmadeusFlightOfferSummary[]> {
    const accessToken = await getAccessToken(query.requestId);
    const { apiBaseUrl } = getAmadeusConfig();

    const searchParams = new URLSearchParams({
        originLocationCode: query.originLocationCode,
        destinationLocationCode: query.destinationLocationCode,
        departureDate: query.departureDate,
        adults: String(query.adults),
        max: String(query.max ?? 5),
    });

    if (query.returnDate) {
        searchParams.set('returnDate', query.returnDate);
    }

    if (query.travelClass) {
        searchParams.set('travelClass', query.travelClass);
    }

    if (typeof query.nonStop === 'boolean') {
        searchParams.set('nonStop', String(query.nonStop));
    }

    const response = await fetch(
        `${apiBaseUrl}/v2/shopping/flight-offers?${searchParams.toString()}`,
        {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${accessToken}`,
                Accept: 'application/json',
            },
            cache: 'no-store',
            signal: AbortSignal.timeout(10_000),
        }
    );

    if (!response.ok) {
        const body = await response.text().catch(() => '');
        log.warn('Amadeus flight offer request failed', {
            route: '/server/integrations/amadeus/sandboxClient',
            requestId: query.requestId,
            status: response.status,
            upstream: body.slice(0, 500),
        });
        throw new Error('Failed to fetch flight offers from Amadeus sandbox');
    }

    const payload = (await response.json()) as { data?: AmadeusFlightOfferSummary[] };
    return Array.isArray(payload.data) ? payload.data : [];
}
