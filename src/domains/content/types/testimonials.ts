/** Content Domain — Testimonial Types */

/** Testimonial source platform. */
export type TestimonialSource = 'znany-lekarz' | 'google' | 'manual' | string;

/** API-facing testimonial item shape. */
export interface TestimonialItem {
    id: number;
    author: string;
    content: string;
    rating: number | null;
    procedure_name: string | null;
    doctor_name: string | null;
    review_date: string | null;
    source: string | null;
    external_id: string | null;
    is_visible: number;
    order_index: number;
    created_at: string;
    updated_at: string;
}
