import { TextSkeleton } from '@/components/loading/ContentSkeleton';

export default function BlogLocationLoading() {
    return (
        <div className="min-h-screen pt-28 pb-20">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
                <div className="h-10 w-3/4 bg-muted rounded animate-pulse" />
                <TextSkeleton lines={6} />
                <div className="rounded-2xl border border-border bg-card p-6">
                    <TextSkeleton lines={4} />
                </div>
            </div>
        </div>
    );
}
