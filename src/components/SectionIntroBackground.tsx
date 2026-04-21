'use client';

import { useSectionBackground } from '../hooks/useSectionBackground';
import Image from 'next/image';

interface SectionIntroBackgroundProps {
    pageKey: string;
    initialBackgroundUrl?: string | null;
}

const SectionIntroBackground = ({ pageKey, initialBackgroundUrl }: SectionIntroBackgroundProps) => {
    const { backgroundUrl } = useSectionBackground(pageKey);
    const resolvedBackgroundUrl = initialBackgroundUrl ?? backgroundUrl;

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
        </div>
    );
};

export default SectionIntroBackground;
