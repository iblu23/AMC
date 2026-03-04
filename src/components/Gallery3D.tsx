'use client';

import dynamic from 'next/dynamic';

const GallerySection = dynamic(() => import('@/components/Gallery'), {
    ssr: false,
    loading: () => (
        <section
            className="py-6 bg-transparent relative overflow-hidden min-h-[1800px]"
            aria-busy="true"
        >
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                <div className="py-16">
                    <div className="w-full h-24 rounded-3xl animate-pulse bg-gradient-to-r from-[rgba(127,102,153,0.16)] via-[rgba(240,232,239,0.2)] to-[rgba(206,162,119,0.16)]" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pb-10">
                    {Array.from({ length: 6 }).map((_, index) => (
                        <div
                            key={index}
                            className="h-64 rounded-3xl animate-pulse bg-gradient-to-br from-[rgba(127,102,153,0.12)] via-[rgba(240,232,239,0.16)] to-[rgba(206,162,119,0.12)]"
                        />
                    ))}
                </div>
            </div>
        </section>
    ),
});

export default function Gallery3D() {
    return (
        <div className="min-h-[1800px]">
            <GallerySection />
        </div>
    );
}
