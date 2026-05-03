# AMC API Knowledge Graph Report

## Overview

**Nodes:** 104 | **Edges:** 78 | **Hyperedges:** 9

---

## God Nodes (Most Connected Concepts)

1. **proceduresService** - Central hub for all procedure operations (15+ connections)
2. **dbDrizzle** - Database layer used by all repositories (7 connections)
3. **cacheFetch** - Cache layer used by read-heavy routes (2 connections)
4. **proceduresController** - Primary route handler for procedures (5 connections)
5. **adminApiService** - Main admin API client (contains 12 modules)
6. **priceListOrchestratorService** - Price caching orchestration (4 connections)
7. **localSeoGenerationService** - Location-based SEO operations (3 connections)

---

## Architecture Layers (9 Communities)

### Community 0: Controllers (Pink)
| Node | Degree | Purpose |
|------|--------|---------|
| proceduresController | 8 | All procedure CRUD + price list |
| authController | 4 | Login, logout, token refresh |
| bookingController | 4 | Appointment management |
| staffController | 4 | Doctor/team management |
| newsController | 3 | Content management |
| patientController | 3 | Patient record access |
| exchangeRatesController | 2 | Currency rates |
| procedureDoctorPricesController | 2 | Doctor-specific pricing |
| procedureMediaController | 1 | Media uploads |
| servicesController | 1 | Services CRUD |
| currencyPreferenceController | 1 | User currency prefs |

### Community 1: Services (Blue)
| Node | Degree | Purpose |
|------|--------|---------|
| proceduresService | 15 | Core procedure logic |
| authService | 6 | Authentication + auth core |
| priceListOrchestratorService | 4 | TIER 1/2/3 caching |
| staffService | 4 | Staff operations |
| bookingService | 4 | Booking logic |
| exchangeRatesService | 3 | NBP rates |
| localSeoGenerationService | 3 | Location SEO |
| patientService | 2 | Patient CRUD |
| newsService | 2 | News CRUD |
| priceManagementService | 2 | Admin pricing CRUD |
| procedureDoctorPricesService | 2 | Doctor price overrides |
| locationAiContentService | 1 | AI content generation |
| imageUploadProcessingService | 2 | Media processing |
| priceAuditService | 1 | Audit logging |

### Community 2: Repositories (Green)
| Node | Degree | Purpose |
|------|--------|---------|
| proceduresRepository | 3 | Procedure Drizzle queries |
| staffRepository | 2 | Staff Drizzle queries |
| bookingRepository | 2 | Booking Drizzle queries |
| newsRepository | 1 | News Drizzle queries |
| priceCatalogRepository | 3 | Price catalog queries |
| procedureDoctorPricesRepository | 1 | Doctor prices queries |
| crudFactory | 1 | Generic CRUD factory |

### Community 3: API Routes (Yellow)
**27 Route Handlers:**
- GET/POST /api/procedures
- GET/PUT/DELETE /api/procedures/[slugOrId]
- GET /api/procedures/price-list (+ /updates, /search)
- POST /api/procedures/bulk, /reorder
- GET/POST /api/staff
- GET/POST /api/bookings
- GET/POST /api/patients
- GET/POST /api/locations
- GET/POST /api/exchange-rates
- GET /api/health, /health/ready
- GET /api/sitemap/index, /procedures, /staff, /news
- POST /api/contact
- POST /api/medical-travel/dossier/email

### Community 4: Admin API (Purple)
**12 Modules:**
- adminApiProcedures - Procedure management
- adminApiStaff - Staff management
- adminApiNews - News management
- adminApiBookings - Booking management
- adminApiPricing - Price management
- adminApiSeo - SEO operations
- adminApiGallery - Gallery management
- adminApiLocations - Location management
- adminApiClients - Client management
- adminApiAnalytics - Analytics data
- adminApiContent - Content management
- adminApiService - Main client wrapper

### Community 5: Auth Middleware (Cyan)
- verifyTokenFromRequest() - JWT verification
- requireServicesManage() - Service management permission
- authorize() - Generic authorization
- adminAuth() - Admin-only access
- authCoreTokens - JWT token handling
- authCorePasswords - Password hashing/verification
- authCoreWebauthn - WebAuthn 2FA

### Community 6: Database (Orange)
- dbDrizzle - Drizzle ORM instance
- procedures table
- staff table
- bookings table
- price_catalog_entries table
- locations table
- content_locations table

### Community 7: Cache Layer (Lime)
- cacheFetch() - Distributed cache read
- buildCacheKey() - Cache key generation
- invalidateProceduresContent() - Cache invalidation
- CACHE_TTL - TTL constants

### Community 8: Validators (Magenta)
- proceduresValidators - Procedure schemas
- authValidators - Auth schemas
- bookingValidators - Booking schemas
- securityValidators - XSS, prompt injection
- ZodError - Validation error type

### Community 9: Error Handling (Red)
- handleError() - Server-side error handler
- handleControllerError() - Route-level error handler

---

## Data Flow Patterns

