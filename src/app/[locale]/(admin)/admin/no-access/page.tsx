import Link from 'next/link';

export default function AdminNoAccessPage() {
    return (
        <main className="min-h-screen bg-[#F4F6F8] px-6 py-20">
            <div className="mx-auto max-w-xl rounded-3xl border border-[#DDE2E8] bg-white p-10 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#8FA0B4]">
                    Admin access control
                </p>
                <h1 className="mt-4 text-3xl font-semibold text-[#1A2332]">Access restricted</h1>
                <p className="mt-4 text-sm leading-6 text-[#5A6A7E]">
                    Your current account is authenticated, but it does not have the role or
                    permission required to open this area.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                    <Link
                        href="/"
                        className="rounded-lg bg-[#1D5394] px-4 py-2 text-sm font-medium text-white"
                    >
                        Return to site
                    </Link>
                    <Link
                        href="../"
                        className="rounded-lg border border-[#DDE2E8] px-4 py-2 text-sm font-medium text-[#1A2332]"
                    >
                        Back to admin home
                    </Link>
                </div>
            </div>
        </main>
    );
}
