import { z } from 'zod';

export const proceduresLangSchema = z.enum(['pl', 'en', 'de']).optional();

export * from './pricing';
