import type { Metadata } from 'next';
import { ProcedureAuthorityPage } from '../_shared/ProcedureAuthorityPage';
import { buildProcedureAuthorityMetadata } from '@/lib/geoAuthority';

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
    return buildProcedureAuthorityMetadata('tummy-tuck');
}

export default function TummyTuckPage() {
    return <ProcedureAuthorityPage slug="tummy-tuck" />;
}
