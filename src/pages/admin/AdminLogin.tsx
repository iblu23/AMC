import { useState, useEffect } from 'react';
import { adminApi } from '../../services/adminApi';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';

export default function AdminLogin() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [isRegister, setIsRegister] = useState(false);
    const [name, setName] = useState('');

    // Check if we're in production without backend API
    const isProduction = import.meta.env.PROD;
    const hasBackend = Boolean(
        import.meta.env.VITE_API_URL && import.meta.env.VITE_API_URL !== 'undefined'
    );
    const isDemoMode = isProduction && !hasBackend;

    useEffect(() => {
        // Demo mode - redirect to admin dashboard after a short delay
        if (import.meta.env.PROD) {
            setTimeout(() => {
                window.location.href = '/admin';
            }, 1000);
            return;
        }

        // Development mode - check authentication
        const checkAuth = async () => {
            try {
                const response = await adminApi.getCurrentUser();
                if (response.data) {
                    window.location.href = '/admin';
                }
            } catch {
                console.log('User not authenticated, showing login form');
            }
        };

        checkAuth();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        console.log('Environment check:', {
            PROD: import.meta.env.PROD,
            API_URL: import.meta.env.VITE_API_URL,
            isDemoMode,
        });

        if (isDemoMode) {
            setError('Admin functionality is not available in demo mode');
            return;
        }

        setError('');
        setLoading(true);

        console.log('Login attempt:', { email, password: '***', isRegister });

        try {
            let response;
            if (isRegister) {
                response = await adminApi.register(email, password, name);
            } else {
                response = await adminApi.login(email, password);
            }
            console.log('Login response:', response);
            window.location.href = '/admin';
        } catch (err) {
            console.error('Login error:', err);
            setError(err instanceof Error ? err.message : 'Logowanie nie powiodło się');
        } finally {
            setLoading(false);
        }
    };

    return (
        <AdminLayout>
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-100 to-purple-200 p-4">
                <div className="w-full max-w-md">
                    <div className="bg-white rounded-2xl shadow-xl p-8">
                        <div className="text-center mb-8">
                            <h1 className="text-3xl font-bold text-gray-900">AMC Admin</h1>
                            <p className="text-gray-500 mt-2">
                                {isRegister
                                    ? 'Utwórz konto administratora'
                                    : 'Zaloguj się do panelu'}
                            </p>
                        </div>

                        {import.meta.env.PROD && (
                            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg text-green-800 text-sm">
                                <strong>Demo Mode:</strong> Redirecting to admin dashboard... This
                                is a demonstration of the admin interface.
                            </div>
                        )}

                        {error && (
                            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-5">
                            {isRegister && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Imię i nazwisko
                                    </label>
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        required={isRegister}
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                                        placeholder="Jan Kowalski"
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Email
                                </label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                                    placeholder="admin@amc.com"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Hasło
                                </label>
                                <div className="relative">
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all pr-12"
                                        placeholder="••••••••"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                    >
                                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-3 px-4 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 focus:ring-4 focus:ring-purple-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                                {loading ? (
                                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                ) : (
                                    <>
                                        <LogIn size={20} />
                                        {isRegister ? 'Zarejestruj' : 'Zaloguj'}
                                    </>
                                )}
                            </button>
                        </form>

                        <div className="mt-6 text-center">
                            <button
                                onClick={() => setIsRegister(!isRegister)}
                                className="text-purple-600 hover:text-purple-700 text-sm font-medium"
                            >
                                {isRegister
                                    ? 'Masz już konto? Zaloguj się'
                                    : 'Pierwszy raz? Utwórz konto'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
