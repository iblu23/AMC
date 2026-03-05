/** Medical Travel Orchestration — Domain Types */

// ── Enums & Constants ──

export const WIZARD_PHASES = [
    'medical-assessment',
    'destination-selection',
    'temporal-planning',
    'mobility-mapping',
    'recovery-timeline',
] as const;

export type WizardPhase = (typeof WIZARD_PHASES)[number];

export const MOBILITY_CLASSIFICATIONS = [
    'fully-mobile',
    'limited-mobility',
    'wheelchair-required',
    'stretcher-required',
    'post-surgical-restricted',
] as const;

export type MobilityClassification = (typeof MOBILITY_CLASSIFICATIONS)[number];

export const PRIVACY_LEVELS = ['standard', 'enhanced', 'maximum-discretion'] as const;
export type PrivacyLevel = (typeof PRIVACY_LEVELS)[number];

export const CABIN_CLASSES = ['business', 'first', 'private-jet'] as const;
export type CabinClass = (typeof CABIN_CLASSES)[number];

export const TRANSPORT_TYPES = [
    'luxury-suv',
    'luxury-sedan',
    'wheelchair-accessible',
    'medical-transport',
    'helicopter',
] as const;
export type TransportType = (typeof TRANSPORT_TYPES)[number];

export const DOCUMENT_TYPES = ['pdf', 'dicom', 'image', 'lab-report'] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const TREATMENT_STATUSES = [
    'inquiry',
    'pre-assessment',
    'approved',
    'scheduled',
    'in-treatment',
    'recovery',
    'follow-up',
    'completed',
] as const;
export type TreatmentStatus = (typeof TREATMENT_STATUSES)[number];

// ── Patient Profile ──

export interface PatientProfile {
    id: string;
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    nationality: string;
    passportNumber?: string;
    passportExpiry?: string;
    email: string;
    phone: string;
    emergencyContact: EmergencyContact;
    medicalRequirements: MedicalRequirements;
    dietaryRestrictions: string[];
    mobilityClassification: MobilityClassification;
    privacyLevel: PrivacyLevel;
    preferredLanguages: string[];
    insuranceDetails?: InsuranceDetails;
    createdAt: string;
    updatedAt: string;
}

export interface EmergencyContact {
    name: string;
    relationship: string;
    phone: string;
    email?: string;
}

export interface MedicalRequirements {
    allergies: string[];
    currentMedications: Medication[];
    chronicConditions: string[];
    bloodType?: string;
    specialNeeds: string[];
}

export interface Medication {
    name: string;
    dosage: string;
    frequency: string;
    prescribedFor: string;
}

export interface InsuranceDetails {
    provider: string;
    policyNumber: string;
    groupNumber?: string;
    coverageType: string;
    preAuthorizationRequired: boolean;
    contactPhone: string;
}

// ── Secure Document Vault ──

export interface SecureDocument {
    id: string;
    patientId: string;
    type: DocumentType;
    fileName: string;
    fileSize: number;
    mimeType: string;
    encryptionStatus: 'encrypted' | 'processing';
    uploadedAt: string;
    expiresAt?: string;
    watermarked: boolean;
    scanStatus: 'pending' | 'clean' | 'quarantined';
    metadata: Record<string, string>;
}

// ── Phase 1: Medical Assessment ──

export interface MedicalAssessmentData {
    primaryProcedure: ProcedureTaxonomy;
    additionalProcedures: ProcedureTaxonomy[];
    medicalHistory: string;
    previousSurgeries: PreviousSurgery[];
    currentSymptoms: string;
    urgencyLevel: 'elective' | 'semi-urgent' | 'urgent';
    preferredApproach?: string;
    referringPhysician?: PhysicianReference;
}

export interface ProcedureTaxonomy {
    name: string;
    category: string;
    subcategory?: string;
    estimatedDuration: string;
    complexityLevel: 'standard' | 'complex' | 'highly-complex';
}

export interface PreviousSurgery {
    procedure: string;
    date: string;
    facility: string;
    outcome: string;
}

export interface PhysicianReference {
    name: string;
    specialty: string;
    institution: string;
    contactEmail?: string;
    referralDocument?: string;
}

// ── Phase 2: Destination Selection ──

