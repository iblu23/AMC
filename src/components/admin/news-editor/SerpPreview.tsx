'use client';

import React from 'react';

interface SerpPreviewProps {
    title: string;
    slug: string;
    description: string;
    siteUrl?: string;
}

export default function SerpPreview({
    title,
    slug,
    description,
    siteUrl = 'amc-vision.pl',
}: SerpPreviewProps) {
    const displayTitle = title || 'Page Title';
    const displayUrl = `${siteUrl}/news/${slug || 'article-slug'}`;
    const displayDesc = description || 'Add a meta description to see a preview here…';
    const isTitleLong = title.length > 60;
    const isDescLong = description.length > 160;

    return (
        <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                Google SERP Preview
            </p>
            <div className="space-y-0.5">
                <p
                    className="truncate text-lg leading-snug text-blue-700 dark:text-blue-400"
                    style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
                    aria-label="SERP title preview"
                >
                    {displayTitle}
                    {isTitleLong && (
                        <span className="ml-1 text-xs text-red-500" aria-label="Title too long">
                            (truncated)
                        </span>
                    )}
                </p>
                <p
                    className="text-sm text-green-700 dark:text-green-500"
                    style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
                >
                    {displayUrl}
                </p>
                <p
                    className="line-clamp-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400"
                    style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
                    aria-label="SERP description preview"
                >
                    {displayDesc}
                    {isDescLong && <span className="ml-1 text-xs text-red-500">(truncated)</span>}
                </p>
            </div>
        </div>
    );
}
