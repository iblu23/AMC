import { db } from './src/db/drizzle';
import { pageSeoOverrides } from './src/db/schema';
import { SEO_CONFIG } from './src/features/seo/services/seoConfig';
import { eq, and } from 'drizzle-orm';

async function run() {
  const rows = await db
    .select()
    .from(pageSeoOverrides)
    .where(and(eq(pageSeoOverrides.pageKey, 'home'), eq(pageSeoOverrides.locale, 'pl')))
    .limit(1);

  const result = rows[0];
  console.log('result keys', result && Object.keys(result));
  console.log('result createdAt', result?.createdAt, typeof result?.createdAt);
  console.log('result updatedAt', result?.updatedAt, typeof result?.updatedAt);
  console.log('result lastAiGeneratedAt', result?.lastAiGeneratedAt, typeof result?.lastAiGeneratedAt);
  console.log('result hreflangOverrides', result?.hreflangOverrides, typeof result?.hreflangOverrides);
  console.log('result geographic', result?.geographic, typeof result?.geographic);
  console.log('result localBusiness', result?.localBusiness, typeof result?.localBusiness);

  const hreflangRaw = result?.hreflangOverrides;
  const hreflangOverrides = hreflangRaw && typeof hreflangRaw === 'object' && !Array.isArray(hreflangRaw)
    ? hreflangRaw
    : {};
  console.log('hreflangOverrides normalized', hreflangOverrides);

  const storedGeo = result?.geographic && typeof result.geographic === 'object' && !Array.isArray(result.geographic)
    ? result.geographic
    : null;
  const geographic = storedGeo
    ? {
        ...{
          geoRegion: 'PL-32',
          geoPlacename: SEO_CONFIG.clinic.address.addressLocality,
          geoPosition: `${SEO_CONFIG.clinic.geo.latitude};${SEO_CONFIG.clinic.geo.longitude}`,
          icbm: `${SEO_CONFIG.clinic.geo.latitude}, ${SEO_CONFIG.clinic.geo.longitude}`,
          geoCountry: SEO_CONFIG.clinic.address.addressCountry,
          geoLocation: { latitude: SEO_CONFIG.clinic.geo.latitude, longitude: SEO_CONFIG.clinic.geo.longitude },
        },
        ...storedGeo,
      }
    : {
        geoRegion: 'PL-32',
        geoPlacename: SEO_CONFIG.clinic.address.addressLocality,
        geoPosition: `${SEO_CONFIG.clinic.geo.latitude};${SEO_CONFIG.clinic.geo.longitude}`,
        icbm: `${SEO_CONFIG.clinic.geo.latitude}, ${SEO_CONFIG.clinic.geo.longitude}`,
        geoCountry: SEO_CONFIG.clinic.address.addressCountry,
        geoLocation: { latitude: SEO_CONFIG.clinic.geo.latitude, longitude: SEO_CONFIG.clinic.geo.longitude },
      };
  console.log('geographic', geographic);

  const storedLb = result?.localBusiness && typeof result.localBusiness === 'object' && !Array.isArray(result.localBusiness)
    ? result.localBusiness
    : null;
  const localBusiness = storedLb
    ? {
        ...{
          businessName: SEO_CONFIG.clinic.name,
          businessType: 'MedicalClinic',
          address: {
            streetAddress: SEO_CONFIG.clinic.address.streetAddress,
            addressLocality: SEO_CONFIG.clinic.address.addressLocality,
            addressRegion: SEO_CONFIG.clinic.address.addressRegion,
            postalCode: SEO_CONFIG.clinic.address.postalCode,
            addressCountry: SEO_CONFIG.clinic.address.addressCountry,
          },
          telephone: SEO_CONFIG.clinic.phone,
          email: SEO_CONFIG.clinic.email,
          url: SEO_CONFIG.siteUrl,
          logoUrl: SEO_CONFIG.defaultImage,
          imageUrl: SEO_CONFIG.defaultImage,
          openingHours: SEO_CONFIG.clinic.openingHours.map((h) => `${Array.isArray(h.dayOfWeek) ? h.dayOfWeek.join(',') : h.dayOfWeek} ${h.opens}-${h.closes}`),
          priceRange: '$$',
          geoCoordinates: {
            latitude: SEO_CONFIG.clinic.geo.latitude,
            longitude: SEO_CONFIG.clinic.geo.longitude,
          },
          areaServed: ['PL', 'DE', 'GB', 'US'],
          hasMap: `https://www.google.com/maps/search/?api=1&query=${SEO_CONFIG.clinic.geo.latitude},${SEO_CONFIG.clinic.geo.longitude}`,
        },
        ...storedLb,
      }
    : {
        businessName: SEO_CONFIG.clinic.name,
        businessType: 'MedicalClinic',
        address: {
          streetAddress: SEO_CONFIG.clinic.address.streetAddress,
          addressLocality: SEO_CONFIG.clinic.address.addressLocality,
          addressRegion: SEO_CONFIG.clinic.address.addressRegion,
          postalCode: SEO_CONFIG.clinic.address.postalCode,
          addressCountry: SEO_CONFIG.clinic.address.addressCountry,
        },
        telephone: SEO_CONFIG.clinic.phone,
        email: SEO_CONFIG.clinic.email,
        url: SEO_CONFIG.siteUrl,
        logoUrl: SEO_CONFIG.defaultImage,
        imageUrl: SEO_CONFIG.defaultImage,
        openingHours: SEO_CONFIG.clinic.openingHours.map((h) => `${Array.isArray(h.dayOfWeek) ? h.dayOfWeek.join(',') : h.dayOfWeek} ${h.opens}-${h.closes}`),
        priceRange: '$$',
        geoCoordinates: {
          latitude: SEO_CONFIG.clinic.geo.latitude,
          longitude: SEO_CONFIG.clinic.geo.longitude,
        },
        areaServed: ['PL', 'DE', 'GB', 'US'],
        hasMap: `https://www.google.com/maps/search/?api=1&query=${SEO_CONFIG.clinic.geo.latitude},${SEO_CONFIG.clinic.geo.longitude}`,
      };
  console.log('localBusiness', localBusiness);

  console.log('createdAt toISOString', result?.createdAt?.toISOString?.());
  console.log('updatedAt toISOString', result?.updatedAt?.toISOString?.());
  console.log('lastAiGeneratedAt toISOString', result?.lastAiGeneratedAt?.toISOString?.());
}

run().catch((err) => { console.error('ERR', err); process.exit(1); });
