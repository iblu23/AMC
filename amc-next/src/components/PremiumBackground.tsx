'use client';

export default function PremiumBackground() {
    return (
        <div className="fixed inset-0 -z-10 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-accent/5 via-muted/10 to-background" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,hsl(var(--primary))_0%,transparent_50%)] opacity-[0.08]" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,hsl(var(--accent))_0%,transparent_50%)] opacity-[0.06]" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,#ffffff_0%,transparent_70%)] opacity-30" />
        </div>
    );
}