export interface DestinationSelectionData {
    selectedClinic: ClinicProfile;
    alternativeClinics: ClinicProfile[];
    selectedPhysician?: PhysicianProfile;
}

export interface ClinicProfile {
    id: string;
    name: string;
    country: string;
    city: string;
    accreditations: ClinicAccreditation[];
    specialties: string[];
    rating: number;
    reviewCount: number;
    coordinates: GeoCoordinates;
    timezone: string;
    partnered: boolean;
    tier: 'standard' | 'premium' | 'elite';
}

export interface ClinicAccreditation {
    body: string;
    accreditationId: string;
    validUntil: string;
    status: 'active' | 'pending-renewal';
}

export interface PhysicianProfile {
    id: string;
    name: string;
    title: string;
    specializations: string[];
    yearsExperience: number;
    languages: string[];
    certifications: string[];
    availabilityWindows: AvailabilityWindow[];
}

export interface AvailabilityWindow {
    startDate: string;
    endDate: string;
    slots: TimeSlot[];
}

export interface TimeSlot {
    date: string;
    startTime: string;
    endTime: string;
    available: boolean;
}

// ── Phase 3: Temporal Planning ──

export interface TemporalPlanningData {
    preferredDateRange: DateRange;
    scheduledProcedureDate?: string;
    preOpDays: number;
    postOpDays: number;
    followUpSchedule: FollowUpAppointment[];
    totalTripDuration: number;
    arrivalDate: string;
    departureDate: string;
}

export interface DateRange {
    start: string;
    end: string;
}

export interface FollowUpAppointment {
    dayOffset: number;
    type: 'check-up' | 'dressing-change' | 'suture-removal' | 'imaging' | 'consultation';
    estimatedDuration: number;
    notes: string;
}

// ── Phase 4: Mobility Mapping ──

export interface MobilityMappingData {
    flightPlan: FlightPlan;
    accommodation: AccommodationPlan;
    groundTransport: GroundTransportPlan;
    accessibilityRequirements: AccessibilityRequirements;
    originLocationCode?: string;
    destinationLocationCode?: string;
    selectedFlightOffer?: SelectedFlightOffer;
    routeEstimate?: RouteEstimate;
}

