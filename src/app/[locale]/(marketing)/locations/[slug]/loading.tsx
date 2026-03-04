import { TextSkeleton } from '@/components/loading/ContentSkeleton';

export default function LocationHubLoading() {
    return (
        <div className="min-h-screen pt-28 pb-20">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
                <div className="h-10 w-2/3 bg-muted rounded animate-pulse" />
                <TextSkeleton lines={3} />
                <div className="grid md:grid-cols-2 gap-4">
                    <div className="rounded-xl border border-border bg-card p-4">
                        <TextSkeleton lines={4} />
                    </div>
                    <div className="rounded-xl border border-border bg-card p-4">
                        <TextSkeleton lines={4} />
                    </div>
                </div>
            </div>
        </div>
    );
}
