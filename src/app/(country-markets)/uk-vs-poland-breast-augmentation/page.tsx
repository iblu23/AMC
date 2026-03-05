import type { Metadata } from 'next';
import { ComparisonAuthorityPage } from '../_shared/ComparisonAuthorityPage';
import { buildComparisonMetadata } from '@/lib/geoAuthority';

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
    return buildComparisonMetadata('uk-vs-poland-breast-augmentation');
}

export default function UkVsPolandBreastAugmentationPage() {
    return <ComparisonAuthorityPage slug="uk-vs-poland-breast-augmentation" />;
}
