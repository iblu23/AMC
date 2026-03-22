/** Content Domain — Gallery Types */

/** API-facing gallery section shape. */
export interface GallerySection {
    id: number;
    section_key: string;
    title: string | null;
    description: string | null;
    order_index: number;
    is_active: number;
    created_at: string;
    updated_at: string;
}

/** API-facing gallery photo shape. */
export interface GalleryPhoto {
    id: number;
    section_key: string;
    filename: string | null;
    original_name: string | null;
    url: string;
    alt_text: string | null;
    order_index: number;
    original_url: string | null;
    webp_url: string | null;
    avif_url: string | null;
    storage_folder: string | null;
    size: number | null;
    mime_type: string | null;
    width: number | null;
    height: number | null;
    created_at: string;
}
