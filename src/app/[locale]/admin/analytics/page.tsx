import WebAnalyticsDashboard from '@/components/admin/WebAnalyticsDashboard';

export default function AdminAnalyticsPage() {
    return (
        <main className="min-h-screen bg-[radial-gradient(circle_at_top_right,rgba(255,248,235,0.42),transparent_28%),radial-gradient(circle_at_bottom_left,rgba(234,228,236,0.55),transparent_30%),linear-gradient(180deg,#FFFDFA_0%,#FAF5EE_100%)] px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1600px]">
                <WebAnalyticsDashboard />
            </div>
        </main>
    );
}
