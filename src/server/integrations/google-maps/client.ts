import { log } from '@/lib/logger';

const GOOGLE_MAPS_DISTANCE_MATRIX_URL = 'https://maps.googleapis.com/maps/api/distancematrix/json';

export interface GoogleMapsRouteEstimate {
    originAddress: string;
    destinationAddress: string;
    distanceMeters: number;
    distanceText: string;
    durationSeconds: number;
    durationText: string;
}

export function isGoogleMapsConfigured(): boolean {
    return Boolean(process.env.GOOGLE_MAPS_API_KEY?.trim());
}

export async function fetchGoogleMapsRouteEstimate(
    origin: string,
    destination: string,
    requestId?: string
): Promise<GoogleMapsRouteEstimate> {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();

    if (!apiKey) {
        throw new Error('Google Maps API key is not configured');
    }

    const params = new URLSearchParams({
        origins: origin,
        destinations: destination,
        mode: 'driving',
        units: 'metric',
        key: apiKey,
    });

    const response = await fetch(`${GOOGLE_MAPS_DISTANCE_MATRIX_URL}?${params.toString()}`, {
        method: 'GET',
        headers: {
            Accept: 'application/json',
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
        const body = await response.text().catch(() => '');
        log.warn('Google Maps distance matrix request failed', {
            route: '/server/integrations/google-maps/client',
            requestId,
            status: response.status,
            upstream: body.slice(0, 500),
        });
        throw new Error('Failed to fetch route estimate from Google Maps');
    }

    const payload = (await response.json()) as {
        status?: string;
        rows?: Array<{
            elements?: Array<{
                status?: string;
                distance?: { text: string; value: number };
                duration?: { text: string; value: number };
            }>;
        }>;
        origin_addresses?: string[];
        destination_addresses?: string[];
        error_message?: string;
    };

    if (payload.status !== 'OK') {
        log.warn('Google Maps distance matrix returned non-OK status', {
            route: '/server/integrations/google-maps/client',
            requestId,
            status: payload.status,
            errorMessage: payload.error_message,
        });
        throw new Error('Google Maps could not calculate route estimate');
    }

    const element = payload.rows?.[0]?.elements?.[0];
    if (!element || element.status !== 'OK' || !element.distance || !element.duration) {
        throw new Error('No valid route estimate returned by Google Maps');
    }

    return {
        originAddress: payload.origin_addresses?.[0] ?? origin,
        destinationAddress: payload.destination_addresses?.[0] ?? destination,
        distanceMeters: element.distance.value,
        distanceText: element.distance.text,
        durationSeconds: element.duration.value,
        durationText: element.duration.text,
    };
}
