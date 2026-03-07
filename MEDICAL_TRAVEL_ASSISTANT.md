# Medical Travel Assistant Documentation

## Overview

The **Medical Travel Assistant** is a premium AI-powered medical travel orchestration wizard for international patients seeking healthcare at AMC. It provides a white-glove, step-by-step interface for coordinating medical procedures, luxury accommodation, VIP transport, and personalized recovery planning.

---

## Architecture

### Domain Structure

```
src/
├── app/[locale]/(marketing)/medical-travel/
│   └── page.tsx                    # Main route entry point
├── components/medical-travel/
│   ├── MedicalTravelWidget.tsx     # Root container component
│   ├── WizardShell.tsx             # Wizard phase orchestrator
│   ├── WizardPhaseIndicator.tsx    # Phase navigation UI
│   ├── TravelDossier.tsx           # Final plan summary
│   ├── ConciergeChat.tsx           # AI chat support
│   ├── phases/                     # Phase-specific forms
│   │   ├── MedicalAssessmentPhase.tsx
│   │   ├── DestinationSelectionPhase.tsx
│   │   ├── TemporalPlanningPhase.tsx
│   │   ├── MobilityMappingPhase.tsx
│   │   └── RecoveryTimelinePhase.tsx
│   └── shared/                     # Reusable components
│       ├── GlassFormElements.tsx
│       └── PhaseLayout.tsx
├── domains/medical-travel/
│   ├── index.ts                    # Public API exports
│   ├── types/
│   │   └── index.ts                # Domain types & interfaces
│   ├── services/
│   │   └── index.ts                # Business logic & utilities
│   └── validation/
│       └── index.ts                # Input validation
└── stores/
    └── medicalTravelWizardStore.ts # Zustand state management
```

---

## Wizard Phases

The assistant guides patients through **5 sequential phases**:

### 1. Medical Assessment (`medical-assessment`)

- **Purpose**: Capture patient medical requirements
- **Fields**:
    - Primary procedure (taxonomy: name, category, complexity, duration)
    - Additional procedures
    - Medical history summary
    - Previous surgeries
    - Current symptoms/concerns
    - Urgency level (elective | semi-urgent | urgent)
    - Referring physician details (optional)

### 2. Destination Selection (`destination-selection`)

- **Purpose**: Select clinic and physician
- **Features**:
    - Searchable clinic directory
    - Clinic profiles with accreditations
    - Physician availability windows
    - Alternative clinic comparison
    - Partner clinic tiers (standard | premium | elite)

### 3. Temporal Planning (`temporal-planning`)

- **Purpose**: Schedule travel and treatment dates
- **Fields**:
    - Preferred arrival/departure dates
    - Pre-op days (consultation, assessments)
    - Post-op days (recovery before travel clearance)
    - Follow-up appointments
    - Flexible date ranges

### 4. Mobility Mapping (`mobility-mapping`)

- **Purpose**: Configure travel logistics
- **Fields**:
    - Flight class preference (business | first | private-jet)
    - Ground transport type (luxury-suv | luxury-sedan | wheelchair-accessible | medical-transport | helicopter)
    - Accessibility requirements
    - Medical clearance considerations
    - Privacy level (standard | enhanced | maximum-discretion)

### 5. Recovery Timeline (`recovery-timeline`)

- **Purpose**: Review post-operative plan
- **Features**:
    - Recovery phases with activities
    - Emergency contacts configuration
    - Warning signals education
    - Final dossier preview

---

## State Management

### Zustand Store: `medicalTravelWizardStore.ts`

```typescript
interface WizardState {
    currentPhase: WizardPhase; // Current active phase
    completedPhases: WizardPhase[]; // Completed phase history
    medicalAssessment: MedicalAssessmentData;
    destination: DestinationSelectionData;
    temporalPlan: TemporalPlanningData;
    mobilityPlan: MobilityMappingData;
    recoveryTimeline: RecoveryTimelineData;
    isSubmitting: boolean;
    errors: Record<string, string>;
}

interface WizardActions {
    setPhase: (phase: WizardPhase) => void;
    nextPhase: () => boolean; // Returns true if validation passed
    prevPhase: () => void;
    updatePhaseData: (phase: WizardPhase, data: Record<string, unknown>) => void;
    setErrors: (errors: Record<string, string>) => void;
    clearErrors: () => void;
    reset: () => void;
}
```

---

## Core Types

### Wizard Phases

