'use client';

export default function BlogLocationError() {
    return (
        <div className="min-h-screen pt-28 pb-20">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="rounded-2xl border border-transparent bg-card p-6">
                    <h2 className="text-2xl font-semibold text-foreground">
                        Nie udało się załadować lokalnej wersji artykułu.
                    </h2>
                    <p className="mt-3 text-foreground/75">Spróbuj ponownie za chwilę.</p>
                </div>
            </div>
        </div>
    );
}
