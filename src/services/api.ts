import { runtimeEnv } from '../lib/runtimeEnv';
import { buildRequestHeaders } from '../lib/buildRequestHeaders';
import { logger } from '../lib/client-logger';
import { type DisplayCurrency } from '@/lib/currency';
import type { ManagedTaxonomyLocaleLabels } from '@/lib/pricing/taxonomyTranslation';

const API_BASE_URL = runtimeEnv.apiUrl;

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
    meta?: unknown;
    pagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

interface ContactFormData {
    name: string;
    email: string;
    phone?: string;
    message: string;
    subject?: string;
}

interface DataItem {
    id: number;
    title: string;
    description: string;
    createdAt: string;
    updatedAt?: string;
}

interface PriceItem {
    id: number;
    slug: string | null;
    name: string;
    subcategory: string | null;
    subcategoryCanonical?: string | null;
    subcategoryLabels?: ManagedTaxonomyLocaleLabels | null;
    shortDescription: string | null;
    description: string | null;
    additionalFields: Record<string, string> | null;
    additionalCosts: Array<{
        label: string;
        amountPln: number;
        amount: number;
        amountMode?: 'exact' | 'range';
        amountMinPln?: number;
        amountMaxPln?: number;
        amountMin?: number;
        amountMax?: number;
        formattedAmount: string;
        currency: DisplayCurrency;
    }> | null;
    durationMinutes: number | null;
    exactPrice: number | null;
    priceRangeMin: number | null;
    priceRangeMax: number | null;
    price: string;
    pricePln: number | null;
    currency: DisplayCurrency;
    priceText?: string | null;
    requestedCurrency?: DisplayCurrency;
    convertedPrice?: number | null;
    conversionRateUsed?: number | null;
    conversionSource?: string | null;
    conversionFetchedAt?: string | null;
    fallbackApplied?: boolean;
    hasDetailedPricing?: boolean;
    priceSource?: 'default' | 'doctor';
    staffId?: number | null;
    staffName?: string | null;
    doctorPriceId?: number | null;
    availablePrices?: Array<{
        description: string | null;
        price: string;
        pricePln: number;
        priceRangeMinPln?: number;
        priceRangeMaxPln?: number;
        priceRangeMin?: number;
        priceRangeMax?: number;
        currency: DisplayCurrency;
        staffNames: string[];
        showFromIndicator?: boolean;
    }>;
    pricingSummary?: {
        startingAtPln: number;
        totalDefaultPln: number;
        includedPln: number;
        additionalPln: number;
        hasAdditionalOptions: boolean;
        hasRecurringCharges: boolean;
        validFrom?: string | null;
        validUntil?: string | null;
        startingAt?: string;
        included?: string;
        additional?: string;
        pricingNote?: string | null;
        currency?: DisplayCurrency;
    } | null;
}

interface PriceCategory {
    category: string;
    categoryCanonical?: string;
    items: PriceItem[];
}

interface PriceListMeta {
    baseCurrency: 'PLN';
    requestedCurrency: DisplayCurrency;
    effectiveCurrency: DisplayCurrency;
    rateSource: string | null;
    ratesFetchedAt: string | null;
    ratesStale: boolean;
    fallbackApplied: boolean;
    marginBps: number;
    /** Phase 3: immutable FX revision token — e.g. "2026-05-12-a4f0b2". */
    fxRevision: string | null;
}

interface PricingDoctor {
    id: number;
    name: string;
    title?: string | null;
    specialization?: string | null;
    image_url?: string | null;
    override_count?: number;
    procedure_count?: number;
}

interface CurrencyPreferenceSnapshot {
    currency: DisplayCurrency;
    source: 'admin-user' | 'visitor-token' | 'default';
    updatedAt: string | null;
    visitorToken: string;
}

interface PriceCatalogDetailLineItem {
    componentKey: string;
    label: string;
    description: string | null;
    componentType: 'base' | 'addon' | 'anesthesia' | 'accommodation' | 'supplementary' | 'custom';
    chargeType: 'included' | 'additional';
    recurrence: 'one_time' | 'per_day' | 'per_unit';
    billingUnitLabel: string | null;
    selected: boolean;
    required: boolean;
    defaultSelected: boolean;
    quantity: number;
    unitPrice: string;
    totalPrice: string;
    unitPricePln: number;
    totalPricePln: number;
    currency: 'PLN' | 'EUR' | 'USD';
}

