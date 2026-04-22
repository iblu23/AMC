import { ExternalLink, Smartphone, Gauge, Activity } from 'lucide-react';

import type { PanelProps } from './types';

export default function MobileUxPanel({}: PanelProps) {
    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card
                    icon={Smartphone}
                    title="Mobile-first indexing"
                    body="The platform renders responsive layouts across all viewports. Google's mobile-first indexing sees the same markup as desktop."
                />
                <Card
                    icon={Gauge}
                    title="Core Web Vitals"
                    body="LCP, INP and CLS are tracked via the platform performance dashboard. Route-level budgets are enforced at build time."
                />
                <Card
                    icon={Activity}
                    title="Real-user monitoring"
                    body="Web-Vitals are reported to the analytics pipeline; regressions show up in the performance tab within minutes."
                />
            </div>

            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-3">
                <h3 className="text-sm font-semibold text-[#1D1F26]">External checks</h3>
                <ul className="space-y-2 text-sm">
                    <li>
                        <a
                            className="inline-flex items-center gap-1 text-[#1D5394] hover:underline"
                            href="https://pagespeed.web.dev/"
                            target="_blank"
                            rel="noreferrer"
                        >
                            Google PageSpeed Insights <ExternalLink className="w-3.5 h-3.5" aria-hidden />
                        </a>
                        <span className="text-[#5A6A7E] ml-2">
                            Run a per-URL Lighthouse audit for mobile & desktop.
                        </span>
                    </li>
                    <li>
                        <a
                            className="inline-flex items-center gap-1 text-[#1D5394] hover:underline"
                            href="https://search.google.com/test/mobile-friendly"
                            target="_blank"
                            rel="noreferrer"
                        >
                            Mobile-friendly Test <ExternalLink className="w-3.5 h-3.5" aria-hidden />
                        </a>
                        <span className="text-[#5A6A7E] ml-2">
                            Verify the Googlebot mobile renderer.
                        </span>
                    </li>
                    <li>
                        <a
                            className="inline-flex items-center gap-1 text-[#1D5394] hover:underline"
                            href="https://search.google.com/search-console"
                            target="_blank"
                            rel="noreferrer"
                        >
                            Search Console – Core Web Vitals report <ExternalLink className="w-3.5 h-3.5" aria-hidden />
                        </a>
                        <span className="text-[#5A6A7E] ml-2">Field-data history for 28 days.</span>
                    </li>
                </ul>
            </div>

            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4">
                <h3 className="text-sm font-semibold text-[#1D1F26] mb-2">
                    Platform-level safeguards
                </h3>
                <ul className="text-sm text-[#5A6A7E] list-disc ml-5 space-y-1">
                    <li>Next.js App Router with streaming SSR keeps TTFB low.</li>
                    <li>Images served via <span className="font-mono">next/image</span> + Vercel Image Optimisation.</li>
                    <li>Fonts loaded with <span className="font-mono">display: swap</span> to prevent CLS.</li>
                    <li>Interaction-heavy components lazy-loaded behind client boundaries.</li>
                </ul>
            </div>
        </div>
    );
}

function Card({
    icon: Icon,
    title,
    body,
}: {
    icon: typeof Smartphone;
    title: string;
    body: string;
}) {
    return (
        <div className="rounded-lg border border-[#E2E6EA] bg-white p-4">
            <div className="flex items-center gap-2 text-[#1D5394]">
                <Icon className="w-4 h-4" aria-hidden />
                <span className="text-sm font-semibold">{title}</span>
            </div>
            <p className="text-xs text-[#5A6A7E] mt-1 leading-relaxed">{body}</p>
        </div>
    );
}
