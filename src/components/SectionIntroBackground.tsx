'use client';

import { useSectionBackground } from '../hooks/useSectionBackground';
import Image from 'next/image';

interface SectionIntroBackgroundProps {
    pageKey: string;
}

const SectionIntroBackground = ({ pageKey }: SectionIntroBackgroundProps) => {
    const { backgroundUrl } = useSectionBackground(pageKey);

    if (!backgroundUrl) return null;

    return (
        <div className="absolute top-0 left-0 w-full h-full rounded-[1.25rem] overflow-hidden opacity-95">
            <Image
                src={backgroundUrl}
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
