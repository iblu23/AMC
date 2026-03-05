import type { Metadata } from 'next';
import { ComparisonAuthorityPage } from '../_shared/ComparisonAuthorityPage';
import { buildComparisonMetadata } from '@/lib/geoAuthority';

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
    return buildComparisonMetadata('germany-vs-poland-plastic-surgery-cost');
}

export default function GermanyVsPolandPlasticSurgeryCostPage() {
    return <ComparisonAuthorityPage slug="germany-vs-poland-plastic-surgery-cost" />;
}
