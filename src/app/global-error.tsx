'use client';

import Link from 'next/link';
import { useEffect } from 'react';

export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
    useEffect(() => {
        // Error is logged via centralized error logging system
        // Previously used Sentry.captureException(error)
        console.error('Global error captured:', error);
    }, [error]);

    return (
        <html lang="pl">
            <body className="min-h-screen bg-[#F7F4EF] text-[#2D202C]">
                <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
                    <div className="w-full rounded-[28px] border border-white/70 bg-white/80 p-10 shadow-[0_24px_60px_rgba(45,32,44,0.12)] backdrop-blur-md">
                        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#8B6B4A]">
                            Art Medical Center
                        </p>
                        <h1 className="mt-4 text-3xl font-semibold text-[#2D202C]">
                            Wystąpił nieoczekiwany błąd
                        </h1>
                        <p className="mt-4 text-base leading-7 text-[#5A6A7E]">
                            Problem został zarejestrowany. Odśwież stronę lub wróć do panelu, aby
                            spróbować ponownie.
                        </p>
                        {error.digest && (
                            <p className="mt-4 text-xs uppercase tracking-[0.2em] text-[#8FA0B4]">
                                Identyfikator błędu: {error.digest}
                            </p>
                        )}
                        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                            <button
                                type="button"
                                onClick={() => window.location.reload()}
                                className="rounded-full bg-[#1D5394] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#174680]"
                            >
                                Odśwież stronę
                            </button>
                            <Link
                                href="/admin"
                                className="rounded-full border border-[#DDE2E8] bg-white px-6 py-3 text-sm font-semibold text-[#2D202C] transition-colors hover:bg-[#F7F9FB]"
                            >
                                Wróć do panelu
                            </Link>
                        </div>
                    </div>
                </main>
            </body>
        </html>
    );
}
