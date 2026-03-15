import type { FontConfig } from '../config/fonts';
import { buildRequestHeaders } from '../lib/buildRequestHeaders';
import { runtimeEnv } from '../lib/runtimeEnv';

const API_BASE_URL = runtimeEnv.apiUrl;

export type { FontConfig };

// Types
export interface Staff {
    id: number;
    name: string;
    title: string;
    specialization?: string;
    specialties?: string;
    top_skills?: string;
    achievements?: string;
    patient_style?: string;
    groups_clubs?: string;
    best_procedures?: string;
    total_surgeries?: number;
    happy_patients_percent?: number;
    bio?: string;
    image_url?: string;
    email?: string;
    phone?: string;
    order_index: number;
    is_active: boolean;
    is_doctor: boolean;
    consultation_status: 'available' | 'unavailable';
    consultation_duration_minutes?: number;
    slug?: string;
    seo_title?: string;
    seo_description?: string;
    seo_keywords?: string;
    canonical_url?: string;
    og_title?: string;
    og_description?: string;
    og_image_url?: string;
    og_image_alt?: string;
    image_alt?: string;
    seo_score?: number;
    seo_data?: StaffSeoData;
    created_at: string;
    updated_at: string;
}

export interface StaffSeoData {
    keyword_density?: Record<string, number>;
    readability_score?: number;
    title_length?: number;
    description_length?: number;
    has_image_alt?: boolean;
    has_canonical?: boolean;
    has_og_tags?: boolean;
    schemaMarkup?: Record<string, unknown> | Array<Record<string, unknown>>;
    schema_markup?: Record<string, unknown> | Array<Record<string, unknown>>;
    [key: string]: unknown;
}

export interface CalendarSlot {
    id?: number;
    staff_id?: number;
    day_of_week: number; // 1=Monday, 7=Sunday
    start_time: string;
    end_time: string;
    is_recurring?: boolean;
}

export interface BlockedTime {
    id: number;
    staff_id: number;
    start_datetime: string;
    end_datetime: string;
    reason?: string;
    created_at: string;
}

export interface StaffCalendar {
    staff_id: number;
    consultation_status: 'available' | 'unavailable';
    consultation_duration_minutes: number;
    weekly_schedule: CalendarSlot[];
    blocked_times: BlockedTime[];
}

export interface NewsArticle {
    id: number;
    title: string;
    slug: string;
    excerpt?: string;
    content: string;
    image_url?: string;
    image_alt?: string;
    author_id?: number;
    author_name?: string;
    is_published: boolean;
    published_at?: string;
    seo_metadata?: {
        seoTitle?: string;
        metaDescription?: string;
        focusKeyword?: string;
        ogTitle?: string;
        ogDescription?: string;
        ogImageUrl?: string;
        schemaType?: 'NewsArticle' | 'Article';
        twitterTitle?: string;
        twitterDescription?: string;
    };
    headings?: Array<{ id: string; level: number; text: string }>;
    created_at: string;
    updated_at: string;
}

export interface Specialty {
    id: number;
    label_key: string;
    image_url: string;
    panel_image_url?: string;
    order_index: number;
    is_active: number;
    created_at: string;
    updated_at: string;
}

export interface GalleryImage {
    id: number;
    filename: string;
    original_name: string;
    url: string;
    alt_text?: string;
    category?: string;
    size: number;
    mime_type: string;
    width?: number;
    height?: number;
    created_at: string;
}

export interface Service {
    id: number;
    name: string;
    slug: string;
    description?: string;
    duration_minutes: number;
    price: number;
    category?: string;
    image_url?: string;
    is_active: boolean;
    requires_consultation: boolean;
    created_at: string;
    updated_at: string;
}

export interface ProcedureStep {
    id?: number;
    procedure_id?: number;
    order_index: number;
    title?: string;
    instructions?: string;
    image_id?: number;
    image_url?: string;
    image_filename?: string;
    image_alt?: string;
    created_at?: string;
    updated_at?: string;
}

export interface ProcedurePricingLocalizedText {
    pl?: string;
    en?: string;
    de?: string;
}

export interface ProcedurePriceComponent {
    id: string;
    key: string;
    type: 'base' | 'addon' | 'anesthesia' | 'accommodation' | 'supplementary' | 'custom';
    label: ProcedurePricingLocalizedText;
    description?: ProcedurePricingLocalizedText;
    amountPln: number;
    chargeType: 'included' | 'additional';
    recurrence: 'one_time' | 'per_day' | 'per_unit';
    billingUnitLabel?: ProcedurePricingLocalizedText;
    defaultSelected?: boolean;
    required?: boolean;
    quantity?: {
        default?: number;
        min?: number;
        max?: number;
        step?: number;
    } | null;
    tiers?: Array<{
        id: string;
        minQuantity: number;
        maxQuantity?: number;
        unitAmountPln: number;
    }>;
    validity?: {
        validFrom?: string | null;
        validUntil?: string | null;
    };
    sortOrder?: number;
    metadata?: Record<string, unknown>;
}

export interface ProcedurePriceGroup {
    id: string;
    key: string;
    label: ProcedurePricingLocalizedText;
    description?: ProcedurePricingLocalizedText;
    selectionMode: 'single' | 'multiple';
    isCollapsible?: boolean;
    sortOrder?: number;
    components: ProcedurePriceComponent[];
}

export interface ProcedurePricingConfig {
    version: 1;
    baseCurrency: 'PLN';
    title?: ProcedurePricingLocalizedText;
    description?: ProcedurePricingLocalizedText;
    displayMode?: 'from' | 'exact';
    validity?: {
        validFrom?: string | null;
        validUntil?: string | null;
    };
    notes?: ProcedurePricingLocalizedText;
    groups: ProcedurePriceGroup[];
    advanced?: {
        promotions?: Array<{
            id: string;
            label: ProcedurePricingLocalizedText;
            discountType: 'percentage' | 'fixed';
            value: number;
            appliesTo?: 'grand_total' | 'included' | 'additional';
            stackable?: boolean;
            validity?: {
                validFrom?: string | null;
                validUntil?: string | null;
            };
        }>;
        dynamicRules?: Array<{
            id: string;
            label?: ProcedurePricingLocalizedText;
            ruleType: 'weekday' | 'weekend' | 'date_range' | 'quantity_threshold';
            adjustmentType: 'percentage' | 'fixed';
            value: number;
            applyOn?: 'grand_total' | 'additional';
            validity?: {
                validFrom?: string | null;
                validUntil?: string | null;
            };
            conditions?: {
                weekdays?: number[];
                minQuantity?: number;
            };
        }>;
        tax?: {
            enabled: boolean;
            rate: number;
            mode: 'exclusive' | 'inclusive';
            label?: string;
        };
        cost?: {
            baseCostPln?: number;
            overheadCostPln?: number;
            targetMarginPercent?: number;
        };
    };
    metadata?: Record<string, unknown>;
}

export interface ProcedurePricingSummary {
    startingAtPln: number;
    totalDefaultPln: number;
    includedPln: number;
    additionalPln: number;
    discountsPln?: number;
    taxAmountPln?: number;
    netTotalPln?: number;
    grossTotalPln?: number;
    marginPercent?: number | null;
    hasAdditionalOptions: boolean;
    hasRecurringCharges: boolean;
    hasPromotions?: boolean;
    validFrom?: string | null;
    validUntil?: string | null;
    startingAt?: string;
    included?: string;
    additional?: string;
    pricingNote?: string | null;
    currency?: 'PLN' | 'EUR' | 'USD';
}

export interface ProcedurePricingSelectionValue {
    selected?: boolean;
    quantity?: number;
}

