import { TextSkeleton } from '@/components/loading/ContentSkeleton';

export default function StaffLocationLoading() {
    return (
        <div className="min-h-screen pt-28 pb-20">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
                <div className="h-10 w-2/3 bg-muted rounded animate-pulse" />
                <TextSkeleton lines={4} />
                <div className="grid md:grid-cols-2 gap-6">
                    <div className="rounded-2xl border border-border p-5 bg-card">
                        <TextSkeleton lines={3} />
                    </div>
                    <div className="rounded-2xl border border-border p-5 bg-card">
                        <TextSkeleton lines={5} />
                    </div>
                </div>
            </div>
        </div>
    );
}
