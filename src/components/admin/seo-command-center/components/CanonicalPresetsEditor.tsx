'use client';

import { useState } from 'react';
import { CheckCircle2, Copy, Check } from 'lucide-react';
import {
    ALL_CANONICAL_PRESETS,
    generateCanonicalExamples,
    type CanonicalPresetType,
} from '@/lib/canonicalPresets';

export default function CanonicalPresetsEditor() {
    const [selectedPreset, setSelectedPreset] = useState<CanonicalPresetType>('self');
    const [copied, setCopied] = useState<number | null>(null);

    const currentPreset = ALL_CANONICAL_PRESETS.find((p) => p.type === selectedPreset);
    const examples = currentPreset
        ? generateCanonicalExamples('/procedures/facelift', 'pl', currentPreset)
        : [];

    const handleCopy = (text: string, idx: number) => {
        navigator.clipboard.writeText(text);
        setCopied(idx);
        setTimeout(() => setCopied(null), 2000);
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2 mb-3">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                <div>
                    <h3 className="font-semibold text-sm text-[#1D1F26]">Canonical URL Presets</h3>
                    <p className="text-xs text-[#5A6A7E]">
                        Define how canonical URLs should be generated across your site.
                    </p>
                </div>
            </div>

            {/* Preset Selection */}
            <div className="grid grid-cols-1 gap-2.5">
                {ALL_CANONICAL_PRESETS.map((preset) => (
                    <label
                        key={preset.type}
                        className={`relative flex items-start gap-3 p-3 rounded-md border cursor-pointer transition-colors ${
                            selectedPreset === preset.type
                                ? 'border-[#1D5394] bg-blue-50'
                                : 'border-[#E2E6EA] bg-white hover:bg-[#F9FAFB]'
                        }`}
                    >
                        <input
                            type="radio"
                            name="canonical-preset"
                            value={preset.type}
                            checked={selectedPreset === preset.type}
                            onChange={() => setSelectedPreset(preset.type)}
                            className="mt-0.5"
                            aria-label={preset.label}
                        />
                        <div className="flex-1">
                            <div className="font-semibold text-sm text-[#1D1F26]">
                                {preset.label}
                            </div>
                            <div className="text-xs text-[#5A6A7E] mt-0.5">
                                {preset.description}
                            </div>
                        </div>
                    </label>
                ))}
            </div>

            {/* Example Behavior */}
            {currentPreset && (
                <div className="rounded-lg border border-[#E2E6EA] bg-[#F9FAFB] p-4">
                    <h4 className="font-semibold text-xs text-[#5A6A7E] mb-3">Examples</h4>
                    <div className="space-y-2.5">
                        {examples.map((example, idx) => (
                            <div key={idx} className="space-y-1.5">
                                <div className="text-xs">
                                    <span className="font-medium text-[#5A6A7E]">Page URL:</span>
                                    <div className="font-mono text-[#1D1F26] bg-white p-2 rounded border border-[#E2E6EA] text-xs mt-1 truncate">
                                        {example.page}
                                    </div>
                                </div>
                                <div className="text-xs">
                                    <span className="font-medium text-[#5A6A7E]">Canonical:</span>
                                    <div className="flex items-center gap-2">
                                        <div className="flex-1 font-mono text-[#1D5394] bg-white p-2 rounded border border-[#E2E6EA] text-xs truncate">
                                            {example.canonical}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleCopy(example.canonical, idx)}
                                            className="text-[#5A6A7E] hover:text-[#1D5394] p-1"
                                            title="Copy canonical URL"
                                        >
                                            {copied === idx ? (
                                                <Check className="w-4 h-4" />
                                            ) : (
                                                <Copy className="w-4 h-4" />
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Implementation Note */}
            <div className="rounded-md bg-amber-50 border border-amber-200 p-3">
                <p className="text-xs text-amber-900">
                    <strong>Implementation:</strong> These presets define the logic for your
                    canonical URL generation. Configure your page template builder, migration
                    scripts, and SEO metadata generators to follow the selected preset. Use the{' '}
                    <code className="bg-white px-1">stripTrackingParams()</code> utility for
                    parameter stripping.
                </p>
            </div>
        </div>
    );
}
