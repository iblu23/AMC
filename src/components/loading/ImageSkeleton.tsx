import { CSSProperties } from 'react';

interface ImageSkeletonProps {
    aspectRatio?: string;
    className?: string;
    rounded?: boolean;
}

/**
 * Skeleton loader for images with shimmer effect
 * Prevents layout shift and provides visual feedback
 */
export function ImageSkeleton({
    aspectRatio = '16/9',
    className = '',
    rounded = false,
}: ImageSkeletonProps) {
    const containerStyle: CSSProperties = {
        aspectRatio,
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#f3f4f6',
    };

    return (
        <div className={`${className} ${rounded ? 'rounded-lg' : ''}`} style={containerStyle}>
            {/* Base skeleton */}
            <div className="absolute inset-0 bg-gradient-to-r from-slate-200 via-slate-300 to-slate-200 dark:from-slate-700 dark:via-slate-600 dark:to-slate-700" />

            {/* Shimmer effect */}
            <div
                className="absolute inset-0 animate-shimmer"
                style={{
                    background:
                        'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.4) 50%, transparent 100%)',
                }}
            />
        </div>
    );
}

export default ImageSkeleton;
