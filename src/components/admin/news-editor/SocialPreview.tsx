'use client';

import React, { useState } from 'react';
import { Facebook, Twitter } from '@/components/icons/BrandIcons';

interface SocialPreviewProps {
    ogTitle: string;
    ogDescription: string;
    ogImageUrl: string;
    twitterTitle: string;
    twitterDescription: string;
    siteUrl?: string;
}

type PreviewTab = 'facebook' | 'twitter';

export default function SocialPreview({
    ogTitle,
    ogDescription,
    ogImageUrl,
    twitterTitle,
    twitterDescription,
    siteUrl = 'amc-vision.pl',
}: SocialPreviewProps) {
    const [tab, setTab] = useState<PreviewTab>('facebook');

    const fbTitle = ogTitle || 'Article Title';
    const fbDesc = ogDescription || 'Article description will appear here…';
    const twTitle = twitterTitle || ogTitle || 'Article Title';
    const twDesc = twitterDescription || ogDescription || 'Article description will appear here…';

    return (
        <div className="rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
            <div className="flex border-b border-gray-200 dark:border-gray-700" role="tablist">
                <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'facebook'}
                    onClick={() => setTab('facebook')}
                    className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium transition-colors ${
                        tab === 'facebook'
                            ? 'border-b-2 border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                            : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                    }`}
                >
                    <Facebook size={14} />
                    Facebook
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'twitter'}
                    onClick={() => setTab('twitter')}
                    className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium transition-colors ${
                        tab === 'twitter'
                            ? 'border-b-2 border-sky-500 text-sky-600 dark:border-sky-400 dark:text-sky-400'
                            : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                    }`}
                >
                    <Twitter size={14} />
                    Twitter/X
                </button>
            </div>

            <div className="p-4" role="tabpanel">
                {tab === 'facebook' ? (
                    <div className="overflow-hidden rounded-lg border border-gray-300 dark:border-gray-600">
                        {ogImageUrl ? (
                            <div className="h-52 w-full bg-gray-100 dark:bg-gray-800">
                                <img
                                    src={ogImageUrl}
                                    alt="OG preview"
                                    className="h-full w-full object-cover"
                                />
                            </div>
                        ) : (
                            <div className="flex h-52 w-full items-center justify-center bg-gray-100 text-sm text-gray-400 dark:bg-gray-800">
                                No OG image set
                            </div>
                        )}
                        <div className="bg-gray-50 p-3 dark:bg-gray-800">
                            <p className="text-xs uppercase text-gray-400">{siteUrl}</p>
                            <p className="mt-0.5 font-semibold text-gray-900 dark:text-gray-100">
                                {fbTitle}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-sm text-gray-500 dark:text-gray-400">
                                {fbDesc}
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="overflow-hidden rounded-xl border border-gray-300 dark:border-gray-600">
                        {ogImageUrl ? (
                            <div className="h-44 w-full bg-gray-100 dark:bg-gray-800">
                                <img
                                    src={ogImageUrl}
                                    alt="Twitter card preview"
                                    className="h-full w-full object-cover"
                                />
                            </div>
                        ) : (
                            <div className="flex h-44 w-full items-center justify-center bg-gray-100 text-sm text-gray-400 dark:bg-gray-800">
                                No card image
                            </div>
                        )}
                        <div className="bg-white p-3 dark:bg-gray-800">
                            <p className="font-semibold text-gray-900 dark:text-gray-100">
                                {twTitle}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-sm text-gray-500 dark:text-gray-400">
                                {twDesc}
                            </p>
                            <p className="mt-1 text-xs text-gray-400">{siteUrl}</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