```typescript
type WizardPhase =
    | 'medical-assessment'
    | 'destination-selection'
    | 'temporal-planning'
    | 'mobility-mapping'
    | 'recovery-timeline';
```

### Patient Profile

```typescript
interface PatientProfile {
    id: string;
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    nationality: string;
    passportNumber?: string;
    email: string;
    phone: string;
    emergencyContact: EmergencyContact;
    medicalRequirements: MedicalRequirements;
    mobilityClassification: MobilityClassification;
    privacyLevel: PrivacyLevel;
    preferredLanguages: string[];
    insuranceDetails?: InsuranceDetails;
}
```

### Mobility Classifications

```typescript
type MobilityClassification =
    | 'fully-mobile'
    | 'limited-mobility'
    | 'wheelchair-required'
    | 'stretcher-required'
    | 'post-surgical-restricted';
```

### Document Vault

```typescript
interface SecureDocument {
    id: string;
    patientId: string;
    type: 'pdf' | 'dicom' | 'image' | 'lab-report';
    encryptionStatus: 'encrypted' | 'processing';
    watermarked: boolean;
    scanStatus: 'pending' | 'clean' | 'quarantined';
}
```

---

## Services & Utilities

### Amadeus Sandbox Flight Integration

- **Server integration**: `src/server/integrations/amadeus/sandboxClient.ts`
- **API route**: `GET /api/medical-travel/flight-offers`
- **Dossier email route**: `POST /api/medical-travel/dossier/email`
- **Client service**: `fetchMedicalTravelFlightOffers` in `src/domains/medical-travel/services/amadeus.ts`
- **Required env vars**: `AMADEUS_CLIENT_ID`, `AMADEUS_CLIENT_SECRET`
- **Optional env vars**: `AMADEUS_AUTH_BASE_URL`, `AMADEUS_API_BASE_URL`
- **Sandbox docs**: https://developers.amadeus.com/self-service/category/flights/api-doc/flight-offers-search

#### Required setup checklist

1. Create an Amadeus Self-Service sandbox application and copy the sandbox `Client ID` and `Client Secret`.
2. Add the credentials to server-side environment variables in local development (`.env.local`) and in hosting provider project settings.
3. Keep `AMADEUS_AUTH_BASE_URL` and `AMADEUS_API_BASE_URL` pointed at `https://test.api.amadeus.com` unless a different sandbox endpoint is explicitly required.
4. Restart the Next.js server after updating environment variables.
5. Verify the route returns `200` with live sandbox data:

```http
GET /api/medical-travel/flight-offers?originLocationCode=LHR&destinationLocationCode=WAW&departureDate=2026-04-12&adults=1&travelClass=BUSINESS&max=5
```

If credentials are missing, the route returns `503` with a `missingEnvironmentVariables` array so the UI and operators can identify the incomplete setup quickly.

#### Example request

```http
GET /api/medical-travel/flight-offers?originLocationCode=LHR&destinationLocationCode=WAW&departureDate=2026-04-12&adults=1&travelClass=BUSINESS&max=5
```

### Google Maps Route Estimate Integration

- **Server integration**: `src/server/integrations/google-maps/client.ts`
- **API route**: `GET /api/medical-travel/maps/route-estimate`
- **Street View route**: `GET /api/medical-travel/maps/street-view`
- **Client service**: `fetchMedicalTravelRouteEstimate` in `src/domains/medical-travel/services/googleMaps.ts`
- **Required env var**: `GOOGLE_MAPS_API_KEY`
- **UI integration**: live transfer map iframe + persisted route estimate in `MobilityMappingPhase`
- **Safety buffering**: adds mobility-based buffer (`standard`, `limited-mobility`, `wheelchair-required`, `medical-assisted`)
- **Route visualization**: Directions API steps + Google Maps directions handoff URL
- **Destination airport handling**: auto-selected from clinic city profile (simplified, read-only in UI)

#### Example request

```http
GET /api/medical-travel/maps/route-estimate?origin=SZZ%20airport&destination=Szczecin%2C%20Poland
```

```http
GET /api/medical-travel/maps/street-view?location=Szczecin%2C%20Poland
```

### Cost Calculation

```typescript
calculateCostBreakdown(
  medicalCost: number,
  flightCost: number,
  hotelCost: number,
  transportCost: number,
  visaCost: number,
  insuranceCost: number,
  conciergeCost: number,
  offsetCost: number,
  currency: string,
  localCurrency: string,
  exchangeRate: number
): CostBreakdown
```

