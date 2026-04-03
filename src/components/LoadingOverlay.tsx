'use client';

import React from 'react';
import { PremiumLoadingOverlay } from '@/components/loading/PremiumLoadingOverlay';

type LoadingOverlayProps = {
    isVisible?: boolean;
    label?: string;
};

const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
    isVisible = true,
    label = 'Preparing your experience',
}) => {
    return (
        <PremiumLoadingOverlay
            isVisible={isVisible}
            config={{
                animationVariant: 'orbit',
                progressStyle: 'hidden',
                loadingText: label,
                subText: 'Art Medical Center',
                showBranding: true,
                blurBackground: true,
                preventInteraction: true,
                respectReducedMotion: true,
            }}
        />
    );
};

export default LoadingOverlay;
