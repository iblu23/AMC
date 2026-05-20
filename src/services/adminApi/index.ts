import { buildRequestHeaders } from '../../lib/buildRequestHeaders';
import { API_BASE_URL } from './core/client';
import { createNewsModule } from './modules/news';
import { createPagesMetadataModule } from './modules/pagesMetadata';
import { createPricingModule } from './modules/pricing';
import { createProceduresModule } from './modules/procedures';
import { createSeoModule } from './modules/seo';
import { createSeoCombinationsModule } from './modules/seoCombinations';
import { createStaffModule } from './modules/staff';
import type { IntegrationReadinessRequest } from '@/features/procedures/integration/payloadSchemas';
import type { ProcedureIntegrationResult } from '@/features/procedures/integration/types';
import type {
    AgentPlatformSnapshot,
    AgentTaskRequest,
    AgentTaskResult,
} from '@/domains/agent-platform';
import type {
    AnalyticsAiReport,
    ApiResponse,
    Booking,
    ClientMessage,
    ClientMessageStatus,
    ClientMessagesResponse,
    DashboardStats,
    GalleryImage,
    MedievalAuditArchiveResult,
    MedievalAuditEvent,
    MedievalAuditFilters,
    MedievalEntityType,
    Patient,
    PatientBooking,
    PatientCommunication,
    PatientContent,
    ProcedureAiGenerationResponse,
    ProcedureAiPhase8Input,
    ProcedureAiInternalLinkingPlan,
    ProcedureCategory,
    ProcedureInternalLinkingExportDestination,
    ProcedureInternalLinkingExportResponse,
    Service,
    Specialty,
    Testimonial,
    TestimonialSyncResult,
    TestimonialTranslations,
    TimeSlot,
    WebAnalyticsData,
    Partner,
} from './types';

type StaffModuleMethods = ReturnType<typeof createStaffModule>;
type NewsModuleMethods = ReturnType<typeof createNewsModule>;
type PagesMetadataModuleMethods = ReturnType<typeof createPagesMetadataModule>;
type PricingModuleMethods = ReturnType<typeof createPricingModule>;
type ProceduresModuleMethods = ReturnType<typeof createProceduresModule>;
type SeoModuleMethods = ReturnType<typeof createSeoModule>;
type SeoCombinationsModuleMethods = ReturnType<typeof createSeoCombinationsModule>;
type AdminApiModuleMethods = StaffModuleMethods &
    NewsModuleMethods &
    PagesMetadataModuleMethods &
    PricingModuleMethods &
    ProceduresModuleMethods &
    SeoModuleMethods &
    SeoCombinationsModuleMethods;

function getApiErrorDetailsSummary(rawDetails: unknown): string | null {
    if (!rawDetails) return null;

    if (typeof rawDetails === 'string') {
        const normalized = rawDetails.trim();
        return normalized.length > 0 ? normalized : null;
    }

    if (Array.isArray(rawDetails) && rawDetails.length > 0) {
        const first = rawDetails[0] as {
            path?: unknown;
            message?: unknown;
            code?: unknown;
        };
        const path = typeof first.path === 'string' && first.path.length > 0 ? first.path : null;
        const message =
            typeof first.message === 'string' && first.message.length > 0 ? first.message : null;
        if (!path && !message) return null;
        if (path && message) return `${path}: ${message}`;
        return path ?? message;
    }

    return null;
}

export * from './types';
export type { SeoCombinationGenerationReport } from './modules/seoCombinations';

export interface GallerySection {
    id: number;
    section_key: string;
    title: string;
    description?: string;
    order_index: number;
    is_active: boolean;
    photo_count?: number;
    photos?: GallerySectionPhoto[];
    created_at: string;
    updated_at: string;
}

export interface GallerySectionPhoto {
    id: number;
    section_key: string;
    filename: string;
    original_name: string;
    url: string;
    thumbnail_url?: string | null;
    alt_text?: string;
    order_index: number;
    original_url?: string | null;
    webp_url?: string | null;
    avif_url?: string | null;
    storage_folder?: string | null;
    size: number;
    mime_type: string;
    width?: number;
    height?: number;
    created_at: string;
}

export interface SectionBackground {
    id: number;
    page_key: string;
    filename: string;
    original_name: string;
    url: string;
    size: number;
    mime_type: string;
    width?: number;
    height?: number;
    created_at: string;
    updated_at: string;
}

export interface FounderPhoto {
    id: number;
    staff_id: number | null;
    display_name: string | null;
    display_title: string | null;
    filename: string | null;
    original_name: string | null;
    url: string;
    thumbnail_url: string | null;
    original_url: string | null;
    webp_url: string | null;
    avif_url: string | null;
    storage_folder: string | null;
    alt_text: string | null;
    caption: string | null;
    order_index: number;
    is_featured: number;
    is_active: number;
    size: number | null;
    mime_type: string | null;
    width: number | null;
    height: number | null;
    staff_name?: string | null;
    staff_title?: string | null;
    created_at: string;
    updated_at: string;
}

export interface ChatbotStatus {
    enabled: boolean;
    welcomeMessage: string;
}

export interface ChatbotMessage {
    role: 'user' | 'assistant';
}

export interface ChatbotConfig {
    enabled: boolean;
    provider: 'huggingface';
    model: string;
    systemPrompt: string;
    assistantSystemPrompt: string;
    maxTokens: number;
    temperature: number;
    welcomeMessage: string;
    hasHuggingFaceKey?: boolean;
    huggingfaceApiKey?: string;
    huggingfaceApiKeys?: string[];
}

export interface ChatbotConfigUpdate {
    enabled: boolean;
    provider?: 'huggingface';
    huggingfaceApiKey?: string;
    huggingfaceApiKeys?: string[];
    model: string;
    systemPrompt: string;
    assistantSystemPrompt: string;
    maxTokens: number;
    temperature: number;
    welcomeMessage: string;
    clinicHours?: string;
    clinicAddress?: string;
    clinicPhone?: string;
    clinicEmail?: string;
}

export interface ChatbotConversation {
    id: number;
    user_message: string;
    assistant_reply: string;
    created_at: string;
}

export interface TranslationFieldValue {
    value: string;
    auto_translated: boolean;
    human_verified?: boolean;
    source_lang?: string | null;
    source_locale?: string | null;
    source_value?: string | null;
    translation_provider?: string | null;
    translation_engine?: string | null;
    translation_confidence?: number | null;
    linguistic_score?: number | null;
    cultural_score?: number | null;
    validation_status?: string | null;
    validation_issues?: string[];
    slug?: string | null;
    slug_encoded?: string | null;
    locale?: string | null;
    is_rtl?: boolean;
    verified_at?: string | null;
}

export type TranslationsByLang = Record<string, Record<string, TranslationFieldValue>>;

export interface TranslatableFieldsConfig {
    supported_languages: { code: string; name: string }[];
    translatable_fields: Record<string, string[]>;
}

export type TranslationValues = Record<string, Record<string, string>>;

export interface TranslationVerificationPayload {
    lang?: string;
    fields?: string[];
    verificationNotes?: string;
    verifyAllAutoTranslated?: boolean;
}

export interface TranslationVerificationResult {
    verifiedCount: number;
    verified: Record<string, string[]>;
}

export interface ProfilesMediaItem {
    id: number;
    entity_type: string;
    entity_id: number;
    media_type: 'profile' | 'desc';
    url: string;
    alt_text: string;
    order_index: number;
    created_at: string;
}

export interface ProfilesMediaResponse {
    profile: ProfilesMediaItem | null;
    descPhotos: ProfilesMediaItem[];
}

export interface AIFormField {
    name: string;
    type: string;
    description: string;
}

export interface AIFormSchema {
    fields: AIFormField[];
}

type UploadProgressCallback = (progressPercent: number) => void;

interface InMemoryCacheEntry<T> {
    value: ApiResponse<T>;
    freshUntil: number;
    staleUntil: number;
}

class AdminApiService {
    private token: string | null = null;
    private readonly memoryCache = new Map<string, InMemoryCacheEntry<unknown>>();
    private readonly inflightCacheRequests = new Map<string, Promise<ApiResponse<unknown>>>();

    constructor() {
        this.token = this.getStoredTokenFromCookies();
        Object.assign(
            this,
            createStaffModule({ request: this.request.bind(this) }),
            createNewsModule({ request: this.request.bind(this) }),
            createPagesMetadataModule({ request: this.request.bind(this) }),
            createPricingModule({ request: this.request.bind(this) }),
            createProceduresModule({
                request: this.request.bind(this),
                requestWithUploadProgress: this.requestWithUploadProgress.bind(this),
            }),
            createSeoModule({
                request: this.request.bind(this),
                requestWithSWRCache: this.requestWithSWRCache.bind(this),
            }),
            createSeoCombinationsModule({
                request: this.request.bind(this),
            })
        );
    }

    private getStoredToken(): string | null {
        return this.token;
    }

