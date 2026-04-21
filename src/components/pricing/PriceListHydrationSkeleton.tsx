'use client';

import { SkeletonBox } from '@/components/SkeletonLoader';

export function PriceListHydrationSkeleton() {
    return (
        <section id="unified-price-list" className="py-6 bg-transparent relative" aria-busy>
            <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-10">
                <div className="py-12 space-y-6" aria-live="polite">
                    <SkeletonBox className="h-12 w-[44%] rounded-2xl" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <SkeletonBox className="h-12 w-full rounded-xl" />
                        <SkeletonBox className="h-12 w-full rounded-xl" />
                        <SkeletonBox className="h-12 w-full rounded-xl" />
                        <SkeletonBox className="h-12 w-full rounded-xl" />
                    </div>
                    <div className="space-y-3">
                        <SkeletonBox className="h-16 w-full rounded-2xl" />
                        <SkeletonBox className="h-16 w-full rounded-2xl" />
                        <SkeletonBox className="h-16 w-full rounded-2xl" />
                    </div>
                </div>
            </div>
        </section>
    );
}