export interface RouteEstimate {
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

export interface SelectedFlightOffer {
    id: string;
    airlineCodes: string[];
    originIata: string;
    destinationIata: string;
    duration: string;
    totalPrice: string;
    currency: string;
}

export interface FlightPlan {
    outbound: FlightItinerary;
    return: FlightItinerary;
    cabinClass: CabinClass;
    seatPreferences: SeatPreferences;
    medicalClearance: MedicalClearanceStatus;
    loungeAccess: LoungeRecommendation[];
}

export interface FlightItinerary {
    segments: FlightSegment[];
    totalDuration: number;
    layovers: number;
    directRouteAvailable: boolean;
}

export interface FlightSegment {
    airline: string;
    flightNumber: string;
    departure: AirportInfo;
    arrival: AirportInfo;
    departureTime: string;
    arrivalTime: string;
    duration: number;
    cabinClass: CabinClass;
    aircraft: string;
}

export interface AirportInfo {
    code: string;
    name: string;
    city: string;
    terminal: string;
    coordinates: GeoCoordinates;
}

export interface SeatPreferences {
    position: 'window' | 'aisle' | 'suite';
    recline: 'flat-bed' | 'angled' | 'standard';
    proximity: 'front' | 'center' | 'near-lavatory';
    specialRequirements: string[];
}

export interface MedicalClearanceStatus {
    required: boolean;
    status: 'not-required' | 'pending' | 'approved' | 'restricted';
    restrictions: string[];
    clearanceDocument?: string;
}

export interface LoungeRecommendation {
    airport: string;
    terminal: string;
    loungeName: string;
    amenities: string[];
    accessMethod: string;
}

export interface AccommodationPlan {
    property: HotelProperty;
    checkIn: string;
    checkOut: string;
    roomType: string;
    specialRequirements: string[];
    totalCost: MonetaryAmount;
}

export interface HotelProperty {
    id: string;
    name: string;
    rating: number;
    address: string;
    city: string;
    country: string;
    coordinates: GeoCoordinates;
    distanceToClinic: DistanceInfo;
    recoveryAmenities: RecoveryAmenity[];
    accessibilityFeatures: string[];
    medicalConcierge: boolean;
    tier: 'five-star' | 'luxury-boutique' | 'medical-hotel';
}

export interface DistanceInfo {
    distanceKm: number;
    drivingMinutes: number;
    withinThreshold: boolean;
}

export interface RecoveryAmenity {
    name: string;
    description: string;
    available: boolean;
    category: 'nursing' | 'air-quality' | 'accessibility' | 'comfort' | 'medical';
}

export interface GroundTransportPlan {
    transfers: GroundTransfer[];
    onDemandAvailable: boolean;
    dedicatedDriver: boolean;
}

export interface GroundTransfer {
    id: string;
    from: LocationPoint;
    to: LocationPoint;
    scheduledTime: string;
    vehicleType: TransportType;
    estimatedDuration: number;
    trafficBuffer: number;
    driverDetails?: DriverDetails;
    cost: MonetaryAmount;
}

export interface LocationPoint {
    name: string;
    address: string;
    coordinates: GeoCoordinates;
    type: 'airport' | 'hotel' | 'clinic' | 'other';
}

export interface DriverDetails {
    name: string;
    phone: string;
    vehicleModel: string;
    vehiclePlate: string;
    rating: number;
}

export interface GeoCoordinates {
    latitude: number;
    longitude: number;
}

// ── Phase 5: Recovery Timeline ──

export interface RecoveryTimelineData {
    phases: RecoveryPhase[];
    restrictions: PostOpRestriction[];
    medications: PostOpMedication[];
    emergencyProtocol: EmergencyProtocol;
    followUpCare: FollowUpCare;
}

export interface RecoveryPhase {
    name: string;
    startDay: number;
    endDay: number;
    description: string;
    activities: string[];
    restrictions: string[];
    warningSignals: string[];
}

export interface PostOpRestriction {
    category: 'activity' | 'dietary' | 'travel' | 'medication' | 'environmental';
    description: string;
    startDay: number;
    endDay: number;
    severity: 'mandatory' | 'recommended' | 'advisory';
}

export interface PostOpMedication {
    name: string;
    dosage: string;
    frequency: string;
    startDay: number;
    endDay: number;
    purpose: string;
    sideEffects: string[];
}

export interface EmergencyProtocol {
    localEmergencyNumber: string;
    clinicEmergencyLine: string;
    coordinatorPhone: string;
    nearestHospital: LocationPoint;
    insuranceEmergencyLine: string;
}

export interface FollowUpCare {
    localFollowUp: boolean;
    remoteConsultations: RemoteConsultation[];
    homeCountryReferral?: PhysicianReference;
}

export interface RemoteConsultation {
    dayOffset: number;
    type: 'video' | 'phone' | 'message';
    scheduledTime?: string;
    notes: string;
}

// ── Travel Intelligence ──

export interface WeatherForecast {
    date: string;
    temperature: { min: number; max: number; unit: 'celsius' };
    conditions: string;
    barometricPressure: number;
    humidity: number;
    airQualityIndex: number;
    surgicalRiskLevel: 'low' | 'moderate' | 'elevated';
    riskFactors: string[];
}

export interface VisaRequirement {
    required: boolean;
    type: string;
    processingDays: { standard: number; expedited: number };
    requiredDocuments: string[];
    medicalVisaAvailable: boolean;
    invitationLetterRequired: boolean;
    estimatedCost: MonetaryAmount;
    consularContact: ConsularContact;
}

export interface ConsularContact {
    embassy: string;
    address: string;
    phone: string;
    email: string;
    appointmentUrl?: string;
}

export interface CarbonFootprint {
    aviation: CarbonMetric;
    groundTransport: CarbonMetric;
    accommodation: CarbonMetric;
    totalKgCO2e: number;
    offsetCost: MonetaryAmount;
    offsetProvider: string;
    offsetCertificateUrl?: string;
}

export interface CarbonMetric {
    kgCO2e: number;
    methodology: string;
    scope: 'scope-3';
}

export interface CurrencyConversion {
    homeCurrency: string;
    localCurrency: string;
    exchangeRate: number;
    rateTimestamp: string;
    hedgingAvailable: boolean;
}

export interface PackingItem {
    name: string;
    category: 'medical' | 'clothing' | 'documents' | 'electronics' | 'comfort' | 'emergency';
    necessity: 'essential' | 'recommended' | 'optional';
    procedureSpecific: boolean;
    climateSpecific: boolean;
    notes?: string;
}

// ── Financial ──

export interface MonetaryAmount {
    amount: number;
    currency: string;
}

export interface CostBreakdown {
    medical: MonetaryAmount;
    flights: MonetaryAmount;
    accommodation: MonetaryAmount;
    groundTransport: MonetaryAmount;
    visaFees: MonetaryAmount;
    insurance: MonetaryAmount;
    conciergeServices: MonetaryAmount;
    carbonOffset: MonetaryAmount;
    subtotal: MonetaryAmount;
    taxesAndFees: MonetaryAmount;
    total: MonetaryAmount;
    localCurrencyTotal: MonetaryAmount;
}

// ── Concierge Chat ──

export interface ChatMessage {
    id: string;
    threadId: string;
    senderId: string;
    senderType: 'patient' | 'ai' | 'coordinator';
    content: string;
    contentType: 'text' | 'document' | 'image' | 'system';
    timestamp: string;
    encrypted: boolean;
    read: boolean;
    metadata?: Record<string, string>;
}

export interface ChatThread {
    id: string;
    patientId: string;
    coordinatorId?: string;
    status: 'active' | 'waiting' | 'resolved';
    priority: 'standard' | 'high' | 'urgent';
    lastMessage?: ChatMessage;
    createdAt: string;
    updatedAt: string;
}

// ── Travel Dossier (Output) ──

export interface TravelDossier {
    id: string;
    patientId: string;
    status: TreatmentStatus;
    medicalAssessment: MedicalAssessmentData;
    destination: DestinationSelectionData;
    temporalPlan: TemporalPlanningData;
    mobilityPlan: MobilityMappingData;
    recoveryTimeline: RecoveryTimelineData;
    weatherForecasts: WeatherForecast[];
    visaRequirement: VisaRequirement;
    carbonFootprint: CarbonFootprint;
    currencyInfo: CurrencyConversion;
    packingList: PackingItem[];
    costBreakdown: CostBreakdown;
    generatedAt: string;
    expiresAt: string;
    digitalSignature?: string;
    shareableLink?: string;
}

// ── Wizard State ──

export interface WizardState {
    currentPhase: WizardPhase;
    completedPhases: WizardPhase[];
    medicalAssessment: Partial<MedicalAssessmentData>;
    destination: Partial<DestinationSelectionData>;
    temporalPlan: Partial<TemporalPlanningData>;
    mobilityPlan: Partial<MobilityMappingData>;
    recoveryTimeline: Partial<RecoveryTimelineData>;
    isSubmitting: boolean;
    errors: Record<string, string>;
}

export interface AccessibilityRequirements {
    wheelchairAccess: boolean;
    groundFloorOnly: boolean;
    elevatorRequired: boolean;
    wideDoorsRequired: boolean;
    medicalEquipmentSpace: boolean;
    specialBedding: boolean;
    nursingStation: boolean;
    airFiltration: boolean;
}

// ── Financial Snapshot (Cost Comparison Engine) ──

export interface CostLineItem {
    label: string;
    amount: number;
    category: 'procedure' | 'travel' | 'accommodation' | 'service' | 'hidden' | 'contingency';
}

export interface CostStack {
    label: string;
    currency: string;
    items: CostLineItem[];
    total: number;
}

export interface FinancialSavings {
    absolute: number;
    percentage: number;
    currency: string;
}

export interface FinancialSnapshot {
    homeCountry: string;
    procedureType: string;
    estimatedHomeCost: number;
    estimatedDestinationCost: number;
    currency: string;
    exchangeRate: number;
    exchangeRateTimestamp: string;
    pppMultiplier: number;
    savings: FinancialSavings;
    homeStack: CostStack;
    destinationStack: CostStack;
    contingencyRate: number;
    dataSource: 'live' | 'cached' | 'manual';
    calculatedAt: string;
}

export type FinancialLoadingState = 'idle' | 'loading' | 'success' | 'error';

export interface FinancialStoreState {
    snapshot: FinancialSnapshot | null;
    loadingState: FinancialLoadingState;
    error: string | null;
    lastFetchedAt: string | null;
}

// ── API Response Wrapper ──

export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    requestId?: string;
}
