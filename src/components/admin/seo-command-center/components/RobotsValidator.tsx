'use client';

import { useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Zap, Copy, Check } from 'lucide-react';

import type { RobotsTxtConfig } from '@/lib/globalSeoConfig';
import {
    validateRobotsTxtConfig,
    testPathAgainstRobots,
    type RobotsTestResult,
} from '@/lib/robotsValidator';

interface RobotsValidatorProps {
    config: RobotsTxtConfig;
}

export default function RobotsValidator({ config }: RobotsValidatorProps) {
    const [testPath, setTestPath] = useState('/');
    const [testUserAgent, setTestUserAgent] = useState('*');
    const [testResult, setTestResult] = useState<RobotsTestResult | null>(null);
    const [copied, setCopied] = useState(false);

    const validation = validateRobotsTxtConfig(config);

    const handleTest = useCallback(() => {
        const result = testPathAgainstRobots(testPath, config, testUserAgent);
        setTestResult(result);
    }, [testPath, testUserAgent, config]);

    const handleCopyPath = () => {
        if (testResult?.path) {
            navigator.clipboard.writeText(testResult.path);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const commonTestPaths = ['/admin', '/api', '/cart', '/*.pdf', '/procedures', '/pricing'];

    return (
        <div className="space-y-6">
            {/* Validation Status */}
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4">
                <div className="flex items-start gap-3">
                    {validation.valid ? (
                        <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                    ) : (
                        <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1">
                        <h4 className="font-semibold text-sm text-[#1D1F26]">
                            Configuration Status
                        </h4>
                        {validation.valid ? (
                            <p className="text-xs text-[#5A6A7E] mt-1">
                                ✓ No syntax errors detected
                            </p>
                        ) : (
                            <div className="mt-2 space-y-1">
                                {validation.errors.map((err, idx) => (
                                    <div key={idx} className="text-xs text-red-600">
                                        <strong>Error:</strong> {err.field} (Rule {err.rule + 1}):{' '}
                                        {err.message}
                                    </div>
                                ))}
                            </div>
                        )}
                        {validation.warnings.length > 0 && (
                            <div className="mt-3 space-y-1 pt-3 border-t border-[#E2E6EA]">
                                <p className="text-xs font-medium text-amber-700">Warnings:</p>
                                {validation.warnings.map((warn, idx) => (
                                    <div key={idx} className="text-xs text-amber-600">
                                        {warn.field}: {warn.message}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* URL Tester */}
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-3">
                <div>
                    <h4 className="font-semibold text-sm text-[#1D1F26] mb-3">
                        Test Path Against Rules
                    </h4>
                    <p className="text-xs text-[#5A6A7E] mb-4">
                        Enter a path to see which robots.txt rule applies and whether it would be
                        allowed.
                    </p>
                </div>

                <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <label className="flex flex-col gap-1.5">
                            <span className="text-xs font-semibold text-[#5A6A7E]">
                                Path (e.g., /admin, /api/users)
                            </span>
                            <input
                                type="text"
                                value={testPath}
                                onChange={(e) => setTestPath(e.target.value)}
                                placeholder="/path/to/test"
                                className="w-full rounded-md border border-[#E2E6EA] bg-white px-3 py-2 text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 focus:outline-none"
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleTest();
                                }}
                            />
                        </label>

                        <label className="flex flex-col gap-1.5">
                            <span className="text-xs font-semibold text-[#5A6A7E]">User-Agent</span>
                            <select
                                value={testUserAgent}
                                onChange={(e) => setTestUserAgent(e.target.value)}
                                className="w-full rounded-md border border-[#E2E6EA] bg-white px-3 py-2 text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 focus:outline-none"
                            >
                                <option value="*">* (All bots)</option>
                                <option value="Googlebot">Googlebot</option>
                                <option value="Bingbot">Bingbot</option>
                                <option value="Slurp">Slurp (Yahoo)</option>
                            </select>
                        </label>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={handleTest}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#1D5394] px-3 py-1.5 text-sm text-white hover:bg-[#174173]"
                        >
                            <Zap className="w-4 h-4" /> Test
                        </button>
                        <div className="flex flex-wrap gap-1.5">
                            {commonTestPaths.map((path) => (
                                <button
                                    key={path}
                                    type="button"
                                    onClick={() => {
                                        setTestPath(path);
                                        const result = testPathAgainstRobots(
                                            path,
                                            config,
                                            testUserAgent
                                        );
                                        setTestResult(result);
                                    }}
                                    className="text-xs rounded border border-[#E2E6EA] bg-[#F9FAFB] px-2 py-1 hover:bg-[#E2E6EA]"
                                >
                                    {path}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Test Result */}
                {testResult && (
                    <div
                        className={`rounded-md p-3 border ${
                            testResult.allowed
                                ? 'border-green-200 bg-green-50'
                                : 'border-red-200 bg-red-50'
                        }`}
                    >
                        <div className="flex items-start gap-2">
                            {testResult.allowed ? (
                                <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                            ) : (
                                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                            )}
                            <div className="flex-1 text-sm">
                                <div className="font-semibold text-[#1D1F26]">
                                    {testResult.allowed ? '✓ ALLOWED' : '✗ DISALLOWED'}
                                </div>
                                <div className="text-xs text-[#5A6A7E] mt-1 space-y-1">
                                    <div className="flex items-center justify-between">
                                        <span>Path:</span>
                                        <div className="flex items-center gap-1 font-mono text-[#1D1F26]">
                                            {testResult.path}
                                            <button
                                                onClick={handleCopyPath}
                                                className="ml-2 text-[#5A6A7E] hover:text-[#1D5394]"
                                                title="Copy path"
                                            >
                                                {copied ? (
                                                    <Check className="w-3 h-3" />
                                                ) : (
                                                    <Copy className="w-3 h-3" />
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                    <div>
                                        User-Agent:{' '}
                                        <strong>{testResult.matchedUserAgent || 'Unknown'}</strong>
                                    </div>
                                    {testResult.matchedRule !== null && (
                                        <div>
                                            Rule #{testResult.matchedRule + 1}: Directive{' '}
                                            <strong className="uppercase">
                                                {testResult.matchedDirective}
                                            </strong>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
