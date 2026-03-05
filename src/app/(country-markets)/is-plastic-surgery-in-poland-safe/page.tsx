import type { Metadata } from 'next';
import { ComparisonAuthorityPage } from '../_shared/ComparisonAuthorityPage';
import { buildComparisonMetadata } from '@/lib/geoAuthority';

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
    return buildComparisonMetadata('is-plastic-surgery-in-poland-safe');
}

export default function IsPlasticSurgeryInPolandSafePage() {
    return <ComparisonAuthorityPage slug="is-plastic-surgery-in-poland-safe" />;
}
