/** Content Domain — Services Layer */

export { generateSlug } from './slug';

// News services: import directly from '@/server/services/newsService'
// Staff services: import directly from '@/server/services/staffService'
// Staff public services: import directly from '@/server/services/staffPublicService'
//
// These server-side services remain at their current locations for now.
// The content domain provides unified types and validation; actual service
// migration will happen incrementally as part of the raw SQL cleanup (task 2.5).
