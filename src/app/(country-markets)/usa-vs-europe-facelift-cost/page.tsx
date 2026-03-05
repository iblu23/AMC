import type { Metadata } from 'next';
import { ComparisonAuthorityPage } from '../_shared/ComparisonAuthorityPage';
import { buildComparisonMetadata } from '@/lib/geoAuthority';

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
    return buildComparisonMetadata('usa-vs-europe-facelift-cost');
}

export default function UsaVsEuropeFaceliftCostPage() {
    return <ComparisonAuthorityPage slug="usa-vs-europe-facelift-cost" />;
}
