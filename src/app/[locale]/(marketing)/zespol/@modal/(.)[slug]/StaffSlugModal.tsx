'use client';

import { useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { StaffModal, type StaffMember } from '@/components/StaffModal';

interface StaffSlugModalProps {
    staff: StaffMember;
}

export default function StaffSlugModal({ staff }: StaffSlugModalProps) {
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

    return <StaffModal selectedItem={staff} onClose={() => router.push(listingPath)} />;
}