export interface ProcedurePricingLineItem {
    componentId: string;
    componentKey: string;
    groupKey: string;
    groupLabel: string;
    label: string;
    description?: string;
    componentType: 'base' | 'addon' | 'anesthesia' | 'accommodation' | 'supplementary' | 'custom';
    chargeType: 'included' | 'additional';
    recurrence: 'one_time' | 'per_day' | 'per_unit';
    billingUnitLabel?: string;
    selected: boolean;
    required: boolean;
    defaultSelected: boolean;
    quantity: number;
    unitPricePln: number;
    totalPricePln: number;
    validFrom?: string | null;
    validUntil?: string | null;
    unitPrice?: string | null;
    totalPrice?: string | null;
    currency?: 'PLN' | 'EUR' | 'USD';
}

export interface ProcedurePricingResponse {
    config: ProcedurePricingConfig;
    calculation: {
        locale: 'pl' | 'en' | 'de';
        date: string;
        selections: Record<string, ProcedurePricingSelectionValue>;
        groups: Array<{
            groupKey: string;
            groupLabel: string;
            selectionMode: 'single' | 'multiple';
            items: ProcedurePricingLineItem[];
        }>;
        lineItems: ProcedurePricingLineItem[];
        totals: {
            subtotalPln: number;
            includedPln: number;
            additionalPln: number;
            recurringPln: number;
            discountsPln: number;
            dynamicAdjustmentsPln: number;
            taxAmountPln: number;
            netTotalPln: number;
            grossTotalPln: number;
            grandTotalPln: number;
            costTotalPln: number;
            marginAmountPln: number;
            marginPercent: number | null;
            subtotal: string;
            included: string;
            additional: string;
            discounts: string;
            dynamicAdjustments: string;
            tax: string;
            netTotal: string;
            grossTotal: string;
            recurring: string;
            grandTotal: string;
            costTotal: string;
            currency: 'PLN' | 'EUR' | 'USD';
        };
        summary: ProcedurePricingSummary;
    };
    meta: {
        baseCurrency: 'PLN';
        requestedCurrency: 'PLN' | 'EUR' | 'USD';
        effectiveCurrency: 'PLN' | 'EUR' | 'USD';
        fallbackApplied: boolean;
        rateSource: string | null;
        ratesFetchedAt: string | null;
        priceSource?: 'default' | 'doctor';
        staffId?: number | null;
        staffName?: string | null;
        doctorPriceId?: number | null;
    };
}

export interface Procedure {
    id: number;
    name: string;
    slug: string;
    category?: string;
    subcategory?: string;
    description?: string;
    detailed_description?: string;
    requirements?: string;
    preparations?: string;
    contraindications?: string;
    adverse_events?: string;
    price: number;
    price_text?: string;
    pricing_config?: ProcedurePricingConfig | null;
    pricing_summary?: ProcedurePricingSummary | null;
    duration_minutes: number;
    image_url?: string;
    staff_ids?: number[];
    assigned_staff_ids?: number[];
    assigned_staff?: Staff[];
    service_id?: number;
    service_name?: string;
    step_count?: number;
    steps?: ProcedureStep[];
    is_active: boolean;
    is_archived?: boolean;
    is_featured?: boolean;
    seo_title?: string;
    seo_description?: string;
    seo_keywords?: string;
    canonical_url?: string;
    og_title?: string;
    og_description?: string;
    og_image_url?: string;
    og_image_alt?: string;
    image_alt?: string;
    seo_score?: number;
    seo_data?: ProcedureSeoData;
    created_at: string;
    updated_at: string;
}

export interface ProcedureSeoData {
    keyword_density?: Record<string, number>;
    readability_score?: number;
    title_length?: number;
    description_length?: number;
    has_image_alt?: boolean;
    has_canonical?: boolean;
    has_og_tags?: boolean;
    breadcrumb_path?: string[];
}

