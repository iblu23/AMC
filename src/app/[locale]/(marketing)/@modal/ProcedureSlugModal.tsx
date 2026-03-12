'use client';

import { useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ProcedureModal, type ProcedureItem } from '@/components/ProcedureModal';

interface ProcedureSlugModalProps {
    procedure: ProcedureItem;
}

export default function ProcedureSlugModal({ procedure }: ProcedureSlugModalProps) {
    const router = useRouter();
    const pathname = usePathname();

    const listingPath = useMemo(() => {
        const normalized =
            pathname.endsWith('/') && pathname.length > 1 ? pathname.slice(0, -1) : pathname;
        const segments = normalized.split('/').filter(Boolean);

        if (segments.length <= 2) {
            return '/';
        }

        return `/${segments.slice(0, -1).join('/')}`;
    }, [pathname]);

    return <ProcedureModal selectedItem={procedure} onClose={() => router.push(listingPath)} />;
}