    private getStoredTokenFromCookies(): string | null {
        if (typeof window === 'undefined') {
            return null;
        }

        // Try to get the admin_access_token cookie
        const cookies = document.cookie.split(';');
        for (const cookie of cookies) {
            const [name, value] = cookie.trim().split('=');
            if (name === 'admin_access_token' && value) {
                return value;
            }
        }

        return null;
    }

    hasClientToken(): boolean {
        return Boolean(this.getStoredToken());
    }

    getToken(): string | null {
        return this.getStoredToken();
    }

    setToken(token: string) {
        this.token = token;
        this.clearCacheByPrefix('auth:');
    }

    clearToken() {
        this.token = null;
        this.clearCacheByPrefix('auth:');
    }

    private clearCacheByPrefix(prefix: string) {
        for (const key of this.memoryCache.keys()) {
            if (key.startsWith(prefix)) {
                this.memoryCache.delete(key);
            }
        }
        for (const key of this.inflightCacheRequests.keys()) {
            if (key.startsWith(prefix)) {
                this.inflightCacheRequests.delete(key);
            }
        }
    }

    /**
     * Fetches all pages of a paginated endpoint and returns every item.
     *
     * @param fetcher - An async function that accepts a page number and returns
     *                  an `ApiResponse<T[]>` with a `pagination` block.
     * @returns A flat array containing every item across all pages.
     */
    async fetchAllPages<T>(fetcher: (page: number) => Promise<ApiResponse<T[]>>): Promise<T[]> {
        const firstResponse = await fetcher(1);
        const firstPageData = firstResponse.data || [];
        const totalPages = firstResponse.pagination?.totalPages || 1;

        if (totalPages <= 1) {
            return firstPageData;
        }

        const pageRequests = Array.from({ length: totalPages - 1 }, (_, i) => fetcher(i + 2));
        const remainingResponses = await Promise.all(pageRequests);

        return [...firstPageData, ...remainingResponses.flatMap((r) => r.data || [])];
    }