export interface ProcedureCategory {
    id: number;
    name: string;
    slug: string;
    description?: string;
    icon_url?: string;
    background_image_url?: string;
    order_index: number;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface PriceHistory {
    id: number;
    procedure_id: number;
    old_price: number;
    new_price: number;
    changed_by?: number;
    changed_by_name?: string;
    changed_at: string;
}

export interface ProcedureDoctorPriceOverride {
    id: number;
    price_catalog_entry_id: number;
    procedure_id: number;
    procedure_name: string;
    procedure_slug?: string | null;
    procedure_category?: string | null;
    staff_id: number;
    staff_name: string;
    staff_title?: string | null;
    price: number;
    price_text?: string | null;
    pricing_config?: ProcedurePricingConfig | null;
    default_price: number | null;
    default_price_text?: string | null;
    default_pricing_config?: ProcedurePricingConfig | null;
    created_at: string;
    updated_at: string;
}

export interface ExchangeRatesSnapshot {
    baseCurrency: 'PLN';
    rates: {
        PLN: number;
        EUR: number | null;
        USD: number | null;
    };
    effectiveRates: {
        PLN: number;
        EUR: number | null;
        USD: number | null;
    };
    settings: {
        EUR: {
            marginBps: number;
            roundingMode: 'HALF_UP' | 'UP' | 'DOWN';
            roundingIncrement: number;
        };
        USD: {
            marginBps: number;
            roundingMode: 'HALF_UP' | 'UP' | 'DOWN';
            roundingIncrement: number;
        };
    };
    fetchedAt: string | null;
    source: string;
    stale: boolean;
}

export interface ExchangeRateSettingsSnapshot {
    baseCurrency: 'PLN';
    settings: {
        EUR: {
            marginBps: number;
            roundingMode: 'HALF_UP' | 'UP' | 'DOWN';
            roundingIncrement: number;
            isActive: boolean;
        };
        USD: {
            marginBps: number;
            roundingMode: 'HALF_UP' | 'UP' | 'DOWN';
            roundingIncrement: number;
            isActive: boolean;
        };
    };
    updatedAt: string | null;
}

// ─── Unified Price Management Types ─────────────

export interface PriceManagerEntry {
    id: number;
    name: string;
    slug: string;
    category: string | null;
    subcategory: string | null;
    description: string | null;
    price: number;
    price_text: string | null;
    pricing_config: ProcedurePricingConfig | null;
    duration_minutes: number;
    image_url: string | null;
    is_active: boolean;
    is_archived: boolean;
    is_price_list_only: boolean;
    is_featured: boolean;
    service_id: number | null;
    service_name: string | null;
    assigned_staff_count: number;
    assigned_staff_ids: number[];
    doctor_override_count: number;
    created_at: string;
    updated_at: string;
}

export interface PriceManagerStatsData {
    total_procedures: number;
    active_procedures: number;
    archived_procedures: number;
    categories_count: number;
    average_price: number;
    min_price: number;
    max_price: number;
    doctor_overrides_count: number;
    recent_changes_count: number;
}

export interface PriceCategoryInfo {
    category: string;
    count: number;
    avgPrice: number;
}

export interface PriceAuditLogEntry {
    id: number;
    procedure_id: number | null;
    procedure_name?: string;
    staff_id: number | null;
    staff_name?: string;
    change_type: string;
    old_price: number | null;
    new_price: number | null;
    old_price_text: string | null;
    new_price_text: string | null;
    metadata: Record<string, unknown> | null;
    changed_by: number | null;
    changed_by_name: string | null;
    created_at: string;
}

export interface PriceExportData {
    procedure_id: number;
    procedure_name: string;
    category: string;
    subcategory: string;
    price_pln: number;
    price_eur: number | null;
    price_usd: number | null;
    price_text: string;
    status: 'active' | 'inactive' | 'archived';
    duration_minutes: number;
    doctor_overrides: number;
    last_changed: string;
    last_changed_by: string;
}

export interface Patient {
    id: number;
    first_name: string;
    last_name: string;
    email?: string;
    phone?: string;
    date_of_birth?: string;
    pesel?: string;
    address?: string;
    medical_history?: Record<string, unknown> | string;
    notes?: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface PatientBooking {
    id: number;
    patient_id: number;
    staff_id?: number;
    staff_name?: string;
    staff_title?: string;
    procedure_id?: number;
    procedure_name?: string;
    procedure_category?: string;
    booking_date: string;
    status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no-show';
    notes?: string;
    created_at: string;
    updated_at: string;
}

export interface PatientCommunication {
    id: number;
    patient_id: number;
    type: 'email' | 'sms' | 'call' | 'note';
    subject?: string;
    content: string;
    sent_by?: number;
    sent_by_name?: string;
    sent_at: string;
}

export interface DashboardStats {
    bookings: {
        total: number;
        pending: number;
        confirmed: number;
        completed: number;
        today: number;
    };
    revenue: {
        total: number;
        last30Days: number;
        last7Days: number;
    };
    counts: {
        staff: number;
        news: number;
        services: number;
        procedures: number;
        patients: number;
    };
    patientBookings: {
        total: number;
        pending: number;
        confirmed: number;
    };
    recentBookings: Booking[];
    upcomingToday: Booking[];
    bookingsByCategory: { category: string; count: number; revenue: number }[];
    websiteVisits: {
        total: number;
        today: number;
    };
}

export interface AnalyticsOverview {
    totalVisitors: number;
    pageViews: number;
    averageSessionDurationSeconds: number;
    bounceRate: number;
}

export interface AnalyticsTrendPoint {
    date: string;
    visitors: number;
    pageViews: number;
}

export interface AnalyticsDistributionItem {
    name: string;
    visitors: number;
    pageViews: number;
    percentage: number;
}

export interface AnalyticsTrafficSource {
    source: string;
    sessions: number;
    conversions: number;
    conversionRate: number;
}

export interface AnalyticsAdvancedItem {
    name: string;
    sessions: number;
    conversions: number;
    conversionRate: number;
}

export interface AnalyticsAiReport {
    summary: string;
    keyInsights: string[];
    anomalies: string[];
    recommendations: string[];
    actionPlan: string[];
}

export interface AnalyticsRetentionRow {
    cohort: string;
    users: number;
    retention: number[];
    churnRate: number;
}

export interface AnalyticsRetentionPeriod {
    rows: AnalyticsRetentionRow[];
    averageChurnRate: number;
}

export interface WebAnalyticsData {
    dateRange: {
        startDate: string;
        endDate: string;
    };
    overview: AnalyticsOverview;
    trends: AnalyticsTrendPoint[];
    retention: {
        daily: AnalyticsRetentionPeriod;
        weekly: AnalyticsRetentionPeriod;
        monthly: AnalyticsRetentionPeriod;
        churn: {
            daily: number;
            weekly: number;
            monthly: number;
        };
    };
    browserDevice: {
        browsers: AnalyticsDistributionItem[];
        operatingSystems: AnalyticsDistributionItem[];
        devices: AnalyticsDistributionItem[];
        screenResolutions: AnalyticsDistributionItem[];
    };
    trafficSources: AnalyticsTrafficSource[];
    realtime: {
        activeUsers: number;
        activePages: Array<{ path: string; users: number }>;
    };
    geography: {
        countries: Array<{ country: string; users: number; percentage: number }>;
        cities: Array<{ city: string; country: string; users: number }>;
        heatMap: Array<{ country: string; city: string; intensity: number }>;
    };
    advanced: {
        attribution: {
            utmSources: AnalyticsAdvancedItem[];
            utmCampaigns: AnalyticsAdvancedItem[];
            referrerDomains: AnalyticsAdvancedItem[];
        };
        audience: {
            languages: AnalyticsAdvancedItem[];
            timezones: AnalyticsAdvancedItem[];
        };
        journeys: {
            landingPages: AnalyticsAdvancedItem[];
        };
    };
    dataQuality: {
        totalEvents: number;
        completenessScore: number;
        fields: Array<{
            field: string;
            present: number;
            missing: number;
            completeness: number;
        }>;
    };
    organicTraffic: Array<{
        date: string;
        sessions: number;
        visitors: number;
        conversions: number;
    }>;
    bounceRateTrend: Array<{
        date: string;
        bounceRate: number;
        totalSessions: number;
    }>;
    sessionDurationTrend: Array<{
        date: string;
        avgDurationSeconds: number;
        medianDurationSeconds: number;
    }>;
    geographicGrowth: Array<{
        date: string;
        countries: Array<{ country: string; visitors: number }>;
    }>;
}

export interface Booking {
    id: number;
    booking_reference: string;
    service_id: number;
    service_name?: string;
    staff_id?: number;
    staff_name?: string;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    booking_date: string;
    booking_time: string;
    duration_minutes: number;
    notes?: string;
    status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no-show';
    payment_status: 'unpaid' | 'paid' | 'refunded';
    amount: number;
    created_at: string;
}

export interface TimeSlot {
    time: string;
    end_time: string;
    available: boolean;
}

export interface Testimonial {
    id: number;
    author: string;
    content: string;
    rating: number;
    source: 'ZnanyLekarz' | 'Google' | 'manual' | 'staff';
    external_id?: string;
    procedure_name?: string;
    is_visible: number;
    order_index: number;
    review_date?: string | null;
    created_at: string;
    updated_at: string;
}

export interface TestimonialSyncResult {
    inserted: number;
    skipped: number;
    errors: { external_id?: string; error: string }[];
}

export interface TestimonialTranslations {
    en?: { content: string; author: string; procedure_name: string };
    de?: { content: string; author: string; procedure_name: string };
}

export type PatientContentType = 'guide' | 'preparation' | 'faq' | 'resource';

export interface PatientContent {
    id: number;
    content_type: PatientContentType;
    title: string;
    slug: string;
    summary?: string;
    content?: string;
    icon_key?: string;
    category?: string;
    file_url?: string;
    file_name?: string;
    image_url?: string;
    seo_metadata?: {
        seoTitle?: string;
        metaDescription?: string;
        focusKeyword?: string;
    };
    order_index: number;
    is_published: number;
    published_at?: string;
    created_at: string;
    updated_at: string;
}

export type ClientMessageStatus = 'new' | 'read' | 'archived';

export interface ClientMessage {
    id: number;
    name: string;
    email: string;
    subject: string;
    message: string;
    status: ClientMessageStatus;
    createdAt: string;
    updatedAt: string;
    readAt: string | null;
    archivedAt: string | null;
}

export interface ClientMessagesResponse {
    items: ClientMessage[];
    unreadCount: number;
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
    pagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export type MedievalEntityType =
    | 'merchant_caravans'
    | 'pilgrimage_itineraries'
    | 'feudal_waypoints'
    | 'trade_routes'
    | 'seasonal_hazards'
    | 'currency_exchanges'
    | 'supply_chains'
    | 'permit_authorities'
    | 'traveler_manifests';

export type MedievalAuditOperation = 'create' | 'read' | 'update' | 'delete';

export interface MedievalAuditDiffEntry {
    path: string;
    before: unknown;
    after: unknown;
}

export interface MedievalAuditEvent {
    id: number;
    entityType: MedievalEntityType;
    entityId: number;
    operation: MedievalAuditOperation;
    actorAdminUserId: number | null;
    actorEmail: string | null;
    actorRole: string | null;
    ipAddress: string | null;
    occurredAt: string;
    beforeState: Record<string, unknown> | null;
    afterState: Record<string, unknown> | null;
    stateDiff: MedievalAuditDiffEntry[];
    sessionMetadata: Record<string, unknown>;
}

export interface MedievalAuditFilters {
    entityType?: MedievalEntityType;
    operation?: MedievalAuditOperation;
    userId?: number;
    from?: string;
    to?: string;
    search?: string;
    limit?: number;
    offset?: number;
}

export interface MedievalAuditArchiveResult {
    movedRows: number;
    retentionDays: number;
    archivedAt: string;
}

export interface SeoQaSsrCheck {
    url: string;
    statusCode: number | null;
    hasMedicalClinicSchema: boolean;
    hasOpenGraph: boolean;
    hasHreflangSet: boolean;
    hasCanonical: boolean;
    errors: string[];
}

export interface SeoQaVariant {
    entityType: string;
    entityId: number;
    locationId: number;
    locationSlug: string;
    locationName: string;
    procedureSlug: string;
    procedureName: string;
    canonicalUrl: string;
    aiContentStatus: string | null;
    seoQuality: {
        duplicateRisk: boolean;
        contentVariantPresent: boolean;
    };
    metadataValidation: {
        schemaMedicalClinic: boolean | null;
        openGraph: boolean | null;
        hreflang: boolean | null;
        checks: SeoQaSsrCheck[];
    };
    indexation: {
        isIndexed: number | null;
        crawlStatus: string | null;
        httpStatus: number | null;
        hasIssues: boolean;
        lastCheckedAt: string | null;
        lastCrawledAt: string | null;
    };
    rankings: {
        averagePosition: number;
        impressions: number;
        clicks: number;
        ctr: number;
    };
    performance: {
        sessions24h: number;
        views24h: number;
        conversions24h: number;
        engagementRate: number;
    };
    issues: string[];
}

export interface SeoQaData {
    generatedAt: string;
    totals: {
        trackedPages: number;
        indexedPages: number;
        pendingIndexation: number;
        crawlErrors: number;
        duplicateGroups: number;
        averagePosition: number;
        avgCtr: number;
        schemaCoverage: number;
        openGraphCoverage: number;
        hreflangCoverage: number;
        ssrPassRate: number;
    };
    monitors: {
        crawlStatus: Record<string, number>;
        topPagesByTraffic: Array<{
            canonicalUrl: string;
            procedureName: string;
            locationName: string;
            sessions24h: number;
            conversions24h: number;
        }>;
        rankingWatchlist: Array<{
            canonicalUrl: string;
            keywordHint: string;
            averagePosition: number;
            impressions: number;
            clicks: number;
            ctr: number;
        }>;
    };
    aiInsights: {
        summary: string;
        findings: string[];
        recommendations: string[];
        riskLevel: 'low' | 'medium' | 'high';
    };
    variants: SeoQaVariant[];
}

export interface ContentLocationItem {
    id: number;
    entityType: string;
    entityId: number;
    locationId: number;
    location: { name: string; slug: string; country: string } | null;
    entity: { name: string; slug: string } | null;
    titleVariant: string | null;
    descriptionVariant: string | null;
    contentVariant: string | null;
    aiGeneratedContent: string | null;
    aiContentStatus: string;
    canonicalUrl: string | null;
    isCanonical: boolean;
    hreflangOverrides: unknown;
    schemaMarkup: unknown;
    isPublished: boolean;
    isDeleted: boolean;
    pageViews: number;
    lastViewedAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export type LocationEntityType = 'city' | 'region' | 'country' | 'metro_area' | 'district';

export interface LocationAdminItem {
    id: number;
    name: string;
    slug: string;
    type: LocationEntityType;
    country: string;
    countryCode: string;
    region?: string | null;
    regionCode?: string | null;
    postalCode?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    population?: number | null;
    distanceFromClinicKm?: number | null;
    isActive: boolean;
    isPrimary: boolean;
    orderIndex: number;
    metaTitle?: string | null;
    metaDescription?: string | null;
    seoKeywords?: string | null;
    parkingInfo?: string | null;
    publicTransportInfo?: string | null;
    accommodationInfo?: string | null;
    localInsurancePartners?: Array<{ name: string; url?: string; description?: string }> | null;
    nearbyLandmarks?: string[] | null;
    createdAt: string;
    updatedAt: string;
}

export interface LocationAdminPayload {
    name: string;
    slug?: string;
    type: LocationEntityType;
    country: string;
    countryCode: string;
    region?: string;
    regionCode?: string;
    postalCode?: string;
    latitude?: number;
    longitude?: number;
    population?: number;
    distanceFromClinicKm?: number;
    isActive?: boolean;
    isPrimary?: boolean;
    orderIndex?: number;
    metaTitle?: string;
    metaDescription?: string;
    seoKeywords?: string;
    parkingInfo?: string;
    publicTransportInfo?: string;
    accommodationInfo?: string;
    localInsurancePartners?: Array<{ name: string; url?: string; description?: string }>;
    nearbyLandmarks?: string[];
}

export interface ContentLocationUpdatePayload {
    titleVariant?: string;
    descriptionVariant?: string;
    contentVariant?: string;
    aiGeneratedContent?: string;
    canonicalUrl?: string;
    isCanonical?: boolean;
    isPublished?: boolean;
    schemaMarkup?: unknown;
    hreflangOverrides?: unknown;
    changeSummary?: string;
}

export interface LocalSeoAiAssistPayload {
    context?: {
        entityType?: string;
        entityName?: string;
        entitySlug?: string;
        locationName?: string;
        locationSlug?: string;
        country?: string;
    };
    data: {
        titleVariant?: string;
        descriptionVariant?: string;
        contentVariant?: string;
        canonicalUrl?: string;
        isCanonical?: boolean;
        isPublished?: boolean;
        schemaMarkup?: unknown;
        hreflangOverrides?: unknown;
    };
    lang?: 'pl' | 'en' | 'de';
}

export interface LocalSeoAiGeneratedFields {
    titleVariant: string;
    descriptionVariant: string;
    contentVariant: string;
    schemaMarkup?: unknown;
    hreflangOverrides?: unknown;
}

export interface LocalSeoAiInsights {
    summary: string;
    highlights: string[];
}

export interface ContentLocationRevision {
    id: number;
    contentLocationId: number;
    revisionNumber: number;
    titleVariant: string | null;
    descriptionVariant: string | null;
    contentVariant: string | null;
    aiGeneratedContent: string | null;
    canonicalUrl: string | null;
    schemaMarkup: unknown;
    hreflangOverrides: unknown;
    isCanonical: boolean;
    isPublished: boolean;
    changedBy: number | null;
    changedByEmail: string | null;
    changeSummary: string | null;
    createdAt: string;
}

export interface LocalSeoGenerationReport {
    generatedAt: string;
    targetCities: {
        total: number;
        countries: Record<string, number>;
    };
    byEntityType: Record<
        'procedure' | 'staff' | 'news' | 'patient_content',
        {
            approvedCount: number;
            eligibleCount: number;
            skippedCount: number;
            combinationsPlanned: number;
            created: number;
            existing: number;
            skippedExamples: Array<{
                id: number;
                title: string;
                missingFields: string[];
            }>;
        }
    >;
    totals: {
        approved: number;
        eligible: number;
        skipped: number;
        plannedCombinations: number;
        created: number;
        existing: number;
    };
}

export interface LocalSeoDeleteAllReport {
    deleted: number;
    mode: 'soft' | 'permanent';
}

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
    alt_text?: string;
    order_index: number;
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
        this.token = null;
    }

