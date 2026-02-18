'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminLoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            const data = await res.json();

            if (data.success) {
                localStorage.setItem('admin_token', data.data.token);
                localStorage.setItem('admin_user', JSON.stringify(data.data.user));
                router.push('/admin');
            } else {
                setError(data.error || 'Login failed');
            }
        } catch {
            setError('Connection error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <html lang="pl">
            <body className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5 flex items-center justify-center p-4">
                <div className="w-full max-w-md">
                    <div className="bg-white/80 dark:bg-white/5 backdrop-blur-xl rounded-2xl shadow-xl border border-border/20 p-8">
                        <div className="text-center mb-8">
                            <h1 className="text-2xl font-bold text-foreground">Admin Panel</h1>
                            <p className="text-sm text-muted-foreground mt-2">Art Medical Center</p>
                        </div>

                        {error && (
                            <div className="mb-6 p-3 rounded-xl bg-red-500/10 text-red-600 text-sm border border-red-500/20">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div>
                                <label htmlFor="email" className="block text-sm font-semibold mb-2">
                                    Email
                                </label>
                                <input
                                    id="email"
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full px-4 py-3 rounded-xl border border-border/30 bg-white/50 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                                    placeholder="admin@amc.com"
                                />
                            </div>
                            <div>
                                <label
                                    htmlFor="password"
                                    className="block text-sm font-semibold mb-2"
                                >
                                    Hasło
                                </label>
                                <input
                                    id="password"
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full px-4 py-3 rounded-xl border border-border/30 bg-white/50 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-semibold shadow-primary hover:shadow-xl transition-all duration-300 disabled:opacity-50"
                            >
                                {loading ? 'Logowanie...' : 'Zaloguj się'}
                            </button>
                        </form>
                    </div>
                </div>
            </body>
        </html>
    );
}
