import { z } from 'zod';

/**
 * AMC Platform Config
 *
 * Canonical types and Zod schemas for tenant configuration.
 * This package is the single source of truth for the shape of `TenantConfig`.
 */

export const themeColorsSchema = z.object({
  brandPrimary: z.string().optional(),
  brandSecondary: z.string().optional(),
  brandAccent: z.string().optional(),
  background: z.string().optional(),
  surface: z.string().optional(),
  text: z.string().optional(),
  textMuted: z.string().optional(),
});

export const clinicAddressSchema = z.object({
  street: z.string(),
  city: z.string(),
  postalCode: z.string(),
  country: z.string().default('PL'),
  region: z.string().optional(),
});

export const socialLinkSchema = z.object({
  platform: z.string(),
  url: z.string().url(),
});

export const tenantConfigSchema = z.object({
  tenantId: z.string().uuid(),
  slug: z.string().min(1).regex(/^[a-z0-9-]+$/),
  displayName: z.string().min(1),
  legalName: z.string().optional(),
  isActive: z.boolean().default(true),
  subscription: z.object({
    plan: z.enum(['essential', 'professional', 'enterprise']),
    status: z.enum(['active', 'trialing', 'past_due', 'cancelled']).default('active'),
    maxAdmins: z.number().int().positive().default(1),
    maxStorageGb: z.number().positive().default(5),
    features: z.array(z.string()).optional(),
  }),
  branding: z.object({
    logoUrl: z.string().url(),
    logoUrlDark: z.string().url().optional(),
    faviconUrl: z.string().url(),
    themePresetId: z.string().default('light'),
    customColors: themeColorsSchema.optional(),
    fonts: z
      .object({
        heading: z.string(),
        body: z.string(),
        accent: z.string().optional(),
      })
      .optional(),
    toneOfVoice: z.enum(['clinical', 'holistic', 'premium', 'boutique']).default('premium'),
  }),
  contact: z.object({
    email: z.string().email(),
    phone: z.string(),
    phoneFormatted: z.string(),
    phone2: z.string().optional(),
    phone2Formatted: z.string().optional(),
    address: clinicAddressSchema,
    geo: z.object({
      lat: z.number(),
      lng: z.number(),
    }),
    openingHours: z
      .array(
        z.object({
          day: z.string(),
          opens: z.string(),
          closes: z.string(),
        }),
      )
      .optional(),
    socialLinks: z.array(socialLinkSchema).optional(),
    mapUrl: z.string().url().optional(),
  }),
  i18n: z.object({
    defaultLocale: z.string().default('pl'),
    supportedLocales: z.array(z.string()).optional(),
    localeSiteUrls: z.record(z.string(), z.string()).optional(),
    routeLabels: z.record(z.string(), z.record(z.string(), z.string())).optional(),
    routeSlugs: z.record(z.string(), z.record(z.string(), z.string())).optional(),
  }),
  seo: z.object({
    siteUrl: z.string().url(),
    siteName: z.string(),
    siteNameShort: z.string(),
    defaultTitle: z.string(),
    defaultDescription: z.string(),
    defaultImage: z.string().url(),
    themeColor: z.string().default('#ffffff'),
    verification: z.object({ google: z.string().optional() }).optional(),
    googleAnalytics: z
      .object({
        measurementId: z.string(),
      })
      .optional(),
  }),
  features: z.object({
    chatbot: z.boolean().default(false),
    medicalTravel: z.boolean().default(false),
    seoCommandCenter: z.boolean().default(false),
    threeDBackground: z.boolean().default(false),
    currencyConversion: z.boolean().default(false),
    aiFormFill: z.boolean().default(false),
    reviewAutomation: z.boolean().default(false),
    gbpSync: z.boolean().default(false),
    countryMarkets: z.boolean().default(false),
  }),
  business: z.object({
    medicalSpecialties: z.array(z.string()).optional(),
    paymentMethods: z.array(z.string()).optional(),
    currenciesAccepted: z.array(z.string()).optional(),
    defaultCurrency: z.string().default('PLN'),
    foundingDate: z.string().optional(),
    priceRange: z.string().optional(),
  }),
  security: z.object({
    wafAllowedCountries: z.array(z.string()).optional(),
    wafAnomalyThreshold: z.number().default(0.85),
    cspExtraSources: z
      .object({
        script: z.array(z.string()).optional(),
        frame: z.array(z.string()).optional(),
        img: z.array(z.string()).optional(),
        connect: z.array(z.string()).optional(),
      })
      .optional(),
  }),
  deployment: z.object({
    r2Bucket: z.string(),
    r2PublicUrl: z.string().url(),
    customDomain: z.string().optional(),
    vercelProjectId: z.string().optional(),
  }),
  integrations: z.record(z.string(), z.record(z.string(), z.string())).optional(),
  notifications: z
    .object({
      reviewRequestEmailSubject: z.string().optional(),
      reviewRequestEmailTemplateHtml: z.string().optional(),
      contactFormRecipient: z.string().optional(),
      medicalTravelDossierEmail: z.string().optional(),
    })
    .optional(),
  redirects: z
    .array(
      z.object({
        source: z.string(),
        destination: z.string(),
        permanent: z.boolean().default(false),
      }),
    )
    .optional(),
  assets: z.object({
    publicDir: z.string().default('public'),
  }),
});

export type TenantConfig = z.infer<typeof tenantConfigSchema>;
export type ThemeColors = z.infer<typeof themeColorsSchema>;
export type ClinicAddress = z.infer<typeof clinicAddressSchema>;
export type SocialLink = z.infer<typeof socialLinkSchema>;

export const defaultTenantConfig = tenantConfigSchema.parse({
  tenantId: '00000000-0000-0000-0000-000000000000',
  slug: 'default',
  displayName: 'Default Clinic',
  subscription: { plan: 'essential' },
  branding: {
    logoUrl: 'https://example.com/logo.svg',
    faviconUrl: 'https://example.com/favicon.ico',
  },
  contact: {
    email: 'contact@example.com',
    phone: '+48123456789',
    phoneFormatted: '+48 123 456 789',
    address: {
      street: 'Example Street 1',
      city: 'Example City',
      postalCode: '00-000',
      country: 'PL',
    },
    geo: { lat: 0, lng: 0 },
  },
  seo: {
    siteUrl: 'https://example.com',
    siteName: 'Default Clinic',
    siteNameShort: 'Default',
    defaultTitle: 'Default Clinic',
    defaultDescription: 'Default clinic description',
    defaultImage: 'https://example.com/og.jpg',
  },
  deployment: {
    r2Bucket: 'default-bucket',
    r2PublicUrl: 'https://example.com',
  },
});
