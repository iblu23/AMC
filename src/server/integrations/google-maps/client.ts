import { log } from '@/lib/logger';

const GOOGLE_MAPS_DISTANCE_MATRIX_URL = 'https://maps.googleapis.com/maps/api/distancematrix/json';
const GOOGLE_MAPS_DIRECTIONS_URL = 'https://maps.googleapis.com/maps/api/directions/json';
const GOOGLE_MAPS_STREET_VIEW_URL = 'https://maps.googleapis.com/maps/api/streetview';

export type MobilityProfile =
    | 'standard'
    | 'limited-mobility'
    | 'wheelchair-required'
    | 'medical-assisted';

export interface GoogleMapsDirectionStep {
    instruction: string;
    distanceText: string;
    durationText: string;
}

export interface GoogleMapsDirectionsSummary {
    summary: string;
    polyline: string;
    mapsUrl: string;
    steps: GoogleMapsDirectionStep[];
}

export interface GoogleMapsRouteEstimate {
    originAddress: string;
    destinationAddress: string;
    distanceMeters: number;
    distanceText: string;
    baseDurationSeconds: number;
    baseDurationText: string;
    bufferedDurationSeconds: number;
    bufferedDurationText: string;
    safetyBufferMinutes: number;
    mobilityProfile: MobilityProfile;
    directions: GoogleMapsDirectionsSummary | null;
}

export interface GoogleMapsStreetViewImage {
    contentType: string;
    bytes: Buffer;
}

const IMAGE_CONTENT_TYPE_SIGNATURES = {
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
    avif: 'image/avif',
} as const;

function normalizeImageContentType(contentType: string | null): string | null {
    if (!contentType) {
        return null;
    }

    const normalized = contentType.split(';', 1)[0]?.trim().toLowerCase() ?? '';
    return normalized.startsWith('image/') ? normalized : null;
}

function detectImageContentTypeFromBytes(bytes: Buffer): string | null {
    if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
        return IMAGE_CONTENT_TYPE_SIGNATURES.jpeg;
    }

    if (
        bytes.length >= 8 &&
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47 &&
        bytes[4] === 0x0d &&
        bytes[5] === 0x0a &&
        bytes[6] === 0x1a &&
        bytes[7] === 0x0a
    ) {
        return IMAGE_CONTENT_TYPE_SIGNATURES.png;
    }

    if (
        bytes.length >= 12 &&
        bytes.subarray(0, 4).toString('ascii') === 'RIFF' &&
        bytes.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
        return IMAGE_CONTENT_TYPE_SIGNATURES.webp;
    }

    if (bytes.length >= 6) {
        const gifHeader = bytes.subarray(0, 6).toString('ascii');
        if (gifHeader === 'GIF87a' || gifHeader === 'GIF89a') {
            return IMAGE_CONTENT_TYPE_SIGNATURES.gif;
        }
    }

    if (
        bytes.length >= 12 &&
        bytes.subarray(4, 8).toString('ascii') === 'ftyp' &&
        ['avif', 'avis'].includes(bytes.subarray(8, 12).toString('ascii'))
    ) {
        return IMAGE_CONTENT_TYPE_SIGNATURES.avif;
    }

    return null;
}

function resolveFetchedImageContentType(
    headerContentType: string | null,
    bytes: Buffer,
    fallbackContentType: string,
    requestId?: string
): string {
    const normalizedHeader = normalizeImageContentType(headerContentType);
    const detectedContentType = detectImageContentTypeFromBytes(bytes);

    if (detectedContentType && normalizedHeader && detectedContentType !== normalizedHeader) {
        log.warn('Google Maps image content-type mismatch detected', {
            route: '/server/integrations/google-maps/client',
            requestId,
            reportedContentType: normalizedHeader,
            detectedContentType,
        });
        return detectedContentType;
    }

    if (detectedContentType) {
        return detectedContentType;
    }

    if (normalizedHeader) {
        return normalizedHeader;
    }

    return fallbackContentType;
}

export function isGoogleMapsConfigured(): boolean {
    return Boolean(process.env.GOOGLE_MAPS_API_KEY?.trim());
}

export async function fetchGoogleMapsRouteEstimate(
    origin: string,
    destination: string,
    mobilityProfile: MobilityProfile,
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

    const baseDurationSeconds = element.duration.value;
    const safetyBufferMinutes = getSafetyBufferMinutes(mobilityProfile);
    const bufferedDurationSeconds = baseDurationSeconds + safetyBufferMinutes * 60;
    const directions = await fetchGoogleMapsDirections(origin, destination, requestId).catch(
        () => null
    );

    return {
        originAddress: payload.origin_addresses?.[0] ?? origin,
        destinationAddress: payload.destination_addresses?.[0] ?? destination,
        distanceMeters: element.distance.value,
        distanceText: element.distance.text,
        baseDurationSeconds,
        baseDurationText: element.duration.text,
        bufferedDurationSeconds,
        bufferedDurationText: formatDurationText(bufferedDurationSeconds),
        safetyBufferMinutes,
        mobilityProfile,
        directions,
    };
}