interface PriceCatalogDetailGroup {
    groupKey: string;
    groupLabel: string;
    selectionMode: 'single' | 'multiple';
    items: PriceCatalogDetailLineItem[];
}

interface PriceCatalogDetailPromotion {
    id: string;
    label: string;
    discountType: 'percentage' | 'fixed';
    value: number;
    appliesTo: 'grand_total' | 'included' | 'additional';
    validFrom: string | null;
    validUntil: string | null;
}

interface PriceCatalogDetail {
    id: number;
    name: string;
    slug: string | null;
    category: string | null;
    subcategory: string | null;
    description: string | null;
    durationMinutes: number | null;
    imageUrl: string | null;
    hasDetailedPricing: boolean;
    currency: 'PLN' | 'EUR' | 'USD';
    price: string;
    pricePln: number;
    priceText: string | null;
    priceSource?: 'default' | 'doctor';
    staffId?: number | null;
    staffName?: string | null;
    doctorPriceId?: number | null;
    displayMode?: 'from' | 'exact';
    groups: PriceCatalogDetailGroup[];
    totals: {
        subtotal: string;
        included: string;
        additional: string;
        discounts: string;
        tax?: string;
        netTotal: string;
        grossTotal: string;
    };
    summary?: {
        startingAt: string;
        included: string;
        additional: string;
        hasAdditionalOptions: boolean;
        hasRecurringCharges: boolean;
        hasPromotions: boolean;
    };
    promotions: PriceCatalogDetailPromotion[];
    pricingNote: string | null;
    validity?: {
        validFrom?: string | null;
        validUntil?: string | null;
    } | null;
}

class ApiService {
    private baseUrl: string;

    constructor(baseUrl: string = API_BASE_URL) {
        this.baseUrl = baseUrl;
    }

    private createRequestError(
        message: string,
        status: number,
        endpoint: string,
        method: string,
        requestId: string | null,
        details?: unknown
    ) {
        const error = new Error(message) as Error & {
            status?: number;
            endpoint?: string;
            method?: string;
            requestId?: string | null;
            details?: unknown;
        };

        error.name = 'ApiRequestError';
        error.status = status;
        error.endpoint = endpoint;
        error.method = method;
        error.requestId = requestId;
        error.details = details;

        return error;
    }

    private async request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
        const url = `${this.baseUrl}${endpoint}`;
        const method = options.method ?? 'GET';

        const config: RequestInit = {
            ...options,
            headers: buildRequestHeaders(options),
        };

