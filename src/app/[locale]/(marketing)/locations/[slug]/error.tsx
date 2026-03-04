'use client';

export default function LocationHubError() {
    return (
        <div className="min-h-screen pt-28 pb-20">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="rounded-2xl border border-transparent bg-card p-6">
                    <h2 className="text-2xl font-semibold text-foreground">
                        Nie udało się załadować strony lokalizacji.
                    </h2>
                    <p className="mt-3 text-foreground/75">
                        Spróbuj ponownie lub wybierz inną lokalizację.
                    </p>
                </div>
            </div>
        </div>
    );
}
