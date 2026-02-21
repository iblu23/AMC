'use client';

import { useSectionBackground } from '@/hooks/useSectionBackground';

interface SectionIntroBackgroundProps {
    pageKey: string;
}

const SectionIntroBackground = ({ pageKey }: SectionIntroBackgroundProps) => {
    const { backgroundUrl } = useSectionBackground(pageKey);

    if (!backgroundUrl) return null;

    return (
        <div className="absolute top-0 left-0 w-full h-full rounded-[1.25rem] overflow-hidden opacity-95">
            <img
                src={backgroundUrl}
                alt=""
                className="w-full h-full object-cover object-center"
                width={1920}
                height={1080}
                loading="lazy"
                decoding="async"
            />
        </div>
    );
};

export default SectionIntroBackground;
