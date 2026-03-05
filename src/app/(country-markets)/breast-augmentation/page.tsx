import type { Metadata } from 'next';
import { ProcedureAuthorityPage } from '../_shared/ProcedureAuthorityPage';
import { buildProcedureAuthorityMetadata } from '@/lib/geoAuthority';

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
    return buildProcedureAuthorityMetadata('breast-augmentation');
}

export default function BreastAugmentationPage() {
    return <ProcedureAuthorityPage slug="breast-augmentation" />;
}