### Carbon Footprint Estimation

```typescript
estimateCarbonFootprint(
  flightDistanceKm: number,
  hotelNights: number,
  groundTransportKm: number
): CarbonFootprint
```

### Packing List Generation

```typescript
generatePackingList(
  procedureCategory: string,
  climate: 'tropical' | 'temperate' | 'cold' | 'arid',
  recoveryDays: number,
  mobilityClass: string
): PackingItem[]
```

---

## Components

### MedicalTravelWidget

Root container that conditionally renders either:

- `WizardShell` — when dossier not ready
- `TravelDossier` — when all 5 phases completed

### WizardShell

Orchestrates phase rendering with:

- Phase indicator navigation
- Animated transitions between phases
- Loading overlay during submission

### Phase Components

Each phase implements:

- Form inputs via `GlassFormElements`
- Validation integration
- Navigation (Next/Back buttons)
- Phase-specific data binding to store

### ConciergeChat

Floating AI chat interface:

- End-to-end encrypted messaging
- Simulated AI responses (keyword-based)
- Collapsible/minimizable UI
- Quick escalation to human coordinator

### TravelDossier

Final summary view with sections:

- Medical summary
- Destination details
- Schedule & timeline
- Flight recommendations
- Accommodation
- Ground transport
- Carbon footprint
- Budget breakdown
- Packing list

---

## Validation

Per-phase validation with `validatePhase(phase, data)`:

| Phase                 | Validation Rules                                   |
| --------------------- | -------------------------------------------------- |
| medical-assessment    | Primary procedure required, urgency level required |
| destination-selection | Clinic selection required                          |
| temporal-planning     | Arrival/departure dates required                   |
| mobility-mapping      | Transport preferences required                     |
| recovery-timeline     | Emergency contacts required                        |

---

## i18n Keys

Namespace: `medicalTravel`

### Structure

```json
{
  "medicalTravel": {
    "hero": { "tag", "title", "subtitle" },
    "phases": {
      "medical-assessment": { "title", "short", "subtitle" },
      "destination-selection": { "title", "short", "subtitle" },
      "temporal-planning": { "title", "short", "subtitle" },
      "mobility-mapping": { "title", "short", "subtitle" },
      "recovery-timeline": { "title", "short", "subtitle" }
    },
    "fields": { /* form field labels */ },
    "labels": { /* UI labels */ },
    "chat": { "title", "encrypted", "placeholder" },
    "dossier": { "title", "sections", /* ... */ },
    "wizard": { "next", "back", "completed", "current" }
  }
}
```

---

## Routing

- **URL**: `/{locale}/medical-travel`
- **SEO**: Pre-rendered with medical travel keywords
- **Metadata**: International Medical Travel Concierge title

---

## Security & Privacy

- AES-256 encryption for medical data
- HIPAA and GDPR compliance
- End-to-end encrypted chat
- Watermarked documents
- Privacy levels (standard | enhanced | maximum-discretion)
- Secure document vault with virus scanning

---

## Dependencies

- **State**: Zustand (`@/stores/medicalTravelWizardStore`)
- **Animation**: Framer Motion
- **Icons**: Lucide React
- **i18n**: react-i18next
- **Forms**: Custom glassmorphism components

---

## Future Enhancements

Potential areas for expansion:

- Real-time hotel API integration
- Live physician calendar availability
- AI-powered procedure recommendations
- Document upload to secure vault
- Payment processing integration
- Mobile app companion
- Multi-patient family coordination
- Insurance pre-authorization API
- Post-op telemedicine integration

---

## File References

| File                                                    | Purpose                        |
| ------------------------------------------------------- | ------------------------------ |
| `src/app/[locale]/(marketing)/medical-travel/page.tsx`  | Route entry                    |
| `src/components/medical-travel/MedicalTravelWidget.tsx` | Root component                 |
| `src/components/medical-travel/WizardShell.tsx`         | Phase orchestrator             |
| `src/stores/medicalTravelWizardStore.ts`                | State management               |
| `src/domains/medical-travel/types/index.ts`             | Type definitions               |
| `src/domains/medical-travel/services/index.ts`          | Business logic                 |
| `src/domains/medical-travel/validation/index.ts`        | Validation rules               |
| `src/components/medical-travel/ConciergeChat.tsx`       | AI chat                        |
| `src/components/medical-travel/TravelDossier.tsx`       | Dossier view                   |
| `src/i18n/locales/en.json`                              | Translations (lines 1020-1200) |
