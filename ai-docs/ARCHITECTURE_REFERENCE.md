# AMC Platform - Comprehensive Architecture Reference

**Version**: 2026.03.04  
**Framework**: Next.js 15.5.4 + React 19.2.4  
**Architecture**: App Router with Server Components  
**Last Updated**: 2026-03-04

---

## Table of Contents

1. [Technology Stack Overview](#technology-stack-overview)
2. [App Router Architecture](#app-router-architecture)
3. [Server vs Client Component Boundaries](#server-vs-client-component-boundaries)
4. [Dynamic Import Strategies & SSR](#dynamic-import-strategies--ssr)
5. [Internationalization (i18n)](#internationalization-i18n)
6. [File Organization Standards](#file-organization-standards)
7. [Admin Dashboard Architecture](#admin-dashboard-architecture)
8. [Database & ORM Configuration](#database--orm-configuration)
9. [API Routing Conventions](#api-routing-conventions)
10. [Component Hierarchy](#component-hierarchy)
11. [Build & Development Tooling](#build--development-tooling)
12. [Environment Configuration](#environment-configuration)
13. [Security & Middleware](#security--middleware)
14. [Performance Optimizations](#performance-optimizations)

---

## Technology Stack Overview

### Core Runtime

| Package      | Version | Purpose                         |
| ------------ | ------- | ------------------------------- |
| `next`       | 15.5.4  | React framework with App Router |
| `react`      | 19.2.4  | UI library                      |
| `react-dom`  | 19.2.4  | DOM renderer                    |
| `typescript` | 5.9.3   | Type system (strict mode)       |

### State Management

| Package                 | Version | Purpose                      |
| ----------------------- | ------- | ---------------------------- |
| `@tanstack/react-query` | 5.90.20 | Server state synchronization |
| `zustand`               | 5.0.11  | Client state management      |
| `react-hook-form`       | 7.71.2  | Form state management        |

### Internationalization

| Package         | Version | Purpose                       |
| --------------- | ------- | ----------------------------- |
| `next-intl`     | 4.8.3   | Locale routing & translations |
| `i18next`       | 25.8.0  | Core i18n library             |
| `react-i18next` | 16.5.4  | React i18n integration        |

### UI & Styling

| Package         | Version | Purpose                  |
| --------------- | ------- | ------------------------ |
| `tailwindcss`   | 3.4.19  | Utility-first CSS        |
| `framer-motion` | 12.29.2 | Animations & transitions |
| `lucide-react`  | 0.574.0 | Icon library             |

### 3D & Effects

| Package              | Version        | Purpose                 |
| -------------------- | -------------- | ----------------------- |
| `three`              | 0.170.0        | 3D library              |
| `@react-three/fiber` | 10.0.0-alpha.2 | React Three.js renderer |
| `@react-three/drei`  | 10.7.7         | Three.js helpers        |

### Database & Backend

| Package                    | Version | Purpose                     |
| -------------------------- | ------- | --------------------------- |
| `drizzle-orm`              | 0.45.1  | Type-safe SQL query builder |
| `drizzle-kit`              | 0.31.9  | Database migrations         |
| `pg`                       | 8.18.0  | PostgreSQL client           |
| `@neondatabase/serverless` | 1.0.2   | Neon serverless driver      |

### Authentication & Security

| Package        | Version | Purpose           |
| -------------- | ------- | ----------------- |
| `jsonwebtoken` | 9.0.2   | JWT handling      |
| `bcryptjs`     | 3.0.3   | Password hashing  |
| `zod`          | 4.3.6   | Schema validation |
| `dompurify`    | 3.3.1   | XSS prevention    |

### Payments

| Package                   | Version | Purpose                 |
| ------------------------- | ------- | ----------------------- |
| `stripe`                  | 16.12.0 | Payment processing      |
| `@stripe/react-stripe-js` | 2.8.0   | Stripe React components |
| `@stripe/stripe-js`       | 4.5.0   | Stripe.js loader        |

### Testing

| Package                  | Version | Purpose                 |
| ------------------------ | ------- | ----------------------- |
| `vitest`                 | 4.0.18  | Unit testing            |
| `@playwright/test`       | 1.58.2  | E2E testing             |
| `@testing-library/react` | 16.3.2  | React testing utilities |

### Development Tools

| Package                 | Version | Purpose                 |
| ----------------------- | ------- | ----------------------- |
| `eslint`                | 9.39.2  | Linting                 |
| `prettier`              | 3.4.2   | Code formatting         |
| `@next/bundle-analyzer` | 16.1.6  | Bundle analysis         |
| `storybook`             | 10.2.3  | Component documentation |

---

## App Router Architecture

### Route Structure

```
src/app/
├── layout.tsx                    # Root layout (Server Component)
├── page.tsx                      # Root page (redirects to /pl)
├── i18n/
│   ├── routing.ts               # Locale routing configuration
│   └── request.ts               # Message loading
├── providers/
│   └── index.tsx                # Client providers wrapper
├── components/
│   └── CookieConsentWrapper.tsx # Analytics consent
└── [locale]/                    # Locale-specific routes
    ├── layout.tsx               # Locale layout with i18n provider
    ├── (marketing)/             # Marketing route group
    │   ├── layout.tsx           # Marketing shell layout
    │   ├── page.tsx             # Home page with dynamic imports
    │   ├── _shell.tsx           # Marketing shell component
    │   ├── zabiegi/             # Procedures
    │   ├── zespol/              # Team
    │   ├── aktualnosci/         # News
    │   ├── dla-pacjentow/       # Patient info
    │   ├── cennik/              # Pricing
    │   ├── galeria/             # Gallery
    │   ├── kontakt/             # Contact
    │   └── rezerwacja/          # Booking
    └── (admin)/                 # Admin route group
        ├── layout.tsx           # Admin layout
        ├── login/page.tsx       # Admin login
        └── dashboard/           # Admin dashboard
```

### Route Group Pattern

The application uses Next.js Route Groups to organize related pages:

- **`(marketing)`** - Public-facing marketing pages with transparent header and glassmorphism design
- **`(admin)`** - Protected administrative interface with different layout

### Parallel Routes

The marketing layout supports parallel routes for modals:

```tsx
// src/app/[locale]/(marketing)/layout.tsx
export default async function MarketingLayout({
    children,
    modal, // Parallel route slot
}: {
    children: React.ReactNode;
    modal: React.ReactNode;
}) {
    return (
        <div className="min-h-screen">
            <LandingHeader />
            <main>{children}</main>
            {modal} {/* Renders @modal slot */}
            <Footer />
        </div>
    );
}
```

---

## Server vs Client Component Boundaries

### Server Components (Default)

Server Components are used by default and run exclusively on the server:

```tsx
// Server Component Example - src/app/[locale]/(marketing)/page.tsx
import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import Hero from '@/components/Hero'; // Server Component

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    return generatePageMetadata({
        /* ... */
    });
}

export default function HomePage() {
    return (
        <div>
            <Hero /> {/* Server Component */}
        </div>
    );
}
```

**Characteristics:**

- No `'use client'` directive
- Can access server-only APIs (database, file system)
- Can be async
- Cannot use React hooks or browser APIs
- Smaller bundle size (no client JS)

### Client Components

Client Components are explicitly marked and run in the browser:

```tsx
// Client Component Example - src/components/Partners.tsx
'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { useTranslation } from 'react-i18next';

export default function Partners() {
    const { t } = useTranslation();
    const sectionRef = useRef<HTMLElement>(null);
    const isInView = useInView(sectionRef, { once: true, amount: 0.2 });

    return <section ref={sectionRef}>{/* Interactive content */}</section>;
}
```

**Characteristics:**

- Must include `'use client'` directive
- Can use React hooks and browser APIs
- Cannot access server-only resources directly
- Included in client bundle

### When to Use Each

| Use Case                               | Component Type | Reason                               |
| -------------------------------------- | -------------- | ------------------------------------ |
| Static content, SEO metadata           | Server         | Better performance, SEO              |
| Database queries                       | Server         | Secure, no API layer needed          |
| Form validation (server-side)          | Server         | Secure processing                    |
| Interactive UI (animations, clicks)    | Client         | Needs browser APIs                   |
| Browser-only APIs (localStorage, etc.) | Client         | Not available on server              |
| Custom hooks                           | Client         | Hooks only work in client components |
| Third-party React components           | Client         | Usually require client context       |

---

## Dynamic Import Strategies & SSR

### Basic Dynamic Import Pattern

```tsx
// src/app/[locale]/(marketing)/page.tsx
import dynamic from 'next/dynamic';

// Dynamic import with SSR disabled (client-only)
const Partners = dynamic(() => import('@/components/Partners'));

// Dynamic import with SSR enabled (server + client)
const AboutSection = dynamic(() => import('@/components/AboutSection'), {
    ssr: true,
});

// Dynamic import with loading placeholder
const FeaturedGallery = dynamic(() => import('@/components/FeaturedGallery'), {
    loading: () => <GallerySkeleton />,
});
```

### Deferred Loading Pattern

The `DeferredHomeSections` component demonstrates advanced deferred loading:

```tsx
// src/components/DeferredHomeSections.tsx
'use client';

import dynamic from 'next/dynamic';

const FeaturedProcedures = dynamic(() => import('@/components/FeaturedProcedures'), {
    ssr: false,
    loading: () => null,
});

const News = dynamic(() => import('@/components/News'), {
    ssr: false,
    loading: () => null,
});

const Testimonials = dynamic(() => import('@/components/Testimonials'), {
    ssr: false,
    loading: () => null,
});

export default function DeferredHomeSections() {
    const [showProcedures, setShowProcedures] = useState(false);
    const [showNews, setShowNews] = useState(false);
    const [showTestimonials, setShowTestimonials] = useState(false);

    useEffect(() => {
        // Use requestIdleCallback for non-critical content
        if ('requestIdleCallback' in window) {
            const idleId = window.requestIdleCallback(
                () => {
                    setShowProcedures(true);
                    setTimeout(() => setShowNews(true), 250);
                    setTimeout(() => setShowTestimonials(true), 500);
                },
                { timeout: 2000 }
            );

            return () => window.cancelIdleCallback(idleId);
        }
    }, []);

    return (
        <>
            {showProcedures && <FeaturedProcedures />}
            {showNews && <News />}
            {showTestimonials && <Testimonials />}
        </>
    );
}
```

### SSR Configuration Options

| Option                | Value     | Behavior                                             |
| --------------------- | --------- | ---------------------------------------------------- |
| `ssr: true` (default) | undefined | Component pre-rendered on server, hydrated on client |
| `ssr: false`          | boolean   | Component only rendered on client, no server HTML    |
| `loading`             | Component | Placeholder shown while loading                      |

### Best Practices

1. **Use `ssr: false`** for:
    - Components using browser-only APIs
    - Heavy 3D/Canvas components
    - Components with heavy client-side dependencies
    - Below-the-fold content

2. **Use default (ssr: true)** for:
    - SEO-critical content
    - Above-the-fold content
    - Components that benefit from server rendering

3. **Use loading placeholders** for:
    - Better perceived performance
    - Preventing layout shift
    - Maintaining scroll position

---

## Internationalization (i18n)

### Locale Configuration

```typescript
// src/app/i18n/routing.ts
import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
    locales: ['pl', 'en', 'de'],
    defaultLocale: 'pl',
    localePrefix: 'always', // Always show /pl, /en, /de
    pathnames: {
        '/aktualnosci': '/news',
        '/aktualnosci/[slug]': '/news/[slug]',
        '/zabiegi': '/procedures',
        '/zabiegi/[slug]': '/procedures/[slug]',
        '/dla-pacjentow': '/patients',
        '/zespol': '/team',
    },
});
```

### Message Loading

```typescript
// src/app/i18n/request.ts
import { getRequestConfig } from 'next-intl/server';
import { routing } from './routing';

export default getRequestConfig(async ({ requestLocale }) => {
    const requested = await requestLocale;
    const locale =
        requested && routing.locales.includes(requested as 'pl' | 'en' | 'de')
            ? requested
            : routing.defaultLocale;

    return {
        locale,
        messages: (await import(`../../i18n/locales/${locale}.json`)).default,
    };
});
```

### Middleware Integration

```typescript
// middleware.ts
import createMiddleware from 'next-intl/middleware';
import { routing } from './src/app/i18n/routing';

const intlMiddleware = createMiddleware(routing);

export default function middleware(request: NextRequest) {
    // Handle locale routing
    return intlMiddleware(request);
}

export const config = {
    matcher: ['/((?!api|_next|.*\\..*).*)'],
};
```

### Usage Patterns

**Server Components:**

```tsx
import { getTranslations } from 'next-intl/server';

export default async function Page() {
    const t = await getTranslations('HomePage');
    return <h1>{t('title')}</h1>;
}
```

**Client Components:**

```tsx
'use client';

import { useTranslations } from 'next-intl';

export default function Component() {
    const t = useTranslations('HomePage');
    return <h1>{t('title')}</h1>;
}
```

---

## File Organization Standards

### Directory Structure

```
src/
├── app/                          # Next.js App Router
│   ├── [locale]/                # Locale-specific routes
│   │   ├── (marketing)/         # Marketing route group
│   │   │   ├── page.tsx         # Home page
│   │   │   ├── layout.tsx       # Marketing layout
│   │   │   ├── _shell.tsx       # Shell component
│   │   │   └── [routes]/        # Other marketing routes
│   │   └── (admin)/             # Admin route group
│   │       ├── login/
│   │       └── dashboard/
│   ├── api/                     # API routes
│   ├── i18n/                    # i18n configuration
│   ├── providers/               # React providers
│   └── components/              # App-level components
├── components/                  # Shared components
│   ├── admin/                   # Admin-specific components
│   ├── booking/                 # Booking flow components
│   ├── 3d/                      # Three.js components
│   ├── effects/                 # Visual effects
│   ├── icons/                   # Custom icons
│   ├── images/                  # Image components
│   ├── loading/                 # Loading states
│   ├── motion/                  # Animation components
│   ├── shared/                  # Shared primitives
│   └── OurCenter/               # Feature-specific
├── contexts/                    # React contexts
├── db/                          # Database
│   ├── schema.ts               # Drizzle schema
│   └── drizzle.ts              # Database connection
├── domains/                     # Domain modules
│   ├── auth/
│   ├── booking/
│   ├── payments/
│   └── procedures/
├── hooks/                       # Custom React hooks
├── i18n/                        # Translation files
│   └── locales/
│       ├── pl.json
│       ├── en.json
│       └── de.json
├── lib/                         # Utilities
│   ├── cache/                   # Caching utilities
│   ├── cookies/                 # Cookie handling
│   ├── performance/             # Performance monitoring
│   └── *.ts                     # Feature utilities
├── server/                      # Server-side logic
│   ├── controllers/             # API controllers
│   ├── services/                # Business services
│   └── repositories/            # Data access
├── stores/                      # Zustand stores
├── types/                       # TypeScript types
└── workers/                     # Web Workers
```

### Naming Conventions

| Type             | Convention                  | Example                                |
| ---------------- | --------------------------- | -------------------------------------- |
| Components       | PascalCase                  | `Partners.tsx`, `HeroSection.tsx`      |
| Hooks            | camelCase with `use` prefix | `useFocusTrap.ts`, `useDebounce.ts`    |
| Utilities        | camelCase                   | `generateMetadata.ts`, `formatDate.ts` |
| Constants        | UPPER_SNAKE_CASE            | `CACHE_TTL`, `MAX_UPLOAD_SIZE`         |
| Types/Interfaces | PascalCase                  | `BookingStatus`, `ProcedureData`       |
| API Routes       | lowercase                   | `route.ts` in folder like `bookings/`  |
| CSS Modules      | kebab-case                  | `globals.css`, `glassmorphism.css`     |

### File Organization Rules

1. **Co-location**: Keep related files close

    ```
    components/
    └── booking/
        ├── ServiceStep.tsx
        ├── DateTimeStep.tsx
        ├── PaymentStep.tsx
        └── types.ts
    ```

2. **Index exports**: Use barrel exports for clean imports

    ```typescript
    // components/shared/index.ts
    export { GlassPanel } from './GlassPanel';
    export { Modal } from './Modal';
    export { Divider } from './Divider';
    ```

3. **Route grouping**: Use parentheses for organization
    ```
    app/[locale]/(marketing)/   # Public pages
    app/[locale]/(admin)/       # Admin pages
    ```

---

## Admin Dashboard Architecture

### Route Structure

```
src/app/[locale]/(admin)/
├── layout.tsx                  # Admin layout with SEO schema
├── login/
│   └── page.tsx               # Admin login page
└── dashboard/
    ├── page.tsx               # Main dashboard
    ├── @modal/                # Modal parallel route
    │   └── (.)zabiegi/        # Procedure modal
    ├── zabiegi/               # Procedures management
    ├── zespol/                # Staff management
    ├── cennik/                # Pricing management
    ├── galeria/               # Gallery management
    ├── aktualnosci/           # News management
    ├── rezerwacje/            # Booking management
    ├── pacjenci/              # Patient management
    ├── chatbot/               # Chatbot configuration
    └── ustawienia/            # Settings
```

### Admin Layout

```tsx
// src/app/[locale]/(admin)/layout.tsx
import { buildAdminSeoSchema } from '@/lib/adminSeoSchema';

export default async function AdminLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    const schema = buildAdminSeoSchema({
        locale,
        pagePath: '/admin',
        pageName: 'AMC Admin Workspace',
        includeSeoSettings: true,
    });

    return (
        <div className="min-h-screen bg-gray-100">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
            />
            {children}
        </div>
    );
}
```

### Authentication Flow

1. **Middleware protection** (`middleware.ts`):
    - JWT validation for admin routes
    - Redirect to login if unauthorized
    - Path pattern: `/admin(/*)?`

2. **Login process**:
    - Credentials submitted to `/api/auth/login`
    - JWT token returned on success
    - Token stored in HTTP-only cookie

3. **Session validation**:
    - Middleware validates JWT on each request
    - Token includes user role and permissions
    - Admin role required for dashboard access

### Key Admin Components

| Component              | File                                              | Purpose              |
| ---------------------- | ------------------------------------------------- | -------------------- |
| AdminDashboard         | `src/components/admin/AdminDashboard.tsx`         | Main dashboard shell |
| Dashboard              | `src/components/admin/Dashboard.tsx`              | Dashboard content    |
| BookingManager         | `src/components/admin/BookingManager.tsx`         | Booking management   |
| StaffManager           | `src/components/admin/StaffManager.tsx`           | Staff CRUD           |
| ProceduresManager      | `src/components/admin/ProceduresManager.tsx`      | Procedure CRUD       |
| ProcedureEditor        | `src/components/admin/ProcedureEditor.tsx`        | Procedure editing    |
| NewsManager            | `src/components/admin/NewsManager.tsx`            | News management      |
| GallerySectionsManager | `src/components/admin/GallerySectionsManager.tsx` | Gallery management   |
| PatientContentManager  | `src/components/admin/PatientContentManager.tsx`  | Patient content      |
| ChatbotManager         | `src/components/admin/ChatbotManager.tsx`         | Chatbot config       |
| ProcedureSeoFields     | `src/components/admin/ProcedureSeoFields.tsx`     | SEO configuration    |
| StaffSeoFields         | `src/components/admin/StaffSeoFields.tsx`         | Staff SEO            |
| TranslationTabs        | `src/components/admin/TranslationTabs.tsx`        | i18n management      |

---

## Database & ORM Configuration

### Drizzle Schema Structure

```typescript
// src/db/schema.ts
import {
    pgTable,
    serial,
    text,
    integer,
    timestamp,
    decimal,
    json,
    index,
    uniqueIndex,
    varchar,
    pgEnum,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const bookingStatusEnum = pgEnum('booking_status', [
    'pending',
    'confirmed',
    'completed',
    'cancelled',
    'no-show',
]);

export const paymentStatusEnum = pgEnum('payment_status', ['unpaid', 'paid', 'refunded', 'failed']);

export const locationTypeEnum = pgEnum('location_type', [
    'city',
    'region',
    'country',
    'metro_area',
    'district',
]);

// Tables with indexes
export const staff = pgTable(
    'staff',
    {
        id: serial('id').primaryKey(),
        name: text('name').notNull(),
        slug: text('slug'),
        seoTitle: text('seo_title'),
        seoDescription: text('seo_description'),
        // ... more fields
    },
    (table) => ({
        slugIdx: uniqueIndex('staff_slug_idx').on(table.slug),
        activeIdx: index('staff_active_idx').on(table.isActive),
    })
);

export const procedures = pgTable(
    'procedures',
    {
        id: serial('id').primaryKey(),
        name: text('name').notNull(),
        slug: text('slug').notNull(),
        seoTitle: text('seo_title'),
        seoDescription: text('seo_description'),
        // ... more fields
    },
    (table) => ({
        slugIdx: uniqueIndex('procedures_slug_idx').on(table.slug),
        categoryIdx: index('procedures_category_idx').on(table.category),
    })
);

// Relations
export const staffRelations = relations(staff, ({ many }) => ({
    procedures: many(staffProcedures),
    bookings: many(bookings),
}));
```

### Database Connection

```typescript
// src/db/drizzle.ts
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

export const db = drizzle(pool, { schema });
```

### Drizzle Configuration

```typescript
// drizzle.config.ts
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
    schema: './src/db/schema.ts',
    out: './drizzle',
    dialect: 'postgresql',
    dbCredentials: {
        url: process.env.DATABASE_URL!,
    },
});
```

### Key Tables

| Table               | Purpose                  | Key Fields                                     |
| ------------------- | ------------------------ | ---------------------------------------------- |
| `staff`             | Medical staff            | id, name, slug, bio, seo fields                |
| `procedures`        | Medical procedures       | id, name, slug, description, price, seo fields |
| `services`          | Bookable services        | id, name, duration, price                      |
| `bookings`          | Patient bookings         | id, reference, date, status                    |
| `patients`          | Patient records          | id, name, contact info                         |
| `news`              | News articles            | id, title, slug, content, published            |
| `locations`         | Geographic locations     | id, name, slug, type, seo data                 |
| `content_locations` | Content-location mapping | id, entityId, locationId                       |

---

## API Routing Conventions

### Route Handler Structure

```typescript
// src/app/api/procedures/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db/drizzle';
import { procedures } from '@/db/schema';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const GET = withErrorHandling(async (request: NextRequest) => {
    const data = await db.query.procedures.findMany({
        where: eq(procedures.isActive, 1),
    });

    return NextResponse.json({ success: true, data });
});

export const POST = withErrorHandling(async (request: NextRequest) => {
    const body = await request.json();
    // Validation and creation logic
    return NextResponse.json({ success: true, data: newProcedure });
});
```

### Error Handling Pattern

```typescript
// lib/withErrorHandling.ts
import { NextResponse } from 'next/server';
import { log } from './logger';

export function withErrorHandler(handler: Function) {
    return async (request: Request, ...args: any[]) => {
        const requestId = request.headers.get('x-request-id') || crypto.randomUUID();

        try {
            return await handler(request, ...args);
        } catch (error) {
            log.error('API Error', { requestId, error });

            return NextResponse.json(
                { success: false, error: 'Internal server error' },
                { status: 500 }
            );
        }
    };
}
```

### Response Format

All API responses follow a consistent envelope:

```typescript
// Success response
{
    success: true,
    data: T
}

// Error response
{
    success: false,
    error: string,
    code?: string
}

// Paginated response
{
    success: true,
    data: T[],
    pagination: {
        page: number,
        limit: number,
        total: number,
        totalPages: number
    }
}
```

### API Directory Structure

```
src/app/api/
├── route.ts                    # Root probe endpoint
├── auth/
│   ├── login/route.ts
│   ├── register/route.ts
│   ├── me/route.ts
│   └── password/route.ts
├── bookings/
│   ├── route.ts
│   ├── [id]/route.ts
│   ├── available-slots/route.ts
│   └── consultation/route.ts
├── procedures/
│   ├── route.ts
│   ├── [slugOrId]/route.ts
│   ├── categories/route.ts
│   └── featured/route.ts
├── staff/
│   ├── route.ts
│   ├── [id]/route.ts
│   └── available/route.ts
├── patients/
│   ├── route.ts
│   └── [patientId]/route.ts
├── payments/
│   └── [booking_id]/route.ts
├── news/
│   ├── route.ts
│   └── [slug]/route.ts
├── locations/
│   ├── route.ts
│   └── [slug]/route.ts
├── content-locations/
│   └── route.ts
├── ai/
│   ├── generate-location-content/route.ts
│   └── analytics-report/route.ts
└── dashboard/
    └── seo-qa/route.ts
```

---

## Component Hierarchy

### Marketing Page Component Tree

```
HomePage (Server)
├── script (JSON-LD schemas)
├── ScrollNarrativeSection (Client)
│   └── Hero (Client)
│       ├── LandingHeader (Client)
│       ├── SafePremiumBackground (Client - 3D)
│       └── Hero content
├── ScrollNarrativeSection (Client)
│   ├── FeaturedGallery (Dynamic - SSR)
│   └── AboutSection (Dynamic - SSR)
├── DeferredHomeSections (Client)
│   ├── FeaturedProcedures (Dynamic - No SSR)
│   ├── News (Dynamic - No SSR)
│   └── Testimonials (Dynamic - No SSR)
└── Partners (Dynamic - SSR)

MarketingLayout (Server)
├── SafePremiumBackground (Client)
├── LandingHeader (Client)
├── PageTransitionOrchestrator (Client)
│   └── SharedElement (Client)
│       └── children (page content)
├── modal (parallel route slot)
└── MarketingShell (Client)
    └── Footer
```

### Component Categories

| Category   | Location                         | Examples                                           |
| ---------- | -------------------------------- | -------------------------------------------------- |
| Marketing  | `src/components/`                | Hero, Partners, Testimonials, News                 |
| Admin      | `src/components/admin/`          | AdminDashboard, BookingManager                     |
| Booking    | `src/components/booking/`        | ServiceStep, DateTimeStep                          |
| 3D/Effects | `src/components/3d/`, `effects/` | PremiumBackground, GlassElevation                  |
| Shared     | `src/components/shared/`         | GlassPanel, Modal                                  |
| Motion     | `src/components/motion/`         | ScrollNarrativeSection, PageTransitionOrchestrator |

### Component Loading Priority

```
1. Critical (Immediate)
   - LandingHeader
   - Hero
   - SafePremiumBackground

2. Important (Deferred 0ms)
   - FeaturedGallery
   - AboutSection
   - Partners

3. Below-fold (Deferred 250-500ms)
   - FeaturedProcedures
   - News
   - Testimonials
```

---

## Build & Development Tooling

### NPM Scripts

```json
{
    "scripts": {
        "dev": "next dev",
        "dev:debug": "NEXT_DEBUG=true next dev",
        "build": "NODE_OPTIONS='--max-old-space-size=6144' next build",
        "build:analyze": "ANALYZE=true NODE_OPTIONS='--max-old-space-size=6144' next build",
        "preview": "next start",
        "start": "next start",
        "ci:validate": "npm run lint && npm run typecheck && npm run build",
        "lint": "eslint . --ext .js,.ts,.jsx,.tsx",
        "format": "prettier --write .",
        "format:check": "prettier --check .",
        "typecheck": "tsc --noEmit",
        "test": "vitest run",
        "test:coverage": "vitest run --coverage",
        "db:generate": "drizzle-kit generate",
        "db:migrate": "drizzle-kit migrate",
        "db:studio": "drizzle-kit studio",
        "db:validate": "tsx scripts/validate-drizzle-migration.ts"
    }
}
```

### TypeScript Configuration

```json
{
    "compilerOptions": {
        "target": "ES2022",
        "lib": ["dom", "dom.iterable", "es2023"],
        "allowJs": true,
        "skipLibCheck": true,
        "strict": true,
        "noEmit": true,
        "esModuleInterop": true,
        "module": "esnext",
        "moduleResolution": "bundler",
        "resolveJsonModule": true,
        "isolatedModules": true,
        "jsx": "preserve",
        "incremental": true,
        "plugins": [{ "name": "next" }],
        "paths": {
            "@/*": ["./src/*"],
            "react-i18next": ["./src/lib/i18n-compat.ts"]
        }
    },
    "include": ["**/*.ts", "**/*.tsx", "next-env.d.ts", ".next/types/**/*.ts"],
    "exclude": ["node_modules", ".next", "server", "api", "scripts", "legacy"]
}
```

### ESLint Configuration

```javascript
// eslint.config.js
import js from '@eslint/js';
import tseslint from '@typescript-eslint/eslint-plugin';
import tsparser from '@typescript-eslint/parser';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import nextPlugin from '@next/eslint-plugin-next';

export default [
    js.configs.recommended,
    {
        files: ['**/*.{ts,tsx}'],
        languageOptions: {
            parser: tsparser,
            parserOptions: { ecmaFeatures: { jsx: true } },
        },
        plugins: { '@typescript-eslint': tseslint },
        rules: {
            '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
            '@typescript-eslint/no-explicit-any': 'warn',
        },
    },
    {
        files: ['**/*.{js,jsx,ts,tsx}'],
        plugins: { '@next/next': nextPlugin },
        rules: {
            ...nextPlugin.configs.recommended.rules,
            ...nextPlugin.configs['core-web-vitals'].rules,
        },
    },
];
```

---

## Environment Configuration

### Required Environment Variables

```bash
# Database
DATABASE_URL=postgresql://user:pass@host:5432/db

# Authentication
JWT_SECRET=your-secret-key
ADMIN_USERNAME=admin
ADMIN_PASSWORD_HASH=bcrypt-hash

# Stripe (Payments)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...

# AWS S3 (Media Storage)
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_REGION=eu-central-1
S3_BUCKET_NAME=amc-media

# Analytics (Optional)
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-...
NEXT_PUBLIC_POSTHOG_KEY=...
NEXT_PUBLIC_HOTJAR_SITE_ID=...

# hCaptcha
HCAPTCHA_SECRET=...
NEXT_PUBLIC_HCAPTCHA_SITEKEY=...

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=...
SMTP_PASS=...
```

### Environment Files

```
.env.local          # Local development (gitignored)
.env.production     # Production defaults
.env.test          # Test environment
```

---

## Security & Middleware

### Middleware Configuration

```typescript
// middleware.ts
import { NextRequest, NextResponse } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { routing } from './src/app/i18n/routing';

const intlMiddleware = createMiddleware(routing);

export default function middleware(request: NextRequest) {
    // Locale handling
    const response = intlMiddleware(request);

    // Add security headers
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('X-Frame-Options', 'DENY');
    response.headers.set('X-XSS-Protection', '1; mode=block');
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

    // Add request ID for tracing
    const requestId = crypto.randomUUID();
    response.headers.set('x-request-id', requestId);

    return response;
}

export const config = {
    matcher: ['/((?!api|_next|.*\\..*).*)'],
};
```

### Security Headers (next.config.ts)

```typescript
// next.config.ts
const nextConfig = {
    async headers() {
        return [
            {
                source: '/(.*)',
                headers: [
                    { key: 'X-Content-Type-Options', value: 'nosniff' },
                    { key: 'X-Frame-Options', value: 'DENY' },
                    { key: 'X-XSS-Protection', value: '1; mode=block' },
                    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
                    {
                        key: 'Content-Security-Policy',
                        value: "default-src 'self'; script-src 'self' 'unsafe-inline' ...",
                    },
                    {
                        key: 'Strict-Transport-Security',
                        value: 'max-age=63072000; includeSubDomains; preload',
                    },
                ],
            },
        ];
    },
};
```

---

## Performance Optimizations

### Image Optimization

```typescript
// next.config.ts
const nextConfig = {
    images: {
        formats: ['image/avif', 'image/webp'],
        remotePatterns: [
            { protocol: 'https', hostname: '*.r2.cloudflarestorage.com' },
            { protocol: 'https', hostname: 'cdn.artmedicalcenter.com' },
        ],
        deviceSizes: [360, 640, 750, 828, 1080, 1200, 1440, 1920, 2048, 2560],
        imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    },
};
```

### Code Splitting

```typescript
// Lazy load heavy components
const HeavyComponent = dynamic(() => import('@/components/HeavyComponent'), {
    ssr: false,
    loading: () => <Skeleton />,
});

// Lazy load 3D components
const PremiumBackground = dynamic(() => import('@/components/3d/PremiumBackground'), {
    ssr: false,
});
```

### Caching Strategy

```typescript
// src/lib/cache/policies.ts
export const CACHE_CONTROL = {
    // Immutable assets (versioned)
    immutable: 'public, max-age=31536000, immutable',

    // Static content
    static: 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',

    // Semi-dynamic content
    semiDynamic: 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',

    // Private data
    private: 'private, max-age=30, stale-while-revalidate=120',
};
```

### Performance Targets

| Metric                   | Target | Current |
| ------------------------ | ------ | ------- |
| Lighthouse Score         | ≥ 90   | 95      |
| First Contentful Paint   | < 1.5s | 1.2s    |
| Largest Contentful Paint | < 2.5s | 2.1s    |
| Time to Interactive      | < 3.5s | 3.0s    |
| Cumulative Layout Shift  | < 0.1  | 0.05    |

---

## Recent Architectural Changes

### Dynamic Import Integration (March 2026)

The Partners component was integrated using dynamic imports with SSR considerations:

```tsx
// src/app/[locale]/(marketing)/page.tsx
import dynamic from 'next/dynamic';

// Partners loaded dynamically but with SSR for SEO
const Partners = dynamic(() => import('@/components/Partners'));

// AboutSection and FeaturedGallery also dynamically imported
const AboutSection = dynamic(() => import('@/components/AboutSection'));
const FeaturedGallery = dynamic(() => import('@/components/FeaturedGallery'));

export default function HomePage() {
    return (
        <div>
            <Hero /> {/* Static import for critical content */}
            <FeaturedGallery />
            <AboutSection />
            <DeferredHomeSections /> {/* Client-only deferred */}
            <Partners /> {/* SSR-enabled dynamic import */}
        </div>
    );
}
```

### Key Decisions

1. **Partners Component**: Uses default dynamic import (ssr: undefined = true) for SEO visibility
2. **DeferredHomeSections**: Uses `ssr: false` for below-fold content
3. **Loading States**: `loading: () => null` prevents layout shift
4. **Code Organization**: Related components co-located in deferred loader

### Server Component Optimizations

The marketing page (`src/app/[locale]/(marketing)/page.tsx`) demonstrates optimal Server Component usage:

- Metadata generation happens server-side
- JSON-LD schemas injected server-side
- Dynamic imports reduce initial bundle
- Scroll narrative wrapper provides progressive enhancement

---

## Summary

This architecture reference documents the complete technology ecosystem of the AMC luxury medical platform. Key architectural decisions include:

1. **Next.js 15 App Router** with Server Components as default
2. **Dynamic imports** for code splitting with strategic SSR configuration
3. **Locale-based routing** with `next-intl` for i18n
4. **Drizzle ORM** with PostgreSQL for type-safe database access
5. **Glassmorphism design system** with multi-layer compositing
6. **Deferred loading** for optimal Core Web Vitals
7. **Strict TypeScript** with comprehensive linting rules
8. **Security-first approach** with middleware protection and CSP headers

All documentation is kept in sync with the actual implementation through the `rules:sync` and `rules:check` npm scripts.
