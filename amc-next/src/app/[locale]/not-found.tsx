import Link from 'next/link';

export default function NotFound() {
    return (
        <main className="relative z-10 min-h-[60vh] flex flex-col items-center justify-center px-4">
            <h1 className="text-6xl font-bold text-primary mb-4">404</h1>
            <p className="text-xl text-muted-foreground mb-8">
                Strona nie została znaleziona / Seite nicht gefunden / Page not found
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
                <Link
                    href="/pl"
                    className="px-6 py-3 bg-primary text-primary-foreground rounded-full font-semibold text-center hover:shadow-xl transition-all"
                >
                    Strona główna (PL)
                </Link>
                <Link
                    href="/de"
                    className="px-6 py-3 border-2 border-primary/30 text-primary rounded-full font-semibold text-center hover:bg-primary/5 transition-all"
                >
                    Startseite (DE)
                </Link>
                <Link
                    href="/en"
                    className="px-6 py-3 border-2 border-primary/30 text-primary rounded-full font-semibold text-center hover:bg-primary/5 transition-all"
                >
                    Home (EN)
                </Link>
            </div>
        </main>
    );
}
