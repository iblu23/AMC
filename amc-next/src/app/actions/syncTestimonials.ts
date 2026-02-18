'use server';

import { ApifyClient } from 'apify-client';
import { prisma } from '@/lib/prisma';

const APIFY_TOKEN = process.env.APIFY_TOKEN;
const GOOGLE_MAPS_URL = process.env.GOOGLE_MAPS_PLACE_URL || '';

const SYNC_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes
let lastSyncTimestamp = 0;

export interface SyncResult {
  success: boolean;
  synced: number;
  total: number;
  error?: string;
  cooldownRemaining?: number;
}

export async function syncTestimonials(): Promise<SyncResult> {
  // Rate limit: prevent sync more than once per 5 minutes
  const now = Date.now();
  const elapsed = now - lastSyncTimestamp;
  if (elapsed < SYNC_COOLDOWN_MS) {
    const remaining = Math.ceil((SYNC_COOLDOWN_MS - elapsed) / 1000);
    return {
      success: false,
      synced: 0,
      total: 0,
      error: `Rate limited. Try again in ${remaining} seconds.`,
      cooldownRemaining: remaining,
    };
  }

  if (!APIFY_TOKEN) {
    return {
      success: false,
      synced: 0,
      total: 0,
      error: 'APIFY_TOKEN is not configured on the server.',
    };
  }

  if (!GOOGLE_MAPS_URL) {
    return {
      success: false,
      synced: 0,
      total: 0,
      error: 'GOOGLE_MAPS_PLACE_URL is not configured on the server.',
    };
  }

  try {
    lastSyncTimestamp = now;

    const client = new ApifyClient({ token: APIFY_TOKEN });

    const run = await client.actor('compass/google-maps-reviews-scraper').call({
      startUrls: [{ url: GOOGLE_MAPS_URL }],
      maxReviews: 20,
      reviewsSort: 'newest',
      language: 'pl',
    });

    const { items } = await client.dataset(run.defaultDatasetId).listItems();

    let synced = 0;

    for (const item of items) {
      const externalId = (item.reviewId as string) || `google-${(item.name as string || 'anon')}-${(item.publishedAtDate as string || new Date().toISOString())}`;
      const author = (item.name as string) || 'Anonim';
      const text = (item.text as string) || (item.textTranslated as string) || '';
      const rating = typeof item.stars === 'number' ? item.stars : 5;
      const dateStr = item.publishedAtDate as string | undefined;
      const date = dateStr ? new Date(dateStr) : new Date();

      if (!text || text.trim().length === 0) continue;

      await prisma.testimonial.upsert({
        where: { source_externalId: { source: 'Google', externalId } },
        update: {
          author,
          content: text.trim(),
          rating,
          review_date: date,
        },
        create: {
          externalId,
          author,
          content: text.trim(),
          rating,
          source: 'Google',
          review_date: date,
          is_visible: 0,
        },
      });

      synced++;
    }

    return {
      success: true,
      synced,
      total: items.length,
    };
  } catch (err) {
    console.error('Apify sync error:', err);
    lastSyncTimestamp = 0; // Reset cooldown on error so user can retry
    return {
      success: false,
      synced: 0,
      total: 0,
      error: err instanceof Error ? err.message : 'Unknown error during sync',
    };
  }
}
