import { LocalSeoGlassSurface } from '@/components/local-seo-landing/LocalSeoGlassSurface';
import { LOCAL_SEO_PLUM, LOCAL_SEO_PLUM_MUTED, LOCAL_SEO_PLUM_SOFT } from '@/components/local-seo-landing/glassTokens';

export interface LocalSeoFaqItem {
    question: string;
    answer: string;
}

interface LocalSeoFaqSectionProps {
    title: string;
    faqs: LocalSeoFaqItem[];
    className?: string;
}

export function LocalSeoFaqSection({ title, faqs, className = '' }: LocalSeoFaqSectionProps) {
    if (faqs.length === 0) {
        return null;
    }

    return (
        <section className={className} aria-labelledby="local-seo-faq-heading">
            <h2
                id="local-seo-faq-heading"
                className="text-2xl sm:text-3xl font-semibold mb-6 text-center sm:text-left"
                style={{ color: LOCAL_SEO_PLUM }}
            >
                {title}
            </h2>
            <div className="space-y-4">
                {faqs.map((faq, index) => (
                    <LocalSeoGlassSurface
                        key={`${faq.question}-${index}`}
                        paddingClassName="p-0"
                        className="faq-section"
                    >
                        <details className="group">
                            <summary className="flex items-center justify-between gap-4 p-5 sm:p-6 cursor-pointer list-none hover:opacity-90 transition-opacity duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.45)] focus-visible:ring-offset-2 rounded-[2rem] faq-question">
                                <h3
                                    className="font-semibold text-left pr-2 text-base sm:text-lg"
                                    style={{ color: LOCAL_SEO_PLUM }}
                                >
                                    {faq.question}
                                </h3>
                                <svg
                                    className="w-5 h-5 flex-shrink-0 group-open:rotate-180 transition-transform duration-200 ease-in-out"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                    aria-hidden="true"
                                    style={{ color: LOCAL_SEO_PLUM_SOFT }}
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M19 9l-7 7-7-7"
                                    />
                                </svg>
                            </summary>
                            <div
                                className="px-5 sm:px-6 pb-5 sm:pb-6 text-sm sm:text-base leading-relaxed faq-answer speakable"
                                style={{ color: LOCAL_SEO_PLUM_MUTED }}
                            >
                                {faq.answer}
                            </div>
                        </details>
                    </LocalSeoGlassSurface>
                ))}
            </div>
        </section>
    );
}