export async function fetchGoogleMapsStreetViewImage(
    location: string,
    requestId?: string
): Promise<GoogleMapsStreetViewImage> {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();

    if (!apiKey) {
        throw new Error('Google Maps API key is not configured');
    }

    const params = new URLSearchParams({
        size: '960x540',
        location,
        source: 'outdoor',
        key: apiKey,
    });

    const response = await fetch(`${GOOGLE_MAPS_STREET_VIEW_URL}?${params.toString()}`, {
        method: 'GET',
        headers: {
            Accept: 'image/jpeg,image/*;q=0.8',
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
        const body = await response.text().catch(() => '');
        log.warn('Google Maps street view request failed', {
            route: '/server/integrations/google-maps/client',
            requestId,
            status: response.status,
            upstream: body.slice(0, 500),
        });
        throw new Error('Failed to fetch Street View image from Google Maps');
    }

    const bytes = Buffer.from(await response.arrayBuffer());
    const contentType = resolveFetchedImageContentType(
        response.headers.get('content-type'),
        bytes,
        'image/jpeg',
        requestId
    );

    return {
        contentType,
        bytes,
    };
}

async function fetchGoogleMapsDirections(
    origin: string,
    destination: string,
    requestId?: string
): Promise<GoogleMapsDirectionsSummary> {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();

    if (!apiKey) {
        throw new Error('Google Maps API key is not configured');
    }

    const params = new URLSearchParams({
        origin,
        destination,
        mode: 'driving',
        key: apiKey,
    });

    const response = await fetch(`${GOOGLE_MAPS_DIRECTIONS_URL}?${params.toString()}`, {
        method: 'GET',
        headers: {
            Accept: 'application/json',
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
        const body = await response.text().catch(() => '');
        log.warn('Google Maps directions request failed', {
            route: '/server/integrations/google-maps/client',
            requestId,
            status: response.status,
            upstream: body.slice(0, 500),
        });
        throw new Error('Failed to fetch directions from Google Maps');
    }

    const payload = (await response.json()) as {
        status?: string;
        routes?: Array<{
            summary?: string;
            overview_polyline?: { points?: string };
            legs?: Array<{
                steps?: Array<{
                    html_instructions?: string;
                    distance?: { text?: string };
                    duration?: { text?: string };
                }>;
            }>;
        }>;
    };

    if (payload.status !== 'OK' || !payload.routes?.length) {
        throw new Error('No valid directions returned by Google Maps');
    }

    const route = payload.routes[0];
    const leg = route.legs?.[0];

    return {
        summary: route.summary ?? 'Primary route',
        polyline: route.overview_polyline?.points ?? '',
        mapsUrl: buildMapsDirectionsUrl(origin, destination),
        steps:
            leg?.steps?.slice(0, 8).map((step) => ({
                instruction: stripHtml(step.html_instructions ?? 'Continue'),
                distanceText: step.distance?.text ?? '—',
                durationText: step.duration?.text ?? '—',
            })) ?? [],
    };
}

function getSafetyBufferMinutes(mobilityProfile: MobilityProfile): number {
    if (mobilityProfile === 'medical-assisted') {
        return 30;
    }

    if (mobilityProfile === 'wheelchair-required') {
        return 20;
    }

    if (mobilityProfile === 'limited-mobility') {
        return 12;
    }

    return 0;
}

function formatDurationText(totalSeconds: number): string {
    const totalMinutes = Math.round(totalSeconds / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (hours <= 0) {
        return `${minutes} mins`;
    }

    if (minutes === 0) {
        return `${hours} hr`;
    }

    return `${hours} hr ${minutes} mins`;
}

export interface GoogleMapsStaticRouteImage {
    contentType: string;
    bytes: Buffer;
}

export async function fetchGoogleMapsStaticRouteImage(
    origin: string,
    destination: string,
    encodedPolyline?: string,
    requestId?: string
): Promise<GoogleMapsStaticRouteImage> {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();

    if (!apiKey) {
        throw new Error('Google Maps API key is not configured');
    }

    const params = new URLSearchParams({
        size: '960x400',
        maptype: 'roadmap',
        scale: '2',
        style: 'feature:all|saturation:-20',
        key: apiKey,
    });

    params.append('markers', `color:0xcea277|label:A|${origin}`);
    params.append('markers', `color:0x8b5cf6|label:B|${destination}`);

    if (encodedPolyline) {
        params.append('path', `enc:${encodedPolyline}`);
    } else {
        params.append('path', `color:0xcea277ff|weight:4|${origin}|${destination}`);
    }

    const url = `https://maps.googleapis.com/maps/api/staticmap?${params.toString()}`;

    const response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'image/png,image/*;q=0.8' },
        cache: 'no-store',
        signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
        const body = await response.text().catch(() => '');
        log.warn('Google Maps static map request failed', {
            route: '/server/integrations/google-maps/client',
            requestId,
            status: response.status,
            upstream: body.slice(0, 500),
        });
        throw new Error('Failed to fetch static route map from Google Maps');
    }

    const bytes = Buffer.from(await response.arrayBuffer());
    const contentType = resolveFetchedImageContentType(
        response.headers.get('content-type'),
        bytes,
        'image/png',
        requestId
    );

    return { contentType, bytes };
}

function buildMapsDirectionsUrl(origin: string, destination: string): string {
    const params = new URLSearchParams({
        api: '1',
        origin,
        destination,
        travelmode: 'driving',
    });

    return `https://www.google.com/maps/dir/?${params.toString()}`;
}

function stripHtml(value: string): string {
    return value
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}