        try {
            const response = await fetch(url, config);
            const requestId = response.headers.get('x-request-id');
            const responseText = await response.text();
            let data: ApiResponse<T> | null = null;

            try {
                if (!responseText) {
                    throw new Error('Empty response from server');
                }

                data = JSON.parse(responseText) as ApiResponse<T>;
            } catch (parseError) {
                const errorMessage =
                    parseError instanceof Error ? parseError.message : 'Unknown parse error';

                logger.error('API response parse failed', {
                    route: endpoint,
                    requestId: requestId ?? 'unknown',
                    method,
                    status: response.status,
                    responsePreview: responseText.slice(0, 400),
                    error: parseError,
                });

                throw this.createRequestError(
                    `Invalid JSON response: ${errorMessage}`,
                    response.status,
                    endpoint,
                    method,
                    requestId,
                    responseText.slice(0, 400)
                );
            }

            if (!response.ok) {
                const serverMessage =
                    typeof data?.error === 'string' && data.error.trim().length > 0
                        ? data.error
                        : typeof data?.message === 'string' && data.message.trim().length > 0
                          ? data.message
                          : `HTTP error! status: ${response.status}`;

                logger.error('API request returned non-OK status', {
                    route: endpoint,
                    requestId: requestId ?? 'unknown',
                    method,
                    status: response.status,
                    responsePreview: responseText.slice(0, 400),
                    errorMessage: serverMessage,
                });

                throw this.createRequestError(
                    serverMessage,
                    response.status,
                    endpoint,
                    method,
                    requestId,
                    data
                );
            }

            return data;
        } catch (error) {
            if (
                !(error instanceof Error) ||
                !('name' in error) ||
                (error as Error).name !== 'ApiRequestError'
            ) {
                logger.error('API request failed unexpectedly', {
                    route: endpoint,
                    method,
                    error,
                });
            }

            throw error;
        }
    }

    // Contact form
    async submitContactForm(formData: ContactFormData): Promise<ApiResponse<null>> {
        return this.request('/contact', {
            method: 'POST',
            body: JSON.stringify(formData),
        });
    }

    // Data CRUD operations
    async getItems(params?: {
        page?: number;
        limit?: number;
        search?: string;
    }): Promise<ApiResponse<DataItem[]>> {
        const queryParams = new URLSearchParams();
        if (params?.page) queryParams.append('page', params.page.toString());
        if (params?.limit) queryParams.append('limit', params.limit.toString());
        if (params?.search) queryParams.append('search', params.search);

        const queryString = queryParams.toString();
        return this.request(`/data${queryString ? `?${queryString}` : ''}`);
    }

    async getItem(id: number): Promise<ApiResponse<DataItem>> {
        return this.request(`/data/${id}`);
    }

    async createItem(data: {
        title: string;
        description?: string;
        useAI?: boolean;
        aiProvider?: 'huggingface';
    }): Promise<ApiResponse<DataItem>> {
        return this.request('/data', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateItem(
        id: number,
        data: { title?: string; description?: string }
    ): Promise<ApiResponse<DataItem>> {
        return this.request(`/data/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteItem(id: number): Promise<ApiResponse<DataItem>> {
        return this.request(`/data/${id}`, {
            method: 'DELETE',
        });
    }

    // Health check
    async healthCheck(): Promise<{ status: string; timestamp: string }> {
        const response = await fetch(`${this.baseUrl.replace('/api', '')}/health`);
        try {
            const text = await response.text();
            if (!text) {
                throw new Error('Empty response from server');
            }
            return JSON.parse(text);
        } catch (parseError) {
            const errorMessage =
                parseError instanceof Error ? parseError.message : 'Unknown parse error';
            throw new Error(`Invalid JSON response: ${errorMessage}`);
        }
    }

    // Price list
    async getPriceList(
        lang?: string,
        currency?: DisplayCurrency,
        staffId?: number,
        search?: string
    ): Promise<ApiResponse<PriceCategory[]> & { meta?: PriceListMeta }> {
        const searchParams = new URLSearchParams();
        if (lang && lang !== 'pl') searchParams.append('lang', lang);
        if (currency && currency !== 'PLN') searchParams.append('currency', currency);
        if (search && search.trim().length > 0) searchParams.append('search', search.trim());
        if (staffId) {
            const normalizedStaffId = String(staffId);
            searchParams.append('staffId', normalizedStaffId);
            searchParams.append('doctorId', normalizedStaffId);
        }

        const query = searchParams.toString();
        const response = await this.request<PriceCategory[]>(
            `/procedures/price-list${query ? `?${query}` : ''}`
        );
        return response as ApiResponse<PriceCategory[]> & { meta?: PriceListMeta };
    }

    async getPricingDoctors(): Promise<ApiResponse<PricingDoctor[]>> {
        return this.request('/procedures/doctors');
    }

    async getCurrencyPreference(): Promise<ApiResponse<CurrencyPreferenceSnapshot>> {
        return this.request('/user/preferences/currency');
    }

    async updateCurrencyPreference(
        currency: DisplayCurrency
    ): Promise<ApiResponse<CurrencyPreferenceSnapshot>> {
        return this.request('/user/preferences/currency', {
            method: 'PUT',
            body: JSON.stringify({ currency }),
        });
    }

    async getPriceCatalogDetail(
        id: number,
        currency?: DisplayCurrency,
        lang?: string,
        staffId?: number
    ): Promise<ApiResponse<PriceCatalogDetail>> {
        const searchParams = new URLSearchParams();
        if (currency && currency !== 'PLN') searchParams.append('currency', currency);
        if (lang && lang !== 'pl') searchParams.append('lang', lang);
        if (staffId) searchParams.append('staffId', String(staffId));
        const qs = searchParams.toString();
        return this.request(`/price-catalog/${id}/detail${qs ? `?${qs}` : ''}`);
    }
}

export const apiService = new ApiService();
export type {
    ContactFormData,
    DataItem,
    ApiResponse,
    PriceCategory,
    PriceItem,
    PriceListMeta,
    PricingDoctor,
    PriceCatalogDetail,
    PriceCatalogDetailGroup,
    PriceCatalogDetailLineItem,
    PriceCatalogDetailPromotion,
};
