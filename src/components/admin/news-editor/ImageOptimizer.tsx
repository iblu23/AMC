'use client';

import React from 'react';
import { AlertCircle } from 'lucide-react';

interface ImageOptimizerProps {
    imageUrl: string;
    imageAlt: string;
    onImageUrlChange: (url: string) => void;
    onImageAltChange: (alt: string) => void;
    focusKeyword?: string;
}

export default function ImageOptimizer({
    imageUrl,
    imageAlt,
    onImageUrlChange,
    onImageAltChange,
    focusKeyword = '',
}: ImageOptimizerProps) {
    const hasKeyword =
        focusKeyword.trim().length > 0 &&
        imageAlt.toLowerCase().includes(focusKeyword.toLowerCase());

    return (
        <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Featured Image
            </h3>

            <div className="space-y-3">
                <div>
                    <label
                        htmlFor="featured-image-url"
                        className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-300"
                    >
                        Image URL
                    </label>
                    <input
                        id="featured-image-url"
                        type="url"
                        value={imageUrl}
                        onChange={(e) => onImageUrlChange(e.target.value)}
                        placeholder="https://example.com/image.jpg"
                        className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                    />
                </div>

                {imageUrl && (
                    <div className="overflow-hidden rounded-md border border-gray-200 dark:border-gray-600">
                        <img
                            src={imageUrl}
                            alt={imageAlt || 'Featured image preview'}
                            className="h-40 w-full object-cover"
                            onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                            }}
                        />
                    </div>
                )}

                <div>
                    <label
                        htmlFor="featured-image-alt"
                        className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-300"
                    >
                        Alt Text
                        {focusKeyword && !hasKeyword && (
                            <span className="ml-2 inline-flex items-center gap-0.5 text-yellow-600 dark:text-yellow-400">
                                <AlertCircle size={12} />
                                Add keyword &quot;{focusKeyword}&quot;
                            </span>
                        )}
                        {hasKeyword && (
                            <span className="ml-2 text-green-600 dark:text-green-400">
                                ✓ Contains keyword
                            </span>
                        )}
                    </label>
                    <input
                        id="featured-image-alt"
                        type="text"
                        value={imageAlt}
                        onChange={(e) => onImageAltChange(e.target.value)}
                        placeholder="Descriptive alt text for accessibility & SEO"
                        className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                    />
                </div>
            </div>
        </div>
    );
}
