'use client';

import dynamic from 'next/dynamic';
import { useSectionBackground } from '../hooks/useSectionBackground';
import Image from 'next/image';

interface SectionIntroBackgroundProps {
    pageKey: string;
    initialBackgroundUrl?: string | null;
}

const CennikIntroScene = dynamic(
    () => import('@/features/three-d/components/CennikIntroScene'),
    { ssr: false, loading: () => null }
);

const SectionIntroBackground = ({ pageKey, initialBackgroundUrl }: SectionIntroBackgroundProps) => {
    const { backgroundUrl } = useSectionBackground(pageKey);
    const resolvedBackgroundUrl = initialBackgroundUrl ?? backgroundUrl;
    const renderCennik3D = pageKey === 'price-list';

    if (!resolvedBackgroundUrl) return null;

    return (
        <div className="absolute top-0 left-0 w-full h-full rounded-[1.25rem] overflow-hidden opacity-95">
            <Image
                src={resolvedBackgroundUrl}
                alt=""
                className="w-full h-full object-cover object-center"
                fill
                sizes="100vw"
                unoptimized
            />
            {renderCennik3D && <CennikIntroScene />}
        </div>
    );
};

export default SectionIntroBackground;
