import { LocalSeoGlassSurface } from '@/components/local-seo-landing/LocalSeoGlassSurface';
import { LOCAL_SEO_PLUM, LOCAL_SEO_PLUM_MUTED, LOCAL_SEO_PLUM_SOFT } from '@/components/local-seo-landing/glassTokens';

export interface LocalSeoTestimonialItem {
    id: number | string;
    content: string;
    patientName: string;
    patientLocation?: string | null;
    rating?: number | null;
}

interface LocalSeoTestimonialsSectionProps {
    title: string;
    testimonials: LocalSeoTestimonialItem[];
    className?: string;
}

export function LocalSeoTestimonialsSection({
    title,
    testimonials,
    className = '',
}: LocalSeoTestimonialsSectionProps) {
    if (testimonials.length === 0) {
        return null;
    }

    return (
        <section className={className} aria-labelledby="local-seo-testimonials-heading">
            <h2
                id="local-seo-testimonials-heading"
                className="text-2xl sm:text-3xl font-semibold mb-6"
                style={{ color: LOCAL_SEO_PLUM }}
            >
                {title}
            </h2>
            <div className="grid gap-4">
                {testimonials.map((testimonial) => (
                    <LocalSeoGlassSurface
                        key={testimonial.id}
                        as="article"
                        paddingClassName="p-5 sm:p-6"
                    >
                        <p className="leading-relaxed" style={{ color: LOCAL_SEO_PLUM_MUTED }}>
                            {testimonial.content}
                        </p>
                        <p className="mt-3 text-sm" style={{ color: LOCAL_SEO_PLUM_SOFT }}>
                            {testimonial.patientName}
                            {testimonial.patientLocation ? `, ${testimonial.patientLocation}` : ''}
                            {testimonial.rating ? ` · ${testimonial.rating}/5` : ''}
                        </p>
                    </LocalSeoGlassSurface>
                ))}
            </div>
        </section>
    );
}
