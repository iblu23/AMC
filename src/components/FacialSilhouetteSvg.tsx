'use client';

import { memo } from 'react';

interface FacialSilhouetteSvgProps {
    className?: string;
}

/**
 * Pure SVG component containing the facial silhouette path data.
 * Separated into its own module for lazy loading to reduce initial bundle size.
 */
export const FacialSilhouetteSvg = memo(({ className }: FacialSilhouetteSvgProps) => {
    return (
        <svg
            viewBox="0 0 1000 1000"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
            preserveAspectRatio="xMidYMid slice"
        >
            {/* Abstract continuous line art suggesting a face profile */}
            <path
                className="facial-silhouette-path"
                d="M300,800 
                       C250,700 280,600 350,550 
                       C400,510 420,480 400,400 
                       C380,320 450,250 550,250 
                       C650,250 700,350 680,450 
                       C660,550 750,650 800,800"
                stroke="url(#gradient-line)"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
                strokeDasharray="1500"
                strokeDashoffset="1500"
                style={{
                    animation: 'facialPathDraw 3s ease-in-out 1s both',
                }}
            />

            {/* Soft filled shapes for volume */}
            <path
                className="facial-silhouette-fill"
                d="M350,550 
                       Q450,500 550,550 T750,550
                       Q700,750 550,850 T350,550 Z"
                fill="url(#gradient-fill)"
                filter="url(#blur-large)"
                style={{
                    animation: 'facialFillReveal 4s ease-out 0.5s both',
                }}
            />

            <defs>
                <linearGradient id="gradient-line" x1="300" y1="800" x2="800" y2="250" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#d8b4fe" stopOpacity="0.2" />
                </linearGradient>
                <linearGradient id="gradient-fill" x1="550" y1="550" x2="550" y2="850" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#f3e8ff" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#fae8ff" stopOpacity="0" />
                </linearGradient>
                <filter id="blur-large" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="40" />
                </filter>
            </defs>
        </svg>
    );
});

FacialSilhouetteSvg.displayName = 'FacialSilhouetteSvg';