    private getStoredToken(): string | null {
        return this.token;
    }

    hasClientToken(): boolean {
        return Boolean(this.getStoredToken());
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
        allowRetry = true
    ): Promise<ApiResponse<T>> {
        const headers = buildRequestHeaders(options, this.getStoredToken());

        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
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
                        return this.request<T>(endpoint, options, false);
                    }
                }

                this.clearToken();
                throw new AdminApiError(
                    `401 Unauthorized: ${data.error || 'Authentication required'}`,
                    401,
                    data.code
                );
            }
            throw new AdminApiError(
                `${response.status} ${data.error || 'Request failed'}`,
                response.status,
                data.code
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

        if (
            status === 500 &&
            normalizedEndpoint.includes('/gallery-sections/') &&
            normalizedEndpoint.includes('/photos')
        ) {
            return '500 Uploading section photos failed during server-side processing. Please try again with smaller JPG/PNG/WebP files. If the issue persists, contact support and include the upload time and filename.';
        }

        if (status === 503 && normalized.includes('cloud image storage is not configured')) {
            return '503 Image uploads are temporarily unavailable. Cloud storage is not configured. Please contact support and ask them to set R2 storage variables.';
        }

        if (
            status === 500 &&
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

    async getCurrentUser() {
        return this.requestWithSWRCache<{ id: number; email: string; name: string; role: string }>(
            'auth:me',
            '/auth/me',
            {},
            { ttlMs: 60_000, swrMs: 240_000 }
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

    // Staff
    async getStaff(activeOnly = true, lang?: string) {
        const params = new URLSearchParams({ active_only: activeOnly.toString() });
        if (lang && lang !== 'pl') params.append('lang', lang);
        return this.request<Staff[]>(`/staff?${params}`);
    }

    async checkSlugAvailability(slug: string, type: string, excludeId?: number) {
        const params = new URLSearchParams({ slug, type });
        if (excludeId) params.set('exclude_id', String(excludeId));
        return this.request<{ available: boolean; slug: string; type: string }>(
            `/admin/check-slug?${params}`
        );
    }

    async getStaffMember(id: number, lang?: string) {
        const params = lang && lang !== 'pl' ? `?lang=${lang}` : '';
        return this.request<Staff>(`/staff/${id}${params}`);
    }

    async createStaff(data: FormData) {
        return this.request<Staff>('/staff', { method: 'POST', body: data });
    }

    async updateStaff(id: number, data: FormData) {
        return this.request<Staff>(`/staff/${id}`, { method: 'PUT', body: data });
    }

    async deleteStaff(id: number) {
        return this.request<void>(`/staff/${id}`, { method: 'DELETE' });
    }

    async reorderStaff(order: number[]) {
        return this.request<void>('/staff/reorder', {
            method: 'PATCH',
            body: JSON.stringify({ order }),
        });
    }

    async getAvailableStaff() {
        return this.request<Staff[]>('/staff/available');
    }

    async getAvailableDoctors() {
        return this.request<Staff[]>('/staff/available?doctors_only=true');
    }

    async updateStaffConsultationStatus(id: number, status: 'available' | 'unavailable') {
        return this.request<Staff>(`/staff/${id}/consultation-status`, {
            method: 'PATCH',
            body: JSON.stringify({ consultation_status: status }),
        });
    }

    // Staff Calendar Management
    async getStaffCalendar(id: number, startDate?: string, endDate?: string) {
        const params = new URLSearchParams();
        if (startDate) params.append('start_date', startDate);
        if (endDate) params.append('end_date', endDate);
        const queryString = params.toString();
        return this.request<StaffCalendar>(
            `/staff/${id}/calendar${queryString ? '?' + queryString : ''}`
        );
    }

    async updateStaffCalendar(
        id: number,
        data: { weekly_schedule?: CalendarSlot[]; consultation_duration_minutes?: number }
    ) {
        return this.request<StaffCalendar>(`/staff/${id}/calendar-availability`, {
            method: 'PATCH',
            body: JSON.stringify(data),
        });
    }

    async addBlockedTime(
        staffId: number,
        data: { start_datetime: string; end_datetime: string; reason?: string }
    ) {
        return this.request<BlockedTime>(`/staff/${staffId}/blocked-times`, {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async deleteBlockedTime(staffId: number, blockedTimeId: number) {
        return this.request<void>(`/staff/${staffId}/blocked-times/${blockedTimeId}`, {
            method: 'DELETE',
        });
    }

    async getStaffAvailableSlots(staffId: number, date: string) {
        return this.request<TimeSlot[]>(`/staff/${staffId}/available-slots?date=${date}`);
    }

    async getStaffAvailableDates(staffId: number, startDate?: string, endDate?: string) {
        const params = new URLSearchParams();
        if (startDate) params.append('start_date', startDate);
        if (endDate) params.append('end_date', endDate);
        const queryString = params.toString();
        return this.request<string[]>(
            `/staff/${staffId}/available-dates${queryString ? '?' + queryString : ''}`
        );
    }

    async getAvailableStaffAt(date: string, time?: string) {
        const params = new URLSearchParams({ date });
        if (time) params.append('time', time);
        return this.request<Staff[]>(`/staff/available-at?${params}`);
    }

    // News
    async getNews(page = 1, limit = 10, publishedOnly = false, lang?: string) {
        const params = new URLSearchParams({
            page: page.toString(),
            limit: limit.toString(),
            published_only: publishedOnly.toString(),
        });
        if (lang && lang !== 'pl') params.append('lang', lang);
        return this.request<NewsArticle[]>(`/news?${params}`);
    }

    async getNewsArticle(slug: string, lang?: string) {
        const params = lang && lang !== 'pl' ? `?lang=${lang}` : '';
        return this.request<NewsArticle>(`/news/${slug}${params}`);
    }

    async createNews(data: FormData) {
        return this.request<NewsArticle>('/news', { method: 'POST', body: data });
    }

    async updateNews(id: number, data: FormData) {
        return this.request<NewsArticle>(`/news/${id}`, { method: 'PUT', body: data });
    }

    async deleteNews(id: number) {
        return this.request<void>(`/news/${id}`, { method: 'DELETE' });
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

    // Payments
    async createPaymentIntent(bookingId: number) {
        return this.request<{
            clientSecret: string;
            paymentIntentId: string;
            amount: number;
            currency: string;
        }>('/payments/create-intent', {
            method: 'POST',
            body: JSON.stringify({ booking_id: bookingId }),
        });
    }

    async confirmPayment(paymentIntentId: string) {
        return this.request<Booking>('/payments/confirm', {
            method: 'POST',
            body: JSON.stringify({ payment_intent_id: paymentIntentId }),
        });
    }

    async getPaymentStatus(bookingId: number) {
        return this.request<{ status: string; amount: number }>(`/payments/${bookingId}`);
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

    // Procedures
    async getProcedures(params?: {
        category?: string;
        subcategory?: string;
        search?: string;
        activeOnly?: boolean;
        lang?: string;
    }) {
        const searchParams = new URLSearchParams();
        if (params?.category) searchParams.append('category', params.category);
        if (params?.subcategory) searchParams.append('subcategory', params.subcategory);
        if (params?.search) searchParams.append('search', params.search);
        if (params?.activeOnly !== undefined)
            searchParams.append('active_only', params.activeOnly.toString());
        if (params?.lang && params.lang !== 'pl') searchParams.append('lang', params.lang);
        return this.request<Procedure[]>(`/procedures?${searchParams}`);
    }

    async getFeaturedProcedures(limit?: number, lang?: string) {
        const params = new URLSearchParams();
        if (typeof limit === 'number' && limit > 0) {
            params.append('limit', limit.toString());
        }
        if (lang && lang !== 'pl') params.append('lang', lang);

        const query = params.toString();
        return this.request<Procedure[]>(`/procedures/featured${query ? `?${query}` : ''}`);
    }

    async getProcedure(slugOrId: string | number, lang?: string) {
        const params = lang && lang !== 'pl' ? `?lang=${lang}` : '';
        return this.request<Procedure>(`/procedures/${slugOrId}${params}`);
    }

    async getProcedureCategoryStats() {
        return this.request<{ category: string; subcategory: string; count: number }[]>(
            '/procedures/categories'
        );
    }

    async getPriceHistory(procedureId: number) {
        return this.request<PriceHistory[]>(`/procedures/${procedureId}/price-history`);
    }

    async getPricingDoctors() {
        return this.request<Staff[]>('/procedures/doctors');
    }

    async getProcedureDoctorPrices(params?: { staffId?: number; procedureId?: number }) {
        const searchParams = new URLSearchParams();
        if (params?.staffId) searchParams.append('staff_id', String(params.staffId));
        if (params?.procedureId) searchParams.append('procedure_id', String(params.procedureId));

        const query = searchParams.toString();
        return this.request<ProcedureDoctorPriceOverride[]>(
            `/procedures/doctor-prices${query ? `?${query}` : ''}`
        );
    }

    async createProcedureDoctorPrice(payload: {
        procedure_id: number;
        staff_id: number;
        price: number;
        price_text?: string | null;
        pricing_config?: ProcedurePricingConfig | null;
    }) {
        return this.request<ProcedureDoctorPriceOverride>('/procedures/doctor-prices', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }

    async updateProcedureDoctorPrice(
        id: number,
        payload: {
            procedure_id?: number;
            staff_id?: number;
            price?: number;
            price_text?: string | null;
            pricing_config?: ProcedurePricingConfig | null;
        }
    ) {
        return this.request<ProcedureDoctorPriceOverride>(`/procedures/doctor-prices/${id}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
        });
    }

    async deleteProcedureDoctorPrice(id: number) {
        return this.request<void>(`/procedures/doctor-prices/${id}`, {
            method: 'DELETE',
        });
    }

    async getProcedurePricing(
        slugOrId: string | number,
        params?: {
            lang?: string;
            currency?: 'PLN' | 'EUR' | 'USD';
            pricingDate?: string;
            staffId?: number;
        }
    ) {
        const searchParams = new URLSearchParams();
        if (params?.lang && params.lang !== 'pl') searchParams.append('lang', params.lang);
        if (params?.currency) searchParams.append('currency', params.currency);
        if (params?.pricingDate) searchParams.append('pricingDate', params.pricingDate);
        if (params?.staffId) searchParams.append('staffId', String(params.staffId));
        const query = searchParams.toString();
        return this.request<ProcedurePricingResponse>(
            `/procedures/${slugOrId}/pricing${query ? `?${query}` : ''}`
        );
    }

    async calculateProcedurePricing(
        slugOrId: string | number,
        payload: {
            lang?: string;
            currency?: 'PLN' | 'EUR' | 'USD';
            pricingDate?: string;
            staffId?: number;
            selections?: Record<string, ProcedurePricingSelectionValue>;
        }
    ) {
        return this.request<ProcedurePricingResponse>(`/procedures/${slugOrId}/pricing`, {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }

    private stripPricingFieldsFromProcedureFormData(data: FormData): FormData {
        const sanitized = new FormData();
        data.forEach((value, key) => {
            if (key === 'price' || key === 'price_text' || key === 'pricing_config') {
                return;
            }
            sanitized.append(key, value);
        });
        return sanitized;
    }

    async createProcedure(data: FormData) {
        const sanitized = this.stripPricingFieldsFromProcedureFormData(data);
        return this.request<Procedure>('/procedures', { method: 'POST', body: sanitized });
    }

    async updateProcedure(id: number, data: FormData) {
        const sanitized = this.stripPricingFieldsFromProcedureFormData(data);
        return this.request<Procedure>(`/procedures/${id}`, { method: 'PUT', body: sanitized });
    }

    async setProcedureActiveState(id: number, isActive: boolean) {
        return this.request<Procedure>(`/procedures/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ is_active: isActive }),
        });
    }

    async bulkUpdatePrices(updates: { id: number; price: number }[]) {
        return this.bulkUpdatePriceEntries({ updates });
    }

    async getExchangeRates(refresh = false) {
        const query = refresh ? '?refresh=true' : '';
        return this.request<ExchangeRatesSnapshot>(`/exchange-rates${query}`);
    }

    async updateExchangeRates(data: { eur: number; usd: number; source?: string }) {
        return this.request<ExchangeRatesSnapshot>('/exchange-rates', {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async getExchangeRateSettings() {
        return this.request<ExchangeRateSettingsSnapshot>('/exchange-rates/settings');
    }

    async updateExchangeRateSettings(data: {
        eur: {
            marginBps: number;
            roundingMode: 'HALF_UP' | 'UP' | 'DOWN';
            roundingIncrement: number;
        };
        usd: {
            marginBps: number;
            roundingMode: 'HALF_UP' | 'UP' | 'DOWN';
            roundingIncrement: number;
        };
        source?: string;
        reason?: string;
    }) {
        return this.request<ExchangeRateSettingsSnapshot>('/exchange-rates/settings', {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    // ─── Unified Price Management ─────────────

    async getPriceEntries(filters?: {
        search?: string;
        category?: string;
        status?: 'active' | 'inactive' | 'archived';
        minPrice?: number;
        maxPrice?: number;
        sortBy?: 'name' | 'price' | 'category' | 'updated_at' | 'created_at';
        sortOrder?: 'asc' | 'desc';
        page?: number;
        limit?: number;
    }) {
        const searchParams = new URLSearchParams();
        if (filters) {
            for (const [key, value] of Object.entries(filters)) {
                if (value == null) {
                    continue;
                }

                if (typeof value === 'string' && value.trim().length === 0) {
                    continue;
                }

                searchParams.append(key, String(value));
            }
        }
        const query = searchParams.toString();
        const response = await this.request<PriceManagerEntry[]>(
            `/price-management${query ? `?${query}` : ''}`
        );
        if (response.pagination) {
            return response;
        }

        const normalizedResponse = response as ApiResponse<PriceManagerEntry[]> & {
            page?: number;
            limit?: number;
            total?: number;
            totalPages?: number;
        };

        if (
            typeof normalizedResponse.page === 'number' &&
            typeof normalizedResponse.limit === 'number' &&
            typeof normalizedResponse.total === 'number' &&
            typeof normalizedResponse.totalPages === 'number'
        ) {
            return {
                ...normalizedResponse,
                pagination: {
                    page: normalizedResponse.page,
                    limit: normalizedResponse.limit,
                    total: normalizedResponse.total,
                    totalPages: normalizedResponse.totalPages,
                },
            };
        }

        return response;
    }

    async getPriceManagerStats() {
        return this.request<PriceManagerStatsData>('/price-management?action=stats');
    }

    async getPriceCategories() {
        return this.request<PriceCategoryInfo[]>('/price-management?action=categories');
    }

    async createPriceEntry(data: {
        name: string;
        slug?: string;
        category?: string | null;
        subcategory?: string | null;
        description?: string | null;
        price: number;
        price_text?: string | null;
        pricing_config?: unknown;
        duration_minutes?: number;
        is_active?: boolean;
    }) {
        return this.request<{ id: number }>('/price-management', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updatePriceEntry(
        id: number,
        data: {
            price?: number;
            price_text?: string | null;
            pricing_config?: unknown;
            is_active?: boolean;
            reason?: string;
        }
    ) {
        return this.request<void>(`/price-management/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(data),
        });
    }

    async bulkUpdatePriceEntries(data: {
        updates: { id: number; price: number; price_text?: string | null }[];
        reason?: string;
    }) {
        return this.request<{ updated: number }>('/price-management/bulk-update', {
            method: 'PATCH',
            body: JSON.stringify(data),
        });
    }

    async archivePriceEntries(data: {
        ids: number[];
        reason?: string;
        action?: 'archive' | 'restore';
    }) {
        return this.request<{ archived?: number; restored?: number }>('/price-management/archive', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async permanentlyDeletePriceEntries(data: { ids: number[]; reason?: string }) {
        return this.request<{ deleted: number }>('/price-management/delete', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async duplicatePriceEntry(data: {
        source_id: number;
        name: string;
        slug?: string;
        price_multiplier?: number;
    }) {
        return this.request<{ id: number }>('/price-management/duplicate', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async getPriceAuditLog(filters?: {
        procedure_id?: number;
        staff_id?: number;
        change_type?: string;
        changed_by?: number;
        from_date?: string;
        to_date?: string;
        page?: number;
        limit?: number;
    }) {
        const searchParams = new URLSearchParams();
        if (filters) {
            for (const [key, value] of Object.entries(filters)) {
                if (value == null) {
                    continue;
                }

                if (typeof value === 'string' && value.trim().length === 0) {
                    continue;
                }

                searchParams.append(key, String(value));
            }
        }
        const query = searchParams.toString();
        const response = await this.request<PriceAuditLogEntry[]>(
            `/price-management/audit${query ? `?${query}` : ''}`
        );

        if (response.pagination) {
            return response;
        }

        const normalizedResponse = response as ApiResponse<PriceAuditLogEntry[]> & {
            page?: number;
            limit?: number;
            total?: number;
            totalPages?: number;
        };

        if (
            typeof normalizedResponse.page === 'number' &&
            typeof normalizedResponse.limit === 'number' &&
            typeof normalizedResponse.total === 'number' &&
            typeof normalizedResponse.totalPages === 'number'
        ) {
            return {
                ...normalizedResponse,
                pagination: {
                    page: normalizedResponse.page,
                    limit: normalizedResponse.limit,
                    total: normalizedResponse.total,
                    totalPages: normalizedResponse.totalPages,
                },
            };
        }

        return response;
    }

    async exportPriceData(params?: {
        format?: 'csv' | 'json';
        category?: string;
        status?: string;
        currency?: 'PLN' | 'EUR' | 'USD';
    }) {
        const searchParams = new URLSearchParams();
        if (params) {
            for (const [key, value] of Object.entries(params)) {
                if (value != null) searchParams.append(key, String(value));
            }
        }
        const query = searchParams.toString();
        return this.request<PriceExportData[]>(
            `/price-management/export${query ? `?${query}` : ''}`
        );
    }

    async assignStaffToProcedure(procedureId: number, staffIds: number[]) {
        return this.request<void>(`/procedures/${procedureId}/assign-staff`, {
            method: 'PATCH',
            body: JSON.stringify({ staff_ids: staffIds }),
        });
    }

    async deleteProcedure(id: number) {
        return this.request<void>(`/procedures/${id}`, { method: 'DELETE' });
    }

    async bulkDeleteProcedures(ids: number[]) {
        return this.request<void>('/procedures/bulk', {
            method: 'DELETE',
            body: JSON.stringify({ ids }),
        });
    }

    async deleteCategory(category: string, subcategory?: string) {
        const url = subcategory
            ? `/procedures/categories/${encodeURIComponent(category)}?subcategory=${encodeURIComponent(subcategory)}`
            : `/procedures/categories/${encodeURIComponent(category)}`;
        return this.request<void>(url, { method: 'DELETE' });
    }

    async uploadProcedureIcon(procedureId: number, file: File) {
        const formData = new FormData();
        formData.append('icon', file);
        return this.request<{ icon_url: string }>(`/procedures/${procedureId}/upload-icon`, {
            method: 'POST',
            body: formData,
        });
    }

    async uploadProcedureCardPhoto(procedureId: number, file: File) {
        const formData = new FormData();
        formData.append('image', file);
        return this.request<{ image_url: string }>(`/procedures/${procedureId}/upload-card-photo`, {
            method: 'POST',
            body: formData,
        });
    }

    /*
### 4. Full Procedure Editor (Admin)
- **Drag-and-Drop**: Reorder steps easily.
- **Image Upload**: Upload images for each step (saved to the isolated path).
- **Styling**: Steps styling matches "Ostatnie rezerwacje".

### 5. Dynamic Public Page (Refinement)
- **Data Sync**: The public `DetailedProcedures` page now pulls categories and items directly from the backend.
- **Translation Fallbacks**: If a category or subcategory name from the database hasn't been translated in `pl.json`, the system automatically falls back to the raw name from the database instead of showing a translation key.
- **Richer Modal**: The procedure modal now displays **Price**, **Duration**, and **Preparation Requirements** if they are set in the admin panel.

## Verification Results
- **Backend Schema**: Verified `service_id` and `step_count` logic.
- **Filesystem**: Verified isolated media paths.
- **Translation Integrity**: Verified that `ProcedureFilters.tsx` handles backend-driven names gracefully.
- **Types**: Fixed all TypeScript lints related to the new data structure.
*/

    // Procedure Steps
    async getProcedureSteps(procedureId: number) {
        return this.request<ProcedureStep[]>(`/procedures/${procedureId}/steps`);
    }

    async createProcedureStep(procedureId: number, data: FormData) {
        return this.request<ProcedureStep>(`/procedures/${procedureId}/steps`, {
            method: 'POST',
            body: data,
        });
    }

    async updateProcedureStep(procedureId: number, stepId: number, data: FormData) {
        return this.request<ProcedureStep>(`/procedures/${procedureId}/steps/${stepId}`, {
            method: 'PUT',
            body: data,
        });
    }

    async deleteProcedureStep(procedureId: number, stepId: number, keepInGallery = false) {
        return this.request<void>(
            `/procedures/${procedureId}/steps/${stepId}?keep_in_gallery=${keepInGallery}`,
            {
                method: 'DELETE',
            }
        );
    }

    async reorderProcedureSteps(procedureId: number, stepIds: number[]) {
        return this.request<ProcedureStep[]>(`/procedures/${procedureId}/steps/reorder`, {
            method: 'PATCH',
            body: JSON.stringify({ step_ids: stepIds }),
        });
    }

    async bulkSaveProcedureSteps(procedureId: number, steps: Partial<ProcedureStep>[]) {
        return this.request<ProcedureStep[]>(`/procedures/${procedureId}/steps/bulk`, {
            method: 'PUT',
            body: JSON.stringify({ steps }),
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

    // Font Settings
    async getFontSettings() {
        return this.requestWithSWRCache<FontConfig>(
            'settings:fonts',
            '/settings/fonts',
            {},
            {
                ttlMs: 300_000,
                swrMs: 1_800_000,
            }
        );
    }

    async updateFontSettings(config: Partial<FontConfig>) {
        const response = await this.request<FontConfig>('/settings/fonts', {
            method: 'PUT',
            body: JSON.stringify(config),
        });
        this.clearCacheByPrefix('settings:fonts');
        return response;
    }

    async resetFontSettings() {
        const response = await this.request<FontConfig>('/settings/fonts/reset', {
            method: 'POST',
        });
        this.clearCacheByPrefix('settings:fonts');
        return response;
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

    async getSeoQaDashboard(options?: {
        limit?: number;
        includeSsr?: boolean;
        bypassCache?: boolean;
    }) {
        const params = new URLSearchParams();
        if (options?.limit) params.append('limit', options.limit.toString());
        if (options?.includeSsr) params.append('includeSsr', '1');

        const query = params.toString();
        const endpoint = `/dashboard/seo-qa${query ? `?${query}` : ''}`;

        return this.requestWithSWRCache<SeoQaData>(
            `dashboard:seo-qa:${query}`,
            endpoint,
            {},
            {
                ttlMs: 15_000,
                swrMs: 45_000,
            },
            options?.bypassCache ?? false
        );
    }

    async refreshSeoQaDashboard(options?: { limit?: number; includeSsr?: boolean }) {
        const params = new URLSearchParams();
        if (options?.limit) params.append('limit', options.limit.toString());
        if (options?.includeSsr) params.append('includeSsr', '1');

        const query = params.toString();
        const endpoint = `/dashboard/seo-qa${query ? `?${query}` : ''}`;

        return this.request<SeoQaData>(endpoint, {
            method: 'POST',
        });
    }

    async generateAllLocalSeoPages() {
        return this.request<LocalSeoGenerationReport>('/content-locations/generate-all', {
            method: 'POST',
        });
    }

    async deleteAllLocalSeoPages(options?: { permanent?: boolean }) {
        const qs = options?.permanent ? '?permanent=1' : '';
        return this.request<LocalSeoDeleteAllReport>(`/content-locations/generate-all${qs}`, {
            method: 'DELETE',
        });
    }

    async getLocations(opts?: {
        country?: string;
        type?: LocationEntityType;
        isPrimary?: boolean;
        isActive?: boolean;
        limit?: number;
        offset?: number;
    }) {
        const params = new URLSearchParams();
        if (opts?.country) params.set('country', opts.country);
        if (opts?.type) params.set('type', opts.type);
        if (opts?.isPrimary !== undefined) params.set('isPrimary', opts.isPrimary ? '1' : '0');
        if (opts?.isActive !== undefined) params.set('isActive', opts.isActive ? '1' : '0');
        if (opts?.limit) params.set('limit', String(opts.limit));
        if (opts?.offset) params.set('offset', String(opts.offset));
        return this.request<LocationAdminItem[]>(`/locations?${params}`);
    }

    async createLocation(data: LocationAdminPayload) {
        return this.request<LocationAdminItem>('/locations', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateLocation(slug: string, data: Partial<LocationAdminPayload>) {
        return this.request<LocationAdminItem>(`/locations/${encodeURIComponent(slug)}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteLocation(slug: string) {
        return this.request<{ deleted: boolean; id: number; name: string }>(
            `/locations/${encodeURIComponent(slug)}`,
            {
                method: 'DELETE',
            }
        );
    }

    // Content Location Admin Management
    async getContentLocations(opts?: {
        entityType?: string;
        aiStatus?: string;
        search?: string;
        showDeleted?: boolean;
        published?: boolean | null;
        limit?: number;
        offset?: number;
    }) {
        const params = new URLSearchParams();
        if (opts?.entityType) params.set('entityType', opts.entityType);
        if (opts?.aiStatus) params.set('aiStatus', opts.aiStatus);
        if (opts?.search) params.set('search', opts.search);
        if (opts?.showDeleted) params.set('showDeleted', 'true');
        if (opts?.published === true) params.set('published', 'true');
        if (opts?.published === false) params.set('published', 'false');
        if (opts?.limit) params.set('limit', String(opts.limit));
        if (opts?.offset) params.set('offset', String(opts.offset));
        return this.request<ContentLocationItem[]>(`/content-locations?${params}`);
    }

    async getContentLocation(id: number) {
        return this.request<ContentLocationItem>(`/content-locations/${id}`);
    }

    async updateContentLocation(id: number, data: Partial<ContentLocationUpdatePayload>) {
        return this.request<{ id: number; revision: number }>(`/content-locations/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteContentLocation(id: number, permanent = false) {
        const qs = permanent ? '?permanent=true' : '';
        return this.request<{ id: number; permanent: boolean }>(`/content-locations/${id}${qs}`, {
            method: 'DELETE',
        });
    }

    async getContentLocationRevisions(id: number) {
        return this.request<ContentLocationRevision[]>(`/content-locations/${id}/revisions`);
    }

    async rollbackContentLocation(id: number, revisionNumber: number) {
        return this.request<{ id: number; rolledBackTo: number; newRevision: number }>(
            `/content-locations/${id}/revisions`,
            {
                method: 'POST',
                body: JSON.stringify({ revisionNumber }),
            }
        );
    }

    async bulkContentLocationAction(action: string, ids: number[]) {
        return this.request<{ action: string; requested: number; affected: number }>(
            '/content-locations/bulk',
            {
                method: 'POST',
                body: JSON.stringify({ action, ids }),
            }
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
        fields: Record<string, string>
    ) {
        return this.request<Record<string, Record<string, string>>>(
            '/translations/auto-translate',
            {
                method: 'POST',
                body: JSON.stringify({ entityType, entityId, sourceLang, fields }),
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

    async generateLocalSeoWithAi(payload: LocalSeoAiAssistPayload) {
        return this.request<{
            generated: LocalSeoAiGeneratedFields;
            generatedAt: string;
        }>('/ai/local-seo-assist', {
            method: 'POST',
            body: JSON.stringify({
                mode: 'generate',
                ...payload,
            }),
        });
    }

    async generateLocalSeoInsights(payload: LocalSeoAiAssistPayload) {
        return this.request<{
            insights: LocalSeoAiInsights;
            generatedAt: string;
        }>('/ai/local-seo-assist', {
            method: 'POST',
            body: JSON.stringify({
                mode: 'insights',
                ...payload,
            }),
        });
    }

    // Profiles Media (isolated photo storage)
    async getProfilesMedia(entityType: string, entityId: number) {
        return this.request<ProfilesMediaResponse>(`/profiles-media/${entityType}/${entityId}`);
    }

    async uploadProfilePhoto(entityType: string, entityId: number, file: File, altText?: string) {
        const formData = new FormData();
        formData.append('image', file);
        if (altText) formData.append('alt_text', altText);
        return this.request<ProfilesMediaItem>(
            `/profiles-media/${entityType}/${entityId}/profile`,
            { method: 'POST', body: formData }
        );
    }

    async uploadDescPhotos(entityType: string, entityId: number, files: File[], altText?: string) {
        const formData = new FormData();
        files.forEach((f) => formData.append('images', f));
        if (altText) formData.append('alt_text', altText);
        return this.request<ProfilesMediaItem[]>(`/profiles-media/${entityType}/${entityId}/desc`, {
            method: 'POST',
            body: formData,
        });
    }

    async deleteProfilesMedia(id: number) {
        return this.request<void>(`/profiles-media/${id}`, { method: 'DELETE' });
    }

    async updateProfilesMedia(id: number, data: { alt_text?: string; order_index?: number }) {
        return this.request<ProfilesMediaItem>(`/profiles-media/${id}`, {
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
        return this.request<Testimonial[]>(`/testimonials?${params}`);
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
}

export const adminApi = new AdminApiService();

export class AdminApiError extends Error {
    constructor(
        message: string,
        public readonly status: number,
        public readonly code?: string
    ) {
        super(message);
        this.name = 'AdminApiError';
    }
}