    private async refreshAccessToken(): Promise<boolean> {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
                method: 'POST',
                credentials: 'include',
            });

            if (!response.ok) {
                return false;
            }

            const data = (await response.json()) as ApiResponse<{
                token?: string;
                accessToken?: string;
            }>;
            const nextToken = data.data?.accessToken ?? data.data?.token;
            if (nextToken) {
                this.setToken(nextToken);
            }
            return true;
        } catch {
            return false;
        }
    }

    private async request<T>(
        endpoint: string,
        options: RequestInit = {},
        allowRetry = true,
        retryCount = 0
    ): Promise<ApiResponse<T>> {
        const headers = buildRequestHeaders(options, this.getStoredToken());

        const fullUrl = `${API_BASE_URL}${endpoint}`;

        const response = await fetch(fullUrl, {
            // Admin panel always needs fresh data; prevent the browser from serving
            // year-long cached responses (e.g. /api/procedure-categories returns
            // Cache-Control: public, max-age=31536000, immutable for CDN performance,
            // but that header must not affect live admin fetches).
            cache: 'no-store',
            ...options,
            headers,
            credentials: 'include',
        });

        let data;
        try {
            const text = await response.text();
            if (!text) {
                throw new Error('Empty response from server');
            }
            data = JSON.parse(text);
        } catch (parseError) {
            const errorMessage =
                parseError instanceof Error ? parseError.message : 'Unknown parse error';
            throw new Error(`Invalid JSON response: ${errorMessage}`);
        }

        if (!response.ok) {
            const detailsSummary = getApiErrorDetailsSummary(
                (data as { details?: unknown } | null | undefined)?.details
            );
            const wafActionHeader = response.headers.get('x-waf-action') ?? undefined;
            const wafScoreHeader = response.headers.get('x-waf-score');
            const wafScore =
                wafScoreHeader && Number.isFinite(Number(wafScoreHeader))
                    ? Number(wafScoreHeader)
                    : undefined;

            if (response.status === 429 && retryCount < 2) {
                const retryAfterRaw = response.headers.get('Retry-After');
                const retryAfterMs = retryAfterRaw
                    ? Math.max(0, Number.parseInt(retryAfterRaw, 10) * 1000)
                    : (retryCount + 1) * 300;
                await new Promise((resolve) => setTimeout(resolve, retryAfterMs));
                return this.request<T>(endpoint, options, allowRetry, retryCount + 1);
            }

            if (response.status === 401) {
                const canRefresh =
                    allowRetry &&
                    !endpoint.startsWith('/auth/login') &&
                    !endpoint.startsWith('/auth/register') &&
                    !endpoint.startsWith('/auth/refresh') &&
                    !endpoint.startsWith('/auth/logout');

                if (canRefresh) {
                    const refreshed = await this.refreshAccessToken();
                    if (refreshed) {
                        return this.request<T>(endpoint, options, false, 0);
                    }
                }

                this.clearToken();
                throw new AdminApiError(
                    `401 Unauthorized: ${data.error || 'Authentication required'}${detailsSummary ? ` (${detailsSummary})` : ''}`,
                    401,
                    data.code,
                    data.requestId,
                    wafActionHeader,
                    wafScore
                );
            }
            throw new AdminApiError(
                `${response.status} ${data.error || 'Request failed'}${detailsSummary ? ` (${detailsSummary})` : ''}`,
                response.status,
                data.code,
                data.requestId,
                wafActionHeader,
                wafScore
            );
        }

        return data;
    }

    private async requestWithSWRCache<T>(
        cacheKey: string,
        endpoint: string,
        options: RequestInit,
        config: { ttlMs: number; swrMs: number },
        bypassCache = false
    ): Promise<ApiResponse<T>> {
        const now = Date.now();
        const cached = bypassCache
            ? undefined
            : (this.memoryCache.get(cacheKey) as InMemoryCacheEntry<T> | undefined);

        if (cached && now < cached.freshUntil) {
            return cached.value;
        }

        const runFetch = async (): Promise<ApiResponse<T>> => {
            const response = await this.request<T>(endpoint, options);
            this.memoryCache.set(cacheKey, {
                value: response,
                freshUntil: Date.now() + config.ttlMs,
                staleUntil: Date.now() + config.ttlMs + config.swrMs,
            });
            return response;
        };

        const inflight = this.inflightCacheRequests.get(cacheKey) as
            | Promise<ApiResponse<T>>
            | undefined;
        if (inflight) {
            return inflight;
        }

        if (cached && now < cached.staleUntil) {
            const backgroundFetch = runFetch().finally(() => {
                this.inflightCacheRequests.delete(cacheKey);
            });
            this.inflightCacheRequests.set(
                cacheKey,
                backgroundFetch as Promise<ApiResponse<unknown>>
            );
            return cached.value;
        }

        const fetchPromise = runFetch().finally(() => {
            this.inflightCacheRequests.delete(cacheKey);
        });
        this.inflightCacheRequests.set(cacheKey, fetchPromise as Promise<ApiResponse<unknown>>);
        return fetchPromise;
    }

    private async requestWithUploadProgress<T>(
        endpoint: string,
        formData: FormData,
        onProgress?: UploadProgressCallback
    ): Promise<ApiResponse<T>> {
        if (typeof XMLHttpRequest === 'undefined') {
            return this.request<T>(endpoint, { method: 'POST', body: formData });
        }

        return await new Promise<ApiResponse<T>>((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('POST', `${API_BASE_URL}${endpoint}`);
            xhr.withCredentials = true;

            const headers = buildRequestHeaders(
                { method: 'POST', body: formData },
                this.getStoredToken()
            );
            Object.entries(headers).forEach(([key, value]) => {
                xhr.setRequestHeader(key, value);
            });

            if (onProgress) {
                xhr.upload.onprogress = (event) => {
                    if (!event.lengthComputable || event.total <= 0) {
                        return;
                    }
                    const percent = Math.min(100, Math.round((event.loaded / event.total) * 100));
                    onProgress(percent);
                };
            }

            xhr.onerror = () => {
                reject(new Error('Network error during upload'));
            };

            xhr.onload = () => {
                let parsed: ApiResponse<T> | null = null;
                try {
                    parsed = xhr.responseText
                        ? (JSON.parse(xhr.responseText) as ApiResponse<T>)
                        : null;
                } catch {
                    reject(new Error('Invalid JSON response from server'));
                    return;
                }

                if (xhr.status >= 200 && xhr.status < 300 && parsed) {
                    resolve(parsed);
                    return;
                }

                if (xhr.status === 401) {
                    this.clearToken();
                }

                const errorMessage = parsed?.error || parsed?.message || 'Upload failed';
                reject(new Error(this.formatUploadError(xhr.status, errorMessage, endpoint)));
            };

            xhr.send(formData);
        });
    }

    private formatUploadError(status: number, errorMessage: string, endpoint?: string): string {
        const normalized = errorMessage.toLowerCase();
        const normalizedEndpoint = (endpoint || '').toLowerCase();

        if (status === 503 && normalized.includes('cloud image storage is not configured')) {
            return '503 Image uploads are temporarily unavailable. Cloud storage is not configured. Please contact support and ask them to set R2 storage variables.';
        }

        if (
            status === 500 &&
            normalizedEndpoint.includes('/gallery-sections/') &&
            normalizedEndpoint.includes('/photos') &&
            (normalized.includes('failed to process image upload') ||
                normalized.includes('failed to process image uploads') ||
                normalized.includes('failed to upload section photos'))
        ) {
            return '500 Image upload failed during server-side processing. Please try again with a smaller JPG/PNG/WebP file. If the issue persists, contact support and include the upload time and filename.';
        }

        return `${status} ${errorMessage}`;
    }

    // Auth
    async login(
        email: string,
        password: string,
        options?: { totpCode?: string; backupCode?: string; deviceFingerprint?: string }
    ) {
        const response = await this.request<{
            token: string;
            user: { id: number; email: string; name: string; role: string };
        }>('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                email,
                password,
                totpCode: options?.totpCode,
                backupCode: options?.backupCode,
                deviceFingerprint: options?.deviceFingerprint,
            }),
        });
        if (response.data?.token) {
            this.setToken(response.data.token);
        }
        return response;
    }

    async register(
        email: string,
        password: string,
        name: string,
        options?: { privilegedMfaToken?: string }
    ) {
        const response = await this.request<{
            token: string;
            user: { id: number; email: string; name: string; role: string };
        }>('/auth/register', {
            method: 'POST',
            headers: options?.privilegedMfaToken
                ? { 'x-admin-mfa-token': options.privilegedMfaToken }
                : undefined,
            body: JSON.stringify({ email, password, name }),
        });
        if (response.data?.token) {
            this.setToken(response.data.token);
        }
        return response;
    }

    async createAdminUser(input: {
        email: string;
        password: string;
        name: string;
        role: 'admin' | 'staff';
        privilegedMfaToken?: string;
    }) {
        return this.request<{
            token: string;
            user: { id: number; email: string; name: string; role: string };
        }>('/auth/register', {
            method: 'POST',
            headers: input.privilegedMfaToken
                ? { 'x-admin-mfa-token': input.privilegedMfaToken }
                : undefined,
            body: JSON.stringify({
                email: input.email,
                password: input.password,
                name: input.name,
                role: input.role,
            }),
        });
    }

    async getCurrentUser(options?: { bypassCache?: boolean }) {
        return this.requestWithSWRCache<{
            id: number;
            email: string;
            name: string;
            role: string;
            permissions: string[];
            lastLogin: string | null;
            isEmailVerified: boolean;
            emailVerifiedAt: string | null;
        }>(
            'auth:me',
            '/auth/me',
            {},
            { ttlMs: 60_000, swrMs: 240_000 },
            options?.bypassCache ?? false
        );
    }

    async getAdminUsers() {
        return this.request<
            Array<{
                id: number;
                email: string;
                name: string;
                role: string;
                isActive: boolean;
                twoFactorEnabled: boolean;
                isEmailVerified: boolean;
                emailVerifiedAt: string | null;
                lastLogin: string | null;
                createdAt: string;
            }>
        >('/auth/users');
    }

    async resendAdminEmailVerification(email: string) {
        return this.request<{
            sent: boolean;
            alreadyVerified?: boolean;
            message: string;
        }>('/auth/email-verification/resend', {
            method: 'POST',
            body: JSON.stringify({ email }),
        });
    }

    async getAdminUserSessionOverview(id: number, options?: { auditLimit?: number }) {
        const query = new URLSearchParams();
        if (typeof options?.auditLimit === 'number' && Number.isFinite(options.auditLimit)) {
            query.set('auditLimit', String(Math.trunc(options.auditLimit)));
        }

        const path =
            query.size > 0
                ? `/auth/users/${id}/sessions?${query.toString()}`
                : `/auth/users/${id}/sessions`;

        return this.request<{
            userId: number;
            totalSessions: number;
            activeSessions: number;
            expiredSessions: number;
            revokedSessions: number;
            latestSessionCreatedAt: string | null;
            latestSessionActivityAt: string | null;
            recentTerminationEvents: Array<{
                id: number;
                eventType: string;
                status: 'success' | 'failure' | 'warning';
                requestId: string | null;
                ipAddress: string | null;
                occurredAt: string;
                actorUserId: number | null;
                actorEmail: string | null;
                targetUserId: number | null;
                terminatedSessions: number;
                activeSessionsBefore: number | null;
                activeSessionsAfter: number | null;
            }>;
            sessions: Array<{
                id: number;
                status: 'active' | 'expired' | 'revoked';
                ipAddress: string | null;
                userAgent: string | null;
                deviceFingerprint: string | null;
                expiresAt: string;
                revokedAt: string | null;
                lastRotatedAt: string | null;
                createdAt: string | null;
            }>;
        }>(path);
    }

    async terminateAdminUserSessions(id: number, privilegedMfaToken?: string) {
        return this.request<{
            targetUserId: number;
            terminatedSessions: number;
            alreadyTerminated: boolean;
            overview: {
                userId: number;
                totalSessions: number;
                activeSessions: number;
                expiredSessions: number;
                revokedSessions: number;
                latestSessionCreatedAt: string | null;
                latestSessionActivityAt: string | null;
                recentTerminationEvents: Array<{
                    id: number;
                    eventType: string;
                    status: 'success' | 'failure' | 'warning';
                    requestId: string | null;
                    ipAddress: string | null;
                    occurredAt: string;
                    actorUserId: number | null;
                    actorEmail: string | null;
                    targetUserId: number | null;
                    terminatedSessions: number;
                    activeSessionsBefore: number | null;
                    activeSessionsAfter: number | null;
                }>;
                sessions: Array<{
                    id: number;
                    status: 'active' | 'expired' | 'revoked';
                    ipAddress: string | null;
                    userAgent: string | null;
                    deviceFingerprint: string | null;
                    expiresAt: string;
                    revokedAt: string | null;
                    lastRotatedAt: string | null;
                    createdAt: string | null;
                }>;
            };
        }>('/auth/users/' + id + '/sessions', {
            method: 'POST',
            headers: privilegedMfaToken ? { 'x-admin-mfa-token': privilegedMfaToken } : undefined,
        });
    }

    async deleteAdminUser(id: number, privilegedMfaToken?: string) {
        return this.request<void>('/auth/users/' + id, {
            method: 'DELETE',
            headers: privilegedMfaToken ? { 'x-admin-mfa-token': privilegedMfaToken } : undefined,
        });
    }

    async changePassword(currentPassword: string, newPassword: string) {
        return this.request<void>('/auth/password', {
            method: 'PUT',
            body: JSON.stringify({ currentPassword, newPassword }),
        });
    }

    async logout() {
        this.clearToken();
        return this.request<void>('/auth/logout', {
            method: 'POST',
        });
    }

    async extendSession() {
        const response = await this.request<{
            token?: string;
            accessToken?: string;
            user?: { id: number; email: string; name: string; role: string };
        }>('/auth/refresh', {
            method: 'POST',
        });

        const nextToken = response.data?.accessToken ?? response.data?.token;
        if (nextToken) {
            this.setToken(nextToken);
        }

        return response;
    }

    async setupTwoFactor() {
        return this.request<{
            otpAuthUrl: string;
            qrCodeDataUrl: string;
            backupCodes: string[];
        }>('/auth/2fa/setup', {
            method: 'POST',
        });
    }

    async verifyTwoFactor(code: string) {
        return this.request<{ enabled: true }>('/auth/2fa/verify', {
            method: 'POST',
            body: JSON.stringify({ code }),
        });
    }

    async getTwoFactorStatus() {
        return this.request<{
            enabled: boolean;
            setupPending: boolean;
            webauthnEnabled: boolean;
            hardwareKeys: number;
        }>('/auth/2fa/status');
    }

    async regenerateTwoFactorRecoveryCodes(payload: {
        code?: string;
        backupCode?: string;
        privilegedMfaToken?: string;
    }) {
        return this.request<{ backupCodes: string[] }>('/auth/2fa/recovery-codes', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }

    async disableTwoFactor(payload: {
        code?: string;
        backupCode?: string;
        privilegedMfaToken?: string;
    }) {
        return this.request<{ disabled: true }>('/auth/2fa/disable', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }

    async beginWebauthnRegistration(payload?: { nickname?: string }) {
        return this.request<{ challengeId: number; options: Record<string, unknown> }>(
            '/auth/webauthn/register/options',
            {
                method: 'POST',
                body: JSON.stringify(payload ?? {}),
            }
        );
    }

    async finishWebauthnRegistration(payload: { challengeId: number; credential: unknown }) {
        return this.request<{
            credentialId: string;
            aaguid: string | null;
            attestationFormat: string;
            deviceType: string;
            transports: string[];
        }>('/auth/webauthn/register/verify', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }

    async beginWebauthnAuthentication(operation: string) {
        return this.request<{ challengeId: number; options: Record<string, unknown> }>(
            '/auth/webauthn/authenticate/options',
            {
                method: 'POST',
                body: JSON.stringify({ operation }),
            }
        );
    }

    async finishWebauthnAuthentication(payload: { challengeId: number; credential: unknown }) {
        return this.request<{
            privilegedMfaToken: string;
            expiresIn: number;
            operation: string | null;
        }>('/auth/webauthn/authenticate/verify', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }

    async listWebauthnCredentials() {
        return this.request<
            Array<{
                id: number;
                credentialId: string;
                nickname: string | null;
                aaguid: string | null;
                attestationFormat: string;
                deviceType: string;
                backedUp: boolean;
                transports: string[];
                createdAt: string;
                lastUsedAt: string | null;
            }>
        >('/auth/webauthn/credentials');
    }

    async revokeWebauthnCredential(payload: {
        credentialId: number;
        privilegedMfaToken: string;
        replacementCode?: string;
        replacementBackupCode?: string;
    }) {
        return this.request<{ revoked: true }>('/auth/webauthn/credentials/revoke', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }

    // Specialties
    async getSpecialties() {
        return this.request<Specialty[]>('/specialties');
    }

    async getSpecialty(id: number) {
        return this.request<Specialty>(`/specialties/${id}`);
    }

    async createSpecialty(data: FormData) {
        return this.request<Specialty>('/specialties', { method: 'POST', body: data });
    }

    async updateSpecialty(id: number, data: FormData) {
        return this.request<Specialty>(`/specialties/${id}`, { method: 'PUT', body: data });
    }

    async deleteSpecialty(id: number) {
        return this.request<void>(`/specialties/${id}`, { method: 'DELETE' });
    }

    async reorderSpecialties(order: { id: number; order_index: number }[]) {
        return this.request<Specialty[]>('/specialties/reorder', {
            method: 'PUT',
            body: JSON.stringify({ order }),
        });
    }

    // Images
    async getImages(category?: string, page = 1, limit = 20) {
        const params = new URLSearchParams({ page: page.toString(), limit: limit.toString() });
        if (category) params.append('category', category);
        return this.request<GalleryImage[]>(`/images?${params}`);
    }

    async getImageCategories() {
        return this.request<{ category: string; count: number }[]>('/images/categories');
    }

    async uploadImage(
        file: File,
        category?: string,
        altText?: string,
        onProgress?: UploadProgressCallback
    ) {
        const formData = new FormData();
        formData.append('image', file);
        if (category) formData.append('category', category);
        if (altText) formData.append('alt_text', altText);
        return this.requestWithUploadProgress<GalleryImage>('/images/upload', formData, onProgress);
    }

    async uploadImages(files: File[], category?: string, onProgress?: UploadProgressCallback) {
        const formData = new FormData();
        files.forEach((file) => formData.append('images', file));
        if (category) formData.append('category', category);
        return this.requestWithUploadProgress<GalleryImage[]>(
            '/images/upload-multiple',
            formData,
            onProgress
        );
    }

    async updateImage(id: number, data: { alt_text?: string; category?: string }) {
        return this.request<GalleryImage>(`/images/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteImage(id: number) {
        return this.request<void>(`/images/${id}`, { method: 'DELETE' });
    }

    async deleteImages(ids: number[]) {
        return this.request<{ deletedCount: number }>('/images/bulk-delete', {
            method: 'POST',
            body: JSON.stringify({ ids }),
        });
    }

    // Services
    async getServices(category?: string, activeOnly = true, lang?: string) {
        const params = new URLSearchParams({ active_only: activeOnly.toString() });
        if (category) params.append('category', category);
        if (lang && lang !== 'pl') params.append('lang', lang);
        return this.request<Service[]>(`/services?${params}`);
    }

    async getService(slug: string, lang?: string) {
        const params = lang && lang !== 'pl' ? `?lang=${lang}` : '';
        return this.request<Service>(`/services/${slug}${params}`);
    }

    async createService(data: FormData) {
        return this.request<Service>('/services', { method: 'POST', body: data });
    }

    async updateService(id: number, data: FormData) {
        return this.request<Service>(`/services/${id}`, { method: 'PUT', body: data });
    }

    async deleteService(id: number) {
        return this.request<void>(`/services/${id}`, { method: 'DELETE' });
    }

    // Bookings
    async getAvailableSlots(date: string, serviceId?: number, staffId?: number) {
        const params = new URLSearchParams({ date });
        if (serviceId) params.append('service_id', serviceId.toString());
        if (staffId) params.append('staff_id', staffId.toString());
        return this.request<TimeSlot[]>(`/bookings/available-slots?${params}`);
    }

    async getBookings(params?: {
        status?: string;
        date_from?: string;
        date_to?: string;
        sort_by?: 'date' | 'specialist' | 'status' | 'payment_status' | 'created';
        sort_order?: 'asc' | 'desc';
        page?: number;
        limit?: number;
    }) {
        const searchParams = new URLSearchParams();
        if (params?.status) searchParams.append('status', params.status);
        if (params?.date_from) searchParams.append('date_from', params.date_from);
        if (params?.date_to) searchParams.append('date_to', params.date_to);
        if (params?.sort_by) searchParams.append('sort_by', params.sort_by);
        if (params?.sort_order) searchParams.append('sort_order', params.sort_order);
        if (params?.page) searchParams.append('page', params.page.toString());
        if (params?.limit) searchParams.append('limit', params.limit.toString());
        return this.request<Booking[]>(`/bookings?${searchParams}`);
    }

    async getBooking(reference: string) {
        return this.request<Booking>(`/bookings/${reference}`);
    }

    async createBooking(data: {
        service_id: number;
        staff_id?: number;
        customer_name: string;
        customer_email: string;
        customer_phone: string;
        booking_date: string;
        booking_time: string;
        notes?: string;
    }) {
        return this.request<Booking>('/bookings', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async createConsultation(data: {
        customer_name: string;
        customer_email: string;
        customer_phone: string;
        booking_date: string;
        booking_time: string;
        notes?: string;
        staff_id?: number;
    }) {
        return this.request<Booking>('/bookings/consultation', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateBookingStatus(id: number, status: string) {
        return this.request<Booking>(`/bookings/${id}/status`, {
            method: 'PUT',
            body: JSON.stringify({ status }),
        });
    }

    async bulkDeleteBookings(ids: number[], password: string) {
        return this.request<void>('/bookings/bulk-delete', {
            method: 'POST',
            body: JSON.stringify({ ids, password }),
        });
    }

    async cancelBooking(reference: string, email: string) {
        return this.request<void>(`/bookings/${reference}`, {
            method: 'DELETE',
            body: JSON.stringify({ email }),
        });
    }

    // Contact
    async submitContactForm(data: {
        name: string;
        email: string;
        phone?: string;
        message: string;
        subject?: string;
    }) {
        return this.request<void>('/contact', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    // Patients
    async getPatients(params?: {
        search?: string;
        activeOnly?: boolean;
        page?: number;
        limit?: number;
    }) {
        const searchParams = new URLSearchParams();
        if (params?.search) searchParams.append('search', params.search);
        if (params?.activeOnly !== undefined)
            searchParams.append('active_only', params.activeOnly.toString());
        if (params?.page) searchParams.append('page', params.page.toString());
        if (params?.limit) searchParams.append('limit', params.limit.toString());
        return this.request<Patient[]>(`/patients?${searchParams}`);
    }

    async getPatient(id: number) {
        return this.request<Patient>(`/patients/${id}`);
    }

    async getPatientBookings(patientId: number) {
        return this.request<PatientBooking[]>(`/patients/${patientId}/bookings`);
    }

    async getPatientCommunications(patientId: number) {
        return this.request<PatientCommunication[]>(`/patients/${patientId}/communications`);
    }

    async createPatient(data: Omit<Patient, 'id' | 'is_active' | 'created_at' | 'updated_at'>) {
        return this.request<Patient>('/patients', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updatePatient(id: number, data: Partial<Patient>) {
        return this.request<Patient>(`/patients/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async createPatientBooking(
        patientId: number,
        data: { staff_id?: number; procedure_id?: number; booking_date: string; notes?: string }
    ) {
        return this.request<PatientBooking>(`/patients/${patientId}/bookings`, {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updatePatientBooking(
        patientId: number,
        bookingId: number,
        data: { status?: string; notes?: string }
    ) {
        return this.request<PatientBooking>(`/patients/${patientId}/bookings/${bookingId}`, {
            method: 'PATCH',
            body: JSON.stringify(data),
        });
    }

    async addPatientCommunication(
        patientId: number,
        data: { type: string; subject?: string; content: string }
    ) {
        return this.request<PatientCommunication>(`/patients/${patientId}/communications`, {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async sendPatientSms(patientId: number, message: string) {
        return this.request<void>(`/patients/${patientId}/send-sms`, {
            method: 'POST',
            body: JSON.stringify({ message }),
        });
    }

    async sendPatientEmail(patientId: number, subject: string, message: string) {
        return this.request<void>(`/patients/${patientId}/send-email`, {
            method: 'POST',
            body: JSON.stringify({ subject, message }),
        });
    }

    async deletePatient(id: number) {
        return this.request<void>(`/patients/${id}`, { method: 'DELETE' });
    }

    // Gallery Sections
    async getGallerySections() {
        return this.request<GallerySection[]>('/gallery-sections');
    }

    async createGallerySection(data: { section_key: string; title: string; description?: string }) {
        return this.request<GallerySection>('/gallery-sections', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async getGallerySection(sectionKey: string) {
        return this.request<GallerySection>(`/gallery-sections/${sectionKey}`);
    }

    async getSectionPhotos(sectionKey: string) {
        return this.request<GallerySectionPhoto[]>(`/gallery-sections/${sectionKey}/photos`);
    }

    async getAllGallerySectionPhotos(sectionKeys?: string[]) {
        const url =
            sectionKeys && sectionKeys.length > 0
                ? `/gallery-sections/photos/all?sections=${sectionKeys.join(',')}`
                : '/gallery-sections/photos/all';
        return this.request<GallerySectionPhoto[]>(url);
    }

    async uploadSectionPhotos(
        sectionKey: string,
        files: File[],
        altText?: string,
        onProgress?: UploadProgressCallback
    ) {
        const formData = new FormData();
        files.forEach((file) => formData.append('images', file));
        if (altText) formData.append('alt_text', altText);
        return this.requestWithUploadProgress<GallerySectionPhoto[]>(
            `/gallery-sections/${sectionKey}/photos`,
            formData,
            onProgress
        );
    }

    async updateSectionPhoto(
        sectionKey: string,
        photoId: number,
        data: { alt_text?: string; order_index?: number }
    ) {
        return this.request<GallerySectionPhoto>(
            `/gallery-sections/${sectionKey}/photos/${photoId}`,
            {
                method: 'PUT',
                body: JSON.stringify(data),
            }
        );
    }

    async deleteSectionPhoto(sectionKey: string, photoId: number) {
        return this.request<void>(`/gallery-sections/${sectionKey}/photos/${photoId}`, {
            method: 'DELETE',
        });
    }

    async reorderSectionPhotos(sectionKey: string, photoIds: number[]) {
        return this.request<GallerySectionPhoto[]>(
            `/gallery-sections/${sectionKey}/photos/reorder`,
            {
                method: 'PATCH',
                body: JSON.stringify({ photo_ids: photoIds }),
            }
        );
    }

    async updateGallerySection(
        sectionKey: string,
        data: { title?: string; description?: string; is_active?: boolean }
    ) {
        return this.request<GallerySection>(`/gallery-sections/${sectionKey}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    // Founder Photos
    async getFounderPhotos() {
        return this.request<FounderPhoto[]>('/founder-photos');
    }

    async uploadFounderPhoto(
        file: File,
        metadata: {
            staff_id?: number | null;
            display_name?: string;
            display_title?: string;
            alt_text?: string;
            caption?: string;
            is_featured?: '0' | '1';
        },
        onProgress?: UploadProgressCallback
    ) {
        const formData = new FormData();
        formData.append('file', file);
        if (metadata.staff_id != null) formData.append('staff_id', String(metadata.staff_id));
        if (metadata.display_name) formData.append('display_name', metadata.display_name);
        if (metadata.display_title) formData.append('display_title', metadata.display_title);
        if (metadata.alt_text) formData.append('alt_text', metadata.alt_text);
        if (metadata.caption) formData.append('caption', metadata.caption);
        if (metadata.is_featured) formData.append('is_featured', metadata.is_featured);
        return this.requestWithUploadProgress<FounderPhoto>(
            '/founder-photos',
            formData,
            onProgress
        );
    }

    async updateFounderPhoto(
        id: number,
        data: {
            staff_id?: number | null;
            display_name?: string | null;
            display_title?: string | null;
            alt_text?: string | null;
            caption?: string | null;
            is_featured?: number;
            is_active?: number;
            order_index?: number;
        }
    ) {
        return this.request<FounderPhoto>(`/founder-photos/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteFounderPhoto(id: number) {
        return this.request<void>(`/founder-photos/${id}`, { method: 'DELETE' });
    }

    async reorderFounderPhotos(ids: number[]) {
        return this.request<FounderPhoto[]>('/founder-photos/reorder', {
            method: 'PATCH',
            body: JSON.stringify({ ids }),
        });
    }

    // Dashboard
    async getDashboardStats(options?: {
        fields?: Array<
            | 'bookings'
            | 'revenue'
            | 'counts'
            | 'patientBookings'
            | 'recentBookings'
            | 'upcomingToday'
            | 'bookingsByCategory'
            | 'websiteVisits'
        >;
        recentLimit?: number;
        upcomingLimit?: number;
        categoriesLimit?: number;
    }) {
        const params = new URLSearchParams();
        if (options?.fields?.length) params.append('fields', options.fields.join(','));
        if (options?.recentLimit) params.append('recent_limit', options.recentLimit.toString());
        if (options?.upcomingLimit)
            params.append('upcoming_limit', options.upcomingLimit.toString());
        if (options?.categoriesLimit)
            params.append('categories_limit', options.categoriesLimit.toString());

        const query = params.toString();
        const endpoint = `/dashboard/stats${query ? `?${query}` : ''}`;

        return this.requestWithSWRCache<DashboardStats>(
            `dashboard:stats:${query}`,
            endpoint,
            {},
            {
                ttlMs: 30_000,
                swrMs: 120_000,
            }
        );
    }

    async getClientMessages(filters?: {
        page?: number;
        limit?: number;
        search?: string;
        status?: ClientMessageStatus;
        from?: string;
        to?: string;
        sortBy?: 'createdAt' | 'name' | 'email' | 'subject' | 'status';
        sortOrder?: 'asc' | 'desc';
    }) {
        const params = new URLSearchParams();
        if (filters?.page) params.set('page', String(filters.page));
        if (filters?.limit) params.set('limit', String(filters.limit));
        if (filters?.search) params.set('search', filters.search);
        if (filters?.status) params.set('status', filters.status);
        if (filters?.from) params.set('from', filters.from);
        if (filters?.to) params.set('to', filters.to);
        if (filters?.sortBy) params.set('sortBy', filters.sortBy);
        if (filters?.sortOrder) params.set('sortOrder', filters.sortOrder);

        const query = params.toString();
        return this.request<ClientMessagesResponse>(
            `/dashboard/client-messages${query ? `?${query}` : ''}`
        );
    }

    async getClientMessagesUnreadCount() {
        return this.request<{ count: number }>('/dashboard/client-messages/unread-count');
    }

    async updateClientMessageStatus(id: number, status: ClientMessageStatus) {
        return this.request<ClientMessage>(`/dashboard/client-messages/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
        });
    }

    async deleteClientMessage(id: number) {
        return this.request<void>(`/dashboard/client-messages/${id}`, {
            method: 'DELETE',
        });
    }

    async exportClientMessages(filters?: {
        search?: string;
        status?: ClientMessageStatus;
        from?: string;
        to?: string;
        sortBy?: 'createdAt' | 'name' | 'email' | 'subject' | 'status';
        sortOrder?: 'asc' | 'desc';
    }) {
        const params = new URLSearchParams();
        if (filters?.search) params.set('search', filters.search);
        if (filters?.status) params.set('status', filters.status);
        if (filters?.from) params.set('from', filters.from);
        if (filters?.to) params.set('to', filters.to);
        if (filters?.sortBy) params.set('sortBy', filters.sortBy);
        if (filters?.sortOrder) params.set('sortOrder', filters.sortOrder);

        const headers = buildRequestHeaders({}, this.getStoredToken());
        const response = await fetch(
            `${API_BASE_URL}/dashboard/client-messages/export${params.toString() ? `?${params.toString()}` : ''}`,
            {
                method: 'GET',
                headers,
                credentials: 'include',
            }
        );

        if (!response.ok) {
            const body = await response.text();
            throw new Error(`Export failed: ${body || response.statusText}`);
        }

        const blob = await response.blob();
        return { success: true, data: blob } as ApiResponse<Blob>;
    }

    async getRevenueReport(
        period?: '7days' | '30days' | '90days' | 'year',
        options?: {
            fields?: Array<'dailyRevenue' | 'categoryRevenue' | 'staffRevenue'>;
            dailyLimit?: number;
            categoryLimit?: number;
            categoryPage?: number;
            staffLimit?: number;
            staffPage?: number;
        }
    ) {
        const params = new URLSearchParams();
        if (period) params.append('period', period);
        if (options?.fields?.length) params.append('fields', options.fields.join(','));
        if (options?.dailyLimit) params.append('daily_limit', options.dailyLimit.toString());
        if (options?.categoryLimit)
            params.append('category_limit', options.categoryLimit.toString());
        if (options?.categoryPage) params.append('category_page', options.categoryPage.toString());
        if (options?.staffLimit) params.append('staff_limit', options.staffLimit.toString());
        if (options?.staffPage) params.append('staff_page', options.staffPage.toString());

        const query = params.toString();
        const endpoint = `/dashboard/revenue${query ? `?${query}` : ''}`;

        return this.requestWithSWRCache<{
            dailyRevenue: { date: string; bookings: number; revenue: number }[];
            categoryRevenue: { category: string; bookings: number; revenue: number }[];
            staffRevenue: { staff_name: string; bookings: number; revenue: number }[];
        }>(
            `dashboard:revenue:${query}`,
            endpoint,
            {},
            {
                ttlMs: 60_000,
                swrMs: 180_000,
            }
        );
    }

    async getWebAnalytics(options?: {
        startDate?: string;
        endDate?: string;
        bypassCache?: boolean;
    }) {
        const params = new URLSearchParams();
        if (options?.startDate) params.append('startDate', options.startDate);
        if (options?.endDate) params.append('endDate', options.endDate);

        const query = params.toString();
        const endpoint = `/dashboard/analytics${query ? `?${query}` : ''}`;

        return this.requestWithSWRCache<WebAnalyticsData>(
            `dashboard:analytics:${query}`,
            endpoint,
            {},
            {
                ttlMs: 15_000,
                swrMs: 45_000,
            },
            options?.bypassCache ?? false
        );
    }

    // Section Backgrounds
    async getSectionBackgrounds() {
        return this.request<SectionBackground[]>('/section-backgrounds');
    }

    async getSectionBackground(pageKey: string) {
        return this.request<SectionBackground | null>(`/section-backgrounds/${pageKey}`);
    }

    async uploadSectionBackground(pageKey: string, file: File) {
        const formData = new FormData();
        formData.append('image', file);
        return this.request<SectionBackground>(`/section-backgrounds/${pageKey}`, {
            method: 'POST',
            body: formData,
        });
    }

    async deleteSectionBackground(pageKey: string) {
        return this.request<void>(`/section-backgrounds/${pageKey}`, {
            method: 'DELETE',
        });
    }

    // Chatbot
    async getChatbotStatus() {
        return this.request<ChatbotStatus>('/chatbot/status');
    }

    async sendChatbotMessage(
        message: string,
        conversationHistory?: ChatbotMessage[],
        provider?: 'huggingface',
        locale?: 'pl' | 'en' | 'de',
        source?: 'frontend_chatbot' | 'admin' | 'internal'
    ) {
        return this.request<{ reply: string; model: string }>('/chatbot/message', {
            method: 'POST',
            body: JSON.stringify({ message, conversationHistory, provider, locale, source }),
        });
    }

    async getChatbotConfig() {
        return this.request<ChatbotConfig>('/chatbot/config');
    }

    async updateChatbotConfig(config: Partial<ChatbotConfigUpdate>) {
        return this.request<ChatbotConfig>('/chatbot/config', {
            method: 'PUT',
            body: JSON.stringify(config),
        });
    }

    async getChatbotConversations(page = 1, limit = 50) {
        return this.request<ChatbotConversation[]>(
            `/chatbot/conversations?page=${page}&limit=${limit}`
        );
    }

    async clearChatbotConversations() {
        return this.request<void>('/chatbot/conversations', { method: 'DELETE' });
    }

    async getAgentPlatformSnapshot(limit = 20) {
        const params = new URLSearchParams({ limit: String(limit) });
        return this.request<AgentPlatformSnapshot>(`/ai/agents?${params.toString()}`);
    }

    async runAgentPlatformTask(payload: AgentTaskRequest) {
        return this.request<AgentTaskResult>('/ai/agents', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }

    // Translations
    async getTranslatableFieldsConfig() {
        return this.request<TranslatableFieldsConfig>('/translations/config');
    }

    async getTranslations(entityType: string, entityId: number, lang?: string) {
        const params = lang ? `?lang=${lang}` : '';
        return this.request<TranslationsByLang>(`/translations/${entityType}/${entityId}${params}`);
    }

    async saveTranslations(entityType: string, entityId: number, translations: TranslationValues) {
        return this.request<void>(`/translations/${entityType}/${entityId}`, {
            method: 'PUT',
            body: JSON.stringify({ translations }),
        });
    }

    async verifyTranslations(
        entityType: string,
        entityId: number,
        payload: TranslationVerificationPayload
    ) {
        return this.request<TranslationVerificationResult>(
            `/translations/${entityType}/${entityId}`,
            {
                method: 'PATCH',
                body: JSON.stringify(payload),
            }
        );
    }

    async autoTranslate(
        entityType: string,
        entityId: number,
        sourceLang: string,
        fields: Record<string, string>,
        options?: { signal?: AbortSignal; targetLangs?: string[] }
    ) {
        return this.request<Record<string, Record<string, string>>>(
            '/translations/auto-translate',
            {
                method: 'POST',
                body: JSON.stringify({
                    entityType,
                    entityId,
                    sourceLang,
                    fields,
                    ...(options?.targetLangs ? { targetLangs: options.targetLangs } : {}),
                }),
                signal: options?.signal,
            }
        );
    }

    async deleteTranslations(entityType: string, entityId: number) {
        return this.request<void>(`/translations/${entityType}/${entityId}`, {
            method: 'DELETE',
        });
    }

    async getBatchTranslations(
        entities: { entity_type: string; entity_id: number }[],
        lang: string
    ) {
        return this.request<Record<string, Record<string, string>>>('/translations/batch', {
            method: 'POST',
            body: JSON.stringify({ entities, lang }),
        });
    }

    // AI Form Filling
    async getAIFormSchemas() {
        return this.request<Record<string, AIFormSchema>>('/ai/form-schemas');
    }

    async fillFormWithAI(formType: string, text: string, lang = 'pl') {
        return this.request<Record<string, string | number>>('/ai/fill-form', {
            method: 'POST',
            body: JSON.stringify({ formType, text, lang }),
        });
    }

    async fillFormMultilingual(formType: string, text: string, sourceLang = 'pl') {
        return this.request<Record<string, Record<string, string | number>>>(
            '/ai/fill-form-multilingual',
            {
                method: 'POST',
                body: JSON.stringify({ formType, text, sourceLang }),
            }
        );
    }

    /** POST /api/admin/procedures/integration-readiness — Phase 12 server evaluation + server logs. */
    async postProcedureIntegrationReadiness(
        body: IntegrationReadinessRequest,
        options?: { signal?: AbortSignal }
    ) {
        return this.request<ProcedureIntegrationResult>('/admin/procedures/integration-readiness', {
            method: 'POST',
            body: JSON.stringify(body),
            signal: options?.signal,
        });
    }

    async generateProcedureAiContent(payload: {
        mode:
            | 'phase3-fields'
            | 'phase4-outline'
            | 'phase4-section'
            | 'phase4-all'
            | 'phase5-faqs'
            | 'phase6-structured-data'
            | 'phase7-internal-linking'
            | 'phase8-eeat-module';
        locale: 'pl' | 'en' | 'de';
        pageTopic: string;
        prompts: {
            prompt10002?: string;
            prompt10003?: string;
            prompt10004?: string;
            prompt10005?: string;
            prompt10007?: string;
            prompt10008?: string;
            prompt10010?: string;
            prompt10011?: string;
            prompt10012?: string;
        };
        metadata?: {
            h1?: string;
            slug?: string;
            metaTitle?: string;
            metaDescription?: string;
        };
        structuredDataInput?: {
            pageType: 'procedure' | 'procedure-location' | 'procedure-directory' | 'custom';
            pageUrl: string;
            pageTitle: string;
            pageDescription: string;
            breadcrumbs?: string[];
            procedures?: string[];
            physicians?: string[];
            faqs?: Array<{
                question: string;
                answer: string;
            }>;
            existingSchema?: Record<string, unknown> | Record<string, unknown>[] | null;
        };
        internalLinkingInput?: {
            coreTopic: string;
            primaryHubPageUrl?: string;
            supportingHubPageUrls?: string[];
            relatedProcedureSeeds?: string[];
            clusterSubtopics?: string[];
            brandTerms?: string[];
            localeBasePath?: string;
            maxSpokesPerHub?: number;
            targetLinkDensityPer1000Words?: number;
        };
        eeatInput?: ProcedureAiPhase8Input;
        faqInput?: {
            topic: string;
            locale?: string | null;
            tone: string;
            seedKeywords: string[];
            existingQuestions: string[];
            targetPagePath: string;
            constraints?: string;
        };
        faqClinicContext?: {
            pricingSummary?: string;
            surgeonsSummary?: string;
        };
        sections?: Array<{
            id: string;
            key: string;
            type: string;
            title: string;
            summary?: string | null;
            targetKeywords?: string[];
        }>;
        sectionId?: string;
    }) {
        return this.request<ProcedureAiGenerationResponse>('/ai/procedure-content-generator', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }

    async exportProcedureInternalLinking(
        slugOrId: string | number,
        payload: {
            plan: ProcedureAiInternalLinkingPlan;
            locale?: 'pl' | 'en' | 'de';
            destination?: ProcedureInternalLinkingExportDestination;
            saveToProcedure?: boolean;
        }
    ) {
        return this.request<ProcedureInternalLinkingExportResponse>(
            `/procedures/${encodeURIComponent(String(slugOrId))}/internal-linking/export`,
            {
                method: 'POST',
                body: JSON.stringify(payload),
            }
        );
    }

    async generateAnalyticsReport(payload: {
        analytics: WebAnalyticsData;
        startDate: string;
        endDate: string;
        lang?: 'pl' | 'en' | 'de';
    }) {
        return this.request<{
            report: AnalyticsAiReport;
            generatedAt: string;
        }>('/ai/analytics-report', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }

    // Profiles Media (isolated photo storage)
    async getProfilesMedia(entityType: string, entityId: number) {
        return this.request<ProfilesMediaResponse>(`/profiles-media/${entityType}/${entityId}`);
    }

    async uploadProfilePhoto(
        entityType: string,
        entityId: number,
        file: File,
        altText?: string,
        onProgress?: UploadProgressCallback
    ) {
        const formData = new FormData();
        formData.append('image', file);
        if (altText) formData.append('alt_text', altText);
        return this.requestWithUploadProgress<ProfilesMediaItem>(
            `/profiles-media/${entityType}/${entityId}/profile`,
            formData,
            onProgress
        );
    }

    async uploadDescPhotos(
        entityType: string,
        entityId: number,
        files: File[],
        altText?: string,
        onProgress?: UploadProgressCallback
    ) {
        const formData = new FormData();
        files.forEach((f) => formData.append('images', f));
        if (altText) formData.append('alt_text', altText);
        return this.requestWithUploadProgress<ProfilesMediaItem[]>(
            `/profiles-media/${entityType}/${entityId}/desc`,
            formData,
            onProgress
        );
    }

    async deleteProfilesMedia(id: number) {
        return this.request<void>(`/profiles-media/item/${id}`, { method: 'DELETE' });
    }

    async updateProfilesMedia(id: number, data: { alt_text?: string; order_index?: number }) {
        return this.request<ProfilesMediaItem>(`/profiles-media/item/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(data),
        });
    }

    async reorderDescPhotos(entityType: string, entityId: number, ids: number[]) {
        return this.request<ProfilesMediaItem[]>(
            `/profiles-media/${entityType}/${entityId}/reorder`,
            {
                method: 'PATCH',
                body: JSON.stringify({ ids }),
            }
        );
    }

    // Testimonials
    async getTestimonials(page = 1, limit = 50, all = false, source?: string) {
        const params = new URLSearchParams({ page: String(page), limit: String(limit) });
        if (all) params.set('all', 'true');
        if (source) params.set('source', source);
        return this.request<{ testimonials: Testimonial[]; totalReviewCount: number | null }>(
            `/testimonials?${params}`
        );
    }

    async getTestimonial(id: number) {
        return this.request<Testimonial>(`/testimonials/${id}`);
    }

    async createTestimonial(data: Partial<Testimonial>) {
        return this.request<Testimonial>('/testimonials', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateTestimonial(id: number, data: Partial<Testimonial>) {
        return this.request<Testimonial>(`/testimonials/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteTestimonial(id: number) {
        return this.request<void>(`/testimonials/${id}`, { method: 'DELETE' });
    }

    async translateTestimonial(id: number) {
        return this.request<TestimonialTranslations>(`/testimonials/${id}/translate`, {
            method: 'POST',
        });
    }

    async syncTestimonials(reviews: Partial<Testimonial>[]) {
        return this.request<TestimonialSyncResult>('/testimonials/sync', {
            method: 'POST',
            body: JSON.stringify({ reviews }),
        });
    }

    async getTestimonialSettings() {
        return this.request<{ totalReviewCount: number | null }>('/testimonials/settings');
    }

    async updateTestimonialSettings(totalReviewCount: number) {
        return this.request<{ totalReviewCount: number }>('/testimonials/settings', {
            method: 'PUT',
            body: JSON.stringify({ totalReviewCount }),
        });
    }

    async toggleTestimonialVisibility(id: number) {
        return this.request<Testimonial>(`/testimonials/${id}/visibility`, { method: 'PATCH' });
    }

    // Procedure Categories
    async getProcedureCategories(activeOnly = false) {
        const params = new URLSearchParams();
        if (activeOnly) params.set('activeOnly', 'true');
        return this.request<ProcedureCategory[]>(`/procedure-categories?${params}`);
    }

    async getProcedureCategory(id: number) {
        return this.request<ProcedureCategory>(`/procedure-categories/${id}`);
    }

    async createProcedureCategory(data: {
        name: string;
        description?: string;
        order_index?: number;
        is_active?: boolean;
    }) {
        return this.request<ProcedureCategory>('/procedure-categories', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateProcedureCategory(
        id: number,
        data: {
            name?: string;
            description?: string;
            order_index?: number;
            is_active?: boolean;
        }
    ) {
        return this.request<ProcedureCategory>(`/procedure-categories/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteProcedureCategory(id: number) {
        return this.request<void>(`/procedure-categories/${id}`, { method: 'DELETE' });
    }

    async uploadCategoryIcon(id: number, file: File) {
        const formData = new FormData();
        formData.append('icon', file);
        return this.request<ProcedureCategory>(`/procedure-categories/${id}/icon`, {
            method: 'POST',
            body: formData,
        });
    }

    async uploadCategoryBackground(id: number, file: File) {
        const formData = new FormData();
        formData.append('background', file);
        return this.request<ProcedureCategory>(`/procedure-categories/${id}/background`, {
            method: 'POST',
            body: formData,
        });
    }

    async deleteCategoryIcon(id: number) {
        return this.request<ProcedureCategory>(`/procedure-categories/${id}/icon`, {
            method: 'DELETE',
        });
    }

    async deleteCategoryBackground(id: number) {
        return this.request<ProcedureCategory>(`/procedure-categories/${id}/background`, {
            method: 'DELETE',
        });
    }

    // Patient Content
    async getPatientContent(opts?: {
        type?: string;
        category?: string;
        published?: boolean;
        page?: number;
        limit?: number;
    }) {
        const params = new URLSearchParams();
        if (opts?.type) params.set('type', opts.type);
        if (opts?.category) params.set('category', opts.category);
        if (opts?.published === false) params.set('published', 'false');
        if (opts?.page) params.set('page', String(opts.page));
        if (opts?.limit) params.set('limit', String(opts.limit));
        return this.request<PatientContent[]>(`/patient-content?${params}`);
    }

    async getPatientContentItem(id: number) {
        return this.request<PatientContent>(`/patient-content/${id}`);
    }

    async createPatientContent(data: Partial<PatientContent>) {
        return this.request<PatientContent>('/patient-content', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updatePatientContent(id: number, data: Partial<PatientContent>) {
        return this.request<PatientContent>(`/patient-content/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deletePatientContent(id: number) {
        return this.request<void>(`/patient-content/${id}`, { method: 'DELETE' });
    }

    async getMedievalEntityList(
        entity: MedievalEntityType,
        opts?: { q?: string; limit?: number; offset?: number }
    ) {
        const params = new URLSearchParams();
        if (opts?.q) params.set('q', opts.q);
        if (opts?.limit !== undefined) params.set('limit', String(opts.limit));
        if (opts?.offset !== undefined) params.set('offset', String(opts.offset));
        const suffix = params.toString() ? `?${params.toString()}` : '';
        return this.request<Record<string, unknown>[]>(
            `/medieval-travel/entities/${entity}${suffix}`
        );
    }

    async createMedievalEntity(entity: MedievalEntityType, payload: Record<string, unknown>) {
        return this.request<Record<string, unknown>>(`/medieval-travel/entities/${entity}`, {
            method: 'POST',
            body: JSON.stringify({ payload }),
        });
    }

    async updateMedievalEntity(
        entity: MedievalEntityType,
        id: number,
        payload: Record<string, unknown>
    ) {
        return this.request<Record<string, unknown>>(`/medieval-travel/entities/${entity}/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ payload }),
        });
    }

    async deleteMedievalEntity(entity: MedievalEntityType, id: number) {
        return this.request<{ deleted: boolean; id: number }>(
            `/medieval-travel/entities/${entity}/${id}`,
            {
                method: 'DELETE',
            }
        );
    }

    async getMedievalAuditLogs(filters?: MedievalAuditFilters) {
        const params = new URLSearchParams();
        if (filters?.entityType) params.set('entityType', filters.entityType);
        if (filters?.operation) params.set('operation', filters.operation);
        if (filters?.userId !== undefined) params.set('userId', String(filters.userId));
        if (filters?.from) params.set('from', filters.from);
        if (filters?.to) params.set('to', filters.to);
        if (filters?.search) params.set('search', filters.search);
        if (filters?.limit !== undefined) params.set('limit', String(filters.limit));
        if (filters?.offset !== undefined) params.set('offset', String(filters.offset));
        return this.request<MedievalAuditEvent[]>(`/medieval-travel/audit?${params.toString()}`);
    }

    async archiveMedievalAudit(retentionDays: number) {
        return this.request<MedievalAuditArchiveResult>('/medieval-travel/audit/archive', {
            method: 'POST',
            body: JSON.stringify({ retentionDays }),
        });
    }

    async exportMedievalAudit(format: 'csv' | 'pdf', filters?: MedievalAuditFilters) {
        const params = new URLSearchParams({ format });
        if (filters?.entityType) params.set('entityType', filters.entityType);
        if (filters?.operation) params.set('operation', filters.operation);
        if (filters?.userId !== undefined) params.set('userId', String(filters.userId));
        if (filters?.from) params.set('from', filters.from);
        if (filters?.to) params.set('to', filters.to);
        if (filters?.search) params.set('search', filters.search);

        const headers = buildRequestHeaders({}, this.token);
        const response = await fetch(
            `${API_BASE_URL}/medieval-travel/audit/export?${params.toString()}`,
            {
                method: 'GET',
                headers,
            }
        );

        if (!response.ok) {
            const body = await response.text();
            throw new Error(`Export failed: ${body || response.statusText}`);
        }

        const blob = await response.blob();
        return {
            success: true,
            data: blob,
        } as ApiResponse<Blob>;
    }

    // ─── Partners ────────────────────────────────────────────────────────────

    async getPartners(all = false) {
        const params = new URLSearchParams();
        if (all) params.set('all', 'true');
        return this.request<{ partners: Partner[] }>(`/partners?${params}`);
    }

    async getPartner(id: number) {
        return this.request<Partner>(`/partners/${id}`);
    }

    async createPartner(data: Partial<Partner>) {
        return this.request<Partner>('/partners', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updatePartner(id: number, data: Partial<Partner>) {
        return this.request<Partner>(`/partners/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deletePartner(id: number) {
        return this.request<{ deleted: number }>(`/partners/${id}`, { method: 'DELETE' });
    }

    async bulkDeletePartners(ids: number[]) {
        return this.request<{ deleted: number[] }>('/partners', {
            method: 'DELETE',
            body: JSON.stringify({ ids }),
        });
    }

    async deleteAllPartners() {
        return this.request<{ deleted: 'all' }>('/partners', {
            method: 'DELETE',
            body: JSON.stringify({ delete_all: true }),
        });
    }

    // ─── Virtual SEO Explorer ───────────────────────────────────────────────

    async searchVirtualSeoPages(request: {
        query?: string;
        filters?: {
            locale?: string;
            procedureSlug?: string;
            locationSlug?: string;
            indexability?: 'index' | 'noindex' | 'not_found';
            eligibility?: string;
            hasOverride?: boolean;
            hasAiContent?: boolean;
            noindexReason?: string;
        };
        limit?: number;
        offset?: number;
        includeDebug?: boolean;
    }) {
        const params = new URLSearchParams();
        if (request.query) params.set('q', request.query);
        if (request.filters?.locale) params.set('locale', request.filters.locale);
        if (request.filters?.procedureSlug)
            params.set('procedure_slug', request.filters.procedureSlug);
        if (request.filters?.locationSlug)
            params.set('location_slug', request.filters.locationSlug);
        if (request.filters?.indexability) params.set('indexability', request.filters.indexability);
        if (request.filters?.eligibility) params.set('eligibility', request.filters.eligibility);
        if (request.filters?.hasOverride !== undefined)
            params.set('has_override', String(request.filters.hasOverride));
        if (request.filters?.hasAiContent !== undefined)
            params.set('has_ai_content', String(request.filters.hasAiContent));
        if (request.filters?.noindexReason)
            params.set('noindex_reason', request.filters.noindexReason);
        if (request.limit) params.set('limit', String(request.limit));
        if (request.offset) params.set('offset', String(request.offset));
        if (request.includeDebug) params.set('debug', 'true');

        return this.request<{
            success: boolean;
            data: {
                total: number;
                pages: Array<{
                    id: {
                        canonicalPath: string;
                        locale: string;
                        procedureSlug: string;
                        locationSlug: string;
                    };
                    indexability: 'index' | 'noindex' | 'not_found';
                    eligibility: string;
                    title: string;
                    description: string;
                    noindexReasons: string[];
                    canonicalOverride: string | null;
                    robotsDirectives: string | null;
                    hasOverride: boolean;
                    hasAiContent: boolean;
                    sourceEntities: {
                        procedureId: number | null;
                        locationId: number | null;
                        contentLocationId: number | null;
                        faqCount: number;
                        physicianCount: number;
                    };
                    cacheStatus: { status: string; tags: string[] };
                    isrInfo: { revalidateSeconds: number; supportsOdr: boolean };
                    sitemapShard: {
                        totalShards: number;
                        assignedShard: number;
                        shardUrl: string;
                        positionInShard: number;
                    };
                    lastModified: string;
                    seoScore: number;
                }>;
                meta: {
                    executionTimeMs: number;
                    searchCacheStatus: string;
                    truncated: boolean;
                    appliedFilters: Record<string, unknown>;
                    requestId: string;
                };
            };
            requestId: string;
        }>(`/admin/virtual-seo-explorer/search?${params}`);
    }

    async resolveVirtualSeoPage(request: { url: string; includeDebug?: boolean }) {
        const params = new URLSearchParams();
        params.set('url', request.url);
        if (request.includeDebug) params.set('debug', 'true');

        return this.request<{
            success: boolean;
            data: {
                id: {
                    canonicalPath: string;
                    locale: string;
                    procedureSlug: string;
                    locationSlug: string;
                };
                page: {
                    indexability: 'index' | 'noindex' | 'not_found';
                    procedure: unknown;
                    location: unknown;
                    contentLocation: unknown;
                    faqs: unknown[];
                    physicians: unknown[];
                    canonicalPath: string;
                    noindexReasons: string[];
                    title: string;
                    description: string;
                    keywords: string[];
                    lastModified: string;
                };
                metadata: {
                    title: string;
                    description: string;
                    keywords: string[];
                    canonicalUrl: string;
                    robots: string;
                    ogTitle: string;
                    ogDescription: string;
                    ogImageUrl: string | null;
                    ogImageAlt: string | null;
                    h1: string;
                    hreflang: Array<{
                        locale: string;
                        url: string;
                        isDefault: boolean;
                    }>;
                };
                schema: {
                    medicalProcedure: unknown;
                    faqPage: unknown;
                    breadcrumbList: unknown;
                    physicians: unknown[];
                    webPage: unknown;
                    validationErrors: string[];
                };
                debug: {
                    executionTrace: {
                        steps: Array<{
                            step: string;
                            startedAt: string;
                            durationMs: number;
                            success: boolean;
                            error?: string;
                            metadata?: Record<string, unknown>;
                        }>;
                        totalTimeMs: number;
                    };
                    cacheOperations: unknown[];
                    entityResolution: unknown[];
                    eligibilityLog: {
                        inputs: unknown;
                        rules: unknown[];
                        finalDecision: string;
                    };
                    sqlQueries: unknown[];
                    warnings: string[];
                };
                audit: {
                    createdAt: string;
                    updatedAt: string;
                    procedureUpdatedAt?: string;
                    locationUpdatedAt?: string;
                };
            };
            requestId: string;
        }>(`/admin/virtual-seo-explorer/resolve?${params}`);
    }

    async getVirtualSeoStats() {
        return this.request<{
            success: boolean;
            data: {
                totalPages: number;
                byIndexability: {
                    index: number;
                    noindex: number;
                    not_found: number;
                };
                byEligibility: Record<string, number>;
                byLocale: Record<string, number>;
                cacheStats: {
                    hitRate: number;
                    avgTtlRemaining: number;
                    entriesByTag: Record<string, number>;
                    estimatedSizeBytes: number;
                };
                sitemapStats: {
                    totalShards: number;
                    avgUrlsPerShard: number;
                    largestShard: { shardNumber: number; urlCount: number };
                    indexableUrls: number;
                };
                contentStats: {
                    aiGeneratedCount: number;
                    avgWordCount: number;
                    belowThresholdCount: number;
                    overrideCount: number;
                    avgSeoScore: number;
                };
            };
            requestId: string;
        }>('/admin/virtual-seo-explorer/stats');
    }

    async invalidateVirtualSeoCache(request: {
        urls?: string[];
        tags?: string[];
        procedureIds?: number[];
        locationIds?: number[];
    }) {
        return this.request<{
            success: boolean;
            data: {
                invalidatedUrls: number;
                invalidatedEntries: number;
                revalidationTriggered: boolean;
                errors: string[];
            };
            requestId: string;
        }>('/admin/virtual-seo-explorer/invalidate', {
            method: 'POST',
            body: JSON.stringify(request),
        });
    }
}

export const adminApi = new AdminApiService() as AdminApiService & AdminApiModuleMethods;

export class AdminApiError extends Error {
    constructor(
        message: string,
        public readonly status: number,
        public readonly code?: string,
        public readonly requestId?: string,
        public readonly wafAction?: string,
        public readonly wafScore?: number
    ) {
        super(message);
        this.name = 'AdminApiError';
    }
}
