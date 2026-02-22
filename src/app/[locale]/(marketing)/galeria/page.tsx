'use client';

import GallerySection from '@/components/Gallery3D';
import PageIntroBackground from '@/components/PageIntroBackground';
import { SEO } from '@/components/SEO';
import { buildImageGallerySchema } from '@/lib/medicalSchema';

export default function GalleryPage() {
    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden">
            <SEO
                title="Before & After Gallery – Plastic Surgery Results"
                description="View before and after photos of plastic surgery and aesthetic medicine procedures at Art Medical Center AMC in Szczecin. Real results from real patients."
                canonical="/galeria"
                keywords={[
                    'before after plastic surgery',
                    'rhinoplasty results',
                    'breast augmentation photos',
                    'galeria zdjęć chirurgia plastyczna',
                ]}
                structuredData={[buildImageGallerySchema([])]}
            />
            <PageIntroBackground />
            <GallerySection />
        </div>
    );
}
