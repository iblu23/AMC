'use client';

import React from 'react';
import { CheckCircle, AlertCircle, XCircle } from 'lucide-react';
import type { SeoScore } from '@/domains/news/types';

interface SeoScorePanelProps {
    score: SeoScore;
}

function getScoreColor(overall: number): string {
    if (overall >= 70) return 'text-green-600 dark:text-green-400';
    if (overall >= 40) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
}

function getScoreRingColor(overall: number): string {
    if (overall >= 70) return 'stroke-green-500';
    if (overall >= 40) return 'stroke-yellow-500';
    return 'stroke-red-500';
}

function getStatusIcon(status: 'good' | 'warning' | 'error') {
    switch (status) {
        case 'good':
            return <CheckCircle size={16} className="text-green-500 flex-shrink-0" />;
        case 'warning':
            return <AlertCircle size={16} className="text-yellow-500 flex-shrink-0" />;
        case 'error':
            return <XCircle size={16} className="text-red-500 flex-shrink-0" />;
    }
}

export default function SeoScorePanel({ score }: SeoScorePanelProps) {
    const circumference = 2 * Math.PI * 40;
    const offset = circumference - (score.overall / 100) * circumference;

    return (
        <div
            className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900"
            role="region"
            aria-label="SEO Score"
        >
            <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    SEO Score
                </h3>
            </div>

            <div className="mb-4 flex justify-center">
                <div className="relative h-24 w-24">
                    <svg
                        className="-rotate-90 transform"
                        width="96"
                        height="96"
                        viewBox="0 0 96 96"
                        aria-hidden="true"
                    >
                        <circle
                            cx="48"
                            cy="48"
                            r="40"
                            fill="none"
                            strokeWidth="6"
                            className="stroke-gray-200 dark:stroke-gray-700"
                        />
                        <circle
                            cx="48"
                            cy="48"
                            r="40"
                            fill="none"
                            strokeWidth="6"
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={offset}
                            className={`transition-all duration-700 ${getScoreRingColor(score.overall)}`}
                        />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                        <span
                            className={`text-2xl font-bold ${getScoreColor(score.overall)}`}
                            aria-label={`SEO score ${score.overall} out of 100`}
                        >
                            {score.overall}
                        </span>
                    </div>
                </div>
            </div>

            <ul className="space-y-2" aria-label="SEO score breakdown">
                {score.breakdown.map((item) => (
                    <li key={item.id} className="flex items-start gap-2 text-sm">
                        {getStatusIcon(item.status)}
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between">
                                <span className="font-medium text-gray-800 dark:text-gray-200">
                                    {item.label}
                                </span>
                                <span className="text-xs text-gray-400">
                                    {item.score}/{item.maxScore}
                                </span>
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                {item.suggestion}
                            </p>
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
}
