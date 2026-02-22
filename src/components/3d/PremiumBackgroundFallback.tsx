export function PremiumBackgroundFallback() {
    return (
        <div
            className="fixed inset-0 -z-10 overflow-hidden rounded-[2rem]"
            style={{
                background:
                    'linear-gradient(135deg, #ffffff 0%, #e0d5cc 40%, #d5c8bc 70%, #e0d5cc 85%, #ffffff 100%)',
            }}
        >
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(255,255,255,0.8)_0%,transparent_50%)]" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_80%,rgba(232,223,240,0.6)_0%,transparent_50%)]" />
        </div>
    );
}