### Read Flow (Price List)
```
GET /api/procedures/price-list
    ↓
cacheFetch (check TIER 1/2/3)
    ↓ (cache miss)
priceListOrchestratorService
    ↓
priceCatalogRepository
    ↓
dbDrizzle
    ↓
price_catalog_entries
```

### Write Flow (Create Procedure)
```
POST /api/procedures
    ↓ (auth)
requireServicesManage
    ↓
proceduresValidators (Zod)
    ↓ (validated)
proceduresService
    ↓
proceduresRepository
    ↓
dbDrizzle
    ↓
procedures
    ↓
invalidateProceduresContent (cache)
```

### Admin API Flow
```
AdminApiService (client)
    ↓ (contains)
adminApiProcedures, adminApiStaff, etc.
    ↓ (wraps)
proceduresService, staffService, etc.
    ↓
repositories → dbDrizzle
```

---

## Key Cross-Layer Connections

| Route | → Controller | → Service | → Repository | → DB |
|-------|-------------|-----------|--------------|-----|
| GET /api/procedures | proceduresController | proceduresService | proceduresRepository | procedures table |
| POST /api/staff | staffController | staffService | staffRepository | staff table |
| GET /api/price-list | proceduresController | priceListOrchestratorService | priceCatalogRepository | price_catalog_entries |
| POST /api/locations | localSeoGenerationService | localSeoGenerationService | - | locations table |

---

## 9 Logical Hyperedges

1. **API Controllers** - 11 controllers (procedures, auth, booking, staff, news, patient, services, exchangeRates, procedureMedia, procedureDoctorPrices, currencyPreference)

2. **Business Logic Services** - 14 services (procedures, auth, booking, staff, news, patient, priceManagement, priceListOrchestrator, exchangeRates, procedureDoctorPrices, localSeoGeneration, locationAiContent, imageUploadProcessing, priceAudit)

3. **Data Access Layer** - 7 repositories (procedures, staff, booking, news, priceCatalog, procedureDoctorPrices, crudFactory)

4. **API Routes** - 20 route handlers (procedures, staff, bookings, patients, locations, exchange-rates, health, sitemap, contact, medical-travel)

5. **Admin API Modules** - 12 modules (procedures, staff, news, bookings, pricing, seo, gallery, locations, clients, analytics, content, main service)

6. **Auth Middleware** - 7 components (verifyTokenFromRequest, requireServicesManage, authorize, adminAuth, authCoreTokens, authCorePasswords, authCoreWebauthn)

7. **Database Layer** - 7 tables (dbDrizzle instance, procedures, staff, bookings, price_catalog_entries, locations, content_locations)

8. **Cache Layer** - 4 components (cacheFetch, buildCacheKey, invalidateProceduresContent, CACHE_TTL)

9. **Validators** - 5 components (proceduresValidators, authValidators, bookingValidators, securityValidators, ZodError)

---

## Files Analyzed

| File | Lines | Purpose |
|------|-------|---------|
| src/server/controllers/procedures.ts | 2425 | Procedure HTTP handlers |
| src/server/controllers/auth.ts | - | Auth endpoints |
| src/server/controllers/booking.ts | - | Booking endpoints |
| src/server/controllers/staff.ts | - | Staff endpoints |
| src/server/controllers/news.ts | - | News endpoints |
| src/server/services/proceduresService.ts | - | Procedure business logic |
| src/server/services/authService.ts | - | Auth logic |
| src/server/services/priceListOrchestratorService.ts | - | Price caching |
| src/server/repositories/procedures.repository.ts | - | Procedure DB queries |
| src/server/validators/procedures.ts | - | Procedure Zod schemas |
| src/app/api/procedures/route.ts | - | Procedure routes |
| src/app/api/procedures/price-list/route.ts | - | Price list routes |
| src/app/api/staff/route.ts | - | Staff routes |
| src/app/api/bookings/route.ts | - | Booking routes |
| src/app/api/locations/route.ts | - | Location routes |
| src/app/api/_lib/authorize.ts | - | Auth middleware |
| src/services/adminApi/index.ts | - | Admin API client |
| src/services/adminApi/modules/*.ts | - | Admin API modules |
| src/lib/cache/distributed.ts | - | Cache utilities |
| src/lib/cache/invalidation.ts | - | Cache invalidation |
| src/db/drizzle.ts | - | Drizzle ORM |
| src/db/schema.ts | - | Database schema |

---

## Surprising Discoveries

1. **Cache-Price Coupling**: Price list routes are the only routes using TIER 1/2/3 cache explicitly - other routes use basic cacheFetch

2. **Admin API Service Wrapper Pattern**: Each admin API module wraps a service, creating a consistent client interface - 12 modules wrap 12 services

3. **Controller Delegation**: Controllers do minimal work - they just validate and delegate to services. All business logic is in services.

4. **Location SEO Independence**: locations routes go directly to localSeoGenerationService (not via controller), bypassing the usual controller->service pattern

5. **Image Processing Centralization**: Both procedures and procedureMedia controllers use the same imageUploadProcessingService - centralized media handling

6. **Auth Core Separation**: authService uses three separate auth core modules (tokens, passwords, webauthn) - modular auth architecture

7. **No Direct Route→Repository**: All data access goes through services - strict layered architecture enforced