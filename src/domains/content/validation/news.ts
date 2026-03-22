/** Content Domain — News Validation (re-export from canonical sources) */

// Client-side validation (rich SEO checks for editor UI)
export { newsSeoSchema, headingItemSchema, newsPostFormSchema } from '@/domains/news/validation';
export type { NewsPostFormValues } from '@/domains/news/validation';

// Server-side validation (API route schemas)
export { newsListQuerySchema, newsCreateSchema, newsUpdateSchema } from '@/server/validators/news';
